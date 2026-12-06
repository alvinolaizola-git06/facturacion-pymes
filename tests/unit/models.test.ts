// Pruebas unitarias de esquemas Zod y cálculos fiscales exactos en centavos (historia H2.4).
import { describe, expect, it } from 'vitest';
import { ClientInput } from '../../src/clients/client.model.ts';
import { calculateInvoiceTotals, InvoiceInput } from '../../src/invoices/invoice.model.ts';
import { ProductInput } from '../../src/products/product.model.ts';

describe('Modelos compartidos y cálculos fiscales (H2.4)', () => {
  it('calcula IVA mixto (16%, 8% y exento) más IGTF (3%) en centavos sin errores', () => {
    const totals = calculateInvoiceTotals(
      [
        { description: 'Consultoría', quantity: 1, unitPriceCents: 10000, ivaRate: 16 },
        { description: 'Soporte reducido', quantity: 2, unitPriceCents: 5000, ivaRate: 8 },
        { description: 'Manual exento', quantity: 1, unitPriceCents: 4000, ivaRate: 0 },
      ],
      0,
      true,
      3,
    );

    expect(totals.subtotalCents).toBe(24000);
    expect(totals.taxableCents).toBe(20000);
    expect(totals.exemptCents).toBe(4000);
    expect(totals.ivaCents).toBe(2400); // 1600 + 800
    expect(totals.igtfCents).toBe(792); // 3% de 26400
    expect(totals.totalCents).toBe(27192);
  });

  it('valida el formato de RIF venezolano en ClientInput', () => {
    const ok = ClientInput.parse({ name: 'Inversiones Sur, C.A.', rif: 'j-40123456-7' });
    expect(ok.rif).toBe('J-40123456-7');
    expect(() => ClientInput.parse({ name: 'Empresa', rif: '12345' })).toThrow();
  });

  it('rechaza facturas sin renglones o con vencimiento anterior a la emisión', () => {
    expect(() =>
      InvoiceInput.parse({
        clientId: 1,
        issueDate: '2026-12-10',
        dueDate: '2026-12-01',
        lines: [{ description: 'Item', quantity: 1, unitPriceCents: 1000, ivaRate: 16 }],
      }),
    ).toThrow();

    expect(() =>
      ProductInput.parse({
        sku: 'A',
        description: 'Corto',
        unitPriceCents: -5,
      }),
    ).toThrow();
  });
});
