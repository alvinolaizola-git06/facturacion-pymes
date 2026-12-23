// Pruebas unitarias de exportación e importación CSV (H5.3).
import { describe, expect, it } from 'vitest';
import { invoicesToCsv, parseCsvLine, parseInvoicesCsv } from '../../src/invoices/invoice.csv.ts';
import type { Invoice } from '../../src/invoices/invoice.model.ts';

const sampleInvoice: Invoice = {
  id: 1,
  invoiceNumber: 'FAC-000001',
  controlNumber: '00-000001',
  status: 'emitida',
  clientId: 2,
  clientName: 'Inversiones "Ávila", C.A.',
  clientRif: 'J-30981245-1',
  clientAddress: 'Caracas',
  issueDate: '2026-12-22',
  dueDate: '2027-01-06',
  paidDate: null,
  currency: 'USD',
  exchangeRate: 64.5,
  discountPct: 0,
  igtfEnabled: true,
  igtfRate: 3,
  subtotalCents: 10000,
  taxableCents: 10000,
  exemptCents: 0,
  ivaCents: 1600,
  igtfCents: 348,
  totalCents: 11948,
  notes: '',
  lines: [
    {
      id: 1,
      productId: null,
      position: 1,
      description: 'Auditoría fiscal, cierre anual',
      quantity: 2,
      unitPriceCents: 5000,
      ivaRate: 16,
      lineTotalCents: 10000,
    },
  ],
  tags: [],
  createdAt: '2026-12-22T12:00:00.000Z',
};

describe('Importar y exportar CSV (H5.3)', () => {
  it('parseCsvLine respeta comas dentro de comillas y comillas escapadas', () => {
    expect(parseCsvLine('"Inversiones ""Ávila"", C.A.",J-30981245-1,100')).toEqual([
      'Inversiones "Ávila", C.A.',
      'J-30981245-1',
      '100',
    ]);
  });

  it('exporta e importa una factura conservando sus datos clave', () => {
    const csv = invoicesToCsv([sampleInvoice]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('FAC-000001');

    const imported = parseInvoicesCsv(csv);
    expect(imported).toHaveLength(1);
    expect(imported[0]).toMatchObject({
      clientId: 2,
      status: 'emitida',
      currency: 'USD',
      igtfEnabled: true,
      lines: [
        {
          description: 'Auditoría fiscal, cierre anual',
          quantity: 2,
          unitPriceCents: 5000,
          ivaRate: 16,
        },
      ],
    });
  });

  it('neutraliza fórmulas maliciosas en celdas CSV (CSV injection)', () => {
    const malicious = {
      ...sampleInvoice,
      lines: [{ ...sampleInvoice.lines[0]!, description: '=SUM(A1:A5)' }],
    };
    const csv = invoicesToCsv([malicious]);
    expect(csv).toContain("'=SUM(A1:A5)");
  });
});
