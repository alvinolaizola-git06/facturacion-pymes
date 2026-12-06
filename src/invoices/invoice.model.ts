// Modelo compartido de la entidad principal "invoices" (historias H2.4 y H5.1).
// Define tanto la validación en tiempo de ejecución con Zod como el cálculo exacto en
// centavos de subtotal, descuento, base imponible, exento, IVA (16 %, 8 %, 0 %) e IGTF (3 %).
import { z } from 'zod';
import { CurrencySchema } from '../settings/settings.model.ts';
import { IvaRateSchema } from '../products/product.model.ts';

export const InvoiceStatusSchema = z.union([
  z.literal('borrador'),
  z.literal('emitida'),
  z.literal('pagada'),
  z.literal('anulada'),
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (usa YYYY-MM-DD)');

export const InvoiceLineInput = z.object({
  productId: z.number().int().positive().nullable().optional(),
  description: z
    .string()
    .trim()
    .min(1, 'La descripción del concepto es obligatoria')
    .max(240, 'Máximo 240 caracteres'),
  quantity: z.number().positive('La cantidad debe ser mayor a 0'),
  unitPriceCents: z.number().int().min(0, 'El precio unitario no puede ser negativo'),
  ivaRate: IvaRateSchema.default(16),
});

export type InvoiceLineInput = z.infer<typeof InvoiceLineInput>;

export const InvoiceInput = z
  .object({
    clientId: z.number().int().positive('Debes seleccionar un cliente válido'),
    status: InvoiceStatusSchema.default('borrador'),
    issueDate: IsoDateSchema.default('2026-12-06'),
    dueDate: IsoDateSchema.default('2026-12-21'),
    currency: CurrencySchema.default('USD'),
    exchangeRate: z.number().min(0).default(64.5),
    discountPct: z.number().min(0).max(100).default(0),
    igtfEnabled: z.boolean().default(false),
    notes: z.string().trim().max(500).default(''),
    tagIds: z.array(z.number().int().positive()).max(10).default([]),
    lines: z.array(InvoiceLineInput).min(1, 'La factura debe tener al menos un renglón'),
  })
  .refine((data) => data.dueDate >= data.issueDate, {
    message: 'La fecha de vencimiento no puede ser anterior a la fecha de emisión',
    path: ['dueDate'],
  });

export type InvoiceInput = z.infer<typeof InvoiceInput>;

export type InvoiceLine = {
  id: number;
  productId: number | null;
  position: number;
  description: string;
  quantity: number;
  unitPriceCents: number;
  ivaRate: 0 | 8 | 16;
  lineTotalCents: number;
};

export type InvoiceTag = {
  id: number;
  name: string;
  color: string;
};

export type Invoice = {
  id: number;
  invoiceNumber: string | null;
  controlNumber: string | null;
  status: InvoiceStatus;
  clientId: number;
  clientName: string;
  clientRif: string;
  clientAddress: string;
  issueDate: string;
  dueDate: string;
  paidDate: string | null;
  currency: 'USD' | 'VES';
  exchangeRate: number;
  discountPct: number;
  igtfEnabled: boolean;
  igtfRate: number;
  subtotalCents: number;
  taxableCents: number;
  exemptCents: number;
  ivaCents: number;
  igtfCents: number;
  totalCents: number;
  notes: string;
  lines: InvoiceLine[];
  tags: InvoiceTag[];
  createdAt: string;
};

export type CalculatedTotals = {
  subtotalCents: number;
  taxableCents: number;
  exemptCents: number;
  ivaCents: number;
  igtfCents: number;
  totalCents: number;
  lineTotalsCents: number[];
};

export function calculateInvoiceTotals(
  lines: InvoiceLineInput[],
  discountPct: number,
  igtfEnabled: boolean,
  igtfRate = 3,
): CalculatedTotals {
  const factor = 1 - Math.min(100, Math.max(0, discountPct)) / 100;
  let subtotalCents = 0;
  let taxableCents = 0;
  let exemptCents = 0;
  let ivaCents = 0;
  const lineTotalsCents: number[] = [];

  for (const line of lines) {
    const gross = Math.round(line.quantity * line.unitPriceCents);
    lineTotalsCents.push(gross);
    subtotalCents += gross;
    const discounted = Math.round(gross * factor);
    if (line.ivaRate > 0) {
      taxableCents += discounted;
      ivaCents += Math.round((discounted * line.ivaRate) / 100);
    } else {
      exemptCents += discounted;
    }
  }

  const beforeIgtf = taxableCents + exemptCents + ivaCents;
  const igtfCents = igtfEnabled ? Math.round((beforeIgtf * igtfRate) / 100) : 0;

  return {
    subtotalCents,
    taxableCents,
    exemptCents,
    ivaCents,
    igtfCents,
    totalCents: beforeIgtf + igtfCents,
    lineTotalsCents,
  };
}
