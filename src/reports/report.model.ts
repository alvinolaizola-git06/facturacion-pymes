// Modelo y esquemas de indicadores financieros y libro de ventas (historia H2.4).
import { z } from 'zod';

export const DateRangeQuery = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type DateRangeQuery = z.infer<typeof DateRangeQuery>;

export type BillingSummary = {
  totalInvoices: number;
  pendingCount: number;
  paidCount: number;
  voidCount: number;
  receivableUsdCents: number;
  collectedUsdCents: number;
  ivaUsdCents: number;
  igtfUsdCents: number;
};
