import 'reflect-metadata';
import { jest } from '@jest/globals';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseService } from '../src/database/database.service';
import { SubastasService } from '../src/subastas/subastas.service';
import { SaldosService } from '../src/saldos/saldos.service';

jest.setTimeout(60000);
describe('Bloqueos en PostgreSQL real: requiere SUBASTAS_TEST_DATABASE_URL', () => {
  const schema = `test_subastas_${randomUUID().replaceAll('-', '')}`;
  let admin: Pool, db: DatabaseService, engine: SubastasService, saldos: SaldosService;
  let schemaCreated = false;
  beforeAll(async () => {
    const url = process.env.SUBASTAS_TEST_DATABASE_URL;
    if (!url) throw new Error('Defina SUBASTAS_TEST_DATABASE_URL apuntando a una base de pruebas');
    admin = new Pool({ connectionString: url });
    await admin.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    const scoped = new URL(url);
    scoped.searchParams.set('options', `-c search_path=${schema},public`);
    db = new DatabaseService({ getOrThrow: () => scoped.toString() } as any);
    await db.query(readFileSync('database/01_subastas.sql', 'utf8'));
    engine = new SubastasService(db, {} as any);
    saldos = new SaldosService(db);
  });
  afterAll(async () => {
    await db?.onModuleDestroy();
    if (admin) {
      try {
        if (schemaCreated) await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      } finally {
        await admin.end();
      }
    }
  });
  test('50 transacciones concurrentes sobre una cuenta no generan saldo negativo', async () => {
    const user = { id_usuario: randomUUID(), username: 'prueba', roles: ['COMPRADOR'] };
    await saldos.recargar(user, { monto: '100.00', id_solicitud: randomUUID() });
    const ids: string[] = [];
    for (let i = 0; i < 5; i++)
      ids.push(
        (
          await db.query(
            `INSERT INTO subasta(id_bien,id_proveedor,nombre_articulo,precio_base,incremento_minimo,fecha_inicio,fecha_fin_programada)
      VALUES($1,$2,'Prueba',80,1,clock_timestamp()-interval '1 minute',clock_timestamp()+interval '5 minute') RETURNING id_subasta`,
            [randomUUID(), randomUUID()],
          )
        ).rows[0].id_subasta,
      );
    const results = await Promise.allSettled(
      Array.from({ length: 50 }, (_, i) =>
        engine.pujar(user, ids[i % 5], { monto: '80.00', id_solicitud: randomUUID() }, Date.now()),
      ),
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await saldos.obtener(user)).toMatchObject({
      monto_disponible: '20.00',
      monto_retenido: '80.00',
    });
  });
  test('dos cierres simultáneos generan un acta y un débito', async () => {
    const user = { id_usuario: randomUUID(), username: 'ganador', roles: ['COMPRADOR'] };
    await saldos.recargar(user, { monto: '100.00', id_solicitud: randomUUID() });
    const s = (
      await db.query(
        `INSERT INTO subasta(id_bien,id_proveedor,nombre_articulo,precio_base,incremento_minimo,fecha_inicio,fecha_fin_programada)
      VALUES($1,$2,'Prueba cierre',80,1,clock_timestamp()-interval '5 minute',clock_timestamp()+interval '5 minute') RETURNING *`,
        [randomUUID(), randomUUID()],
      )
    ).rows[0];
    await engine.pujar(
      user,
      s.id_subasta,
      { monto: '80.00', id_solicitud: randomUUID() },
      Date.now(),
    );
    await db.query(
      "UPDATE subasta SET fecha_fin_programada=clock_timestamp()-interval '1 second' WHERE id_subasta=$1",
      [s.id_subasta],
    );
    await Promise.all([engine.avanzar(s.id_subasta), engine.avanzar(s.id_subasta)]);
    expect(
      (await db.query('SELECT * FROM acta_adjudicacion WHERE id_subasta=$1', [s.id_subasta])).rows,
    ).toHaveLength(1);
    expect(await saldos.obtener(user)).toMatchObject({
      monto_disponible: '20.00',
      monto_retenido: '0.00',
    });
  });
});
