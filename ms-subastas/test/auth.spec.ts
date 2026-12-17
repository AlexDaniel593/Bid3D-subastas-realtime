import 'reflect-metadata';
import { jest } from '@jest/globals';
import { AuthService, requireRole } from '../src/auth/auth.service';
import { CatalogoService } from '../src/subastas/catalogo.service';
import { randomUUID } from 'node:crypto';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CrearSubastaDto, PujaWsDto } from '../src/subastas/dto';
import { SubastasGateway } from '../src/eventos/subastas.gateway';

describe('Contratos de autenticación, catálogo y eventos', () => {
  const config = { getOrThrow: () => 'http://servicio:3000' };
  const original = global.fetch;
  afterEach(() => {
    global.fetch = original;
  });
  test('sin Bearer retorna 401 sin llamar usuarios', async () => {
    const auth = new AuthService(config as any);
    await expect(auth.autenticar()).rejects.toMatchObject({ status: 401 });
  });
  test('consulta perfil vigente y no confía en roles enviados por cliente', async () => {
    const perfil = { id_usuario: randomUUID(), username: 'ana', roles: ['COMPRADOR'] };
    global.fetch = jest.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(perfil)));
    expect(await new AuthService(config as any).autenticar('Bearer token')).toEqual(perfil);
    expect(global.fetch).toHaveBeenCalledWith(
      'http://servicio:3000/auth/perfil',
      expect.objectContaining({ headers: { Authorization: 'Bearer token' } }),
    );
    expect(() => requireRole(perfil, 'ADMINISTRADOR')).toThrow('Permiso');
  });
  test.each([401, 403, 500])('error upstream %s se traduce correctamente', async (status) => {
    global.fetch = jest.fn<typeof fetch>().mockResolvedValue(new Response('', { status }));
    await expect(new AuthService(config as any).autenticar('Bearer x')).rejects.toMatchObject({
      status: status === 500 ? 503 : 401,
    });
  });
  test('caída de usuarios no autoriza operaciones', async () => {
    global.fetch = jest.fn<typeof fetch>().mockRejectedValue(new Error('network'));
    await expect(new AuthService(config as any).autenticar('Bearer x')).rejects.toMatchObject({
      status: 503,
    });
  });
  test('perfil sin roles o identidad válida se rechaza', async () => {
    global.fetch = jest
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id_usuario: 'otro', roles: [] })));
    await expect(new AuthService(config as any).autenticar('Bearer x')).rejects.toMatchObject({
      status: 401,
    });
  });
  test('catálogo rechaza modelo no aprobado y valida contrato', async () => {
    const id = randomUUID();
    global.fetch = jest.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          id_bien: id,
          id_usuario: randomUUID(),
          nombre_articulo: 'Cámara',
          estado_aprobacion: 'PENDIENTE_VALIDACION',
        }),
      ),
    );
    await expect(new CatalogoService(config as any).aprobado(id)).rejects.toMatchObject({
      status: 400,
    });
  });
  test('DTO bloquea identidad y timestamp falsificados', () => {
    const dto = plainToInstance(PujaWsDto, {
      id_subasta: randomUUID(),
      monto: '100.00',
      id_solicitud: randomUUID(),
      id_usuario: randomUUID(),
      server_timestamp_ms: 1,
    });
    expect(validateSync(dto, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(2);
  });
  test('fechas requieren zona horaria', () => {
    const dto = plainToInstance(CrearSubastaDto, {
      id_bien: randomUUID(),
      precio_base: '10',
      incremento_minimo: '1',
      fecha_inicio: '2027-01-01T10:00:00',
      fecha_fin_programada: '2027-01-01T11:00:00',
    });
    expect(validateSync(dto)).toHaveLength(2);
  });
  test('WebSocket devuelve errores útiles y rechaza payload fraudulento', async () => {
    const auth = {
      autenticar: jest
        .fn<() => Promise<any>>()
        .mockResolvedValue({ id_usuario: randomUUID(), roles: ['COMPRADOR'] }),
    };
    const engine = { ingresar: (fn: any) => fn(Date.now()), pujar: jest.fn() };
    const gateway = new SubastasGateway(auth as any, engine as any);
    const result = await gateway.pujar({ handshake: { auth: { token: 'x' } } } as any, {
      id_subasta: randomUUID(),
      monto: '10',
      id_solicitud: randomUUID(),
      roles: ['ADMINISTRADOR'],
    });
    expect(result).toMatchObject({ ok: false, statusCode: 400 });
    expect(engine.pujar).not.toHaveBeenCalled();
  });
});
