// Prueba de integración de la API REST principal /api/invoices contra PostgreSQL real (historia H5.1).
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { migrate } from '../../db/migrate.ts';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En CI no hay .env.
}

const url = process.env.TEST_DATABASE_URL!;
const pool = createPool(url);
const app = createApp({ pool });

beforeEach(async () => {
  await pool.query('TRUNCATE invoice_tags, invoice_lines, invoices, clients, tags RESTART IDENTITY CASCADE');
  await pool.query(`
    UPDATE company_settings
    SET next_invoice_number = 1, next_control_number = 1
    WHERE id = 1
  `);
  await pool.query(`
    INSERT INTO clients (name, rif, address, email, phone) VALUES
      ('Inversiones Monte Sacro, C.A.', 'J-30981245-1', 'Las Mercedes, Caracas', 'compras@montesacro.ve', '+58 414-321-9901'),
      ('Clínica San Bernardino, C.A.', 'J-00245189-8', 'San Bernardino, Caracas', 'admin@clinicasb.ve', '+58 212-551-2080')
  `);
  await pool.query(`
    INSERT INTO tags (name, color) VALUES
      ('Mayorista', '#0f5132'),
      ('Divisas', '#7c3aed')
  `);
});

afterAll(async () => {
  await migrate(url, { reset: true });
  await pool.end();
});

describe('API REST /api/invoices (H5.1)', () => {
  it('GET /api/health responde ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST /api/invoices crea y emite una factura con correlativo, IVA, IGTF y etiquetas M:N', async () => {
    const created = await request(app)
      .post('/api/invoices')
      .send({
        clientId: 1,
        status: 'emitida',
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        currency: 'USD',
        exchangeRate: 64.5,
        discountPct: 0,
        igtfEnabled: true,
        notes: 'Pago a 15 días',
        tagIds: [1, 2],
        lines: [
          { description: 'Auditoría contable', quantity: 1, unitPriceCents: 10000, ivaRate: 16 },
          { description: 'Guía tributaria exenta', quantity: 1, unitPriceCents: 5000, ivaRate: 0 },
        ],
      });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      invoiceNumber: 'FAC-000001',
      controlNumber: '00-000001',
      status: 'emitida',
      clientName: 'Inversiones Monte Sacro, C.A.',
      subtotalCents: 15000,
      taxableCents: 10000,
      exemptCents: 5000,
      ivaCents: 1600,
      igtfCents: 498,
      totalCents: 17098,
    });
    expect(created.body.lines).toHaveLength(2);
    expect(created.body.tags).toHaveLength(2);

    const list = await request(app).get('/api/invoices');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it('GET /api/invoices/:id obtiene el detalle o devuelve 404 si no existe', async () => {
    const missing = await request(app).get('/api/invoices/999');
    expect(missing.status).toBe(404);

    const created = await request(app)
      .post('/api/invoices')
      .send({
        clientId: 1,
        status: 'borrador',
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        lines: [{ description: 'Borrador inicial', quantity: 2, unitPriceCents: 3000, ivaRate: 8 }],
      });

    const detail = await request(app).get(`/api/invoices/${created.body.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.invoiceNumber).toBeNull();
    expect(detail.body.ivaCents).toBe(480);
  });

  it('PUT /api/invoices/:id emite un borrador y luego permite marcarlo como pagado', async () => {
    const draft = await request(app)
      .post('/api/invoices')
      .send({
        clientId: 1,
        status: 'borrador',
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        lines: [{ description: 'Servicio mensual', quantity: 1, unitPriceCents: 20000, ivaRate: 16 }],
      });

    const emitted = await request(app)
      .put(`/api/invoices/${draft.body.id}`)
      .send({
        clientId: 1,
        status: 'pagada',
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        currency: 'USD',
        exchangeRate: 64.5,
        discountPct: 0,
        igtfEnabled: false,
        notes: 'Cobrada por transferencia',
        tagIds: [1],
        lines: [{ description: 'Servicio mensual actualizado', quantity: 1, unitPriceCents: 20000, ivaRate: 16 }],
      });

    expect(emitted.status).toBe(200);
    expect(emitted.body.invoiceNumber).toBe('FAC-000001');
    expect(emitted.body.status).toBe('pagada');
    expect(emitted.body.paidDate).toBe('2026-12-06');
  });

  it('DELETE /api/invoices/:id elimina la factura y sus líneas en cascada', async () => {
    const created = await request(app)
      .post('/api/invoices')
      .send({
        clientId: 1,
        status: 'borrador',
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        lines: [{ description: 'Temporal', quantity: 1, unitPriceCents: 1000, ivaRate: 16 }],
      });

    const del = await request(app).delete(`/api/invoices/${created.body.id}`);
    expect(del.status).toBe(204);

    const after = await request(app).get(`/api/invoices/${created.body.id}`);
    expect(after.status).toBe(404);
  });

  it('rechaza datos inválidos con 400 y neutraliza intentos de inyección SQL usando consultas parametrizadas', async () => {
    const bad = await request(app)
      .post('/api/invoices')
      .send({ clientId: 1, lines: [] });
    expect(bad.status).toBe(400);

    const sqli = "Concepto'); DROP TABLE invoices; --";
    const safe = await request(app)
      .post('/api/invoices')
      .send({
        clientId: 1,
        status: 'emitida',
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        lines: [{ description: sqli, quantity: 1, unitPriceCents: 5000, ivaRate: 16 }],
      });
    expect(safe.status).toBe(201);
    expect(safe.body.lines[0].description).toBe(sqli);
  });
});
