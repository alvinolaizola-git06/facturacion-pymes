-- Migración 002 · Esquema completo de Facturación para pymes (Proyecto n.º 37).
-- Historias H10.1 y H10.2: 8 tablas con claves primarias, claves foráneas,
-- restricciones NOT NULL, UNIQUE y CHECK, más relación muchos a muchos (invoices ↔ tags).

CREATE TABLE company_settings (
  id                  integer       PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  legal_name          text          NOT NULL CHECK (char_length(btrim(legal_name)) BETWEEN 2 AND 160),
  rif                 text          NOT NULL UNIQUE CHECK (rif ~ '^[JVEGP]-[0-9]{5,9}-[0-9]$'),
  fiscal_address      text          NOT NULL DEFAULT '',
  phone               text          NOT NULL DEFAULT '',
  email               text          NOT NULL DEFAULT '',
  invoice_prefix      text          NOT NULL DEFAULT 'FAC-',
  invoice_pad         integer       NOT NULL DEFAULT 6 CHECK (invoice_pad BETWEEN 4 AND 12),
  next_invoice_number integer       NOT NULL DEFAULT 1 CHECK (next_invoice_number >= 1),
  control_prefix      text          NOT NULL DEFAULT '00-',
  next_control_number integer       NOT NULL DEFAULT 1 CHECK (next_control_number >= 1),
  iva_default_rate    numeric(5,2)  NOT NULL DEFAULT 16.00 CHECK (iva_default_rate IN (0, 8, 16)),
  igtf_rate           numeric(5,2)  NOT NULL DEFAULT 3.00 CHECK (igtf_rate >= 0 AND igtf_rate <= 20),
  default_currency    text          NOT NULL DEFAULT 'USD' CHECK (default_currency IN ('USD', 'VES')),
  exchange_rate       numeric(12,4) NOT NULL DEFAULT 64.5000 CHECK (exchange_rate >= 0),
  payment_terms       text          NOT NULL DEFAULT 'Pago a 15 días continuos',
  updated_at          timestamptz   NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id            integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         text        NOT NULL UNIQUE CHECK (position('@' in email) > 1),
  password_hash text        NOT NULL CHECK (char_length(password_hash) >= 8),
  full_name     text        NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 120),
  role          text        NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'contador')),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE clients (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text        NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  rif        text        NOT NULL UNIQUE CHECK (rif ~ '^[JVEGP]-[0-9]{5,9}-[0-9]$'),
  address    text        NOT NULL DEFAULT '',
  email      text        NOT NULL DEFAULT '',
  phone      text        NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id               integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku              text         NOT NULL UNIQUE CHECK (char_length(btrim(sku)) BETWEEN 2 AND 40),
  description      text         NOT NULL CHECK (char_length(btrim(description)) BETWEEN 2 AND 200),
  unit_price_cents bigint       NOT NULL CHECK (unit_price_cents >= 0),
  iva_rate         numeric(5,2) NOT NULL DEFAULT 16.00 CHECK (iva_rate IN (0, 8, 16)),
  active           boolean      NOT NULL DEFAULT true,
  created_at       timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE invoices (
  id                  integer       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  invoice_number      text          UNIQUE CHECK (invoice_number IS NULL OR char_length(btrim(invoice_number)) >= 4),
  control_number      text          UNIQUE CHECK (control_number IS NULL OR char_length(btrim(control_number)) >= 4),
  status              text          NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador', 'emitida', 'pagada', 'anulada')),
  client_id           integer       NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  created_by          integer       REFERENCES users(id) ON DELETE SET NULL,
  client_name_snap    text          NOT NULL CHECK (char_length(btrim(client_name_snap)) >= 2),
  client_rif_snap     text          NOT NULL CHECK (char_length(btrim(client_rif_snap)) >= 4),
  client_address_snap text          NOT NULL DEFAULT '',
  issue_date          date          NOT NULL DEFAULT CURRENT_DATE,
  due_date            date          NOT NULL DEFAULT (CURRENT_DATE + 15),
  paid_date           date,
  currency            text          NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'VES')),
  exchange_rate       numeric(12,4) NOT NULL DEFAULT 64.5000 CHECK (exchange_rate >= 0),
  discount_pct        numeric(5,2)  NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 100),
  igtf_enabled        boolean       NOT NULL DEFAULT false,
  igtf_rate           numeric(5,2)  NOT NULL DEFAULT 3.00 CHECK (igtf_rate >= 0 AND igtf_rate <= 20),
  subtotal_cents      bigint        NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  taxable_cents       bigint        NOT NULL DEFAULT 0 CHECK (taxable_cents >= 0),
  exempt_cents        bigint        NOT NULL DEFAULT 0 CHECK (exempt_cents >= 0),
  iva_cents           bigint        NOT NULL DEFAULT 0 CHECK (iva_cents >= 0),
  igtf_cents          bigint        NOT NULL DEFAULT 0 CHECK (igtf_cents >= 0),
  total_cents         bigint        NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  notes               text          NOT NULL DEFAULT '',
  created_at          timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT invoices_dates_check CHECK (due_date >= issue_date)
);

CREATE TABLE invoice_lines (
  id               integer       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  invoice_id       integer       NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id       integer       REFERENCES products(id) ON DELETE SET NULL,
  position         integer       NOT NULL DEFAULT 1 CHECK (position >= 1),
  description      text          NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 240),
  quantity         numeric(12,2) NOT NULL CHECK (quantity > 0),
  unit_price_cents bigint        NOT NULL CHECK (unit_price_cents >= 0),
  iva_rate         numeric(5,2)  NOT NULL DEFAULT 16.00 CHECK (iva_rate IN (0, 8, 16)),
  line_total_cents bigint        NOT NULL CHECK (line_total_cents >= 0)
);

CREATE TABLE tags (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text    NOT NULL UNIQUE CHECK (char_length(btrim(name)) BETWEEN 2 AND 40),
  color text    NOT NULL DEFAULT '#0f5132' CHECK (color ~ '^#[0-9a-fA-F]{6}$')
);

CREATE TABLE invoice_tags (
  invoice_id integer NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  tag_id     integer NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (invoice_id, tag_id)
);

CREATE INDEX idx_invoices_issue_date ON invoices (issue_date DESC, id DESC);
CREATE INDEX idx_invoices_status_due ON invoices (status, due_date);
CREATE INDEX idx_invoice_lines_invoice ON invoice_lines (invoice_id);

-- Datos base mínimos del emisor, clientes iniciales y etiquetas para operar desde el primer arranque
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
  'FAC-', 6, 1,
  '00-', 1, 16.00, 3.00,
  'USD', 64.5000, 'Pago a 15 días continuos'
);

INSERT INTO clients (name, rif, address, email, phone) VALUES
  ('Inversiones Monte Sacro, C.A.', 'J-30981245-1', 'Urb. Las Mercedes, Calle París, Caracas', 'compras@montesacro.ve', '+58 414-321-9901'),
  ('Clínica Integral San Bernardino, C.A.', 'J-00245189-8', 'Av. Panteón, San Bernardino, Caracas', 'facturacion@clinicasb.ve', '+58 212-551-2080'),
  ('Bodegón y Delicateses Chacao, C.A.', 'J-50112940-6', 'Calle Uslar con Av. Mohedano, Chacao', 'admin@bodegonchacao.ve', '+58 412-908-1144'),
  ('Distribuidora Andina de Alimentos, C.A.', 'J-40556120-2', 'Zona Industrial La Quizanda, Valencia', 'cuentas@andina.ve', '+58 241-832-7700');

INSERT INTO products (sku, description, unit_price_cents, iva_rate) VALUES
  ('SRV-001', 'Consultoría contable y parametrización mensual', 24000, 16.00),
  ('SRV-002', 'Soporte técnico prioritario en sitio', 9500, 8.00),
  ('LIC-001', 'Licencia trimestral punto de facturación pyme', 19000, 16.00),
  ('DOC-001', 'Guía digital normativa tributaria (exento)', 4500, 0.00);

INSERT INTO tags (name, color) VALUES
  ('Mayorista', '#0f5132'),
  ('Servicios', '#1d4ed8'),
  ('Divisas', '#7c3aed'),
  ('Urgente', '#b45309');
