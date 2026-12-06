// Modelo y validación Zod para los ajustes fiscales del emisor (historia H2.4).
import { z } from 'zod';
import { RifSchema } from '../clients/client.model.ts';

export const CurrencySchema = z.union([z.literal('USD'), z.literal('VES')]);
export type Currency = z.infer<typeof CurrencySchema>;

export const CompanySettingsInput = z.object({
  legalName: z.string().trim().min(2).max(160),
  rif: RifSchema,
  fiscalAddress: z.string().trim().max(240).default(''),
  phone: z.string().trim().max(40).default(''),
  email: z.string().trim().max(140).default(''),
  invoicePrefix: z.string().trim().max(12).default('FAC-'),
  invoicePad: z.number().int().min(4).max(12).default(6),
  nextInvoiceNumber: z.number().int().min(1).default(1),
  controlPrefix: z.string().trim().max(12).default('00-'),
  nextControlNumber: z.number().int().min(1).default(1),
  ivaDefaultRate: z.union([z.literal(0), z.literal(8), z.literal(16)]).default(16),
  igtfRate: z.number().min(0).max(20).default(3),
  defaultCurrency: CurrencySchema.default('USD'),
  exchangeRate: z.number().min(0).default(64.5),
  paymentTerms: z.string().trim().max(240).default('Pago a 15 días continuos'),
});

export type CompanySettingsInput = z.infer<typeof CompanySettingsInput>;

export type CompanySettings = CompanySettingsInput & {
  id: number;
  updatedAt: string;
};
