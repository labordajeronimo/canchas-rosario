import { z } from "zod";
import { isValidObjectId } from "mongoose";

export const objectId = (campo: string) =>
  z.string({ error: `${campo} es obligatorio` }).refine((v) => isValidObjectId(v), `${campo} no es un id válido`);

/** Mismo formato de teléfono para Clubes y Turnos */
export const telefono = z
  .string({ error: "El teléfono es obligatorio" })
  .trim()
  .regex(/^[0-9+()\s-]{6,20}$/, "El teléfono solo puede tener números, espacios, +, - y paréntesis (6 a 20 caracteres)");

export const imagenUrl = z
  .url({ error: "La imagen debe ser una URL válida" })
  .nullable()
  .optional();

/** Paginación y estado comunes a todos los listados */
export const paginacion = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
  q: z.string().trim().optional(),
  // Solo lo respeta el backend si quien pide es admin; para el público siempre es "activos"
  estado: z.enum(["activos", "inactivos", "todos"]).default("activos"),
};

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
