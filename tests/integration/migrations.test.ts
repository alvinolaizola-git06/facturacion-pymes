// Prueba de integración de migraciones SQL versionadas y restricciones (historia H10.2).
import { afterAll, describe, expect, it } from 'vitest';
import { migrate } from '../../db/migrate.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En CI las variables llegan desde el workflow.
}

const url = process.env.TEST_DATABASE_URL!;
const pool = createPool(url);

afterAll(async () => {
  await migrate(url, { reset: true });
  await pool.end();
});

describe('Migraciones SQL y restricciones del esquema (H10.2)', () => {
  it('reinicia la base desde cero y crea las 8 tablas del dominio', async () => {
    const applied = await migrate(url, { reset: true });
    expect(applied.some((name) => name.startsWith('002_'))).toBe(true);

    const { rows } = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       ORDER BY table_name ASC`,
    );
    const names = rows.map((r) => r.table_name);
    for (const expected of [
      'clients',
      'company_settings',
      'invoice_lines',
      'invoice_tags',
      'invoices',
      'products',
      'tags',
      'users',
    ]) {
      expect(names).toContain(expected);
    }
  });

  it('hace cumplir restricciones UNIQUE, CHECK y FOREIGN KEY en PostgreSQL', async () => {
    // Violación CHECK de estado inválido
    await expect(
      pool.query(
        `INSERT INTO invoices (status, client_id, client_name_snap, client_rif_snap)
         VALUES ('invalido', 1, 'Cliente', 'J-30981245-1')`,
      ),
    ).rejects.toThrow();

    // Violación FOREIGN KEY de cliente inexistente
    await expect(
      pool.query(
        `INSERT INTO invoices (status, client_id, client_name_snap, client_rif_snap)
         VALUES ('borrador', 999999, 'Cliente', 'J-30981245-1')`,
      ),
    ).rejects.toThrow();

    // Violación UNIQUE de RIF duplicado
    await expect(
      pool.query(
        `INSERT INTO clients (name, rif) VALUES ('Duplicado', 'J-30981245-1')`,
      ),
    ).rejects.toThrow();
  });
});
