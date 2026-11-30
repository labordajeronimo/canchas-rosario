import { z } from "zod";
import { PAREDES, SUPERFICIES } from "../lib/types";

export const canchaFormSchema = z.object({
  nombre: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres").max(80, "Máximo 80 caracteres"),
  club: z.string().min(1, "Elegí el club al que pertenece"),
  precioPorHora: z
    .number({ error: "Ingresá un precio" })
    .positive("El precio debe ser mayor a 0")
    .max(1_000_000, "Precio demasiado alto"),
  techada: z.boolean(),
  superficie: z.enum(SUPERFICIES, { error: "Elegí una superficie" }),
  paredes: z.enum(PAREDES, { error: "Elegí el tipo de paredes" }),
  fechaInauguracion: z
    .string()
    .min(1, "Ingresá la fecha de inauguración")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Fecha inválida")
    .refine((v) => Date.parse(v) < Date.now() + 365 * 24 * 60 * 60 * 1000, "No puede ser más de un año en el futuro"),
  imagenUrl: z.string().nullable(),
});

export type CanchaFormValues = z.infer<typeof canchaFormSchema>;
