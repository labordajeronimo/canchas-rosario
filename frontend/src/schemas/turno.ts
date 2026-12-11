import { z } from "zod";
import { DURACIONES } from "../lib/types";
import { hoyArgentina } from "../lib/format";

const aMinutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

// Las mismas reglas que valida el backend, para avisar antes de mandar el formulario
export const turnoFormSchema = z
  .object({
    cancha: z.string().min(1, "Elegí la cancha"),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresá la fecha"),
    horaInicio: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Ingresá la hora de inicio")
      .refine((h) => aMinutos(h) >= 8 * 60 && aMinutos(h) <= 23 * 60, "La hora de inicio debe estar entre 08:00 y 23:00"),
    duracionMinutos: z
      .number({ error: "Elegí la duración" })
      .refine((n) => (DURACIONES as readonly number[]).includes(n), "Elegí 60, 90 o 120 minutos"),
    nombreJugador: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres").max(60, "Máximo 60 caracteres"),
    telefono: z
      .string()
      .trim()
      .regex(/^[0-9+()\s-]{6,20}$/, "Usá solo números, espacios, +, - o paréntesis (6 a 20 caracteres)"),
    pagado: z.boolean(),
  })
  .refine((t) => !/^\d{2}:\d{2}$/.test(t.horaInicio) || aMinutos(t.horaInicio) + t.duracionMinutos <= 24 * 60, {
    message: "El turno tiene que terminar a las 24:00 como máximo",
    path: ["duracionMinutos"],
  });

// Al crear, además, la fecha no puede ser pasada (al editar sí, para poder corregir un turno viejo)
export const turnoNuevoFormSchema = turnoFormSchema.refine((t) => t.fecha >= hoyArgentina(), {
  message: "La fecha no puede ser pasada",
  path: ["fecha"],
});

export type TurnoFormValues = z.infer<typeof turnoFormSchema>;
