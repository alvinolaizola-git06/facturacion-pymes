// Repositorio SQL parametrizado de la entidad principal "invoices" (historia H5.1).
// Todas las consultas usan marcadores posicionales ($1, $2…) sin concatenar entradas del usuario,
// y las operaciones de escritura sobre cabecera, renglones, etiquetas y correlativo se ejecutan
// dentro de una transacción explícita (BEGIN … COMMIT / ROLLBACK).
import type { Pool } from '../shared/db.ts';
import {
  calculateInvoiceTotals,
  type Invoice,
  type InvoiceInput,
  type InvoiceLine,
  type InvoiceStatus,
  type InvoiceTag,
} from './invoice.model.ts';

type InvoiceRow = {
  id: number;
  invoice_number: string | null;
  control_number: string | null;
  status: InvoiceStatus;
  client_id: number;
  client_name_snap: string;
  client_rif_snap: string;
  client_address_snap: string;
  issue_date: string;
  due_date: string;
  paid_date: string | null;
  currency: 'USD' | 'VES';
  exchange_rate: string | number;
  discount_pct: string | number;
  igtf_enabled: boolean;
  igtf_rate: string | number;
  subtotal_cents: string | number;
  taxable_cents: string | number;
  exempt_cents: string | number;
  iva_cents: string | number;
  igtf_cents: string | number;
  total_cents: string | number;
  notes: string;
  created_at: Date | string;
};

type LineRow = {
  id: number;
  invoice_id: number;
  product_id: number | null;
  position: number;
  description: string;
  quantity: string | number;
  unit_price_cents: string | number;
  iva_rate: string | number;
  line_total_cents: string | number;
};

type TagRow = {
  invoice_id: number;
  id: number;
  name: string;
  color: string;
};

const INVOICE_SELECT = `
  id,
  invoice_number,
  control_number,
  status,
  client_id,
  client_name_snap,
  client_rif_snap,
  client_address_snap,
  to_char(issue_date, 'YYYY-MM-DD') AS issue_date,
  to_char(due_date, 'YYYY-MM-DD') AS due_date,
  CASE WHEN paid_date IS NOT NULL THEN to_char(paid_date, 'YYYY-MM-DD') ELSE NULL END AS paid_date,
  currency,
  exchange_rate,
  discount_pct,
  igtf_enabled,
  igtf_rate,
  subtotal_cents,
  taxable_cents,
  exempt_cents,
  iva_cents,
  igtf_cents,
  total_cents,
  notes,
  created_at
`;

function toIsoTimestamp(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toInvoiceLine(row: LineRow): InvoiceLine {
  const rateNum = Number(row.iva_rate);
  const ivaRate: 0 | 8 | 16 = rateNum === 0 ? 0 : rateNum === 8 ? 8 : 16;
  return {
    id: row.id,
    productId: row.product_id,
    position: row.position,
    description: row.description,
    quantity: Number(row.quantity),
    unitPriceCents: Number(row.unit_price_cents),
    ivaRate,
    lineTotalCents: Number(row.line_total_cents),
  };
}

function toInvoice(row: InvoiceRow, lines: InvoiceLine[], tags: InvoiceTag[]): Invoice {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    controlNumber: row.control_number,
    status: row.status,
    clientId: row.client_id,
    clientName: row.client_name_snap,
    clientRif: row.client_rif_snap,
    clientAddress: row.client_address_snap,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    paidDate: row.paid_date,
    currency: row.currency,
    exchangeRate: Number(row.exchange_rate),
    discountPct: Number(row.discount_pct),
    igtfEnabled: row.igtf_enabled,
    igtfRate: Number(row.igtf_rate),
    subtotalCents: Number(row.subtotal_cents),
    taxableCents: Number(row.taxable_cents),
    exemptCents: Number(row.exempt_cents),
    ivaCents: Number(row.iva_cents),
    igtfCents: Number(row.igtf_cents),
    totalCents: Number(row.total_cents),
    notes: row.notes,
    lines,
    tags,
    createdAt: toIsoTimestamp(row.created_at),
  };
}

export class ClientNotFoundError extends Error {
  constructor(clientId: number) {
    super(`El cliente con id ${clientId} no existe`);
  }
}

export function createInvoiceRepository(pool: Pool) {
  async function attachDetails(rows: InvoiceRow[]): Promise<Invoice[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id);

    const linesRes = await pool.query<LineRow>(
      `SELECT id, invoice_id, product_id, position, description, quantity, unit_price_cents, iva_rate, line_total_cents
       FROM invoice_lines
       WHERE invoice_id = ANY($1::int[])
       ORDER BY position ASC, id ASC`,
      [ids],
    );

    const tagsRes = await pool.query<TagRow>(
      `SELECT it.invoice_id, t.id, t.name, t.color
       FROM invoice_tags it
       JOIN tags t ON t.id = it.tag_id
       WHERE it.invoice_id = ANY($1::int[])
       ORDER BY t.id ASC`,
      [ids],
    );

    const linesByInv = new Map<number, InvoiceLine[]>();
    for (const lr of linesRes.rows) {
      const list = linesByInv.get(lr.invoice_id) ?? [];
      list.push(toInvoiceLine(lr));
      linesByInv.set(lr.invoice_id, list);
    }

    const tagsByInv = new Map<number, InvoiceTag[]>();
    for (const tr of tagsRes.rows) {
      const list = tagsByInv.get(tr.invoice_id) ?? [];
      list.push({ id: tr.id, name: tr.name, color: tr.color });
      tagsByInv.set(tr.invoice_id, list);
    }

    return rows.map((row) => toInvoice(row, linesByInv.get(row.id) ?? [], tagsByInv.get(row.id) ?? []));
  }

  return {
    async list(limit = 100): Promise<Invoice[]> {
      const safeLimit = Math.min(500, Math.max(1, limit));
      const { rows } = await pool.query<InvoiceRow>(
        `SELECT ${INVOICE_SELECT}
         FROM invoices
         ORDER BY issue_date DESC, id DESC
         LIMIT $1`,
        [safeLimit],
      );
      return attachDetails(rows);
    },

    async findById(id: number): Promise<Invoice | null> {
      const { rows } = await pool.query<InvoiceRow>(
        `SELECT ${INVOICE_SELECT} FROM invoices WHERE id = $1`,
        [id],
      );
      if (!rows[0]) return null;
      const hydrated = await attachDetails([rows[0]]);
      return hydrated[0] ?? null;
    },

    async create(input: InvoiceInput): Promise<Invoice> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const clientRes = await client.query<{ name: string; rif: string; address: string }>(
          'SELECT name, rif, address FROM clients WHERE id = $1',
          [input.clientId],
        );
        const customer = clientRes.rows[0];
        if (!customer) {
          throw new ClientNotFoundError(input.clientId);
        }

        const settingsRes = await client.query<{
          invoice_prefix: string;
          invoice_pad: number;
          next_invoice_number: number;
          control_prefix: string;
          next_control_number: number;
          igtf_rate: string | number;
        }>(
          `SELECT invoice_prefix, invoice_pad, next_invoice_number, control_prefix, next_control_number, igtf_rate
           FROM company_settings
           WHERE id = 1
           FOR UPDATE`,
        );

        const cfg = settingsRes.rows[0] ?? {
          invoice_prefix: 'FAC-',
          invoice_pad: 6,
          next_invoice_number: 1,
          control_prefix: '00-',
          next_control_number: 1,
          igtf_rate: 3,
        };

        const igtfRate = Number(cfg.igtf_rate);
        const totals = calculateInvoiceTotals(input.lines, input.discountPct, input.igtfEnabled, igtfRate);

        let invoiceNumber: string | null = null;
        let controlNumber: string | null = null;
        if (input.status !== 'borrador') {
          invoiceNumber = `${cfg.invoice_prefix}${String(cfg.next_invoice_number).padStart(cfg.invoice_pad, '0')}`;
          controlNumber = `${cfg.control_prefix}${String(cfg.next_control_number).padStart(cfg.invoice_pad, '0')}`;
          if (settingsRes.rows[0]) {
            await client.query(
              `UPDATE company_settings
               SET next_invoice_number = next_invoice_number + 1,
                   next_control_number = next_control_number + 1,
                   updated_at = now()
               WHERE id = 1`,
            );
          }
        }

        const paidDate = input.status === 'pagada' ? input.issueDate : null;

        const inserted = await client.query<InvoiceRow>(
          `INSERT INTO invoices (
             invoice_number, control_number, status, client_id,
             client_name_snap, client_rif_snap, client_address_snap,
             issue_date, due_date, paid_date, currency, exchange_rate,
             discount_pct, igtf_enabled, igtf_rate,
             subtotal_cents, taxable_cents, exempt_cents, iva_cents, igtf_cents, total_cents,
             notes
           ) VALUES (
             $1, $2, $3, $4,
             $5, $6, $7,
             $8::date, $9::date, $10::date, $11, $12,
             $13, $14, $15,
             $16, $17, $18, $19, $20, $21,
             $22
           )
           RETURNING ${INVOICE_SELECT}`,
          [
            invoiceNumber,
            controlNumber,
            input.status,
            input.clientId,
            customer.name,
            customer.rif,
            customer.address,
            input.issueDate,
            input.dueDate,
            paidDate,
            input.currency,
            input.exchangeRate,
            input.discountPct,
            input.igtfEnabled,
            igtfRate,
            totals.subtotalCents,
            totals.taxableCents,
            totals.exemptCents,
            totals.ivaCents,
            totals.igtfCents,
            totals.totalCents,
            input.notes,
          ],
        );

        const invRow = inserted.rows[0]!;
        const savedLines: InvoiceLine[] = [];

        for (let i = 0; i < input.lines.length; i++) {
          const line = input.lines[i]!;
          const lineTotal = totals.lineTotalsCents[i]!;
          const lr = await client.query<LineRow>(
            `INSERT INTO invoice_lines (
               invoice_id, product_id, position, description, quantity, unit_price_cents, iva_rate, line_total_cents
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id, invoice_id, product_id, position, description, quantity, unit_price_cents, iva_rate, line_total_cents`,
            [
              invRow.id,
              line.productId ?? null,
              i + 1,
              line.description,
              line.quantity,
              line.unitPriceCents,
              line.ivaRate,
              lineTotal,
            ],
          );
          savedLines.push(toInvoiceLine(lr.rows[0]!));
        }

        const savedTags: InvoiceTag[] = [];
        const uniqueTagIds = [...new Set(input.tagIds)];
        if (uniqueTagIds.length > 0) {
          const validTags = await client.query<{ id: number; name: string; color: string }>(
            'SELECT id, name, color FROM tags WHERE id = ANY($1::int[]) ORDER BY id ASC',
            [uniqueTagIds],
          );
          for (const tag of validTags.rows) {
            await client.query(
              'INSERT INTO invoice_tags (invoice_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
              [invRow.id, tag.id],
            );
            savedTags.push(tag);
          }
        }

        await client.query('COMMIT');
        return toInvoice(invRow, savedLines, savedTags);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async update(id: number, input: InvoiceInput): Promise<Invoice | null> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const existingRes = await client.query<InvoiceRow>(
          `SELECT ${INVOICE_SELECT} FROM invoices WHERE id = $1 FOR UPDATE`,
          [id],
        );
        const existing = existingRes.rows[0];
        if (!existing) {
          await client.query('ROLLBACK');
          return null;
        }

        const clientRes = await client.query<{ name: string; rif: string; address: string }>(
          'SELECT name, rif, address FROM clients WHERE id = $1',
          [input.clientId],
        );
        const customer = clientRes.rows[0];
        if (!customer) {
          throw new ClientNotFoundError(input.clientId);
        }

        const settingsRes = await client.query<{
          invoice_prefix: string;
          invoice_pad: number;
          next_invoice_number: number;
          control_prefix: string;
          next_control_number: number;
          igtf_rate: string | number;
        }>(
          `SELECT invoice_prefix, invoice_pad, next_invoice_number, control_prefix, next_control_number, igtf_rate
           FROM company_settings
           WHERE id = 1
           FOR UPDATE`,
        );

        const cfg = settingsRes.rows[0] ?? {
          invoice_prefix: 'FAC-',
          invoice_pad: 6,
          next_invoice_number: 1,
          control_prefix: '00-',
          next_control_number: 1,
          igtf_rate: 3,
        };

        const igtfRate = Number(cfg.igtf_rate);
        const totals = calculateInvoiceTotals(input.lines, input.discountPct, input.igtfEnabled, igtfRate);

        let invoiceNumber = existing.invoice_number;
        let controlNumber = existing.control_number;
        if (!invoiceNumber && input.status !== 'borrador') {
          invoiceNumber = `${cfg.invoice_prefix}${String(cfg.next_invoice_number).padStart(cfg.invoice_pad, '0')}`;
          controlNumber = `${cfg.control_prefix}${String(cfg.next_control_number).padStart(cfg.invoice_pad, '0')}`;
          if (settingsRes.rows[0]) {
            await client.query(
              `UPDATE company_settings
               SET next_invoice_number = next_invoice_number + 1,
                   next_control_number = next_control_number + 1,
                   updated_at = now()
               WHERE id = 1`,
            );
          }
        }

        const paidDate = input.status === 'pagada' ? existing.paid_date ?? input.issueDate : null;

        const updatedRes = await client.query<InvoiceRow>(
          `UPDATE invoices
           SET invoice_number = $2,
               control_number = $3,
               status = $4,
               client_id = $5,
               client_name_snap = $6,
               client_rif_snap = $7,
               client_address_snap = $8,
               issue_date = $9::date,
               due_date = $10::date,
               paid_date = $11::date,
               currency = $12,
               exchange_rate = $13,
               discount_pct = $14,
               igtf_enabled = $15,
               igtf_rate = $16,
               subtotal_cents = $17,
               taxable_cents = $18,
               exempt_cents = $19,
               iva_cents = $20,
               igtf_cents = $21,
               total_cents = $22,
               notes = $23
           WHERE id = $1
           RETURNING ${INVOICE_SELECT}`,
          [
            id,
            invoiceNumber,
            controlNumber,
            input.status,
            input.clientId,
            customer.name,
            customer.rif,
            customer.address,
            input.issueDate,
            input.dueDate,
            paidDate,
            input.currency,
            input.exchangeRate,
            input.discountPct,
            input.igtfEnabled,
            igtfRate,
            totals.subtotalCents,
            totals.taxableCents,
            totals.exemptCents,
            totals.ivaCents,
            totals.igtfCents,
            totals.totalCents,
            input.notes,
          ],
        );

        await client.query('DELETE FROM invoice_lines WHERE invoice_id = $1', [id]);
        const savedLines: InvoiceLine[] = [];
        for (let i = 0; i < input.lines.length; i++) {
          const line = input.lines[i]!;
          const lineTotal = totals.lineTotalsCents[i]!;
          const lr = await client.query<LineRow>(
            `INSERT INTO invoice_lines (
               invoice_id, product_id, position, description, quantity, unit_price_cents, iva_rate, line_total_cents
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id, invoice_id, product_id, position, description, quantity, unit_price_cents, iva_rate, line_total_cents`,
            [id, line.productId ?? null, i + 1, line.description, line.quantity, line.unitPriceCents, line.ivaRate, lineTotal],
          );
          savedLines.push(toInvoiceLine(lr.rows[0]!));
        }

        await client.query('DELETE FROM invoice_tags WHERE invoice_id = $1', [id]);
        const savedTags: InvoiceTag[] = [];
        const uniqueTagIds = [...new Set(input.tagIds)];
        if (uniqueTagIds.length > 0) {
          const validTags = await client.query<{ id: number; name: string; color: string }>(
            'SELECT id, name, color FROM tags WHERE id = ANY($1::int[]) ORDER BY id ASC',
            [uniqueTagIds],
          );
          for (const tag of validTags.rows) {
            await client.query('INSERT INTO invoice_tags (invoice_id, tag_id) VALUES ($1, $2)', [id, tag.id]);
            savedTags.push(tag);
          }
        }

        await client.query('COMMIT');
        return toInvoice(updatedRes.rows[0]!, savedLines, savedTags);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM invoices WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}

export type InvoiceRepository = ReturnType<typeof createInvoiceRepository>;
