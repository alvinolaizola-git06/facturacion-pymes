// Datos de prueba reproducibles (historia H10.3).  Ejecuta:  npm run seed
//
// Genera 10.000 facturas con sus líneas y etiquetas usando generate_series en PostgreSQL
// dentro de una única transacción (BEGIN … COMMIT). Si se ejecuta varias veces, limpia
// los datos previos y deja exactamente los mismos 10.000 registros de prueba.
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export type Queryable = {
  query: (text: string, values?: unknown[]) => Promise<{ rows: unknown[]; rowCount: number | null }>;
};

export async function seedDatabase(client: Queryable, totalInvoices = 10_000): Promise<number> {
  await client.query('BEGIN');
  try {
    await client.query(
      'TRUNCATE invoice_tags, invoice_lines, invoices, products, clients, tags, users RESTART IDENTITY CASCADE',
    );

    await client.query(`
      INSERT INTO company_settings (
        id, legal_name, rif, fiscal_address, phone, email,
        invoice_prefix, invoice_pad, next_invoice_number,
        control_prefix, next_control_number, iva_default_rate, igtf_rate,
        default_currency, exchange_rate, payment_terms
      ) VALUES (
        1,
        'Comercializadora Ávila Norte, C.A.',
        'J-41290874-3',
        'Av. Francisco de Miranda, Torre Parque Cristal, Caracas',
        '+58 212-285-4410',
        'administracion@avilanorte.ve',
        'FAC-', 6, $1::int + 1,
        '00-', $1::int + 1, 16.00, 3.00,
        'USD', 64.5000, 'Pago a 15 días continuos'
      )
      ON CONFLICT (id) DO UPDATE SET
        next_invoice_number = EXCLUDED.next_invoice_number,
        next_control_number = EXCLUDED.next_control_number,
        updated_at = now()
    `, [totalInvoices]);

    await client.query(`
      INSERT INTO users (email, password_hash, full_name, role) VALUES
        ('admin@avilanorte.ve', 'scrypt$demo$hash_admin_seguro_2026', 'Alvin Olaizola', 'admin'),
        ('contabilidad@avilanorte.ve', 'scrypt$demo$hash_contador_seguro_2026', 'María Fernanda Rojas', 'contador')
    `);

    await client.query(`
      INSERT INTO clients (name, rif, address, email, phone)
      SELECT
        'Cliente Pyme ' || n || ', C.A.',
        'J-' || lpad((30000000 + n)::text, 8, '0') || '-' || (n % 10)::text,
        'Zona Comercial Sector ' || ((n % 12) + 1) || ', Caracas',
        'compras' || n || '@pyme.ve',
        '+58 414-' || lpad((1000000 + n)::text, 7, '0')
      FROM generate_series(1, 50) AS n
    `);

    await client.query(`
      INSERT INTO products (sku, description, unit_price_cents, iva_rate)
      SELECT
        'PRD-' || lpad(n::text, 3, '0'),
        'Servicio o suministro empresarial ' || n,
        (1500 + (n * 750))::bigint,
        (CASE WHEN n % 5 = 0 THEN 0 WHEN n % 3 = 0 THEN 8 ELSE 16 END)::numeric(5,2)
      FROM generate_series(1, 20) AS n
    `);

    await client.query(`
      INSERT INTO tags (name, color) VALUES
        ('Mayorista', '#0f5132'),
        ('Servicios', '#1d4ed8'),
        ('Divisas', '#7c3aed'),
        ('Urgente', '#b45309'),
        ('Recurrente', '#0369a1'),
        ('Exportacion', '#4338ca')
    `);

    await client.query(
      `INSERT INTO invoices (
         invoice_number, control_number, status, client_id, created_by,
         client_name_snap, client_rif_snap, client_address_snap,
         issue_date, due_date, paid_date, currency, exchange_rate,
         discount_pct, igtf_enabled, igtf_rate,
         subtotal_cents, taxable_cents, exempt_cents, iva_cents, igtf_cents, total_cents,
         notes, created_at
       )
       SELECT
         'FAC-' || lpad(n::text, 6, '0'),
         '00-' || lpad(n::text, 6, '0'),
         CASE
           WHEN n % 15 = 0 THEN 'anulada'
           WHEN n % 3 = 0 THEN 'pagada'
           ELSE 'emitida'
         END,
         ((n - 1) % 50) + 1,
         1,
         'Cliente Pyme ' || (((n - 1) % 50) + 1) || ', C.A.',
         'J-' || lpad((30000000 + ((n - 1) % 50) + 1)::text, 8, '0') || '-' || ((((n - 1) % 50) + 1) % 10)::text,
         'Caracas, Venezuela',
         DATE '2026-01-01' + ((n % 330))::int,
         DATE '2026-01-01' + ((n % 330) + 15)::int,
         CASE WHEN n % 3 = 0 THEN DATE '2026-01-01' + ((n % 330) + 5)::int ELSE NULL END,
         CASE WHEN n % 4 = 0 THEN 'VES' ELSE 'USD' END,
         64.5000,
         0,
         (n % 4 <> 0),
         3.00,
         (10000 + (n % 25) * 1000)::bigint,
         (10000 + (n % 25) * 1000)::bigint,
         0,
         ((10000 + (n % 25) * 1000) * 16 / 100)::bigint,
         CASE
           WHEN n % 4 <> 0 THEN (((10000 + (n % 25) * 1000) * 116 / 100) * 3 / 100)::bigint
           ELSE 0
         END,
         CASE
           WHEN n % 4 <> 0 THEN (
             (10000 + (n % 25) * 1000) +
             ((10000 + (n % 25) * 1000) * 16 / 100) +
             (((10000 + (n % 25) * 1000) * 116 / 100) * 3 / 100)
           )::bigint
           ELSE (
             (10000 + (n % 25) * 1000) +
             ((10000 + (n % 25) * 1000) * 16 / 100)
           )::bigint
         END,
         'Factura generada por semilla reproducible #' || n,
         timestamptz '2026-01-01 08:00:00+00' + (n || ' minutes')::interval
       FROM generate_series(1, $1::int) AS n`,
      [totalInvoices],
    );

    await client.query(
      `INSERT INTO invoice_lines (
         invoice_id, product_id, position, description, quantity, unit_price_cents, iva_rate, line_total_cents
       )
       SELECT
         n,
         ((n - 1) % 20) + 1,
         1,
         'Concepto facturado lote #' || n,
         1,
         (10000 + (n % 25) * 1000)::bigint,
         16.00,
         (10000 + (n % 25) * 1000)::bigint
       FROM generate_series(1, $1::int) AS n`,
      [totalInvoices],
    );

    await client.query(
      `INSERT INTO invoice_tags (invoice_id, tag_id)
       SELECT n, ((n - 1) % 6) + 1
       FROM generate_series(1, $1::int) AS n`,
      [totalInvoices],
    );

    await client.query('COMMIT');
    return totalInvoices;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.loadEnvFile('.env');
  } catch {
    // En CI las variables llegan desde el entorno.
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('Falta DATABASE_URL. Copia .env.example a .env.');
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const count = await seedDatabase(client, 10_000);
    console.log(`Listo: ${count.toLocaleString('es-VE')} facturas de prueba insertadas con sus líneas y etiquetas.`);
  } catch (error) {
    console.error('No se pudieron cargar los datos:', (error as Error).message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
