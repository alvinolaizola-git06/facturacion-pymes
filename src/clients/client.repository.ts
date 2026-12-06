// Repositorio SQL parametrizado de clientes (historia H2.1).
import type { Pool } from '../shared/db.ts';
import type { Client, ClientInput } from './client.model.ts';

type ClientRow = {
  id: number;
  name: string;
  rif: string;
  address: string;
  email: string;
  phone: string;
  created_at: Date | string;
};

const COLUMNS = 'id, name, rif, address, email, phone, created_at';

function toClient(row: ClientRow): Client {
  return {
    id: row.id,
    name: row.name,
    rif: row.rif,
    address: row.address,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
  };
}

export function createClientRepository(pool: Pool) {
  return {
    async list(): Promise<Client[]> {
      const { rows } = await pool.query<ClientRow>(`SELECT ${COLUMNS} FROM clients ORDER BY name ASC, id ASC LIMIT 200`);
      return rows.map(toClient);
    },

    async findById(id: number): Promise<Client | null> {
      const { rows } = await pool.query<ClientRow>(`SELECT ${COLUMNS} FROM clients WHERE id = $1`, [id]);
      return rows[0] ? toClient(rows[0]) : null;
    },

    async create(input: ClientInput): Promise<Client> {
      const { rows } = await pool.query<ClientRow>(
        `INSERT INTO clients (name, rif, address, email, phone)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNS}`,
        [input.name, input.rif, input.address, input.email, input.phone],
      );
      return toClient(rows[0]!);
    },
  };
}

export type ClientRepository = ReturnType<typeof createClientRepository>;
