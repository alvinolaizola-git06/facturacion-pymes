// Modelo y validación Zod para el directorio de clientes (historia H2.4).
import { z } from 'zod';

export const RifSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[JVEGP]-[0-9]{5,9}-[0-9]$/, 'El RIF debe tener formato J-12345678-9');

export const ClientInput = z.object({
  name: z.string().trim().min(2, 'La razón social es obligatoria').max(160),
  rif: RifSchema,
  address: z.string().trim().max(240).default(''),
  email: z.string().trim().max(140).default(''),
  phone: z.string().trim().max(40).default(''),
});

export type ClientInput = z.infer<typeof ClientInput>;

export type Client = {
  id: number;
  name: string;
  rif: string;
  address: string;
  email: string;
  phone: string;
  createdAt: string;
};
