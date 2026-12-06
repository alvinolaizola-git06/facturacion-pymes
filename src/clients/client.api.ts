// Cliente HTTP tipado de clientes para el frontend.
import { request } from '../shared/http-client.ts';
import type { Client, ClientInput } from './client.model.ts';

export const clientApi = {
  list: () => request<Client[]>('/clients'),
  create: (input: ClientInput) =>
    request<Client>('/clients', { method: 'POST', body: JSON.stringify(input) }),
};
