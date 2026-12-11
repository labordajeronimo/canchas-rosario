import { z } from "zod";
import { PAREDES, SUPERFICIES } from "../models/cancha.model.js";
import { imagenUrl, objectId, paginacion } from "./common.js";

const unAnio = 365 * 24 * 60 * 60 * 1000;

export const createCanchaSchema = z
  .object({
    nombre: z.string({ error: "El nombre es obligatorio" }).trim().min(3, "El nombre debe tener al menos 3 caracteres").max(80),
    club: objectId("El club"),
    precioPorHora: z.coerce
      .number({ error: "El precio debe ser un número" })
      .positive("El precio debe ser mayor a 0")
      .max(1_000_000, "Precio demasiado alto"),
    techada: z.boolean({ error: "techada debe ser true o false" }).default(false),
    superficie: z.enum(SUPERFICIES, { error: `La superficie debe ser: ${SUPERFICIES.join(", ")}` }),
    paredes: z.enum(PAREDES, { error: `Las paredes deben ser: ${PAREDES.join(", ")}` }),
    fechaInauguracion: z.coerce
      .date({ error: "La fecha de inauguración no es válida" })
      .refine((d) => d.getTime() < Date.now() + unAnio, "La fecha no puede ser más de un año en el futuro"),
    imagenUrl,
  })
  .strict();

// PATCH/PUT: campos opcionales (al menos uno). `activo` permite reactivar una baja lógica.
// `techada` se redefine SIN default: con .partial() Zod 4 conserva el default(false) y un PATCH
// que no la manda (por ejemplo { activo: true }) la pisaría con false.
export const updateCanchaSchema = createCanchaSchema
  .partial()
  .extend({
    techada: z.boolean({ error: "techada debe ser true o false" }).optional(),
    activo: z.boolean({ error: "activo debe ser true o false" }).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "Enviá al menos un campo para actualizar" });

export const listCanchasQuerySchema = z.object({
  ...paginacion,
  club: z.string().optional(),
  techada: z.enum(["true", "false"]).optional(),
  superficie: z.enum(SUPERFICIES).optional(),
  precioMax: z.coerce.number().positive().optional(),
  orden: z.enum(["recientes", "precio-asc", "precio-desc"]).default("recientes"),
});
