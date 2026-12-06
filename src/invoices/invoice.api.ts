// Cliente HTTP tipado de facturas para el frontend (historia H2.1 y H2.4).
import { request } from '../shared/http-client.ts';
import type { Invoice, InvoiceInput } from './invoice.model.ts';

export const invoiceApi = {
  list: (limit = 100) => request<Invoice[]>(`/invoices?limit=${limit}`),
  findById: (id: number) => request<Invoice>(`/invoices/${id}`),
  create: (input: InvoiceInput) =>
    request<Invoice>('/invoices', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: number, input: InvoiceInput) =>
    request<Invoice>(`/invoices/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  remove: (id: number) => request<void>(`/invoices/${id}`, { method: 'DELETE' }),
};
