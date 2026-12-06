// Modelo y validación Zod para el catálogo de productos y servicios (historia H2.4).
import { z } from 'zod';

export const IvaRateSchema = z.union([z.literal(0), z.literal(8), z.literal(16)]);

export const ProductInput = z.object({
  sku: z.string().trim().toUpperCase().min(2, 'El código SKU es obligatorio').max(40),
  description: z.string().trim().min(2, 'La descripción es obligatoria').max(200),
  unitPriceCents: z.number().int().min(0, 'El precio no puede ser negativo'),
  ivaRate: IvaRateSchema.default(16),
  active: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof ProductInput>;

export type Product = {
  id: number;
  sku: string;
  description: string;
  unitPriceCents: number;
  ivaRate: 0 | 8 | 16;
  active: boolean;
  createdAt: string;
};
