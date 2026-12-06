// Prueba de integración del generador reproducible de 10.000 registros (historia H10.3).
import { afterAll, describe, expect, it } from 'vitest';
import { migrate } from '../../db/migrate.ts';
import { seedDatabase } from '../../db/seed.ts';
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

describe('Semillas reproducibles de 10.000 registros (H10.3)', () => {
  it('inserta 10.000 facturas y es reproducible al ejecutarse dos veces seguidas', async () => {
    const client = await pool.connect();
    try {
      await seedDatabase(client, 10_000);
      const firstRun = await client.query<{ total: number }>('SELECT COUNT(*)::int AS total FROM invoices');
      expect(firstRun.rows[0]?.total).toBe(10_000);

      // Segunda ejecución: debe limpiar y dejar exactamente los mismos 10.000 registros
      await seedDatabase(client, 10_000);
      const secondRun = await client.query<{ total: number; first_num: string }>(
        `SELECT COUNT(*)::int AS total, MIN(invoice_number) AS first_num FROM invoices`,
      );
      expect(secondRun.rows[0]?.total).toBe(10_000);
      expect(secondRun.rows[0]?.first_num).toBe('FAC-000001');
    } finally {
      client.release();
    }
  });
});
