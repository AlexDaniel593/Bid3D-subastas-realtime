import 'reflect-metadata';
import { jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PGlite } from '@electric-sql/pglite';
import { io, Socket } from 'socket.io-client';
import { createServer, Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { AddressInfo } from 'node:net';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { EventosService } from '../src/eventos/eventos.service';
import { SubastasGateway } from '../src/eventos/subastas.gateway';
import { SubastasService } from '../src/subastas/subastas.service';

jest.setTimeout(60000);
describe('HTTP y Socket.IO reales con contratos de servicios simulados', () => {
  let app: INestApplication, pg: PGlite, upstream: Server, url: string, db: any;
  const provider = { id_usuario: randomUUID(), username: 'proveedor', roles: ['PROVEEDOR'] };
  const buyer = { id_usuario: randomUUID(), username: 'comprador', roles: ['COMPRADOR'] };
  const reader = { id_usuario: randomUUID(), username: 'lector', roles: ['LECTOR'] };
  const sockets: Socket[] = [];
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync('database/01_subastas.sql', 'utf8'));
    db = {
      query: (sql: string, p?: any[]) => pg.query(sql, p),
      transaction: (fn: any) => pg.transaction((tx) => fn(tx)),
    };
    upstream = createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url?.startsWith('/bienes/'))
        return res.end(
          JSON.stringify({
            id_bien: req.url.split('/').pop(),
            id_usuario: provider.id_usuario,
            nombre_articulo: 'Cámara 3D',
            estado_aprobacion: 'APROBADO',
          }),
        );
      const profiles: Record<string, unknown> = { provider, buyer, reader };
      const token = req.headers.authorization?.split(' ')[1] ?? '';
      if (profiles[token]) return res.end(JSON.stringify(profiles[token]));
      res.statusCode = 401;
      res.end('{}');
    });
    await new Promise<void>((r) => upstream.listen(0, '127.0.0.1', r));
    const remote = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`;
    const config = { getOrThrow: () => remote, get: (_key: string, fallback: any) => fallback };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DatabaseService)
      .useValue(db)
      .overrideProvider(ConfigService)
      .useValue(config)
      .overrideProvider(EventosService)
      .useValue({ ping: async () => 'PONG' })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.listen(0, '127.0.0.1');
    url = await app.getUrl();
  });
  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    await app?.close();
    await new Promise<void>((r) => upstream.close(() => r()));
    await pg?.close();
  });
  const request = (path: string, token?: string, body?: object) =>
    fetch(url + path, {
      method: body ? 'POST' : 'GET',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body
        ? {
            body: JSON.stringify(body),
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          }
        : {}),
    });
  test('HTTP protege endpoints, roles y campos adicionales', async () => {
    expect((await request('/subastas')).status).toBe(401);
    expect((await request('/admin/auditoria', 'reader')).status).toBe(403);
    expect(
      (
        await request('/saldos/recargas', 'buyer', {
          monto: '20',
          id_solicitud: randomUUID(),
          id_usuario: provider.id_usuario,
        })
      ).status,
    ).toBe(400);
    expect((await request('/health')).status).toBe(200);
  });
  test('crear por HTTP, pujar por WS, notificar y descargar PDF', async () => {
    const res = await request('/subastas', 'provider', {
      id_bien: randomUUID(),
      precio_base: '100.00',
      incremento_minimo: '1.00',
      fecha_inicio: new Date(Date.now() + 60000).toISOString(),
      fecha_fin_programada: new Date(Date.now() + 600000).toISOString(),
    });
    expect(res.status).toBe(201);
    const s = (await res.json()) as any;
    await db.query(
      "UPDATE subasta SET fecha_inicio=clock_timestamp()-interval '1 minute' WHERE id_subasta=$1",
      [s.id_subasta],
    );
    expect(
      (await request('/saldos/recargas', 'buyer', { monto: '500.00', id_solicitud: randomUUID() }))
        .status,
    ).toBe(201);
    const socket = io(url + '/subastas', {
      auth: { token: 'buyer' },
      transports: ['websocket'],
      autoConnect: false,
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('sesion.lista', () => resolve());
      socket.once('connect_error', reject);
      socket.connect();
    });
    const joined: any = await socket
      .timeout(5000)
      .emitWithAck('subasta.unirse', { id_subasta: s.id_subasta });
    expect(joined.ok).toBe(true);
    const offered: any = await socket.timeout(5000).emitWithAck('oferta.crear', {
      id_subasta: s.id_subasta,
      monto: '150.00',
      id_solicitud: randomUUID(),
    });
    expect(offered.ok).toBe(true);
    expect(offered.datos.oferta.id_usuario).toBe(buyer.id_usuario);
    const broadcast = new Promise<any>((r) => socket.once('oferta.nueva', r));
    const events = new EventosService(
      {} as any,
      db,
      app.get(SubastasService),
      app.get(SubastasGateway),
    );
    await (events as any).publicarPendientes();
    expect((await broadcast).oferta.monto_ofrecido).toBe('150.00');
    await db.query(
      "UPDATE subasta SET fecha_fin_programada=clock_timestamp()-interval '1 second' WHERE id_subasta=$1",
      [s.id_subasta],
    );
    const acta = await app.get(SubastasService).avanzar(s.id_subasta);
    const pdf = await request(`/actas/${acta!.id_acta}/pdf`, 'buyer');
    expect(pdf.status).toBe(200);
    expect(pdf.headers.get('content-type')).toContain('application/pdf');
    expect(
      Buffer.from(await pdf.arrayBuffer())
        .subarray(0, 4)
        .toString(),
    ).toBe('%PDF');
    expect((await request(`/actas/${acta!.id_acta}/pdf`, 'reader')).status).toBe(403);
    socket.disconnect();
  });
  test('token WebSocket inválido desconecta cliente', async () => {
    const socket = io(url + '/subastas', {
      auth: { token: 'invalid' },
      transports: ['websocket'],
      autoConnect: false,
    });
    sockets.push(socket);
    const result = await new Promise<any>((resolve) => {
      socket.once('sesion.error', resolve);
      socket.connect();
    });
    expect(result.statusCode).toBe(401);
  });
});
