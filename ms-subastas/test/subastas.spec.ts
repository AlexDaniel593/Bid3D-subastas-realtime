import 'reflect-metadata';
import { jest } from '@jest/globals';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { SubastasService } from '../src/subastas/subastas.service';
import { SaldosService } from '../src/saldos/saldos.service';
import { ActasService } from '../src/actas/actas.service';
import { Usuario } from '../src/auth/auth.service';
import { cents } from '../src/subastas/money';
import { EventosService } from '../src/eventos/eventos.service';

jest.setTimeout(60000);
describe('Motor con PostgreSQL embebido (PGlite)', () => {
  let pg: PGlite;
  let db: any;
  let engine: SubastasService;
  let saldos: SaldosService;
  let actas: ActasService;
  const provider: Usuario = {
    id_usuario: randomUUID(),
    username: 'proveedor',
    roles: ['PROVEEDOR'],
  };
  const catalogo = { aprobado: jest.fn<() => Promise<any>>() };
  const user = (roles = ['COMPRADOR']): Usuario => ({
    id_usuario: randomUUID(),
    username: 'postor',
    roles,
  });
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync('database/01_subastas.sql', 'utf8'));
    db = {
      query: (sql: string, p?: any[]) => pg.query(sql, p),
      transaction: (fn: any) => pg.transaction((tx) => fn(tx)),
    };
    engine = new SubastasService(db, catalogo as any);
    saldos = new SaldosService(db);
    actas = new ActasService(db);
  });
  afterAll(async () => pg.close());
  async function subasta(active = true, seconds = 300) {
    const id_bien = randomUUID();
    catalogo.aprobado.mockResolvedValue({
      id_bien,
      id_usuario: provider.id_usuario,
      nombre_articulo: 'Cámara de colección',
    });
    const s = await engine.crear(provider, {
      id_bien,
      precio_base: '100.00',
      incremento_minimo: '1.00',
      fecha_inicio: new Date(Date.now() + 60000).toISOString(),
      fecha_fin_programada: new Date(Date.now() + 600000).toISOString(),
    });
    if (active)
      await db.query(
        `UPDATE subasta SET fecha_inicio=clock_timestamp()-interval '1 minute',
      fecha_fin_programada=clock_timestamp()+($2::integer*interval '1 second') WHERE id_subasta=$1`,
        [s.id_subasta, seconds],
      );
    return s;
  }
  const recargar = (u: Usuario, monto = '500.00', id_solicitud = randomUUID()) =>
    saldos.recargar(u, { monto, id_solicitud });
  const puja = (u: Usuario, s: any, monto = '100.00', id_solicitud = randomUUID()) =>
    engine.ingresar((t) => engine.pujar(u, s.id_subasta, { monto, id_solicitud }, t));
  async function vencer(s: any) {
    await db.query(
      "UPDATE subasta SET fecha_fin_programada=clock_timestamp()-interval '1 second' WHERE id_subasta=$1",
      [s.id_subasta],
    );
  }
  test('recarga emite comprobante y es idempotente', async () => {
    const u = user(),
      id = randomUUID();
    const first = await recargar(u, '500.00', id),
      second = await recargar(u, '500.00', id);
    expect(first.comprobante.id_auditoria).toBe(second.comprobante.id_auditoria);
    expect(second.saldo.monto_disponible).toBe('500.00');
    await expect(recargar(u, '501.00', id)).rejects.toThrow('otro monto');
  });
  test('rechaza montos cero, negativos, números binarios y decimales excesivos', () => {
    for (const monto of ['0', '-1.00', '0.001', '1e2', '99999999999.99', 1.1])
      expect(() => cents(monto as string)).toThrow();
    expect(cents('0.29')).toBe(29);
  });
  test('solo comprador recarga y el saldo inicial es cero', async () => {
    await expect(recargar(user(['LECTOR']))).rejects.toThrow('Permiso');
    expect((await saldos.obtener(user())).monto_disponible).toBe('0.00');
  });
  test('solo proveedor o administrador programa', async () => {
    await expect(engine.crear(user(), {} as any)).rejects.toThrow('Permiso');
  });
  test('valida aprobación, propiedad y unicidad de evento vigente', async () => {
    const s = await subasta();
    const dto = {
      ...s,
      fecha_inicio: new Date(Date.now() + 60000).toISOString(),
      fecha_fin_programada: new Date(Date.now() + 600000).toISOString(),
    };
    await expect(engine.crear(provider, dto)).rejects.toThrow('ya tiene');
    await expect(engine.crear(user(['PROVEEDOR']), dto)).rejects.toThrow('otro proveedor');
    catalogo.aprobado.mockRejectedValueOnce(new Error('El modelo 3D debe estar aprobado'));
    await expect(engine.crear(provider, { ...dto, id_bien: randomUUID() })).rejects.toThrow(
      'aprobado',
    );
  });
  test('retiene 150 de 200 y libera 150 al ser superado', async () => {
    const s = await subasta(),
      a = user(),
      b = user();
    await recargar(a, '200.00');
    await recargar(b);
    await puja(a, s, '150.00');
    expect(await saldos.obtener(a)).toMatchObject({
      monto_disponible: '50.00',
      monto_retenido: '150.00',
    });
    await puja(b, s, '160.00');
    expect(await saldos.obtener(a)).toMatchObject({
      monto_disponible: '200.00',
      monto_retenido: '0.00',
    });
    expect((await engine.ofertas(s.id_subasta)).map((o: any) => o.estado_oferta)).toEqual([
      'SUPERADA',
      'LIDER',
    ]);
  });
  test('saldo insuficiente, mínimo y puja propia no modifican dinero', async () => {
    const s = await subasta(),
      a = user();
    await recargar(a, '99.00');
    await expect(puja(a, s)).rejects.toThrow('Saldo');
    await expect(puja(a, s, '99.00')).rejects.toThrow('mínima');
    await expect(puja({ ...provider, roles: ['PROVEEDOR', 'COMPRADOR'] }, s)).rejects.toThrow(
      'propia',
    );
    expect((await saldos.obtener(a)).monto_retenido).toBe('0.00');
  });
  test('50 ofertas iguales conservan primera llegada y una sola retención', async () => {
    const s = await subasta(),
      a = user(),
      b = user();
    await recargar(a);
    await recargar(b);
    const results = await Promise.allSettled(
      Array.from({ length: 50 }, (_, i) => puja(i % 2 ? a : b, s)),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const offers = await engine.ofertas(s.id_subasta);
    expect(offers).toHaveLength(1);
    expect(offers[0].id_usuario).toBe(b.id_usuario);
    expect((await saldos.obtener(a)).monto_retenido).toBe('0.00');
    expect((await saldos.obtener(b)).monto_retenido).toBe('100.00');
  });
  test('misma cuenta no puede gastar dos veces entre subastas', async () => {
    const a = user();
    await recargar(a, '100.00');
    const one = await subasta(),
      two = await subasta();
    const result = await Promise.allSettled([puja(a, one), puja(a, two)]);
    expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await saldos.obtener(a)).toMatchObject({
      monto_disponible: '0.00',
      monto_retenido: '100.00',
    });
  });
  test('reintento de puja no duplica retención ni extiende otra vez', async () => {
    const s = await subasta(true, 30),
      a = user(),
      id = randomUUID();
    await recargar(a);
    const first = await puja(a, s, '100.00', id),
      second = await puja(a, s, '100.00', id);
    expect(second.oferta.id_oferta).toBe(first.oferta.id_oferta);
    expect(second.repetida).toBe(true);
    expect(+new Date(second.subasta.fecha_fin_programada)).toBe(
      +new Date(first.subasta.fecha_fin_programada),
    );
    expect((await saldos.obtener(a)).monto_retenido).toBe('100.00');
    await expect(puja(a, s, '101.00', id)).rejects.toThrow('ya utilizado');
  });
  test('anti-sniping suma 120 segundos y tarea antigua no cierra', async () => {
    const s = await subasta(true, 30),
      a = user();
    await recargar(a);
    const before = await engine.detalle(s.id_subasta),
      r = await puja(a, s);
    expect(+new Date(r.subasta.fecha_fin_programada) - +new Date(before.fecha_fin_programada)).toBe(
      120000,
    );
    await engine.avanzar(s.id_subasta);
    expect((await engine.detalle(s.id_subasta)).estado_subasta).toBe('ACTIVA');
  });
  test('rechaza antes del inicio o después del cierre aunque no se ejecutó worker', async () => {
    const s = await subasta(false),
      a = user();
    await recargar(a);
    await expect(puja(a, s)).rejects.toThrow('no está activa');
    await db.query(
      "UPDATE subasta SET fecha_inicio=clock_timestamp()-interval '5 minute',fecha_fin_programada=clock_timestamp()-interval '1 minute' WHERE id_subasta=$1",
      [s.id_subasta],
    );
    await expect(puja(a, s)).rejects.toThrow('venció');
  });
  test('cierre convierte retención en débito, PDF verificable e idempotencia', async () => {
    const s = await subasta(),
      a = user();
    await recargar(a);
    await puja(a, s);
    await vencer(s);
    const acta = await engine.avanzar(s.id_subasta);
    expect(acta?.resultado).toBe('ADJUDICADA');
    await engine.avanzar(s.id_subasta);
    expect(await saldos.obtener(a)).toMatchObject({
      monto_disponible: '400.00',
      monto_retenido: '0.00',
    });
    const downloaded = await actas.descargar(a, acta!.id_acta);
    expect(Buffer.from(downloaded.pdf).subarray(0, 4).toString()).toBe('%PDF');
    expect(createHash('sha256').update(downloaded.pdf).digest('hex')).toBe(
      downloaded.huella_sha256,
    );
    expect((await engine.ofertas(s.id_subasta))[0].estado_oferta).toBe('GANADORA');
    await expect(actas.descargar(user(), acta!.id_acta)).rejects.toThrow('ajena');
    expect((await actas.listar(a)).some((x: any) => x.id_acta === acta!.id_acta)).toBe(true);
    await expect(puja(a, s, '101.00')).rejects.toThrow('venció');
    const events = new EventosService({} as any, db, engine, { publicar: jest.fn() } as any);
    await (events as any).publicarPendientes();
    const emails = await db.query(
      `SELECT i.id_usuario FROM integracion_pendiente i
      JOIN evento_salida e USING(id_evento) WHERE i.destino='SMTP' AND e.tipo='subasta.cerrada'
      AND e.id_subasta=$1`,
      [s.id_subasta],
    );
    expect(emails.rows.map((row: any) => row.id_usuario).sort()).toEqual(
      [provider.id_usuario, a.id_usuario].sort(),
    );
  });
  test('sin ofertas: desierta con PDF y evento durable para catálogo', async () => {
    const s = await subasta();
    await vencer(s);
    const a = await engine.avanzar(s.id_subasta);
    expect(a).toMatchObject({ resultado: 'DESIERTA', id_usuario: null, monto_final: null });
    expect((await engine.detalle(s.id_subasta)).estado_subasta).toBe('DESIERTA');
    expect((await actas.descargar(provider, a!.id_acta)).pdf.length).toBeGreaterThan(100);
    const gateway = { publicar: jest.fn() };
    const events = new EventosService({} as any, db, engine, gateway as any);
    await (events as any).publicarPendientes();
    const pending = await db.query(
      "SELECT * FROM integracion_pendiente WHERE destino='ms-catalogo' AND datos->>'id_subasta'=$1",
      [s.id_subasta],
    );
    expect(pending.rows).toHaveLength(1);
    expect(gateway.publicar).toHaveBeenCalled();
    await (events as any).publicarPendientes();
    expect(
      (
        await db.query(
          "SELECT * FROM integracion_pendiente WHERE destino='ms-catalogo' AND datos->>'id_subasta'=$1",
          [s.id_subasta],
        )
      ).rows,
    ).toHaveLength(1);
  });
  test('auditoría, oferta y acta bloquean UPDATE DELETE y TRUNCATE', async () => {
    for (const table of ['auditoria_transaccion', 'oferta', 'acta_adjudicacion']) {
      for (const statement of [
        `DELETE FROM ${table}`,
        `UPDATE ${table} SET ${table === 'oferta' ? 'monto_ofrecido=1' : table === 'acta_adjudicacion' ? "resultado='DESIERTA'" : "detalle='cambiado'"}`,
      ])
        await expect(db.query(statement)).rejects.toThrow('inmutable');
    }
    await expect(db.query('TRUNCATE auditoria_transaccion')).rejects.toThrow('inmutable');
  });
  test('orden de ingreso no depende de demora en autenticación', async () => {
    const seen: number[] = [];
    const first = engine.ingresar(async () => {
      await new Promise((r) => setTimeout(r, 30));
      seen.push(1);
    });
    const second = engine.ingresar(async () => {
      seen.push(2);
    });
    await Promise.all([first, second]);
    expect(seen).toEqual([1, 2]);
  });
});
