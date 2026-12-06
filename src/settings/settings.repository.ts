// Repositorio SQL parametrizado de los ajustes fiscales del emisor.
import type { Pool } from '../shared/db.ts';
import type { CompanySettings, CompanySettingsInput } from './settings.model.ts';

type SettingsRow = {
  id: number;
  legal_name: string;
  rif: string;
  fiscal_address: string;
  phone: string;
  email: string;
  invoice_prefix: string;
  invoice_pad: number;
  next_invoice_number: number;
  control_prefix: string;
  next_control_number: number;
  iva_default_rate: string | number;
  igtf_rate: string | number;
  default_currency: 'USD' | 'VES';
  exchange_rate: string | number;
  payment_terms: string;
  updated_at: Date | string;
};

function toSettings(row: SettingsRow): CompanySettings {
  const ivaNum = Number(row.iva_default_rate);
  return {
    id: row.id,
    legalName: row.legal_name,
    rif: row.rif,
    fiscalAddress: row.fiscal_address,
    phone: row.phone,
    email: row.email,
    invoicePrefix: row.invoice_prefix,
    invoicePad: row.invoice_pad,
    nextInvoiceNumber: row.next_invoice_number,
    controlPrefix: row.control_prefix,
    nextControlNumber: row.next_control_number,
    ivaDefaultRate: ivaNum === 0 ? 0 : ivaNum === 8 ? 8 : 16,
    igtfRate: Number(row.igtf_rate),
    defaultCurrency: row.default_currency,
    exchangeRate: Number(row.exchange_rate),
    paymentTerms: row.payment_terms,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : new Date(row.updated_at).toISOString(),
  };
}

export function createSettingsRepository(pool: Pool) {
  return {
    async get(): Promise<CompanySettings | null> {
      const { rows } = await pool.query<SettingsRow>('SELECT * FROM company_settings WHERE id = 1');
      return rows[0] ? toSettings(rows[0]) : null;
    },

    async upsert(input: CompanySettingsInput): Promise<CompanySettings> {
      const { rows } = await pool.query<SettingsRow>(
        `INSERT INTO company_settings (
           id, legal_name, rif, fiscal_address, phone, email,
           invoice_prefix, invoice_pad, next_invoice_number,
           control_prefix, next_control_number, iva_default_rate,
           igtf_rate, default_currency, exchange_rate, payment_terms, updated_at
         ) VALUES (
           1, $1, $2, $3, $4, $5,
           $6, $7, $8,
           $9, $10, $11,
           $12, $13, $14, $15, now()
         )
         ON CONFLICT (id) DO UPDATE SET
           legal_name = EXCLUDED.legal_name,
           rif = EXCLUDED.rif,
           fiscal_address = EXCLUDED.fiscal_address,
           phone = EXCLUDED.phone,
           email = EXCLUDED.email,
           invoice_prefix = EXCLUDED.invoice_prefix,
           invoice_pad = EXCLUDED.invoice_pad,
           next_invoice_number = EXCLUDED.next_invoice_number,
           control_prefix = EXCLUDED.control_prefix,
           next_control_number = EXCLUDED.next_control_number,
           iva_default_rate = EXCLUDED.iva_default_rate,
           igtf_rate = EXCLUDED.igtf_rate,
           default_currency = EXCLUDED.default_currency,
           exchange_rate = EXCLUDED.exchange_rate,
           payment_terms = EXCLUDED.payment_terms,
           updated_at = now()
         RETURNING *`,
        [
          input.legalName,
          input.rif,
          input.fiscalAddress,
          input.phone,
          input.email,
          input.invoicePrefix,
          input.invoicePad,
          input.nextInvoiceNumber,
          input.controlPrefix,
          input.nextControlNumber,
          input.ivaDefaultRate,
          input.igtfRate,
          input.defaultCurrency,
          input.exchangeRate,
          input.paymentTerms,
        ],
      );
      return toSettings(rows[0]!);
    },
  };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;
