import { z } from "zod";
import { imagenUrl, paginacion, telefono } from "./common.js";

export const createClubSchema = z
  .object({
    nombre: z.string({ error: "El nombre es obligatorio" }).trim().min(3, "El nombre debe tener al menos 3 caracteres").max(80),
    direccion: z.string({ error: "La dirección es obligatoria" }).trim().min(5, "La dirección debe tener al menos 5 caracteres").max(120),
    telefono,
    fechaApertura: z.coerce
      .date({ error: "La fecha de apertura no es válida" })
      .refine((d) => d.getTime() <= Date.now(), "La fecha de apertura no puede ser futura"),
    estacionamiento: z.boolean({ error: "estacionamiento debe ser true o false" }).default(false),
    vestuarios: z.boolean({ error: "vestuarios debe ser true o false" }).default(false),
    imagenUrl,
  })
  .strict();

// PATCH/PUT: campos opcionales (al menos uno). Los booleanos se redefinen SIN default: con .partial()
// Zod 4 conserva el default(false) y un PATCH que no los manda los pisaría con false.
export const updateClubSchema = createClubSchema
  .partial()
  .extend({
    estacionamiento: z.boolean({ error: "estacionamiento debe ser true o false" }).optional(),
    vestuarios: z.boolean({ error: "vestuarios debe ser true o false" }).optional(),
    activo: z.boolean({ error: "activo debe ser true o false" }).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: "Enviá al menos un campo para actualizar" });

export const listClubesQuerySchema = z.object({
  ...paginacion,
  estacionamiento: z.enum(["true", "false"]).optional(),
  orden: z.enum(["nombre", "recientes", "antiguos"]).default("nombre"),
});
