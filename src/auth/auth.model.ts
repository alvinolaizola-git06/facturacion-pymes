// Modelo y tipos compartidos para usuarios y roles del sistema (historia H2.4).
import { z } from 'zod';

export const UserRoleSchema = z.union([z.literal('admin'), z.literal('contador')]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const RegisterUserInput = z.object({
  email: z.string().trim().email('Correo electrónico no válido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(100),
  fullName: z.string().trim().min(2).max(120),
  role: UserRoleSchema.default('admin'),
});

export type RegisterUserInput = z.infer<typeof RegisterUserInput>;

export type PublicUser = {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
};
