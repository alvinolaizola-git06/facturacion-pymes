// Repositorio SQL de indicadores financieros y resumen del libro de ventas.
import type { Pool } from '../shared/db.ts';
import type { BillingSummary } from './report.model.ts';

type SummaryRow = {
  total_invoices: string | number;
  pending_count: string | number;
  paid_count: string | number;
  void_count: string | number;
  receivable_usd_cents: string | number;
  collected_usd_cents: string | number;
  iva_usd_cents: string | number;
  igtf_usd_cents: string | number;
};

export function createReportRepository(pool: Pool) {
  return {
    async summary(): Promise<BillingSummary> {
      const { rows } = await pool.query<SummaryRow>(`
        SELECT
          COUNT(*)::int AS total_invoices,
          COUNT(*) FILTER (WHERE status = 'emitida')::int AS pending_count,
          COUNT(*) FILTER (WHERE status = 'pagada')::int AS paid_count,
          COUNT(*) FILTER (WHERE status = 'anulada')::int AS void_count,
          COALESCE(SUM(total_cents) FILTER (WHERE status = 'emitida' AND currency = 'USD'), 0) AS receivable_usd_cents,
          COALESCE(SUM(total_cents) FILTER (WHERE status = 'pagada' AND currency = 'USD'), 0) AS collected_usd_cents,
          COALESCE(SUM(iva_cents) FILTER (WHERE status IN ('emitida', 'pagada') AND currency = 'USD'), 0) AS iva_usd_cents,
          COALESCE(SUM(igtf_cents) FILTER (WHERE status IN ('emitida', 'pagada') AND currency = 'USD'), 0) AS igtf_usd_cents
        FROM invoices
      `);
      const r = rows[0]!;
      return {
        totalInvoices: Number(r.total_invoices),
        pendingCount: Number(r.pending_count),
        paidCount: Number(r.paid_count),
        voidCount: Number(r.void_count),
        receivableUsdCents: Number(r.receivable_usd_cents),
        collectedUsdCents: Number(r.collected_usd_cents),
        ivaUsdCents: Number(r.iva_usd_cents),
        igtfUsdCents: Number(r.igtf_usd_cents),
      };
    },
  };
}

export type ReportRepository = ReturnType<typeof createReportRepository>;
