// Historia H5.3 · Exportar e importar facturas en formato CSV.
// Se implementa a mano sin dependencias externas, respetando comillas RFC 4180
// y neutralizando fórmulas de hoja de cálculo (CSV injection) al exportar.
import type { Invoice, InvoiceInput } from './invoice.model.ts';

export const CSV_HEADERS = [
  'Fecha_Emision',
  'Fecha_Vencimiento',
  'Numero_Factura',
  'Numero_Control',
  'Estado',
  'Cliente_ID',
  'RIF_Cliente',
  'Razon_Social',
  'Moneda',
  'Tasa_Cambio',
  'IGTF_Activo',
  'Descripcion_Principal',
  'Cantidad',
  'Precio_Unitario_Cents',
  'IVA_Rate',
  'Base_Imponible_Cents',
  'Exento_Cents',
  'IVA_Cents',
  'IGTF_Cents',
  'Total_Cents',
] as const;

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  const str = String(raw ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

/** Convierte una lista de facturas a texto CSV con BOM UTF-8 para Excel/LibreOffice. */
export function invoicesToCsv(invoices: Invoice[]): string {
  const rows = invoices.map((inv) => {
    const firstLine = inv.lines[0];
    return [
      inv.issueDate,
      inv.dueDate,
      inv.invoiceNumber ?? '',
      inv.controlNumber ?? '',
      inv.status,
      inv.clientId,
      inv.clientRif,
      inv.clientName,
      inv.currency,
      inv.exchangeRate,
      inv.igtfEnabled ? 'true' : 'false',
      firstLine?.description ?? '',
      firstLine?.quantity ?? 1,
      firstLine?.unitPriceCents ?? 0,
      firstLine?.ivaRate ?? 16,
      inv.taxableCents,
      inv.exemptCents,
      inv.ivaCents,
      inv.igtfCents,
      inv.totalCents,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${[CSV_HEADERS.join(','), ...rows].join('\n')}`;
}

/** Parsea una línea CSV respetando campos entrecomillados y comillas escapadas (""). */
export function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Convierte un CSV exportado (o simplificado con columnas mínimas) en entradas `InvoiceInput`
 * listas para validar con Zod y guardar en PostgreSQL.
 */
export function parseInvoicesCsv(csvText: string): InvoiceInput[] {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return [];
  }

  const header = parseCsvLine(lines[0]!).map((h) => h.toLowerCase());
  const colIndex = (name: string): number => header.indexOf(name.toLowerCase());

  const idxIssue = colIndex('Fecha_Emision');
  const idxDue = colIndex('Fecha_Vencimiento');
  const idxStatus = colIndex('Estado');
  const idxClientId = colIndex('Cliente_ID');
  const idxCurrency = colIndex('Moneda');
  const idxRate = colIndex('Tasa_Cambio');
  const idxIgtf = colIndex('IGTF_Activo');
  const idxDesc = colIndex('Descripcion_Principal');
  const idxQty = colIndex('Cantidad');
  const idxPrice = colIndex('Precio_Unitario_Cents');
  const idxIva = colIndex('IVA_Rate');

  const results: InvoiceInput[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]!);
    const get = (idx: number, fallback = ''): string => (idx >= 0 ? (cols[idx] ?? fallback) : fallback);

    const statusRaw = get(idxStatus, 'borrador').toLowerCase();
    const status =
      statusRaw === 'emitida' || statusRaw === 'pagada' || statusRaw === 'anulada' ? statusRaw : 'borrador';
    const currency = get(idxCurrency, 'USD').toUpperCase() === 'VES' ? 'VES' : 'USD';
    const ivaNum = Number(get(idxIva, '16'));
    const ivaRate: 0 | 8 | 16 = ivaNum === 0 ? 0 : ivaNum === 8 ? 8 : 16;

    results.push({
      clientId: Number(get(idxClientId, '1')) || 1,
      status,
      issueDate: get(idxIssue, '2026-12-22') || '2026-12-22',
      dueDate: get(idxDue, '2027-01-06') || '2027-01-06',
      currency,
      exchangeRate: Number(get(idxRate, '64.5')) || 64.5,
      discountPct: 0,
      igtfEnabled: get(idxIgtf, 'false').toLowerCase() === 'true',
      notes: 'Importada desde CSV',
      tagIds: [],
      lines: [
        {
          description: get(idxDesc, `Concepto importado fila ${i}`),
          quantity: Number(get(idxQty, '1')) || 1,
          unitPriceCents: Math.max(0, Math.round(Number(get(idxPrice, '0')) || 0)),
          ivaRate,
        },
      ],
    });
  }

  return results;
}
