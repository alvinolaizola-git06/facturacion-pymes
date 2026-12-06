// Repositorio SQL parametrizado de productos y servicios.
import type { Pool } from '../shared/db.ts';
import type { Product, ProductInput } from './product.model.ts';

type ProductRow = {
  id: number;
  sku: string;
  description: string;
  unit_price_cents: string | number;
  iva_rate: string | number;
  active: boolean;
  created_at: Date | string;
};

function toProduct(row: ProductRow): Product {
  const rate = Number(row.iva_rate);
  return {
    id: row.id,
    sku: row.sku,
    description: row.description,
    unitPriceCents: Number(row.unit_price_cents),
    ivaRate: rate === 0 ? 0 : rate === 8 ? 8 : 16,
    active: row.active,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : new Date(row.created_at).toISOString(),
  };
}

export function createProductRepository(pool: Pool) {
  return {
    async list(): Promise<Product[]> {
      const { rows } = await pool.query<ProductRow>(
        'SELECT id, sku, description, unit_price_cents, iva_rate, active, created_at FROM products ORDER BY sku ASC LIMIT 200',
      );
      return rows.map(toProduct);
    },

    async create(input: ProductInput): Promise<Product> {
      const { rows } = await pool.query<ProductRow>(
        `INSERT INTO products (sku, description, unit_price_cents, iva_rate, active)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, sku, description, unit_price_cents, iva_rate, active, created_at`,
        [input.sku, input.description, input.unitPriceCents, input.ivaRate, input.active],
      );
      return toProduct(rows[0]!);
    },
  };
}

export type ProductRepository = ReturnType<typeof createProductRepository>;
