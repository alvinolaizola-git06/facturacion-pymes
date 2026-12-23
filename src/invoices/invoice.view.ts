// Pantalla principal de facturación conectada a PostgreSQL vía API REST (historia H2.1).
// Usa creación segura de nodos DOM (textContent) para prevenir inyección XSS.
import { clientApi } from '../clients/client.api.ts';
import type { Client } from '../clients/client.model.ts';
import { request } from '../shared/http-client.ts';
import type { BillingSummary } from '../reports/report.model.ts';
import { invoiceApi } from './invoice.api.ts';
import { UndoRedoHistory } from './invoice-history.ts';
import { calculateInvoiceTotals, type Invoice } from './invoice.model.ts';

type DraftSnapshot = {
  description: string;
  qty: string;
  price: string;
  iva: string;
  currency: string;
  igtf: boolean;
  status: string;
};

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`No existe el elemento #${id}`);
  return el as T;
}

function formatMoney(cents: number, currency: 'USD' | 'VES'): string {
  const prefix = currency === 'VES' ? 'Bs. ' : 'US$ ';
  const abs = Math.abs(cents) / 100;
  const [intPart, decPart] = abs.toFixed(2).split('.');
  const formattedInt = (intPart ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cents < 0 ? '-' : ''}${prefix}${formattedInt},${decPart ?? '00'}`;
}

export function startInvoiceView(): void {
  const form = byId<HTMLFormElement>('invoice-form');
  const clientSelect = byId<HTMLSelectElement>('inv-client');
  const descInput = byId<HTMLInputElement>('inv-desc');
  const qtyInput = byId<HTMLInputElement>('inv-qty');
  const priceInput = byId<HTMLInputElement>('inv-price');
  const ivaSelect = byId<HTMLSelectElement>('inv-iva');
  const currencySelect = byId<HTMLSelectElement>('inv-currency');
  const igtfCheck = byId<HTMLInputElement>('inv-igtf');
  const statusSelect = byId<HTMLSelectElement>('inv-status');
  const previewTotal = byId<HTMLElement>('preview-total');
  const formError = byId<HTMLParagraphElement>('form-error');
  const list = byId<HTMLUListElement>('invoice-list');
  const countBadge = byId<HTMLSpanElement>('invoice-count');
  const emptyState = byId<HTMLParagraphElement>('empty-state');

  const kpiReceivable = byId<HTMLElement>('kpi-receivable');
  const kpiCollected = byId<HTMLElement>('kpi-collected');
  const kpiIva = byId<HTMLElement>('kpi-iva');
  const kpiIgtf = byId<HTMLElement>('kpi-igtf');
  const undoBtn = byId<HTMLButtonElement>('btn-undo');
  const redoBtn = byId<HTMLButtonElement>('btn-redo');
  const csvInput = byId<HTMLInputElement>('csv-import-input');

  const readDraft = (): DraftSnapshot => ({
    description: descInput.value,
    qty: qtyInput.value,
    price: priceInput.value,
    iva: ivaSelect.value,
    currency: currencySelect.value,
    igtf: igtfCheck.checked,
    status: statusSelect.value,
  });

  const applyDraft = (snap: DraftSnapshot): void => {
    descInput.value = snap.description;
    qtyInput.value = snap.qty;
    priceInput.value = snap.price;
    ivaSelect.value = snap.iva;
    currencySelect.value = snap.currency;
    igtfCheck.checked = snap.igtf;
    statusSelect.value = snap.status;
    updateLivePreview();
    syncHistoryButtons();
  };

  const history = new UndoRedoHistory<DraftSnapshot>(readDraft());

  function syncHistoryButtons(): void {
    undoBtn.disabled = !history.canUndo;
    redoBtn.disabled = !history.canRedo;
  }

  function recordDraftChange(): void {
    history.record(readDraft());
    syncHistoryButtons();
  }

  let clients: Client[] = [];
  let invoices: Invoice[] = [];

  function updateLivePreview(): void {
    const qty = Number(qtyInput.value) || 0;
    const priceCents = Math.round((Number(priceInput.value) || 0) * 100);
    const ivaNum = Number(ivaSelect.value);
    const ivaRate: 0 | 8 | 16 = ivaNum === 0 ? 0 : ivaNum === 8 ? 8 : 16;
    const currency: 'USD' | 'VES' = currencySelect.value === 'VES' ? 'VES' : 'USD';

    const calc = calculateInvoiceTotals(
      [{ description: descInput.value || 'Concepto', quantity: Math.max(qty, 0), unitPriceCents: Math.max(priceCents, 0), ivaRate }],
      0,
      igtfCheck.checked,
      3,
    );
    previewTotal.textContent = formatMoney(calc.totalCents, currency);
  }

  function renderClients(): void {
    clientSelect.replaceChildren(
      ...clients.map((c) => {
        const opt = document.createElement('option');
        opt.value = String(c.id);
        opt.textContent = `${c.name} (${c.rif})`;
        return opt;
      }),
    );
  }

  function renderSummary(summary: BillingSummary): void {
    kpiReceivable.textContent = formatMoney(summary.receivableUsdCents, 'USD');
    kpiCollected.textContent = formatMoney(summary.collectedUsdCents, 'USD');
    kpiIva.textContent = formatMoney(summary.ivaUsdCents, 'USD');
    kpiIgtf.textContent = formatMoney(summary.igtfUsdCents, 'USD');
    countBadge.textContent = `(${summary.totalInvoices.toLocaleString('es-VE')})`;
  }

  function renderInvoices(): void {
    list.replaceChildren(
      ...invoices.map((inv) => {
        const li = document.createElement('li');
        li.className = `invoice-item status-${inv.status}`;

        const info = document.createElement('div');
        info.className = 'inv-info';

        const title = document.createElement('strong');
        const numLabel = inv.invoiceNumber ?? 'BORRADOR';
        const firstLine = inv.lines[0]?.description ?? 'Factura';
        title.textContent = `${numLabel} · ${inv.clientName} — ${firstLine}`;

        const meta = document.createElement('small');
        meta.textContent = `RIF ${inv.clientRif} · Emisión ${inv.issueDate} · IVA ${formatMoney(inv.ivaCents, inv.currency)}${inv.igtfEnabled ? ` · IGTF ${formatMoney(inv.igtfCents, inv.currency)}` : ''}`;

        info.append(title, meta);

        const right = document.createElement('div');
        right.className = 'inv-actions';

        const badge = document.createElement('span');
        badge.className = `pill pill-${inv.status}`;
        badge.textContent = inv.status.toUpperCase();

        const amount = document.createElement('strong');
        amount.className = 'inv-amount';
        amount.textContent = formatMoney(inv.totalCents, inv.currency);

        right.append(badge, amount);

        if (inv.status !== 'pagada' && inv.status !== 'anulada') {
          const payBtn = document.createElement('button');
          payBtn.type = 'button';
          payBtn.className = 'btn-secondary';
          payBtn.textContent = 'Marcar pagada';
          payBtn.setAttribute('aria-label', `Marcar pagada ${firstLine}`);
          payBtn.addEventListener('click', () => void markPaid(inv));
          right.append(payBtn);
        }

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-link';
        delBtn.textContent = 'Eliminar';
        delBtn.setAttribute('aria-label', `Eliminar ${firstLine}`);
        delBtn.addEventListener('click', () => void removeInvoice(inv.id));
        right.append(delBtn);

        li.append(info, right);
        return li;
      }),
    );

    emptyState.hidden = invoices.length > 0;
  }

  async function refreshAll(): Promise<void> {
    const [loadedClients, loadedInvoices, summary] = await Promise.all([
      clientApi.list(),
      invoiceApi.list(50),
      request<BillingSummary>('/reports/summary'),
    ]);
    clients = loadedClients;
    invoices = loadedInvoices;
    renderClients();
    renderInvoices();
    renderSummary(summary);
  }

  async function markPaid(inv: Invoice): Promise<void> {
    await invoiceApi.update(inv.id, {
      clientId: inv.clientId,
      status: 'pagada',
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      currency: inv.currency,
      exchangeRate: inv.exchangeRate,
      discountPct: inv.discountPct,
      igtfEnabled: inv.igtfEnabled,
      notes: inv.notes,
      tagIds: inv.tags.map((t) => t.id),
      lines: inv.lines.map((l) => ({
        productId: l.productId,
        description: l.description,
        quantity: l.quantity,
        unitPriceCents: l.unitPriceCents,
        ivaRate: l.ivaRate,
      })),
    });
    await refreshAll();
  }

  async function removeInvoice(id: number): Promise<void> {
    await invoiceApi.remove(id);
    await refreshAll();
  }

  for (const el of [descInput, qtyInput, priceInput, ivaSelect, currencySelect, igtfCheck]) {
    el.addEventListener('input', updateLivePreview);
    el.addEventListener('change', () => {
      updateLivePreview();
      recordDraftChange();
    });
  }

  undoBtn.addEventListener('click', () => {
    const prev = history.undo();
    if (prev) applyDraft(prev);
  });

  redoBtn.addEventListener('click', () => {
    const next = history.redo();
    if (next) applyDraft(next);
  });

  window.addEventListener('keydown', (event) => {
    const mod = event.ctrlKey || event.metaKey;
    if (!mod) return;
    if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
      const prev = history.undo();
      if (prev) {
        event.preventDefault();
        applyDraft(prev);
      }
    } else if (event.key.toLowerCase() === 'y' || (event.key.toLowerCase() === 'z' && event.shiftKey)) {
      const next = history.redo();
      if (next) {
        event.preventDefault();
        applyDraft(next);
      }
    }
  });

  csvInput.addEventListener('change', async () => {
    const file = csvInput.files?.[0];
    if (!file) return;
    formError.textContent = '';
    try {
      const text = await file.text();
      await request<{ imported: number }>('/invoices/import.csv', {
        method: 'POST',
        body: JSON.stringify({ csv: text }),
      });
      await refreshAll();
    } catch (error) {
      formError.textContent = error instanceof Error ? error.message : 'No se pudo importar el archivo CSV';
    } finally {
      csvInput.value = '';
    }
  });

  currencySelect.addEventListener('change', () => {
    igtfCheck.checked = currencySelect.value === 'USD';
    updateLivePreview();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError.textContent = '';

    const description = descInput.value.trim();
    if (!description) {
      formError.textContent = 'La descripción del concepto es obligatoria';
      return;
    }

    const ivaNum = Number(ivaSelect.value);
    const ivaRate: 0 | 8 | 16 = ivaNum === 0 ? 0 : ivaNum === 8 ? 8 : 16;
    const currency: 'USD' | 'VES' = currencySelect.value === 'VES' ? 'VES' : 'USD';
    const status = statusSelect.value === 'borrador' ? 'borrador' : 'emitida';

    try {
      await invoiceApi.create({
        clientId: Number(clientSelect.value),
        status,
        issueDate: '2026-12-06',
        dueDate: '2026-12-21',
        currency,
        exchangeRate: 64.5,
        discountPct: 0,
        igtfEnabled: igtfCheck.checked,
        notes: 'Emitida desde Ávila Factura Web',
        tagIds: [],
        lines: [
          {
            description,
            quantity: Number(qtyInput.value) || 1,
            unitPriceCents: Math.round((Number(priceInput.value) || 0) * 100),
            ivaRate,
          },
        ],
      });
      descInput.value = '';
      qtyInput.value = '1';
      priceInput.value = '100';
      updateLivePreview();
      await refreshAll();
    } catch (error) {
      formError.textContent = error instanceof Error ? error.message : 'No se pudo registrar la factura';
    }
  });

  updateLivePreview();
  refreshAll().catch(() => {
    formError.textContent = 'No se pudo conectar con PostgreSQL / API.';
  });
}
