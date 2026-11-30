import { z } from "zod";

export const clubFormSchema = z.object({
  nombre: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres").max(80, "Máximo 80 caracteres"),
  direccion: z.string().trim().min(5, "La dirección debe tener al menos 5 caracteres").max(120, "Máximo 120 caracteres"),
  telefono: z
    .string()
    .trim()
    .regex(/^[0-9+()\s-]{6,20}$/, "Usá solo números, espacios, +, - o paréntesis (6 a 20 caracteres)"),
  fechaApertura: z
    .string()
    .min(1, "Ingresá la fecha de apertura")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Fecha inválida")
    .refine((v) => Date.parse(v) <= Date.now(), "La fecha de apertura no puede ser futura"),
  estacionamiento: z.boolean(),
  vestuarios: z.boolean(),
  imagenUrl: z.string().nullable(),
});

export type ClubFormValues = z.infer<typeof clubFormSchema>;
