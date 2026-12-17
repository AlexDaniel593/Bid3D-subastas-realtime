import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ConfigModule } from '@nestjs/config';
import { Pool } from 'pg';

async function migrate() {
  await ConfigModule.forRoot({ envFilePath: '.env' });
  if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(703012)');
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migration (version text PRIMARY KEY, fecha timestamptz DEFAULT now())',
    );
    const found = await client.query('SELECT 1 FROM schema_migration WHERE version=$1', [
      '01_subastas',
    ]);
    if (!found.rowCount) {
      await client.query(readFileSync(resolve('database/01_subastas.sql'), 'utf8'));
      await client.query('INSERT INTO schema_migration(version) VALUES($1)', ['01_subastas']);
    }
    await client.query('COMMIT');
    console.log('Esquema de ms-subastas actualizado');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}
migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
