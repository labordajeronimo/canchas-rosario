import { z } from "zod";
import { isValidObjectId } from "mongoose";
import { DURACIONES } from "../models/turno.model.js";
import { objectId, paginacion, telefono } from "./common.js";

export const HORA_APERTURA = 8 * 60;        // 08:00 (primer inicio posible)
export const HORA_ULTIMO_INICIO = 23 * 60;  // 23:00 (último inicio posible)
export const FIN_DEL_DIA = 24 * 60;         // el turno tiene que terminar a las 24:00 como máximo

/** "18:30" → 1110 (minutos desde las 00:00) */
export const aMinutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

/** 1110 → "18:30" */
export const aHora = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

/** Fecha de hoy en Argentina como "AAAA-MM-DD" (el servidor corre en UTC) */
export const hoyArgentina = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());

/**
 * Un día: acepta "AAAA-MM-DD" (o un ISO que empiece así) y lo guarda como ese día a las 00:00 UTC,
 * para que dos turnos del mismo día tengan exactamente la misma fecha y se puedan comparar con igualdad.
 */
const dia = z
  .string({ error: "La fecha es obligatoria" })
  .regex(/^\d{4}-\d{2}-\d{2}/, "La fecha debe tener formato AAAA-MM-DD")
  .transform((s) => s.slice(0, 10))
  .refine((s) => {
    const d = new Date(`${s}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "La fecha no es válida")
  .transform((s) => new Date(`${s}T00:00:00.000Z`));

const horaInicio = z
  .string({ error: "La hora de inicio es obligatoria" })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "La hora debe tener formato HH:mm")
  .refine((h) => aMinutos(h) >= HORA_APERTURA && aMinutos(h) <= HORA_ULTIMO_INICIO, "La hora de inicio debe estar entre 08:00 y 23:00");

const duracionMinutos = z.coerce
  .number({ error: "La duración debe ser un número" })
  .refine((n) => (DURACIONES as readonly number[]).includes(n), "La duración debe ser de 60, 90 o 120 minutos");

// Campos comunes SIN defaults: si `pagado` tuviera default, un PATCH parcial lo volvería a false sin querer
const turnoBase = z
  .object({
    cancha: objectId("La cancha"),
    fecha: dia,
    horaInicio,
    duracionMinutos,
    nombreJugador: z
      .string({ error: "El nombre del jugador es obligatorio" })
      .trim()
      .min(3, "El nombre del jugador debe tener al menos 3 caracteres")
      .max(60, "El nombre del jugador puede tener hasta 60 caracteres"),
    telefono,
    pagado: z.boolean({ error: "pagado debe ser true o false" }),
  })
  .strict();

// POST: todo obligatorio salvo `pagado` (false por defecto) y la fecha no puede ser pasada
export const createTurnoSchema = turnoBase
  .extend({ pagado: z.boolean({ error: "pagado debe ser true o false" }).default(false) })
  .refine((t) => t.fecha.toISOString().slice(0, 10) >= hoyArgentina(), {
    message: "La fecha del turno no puede ser pasada",
    path: ["fecha"],
  });

// PATCH/PUT: campos opcionales (al menos uno). `activo` permite reactivar una baja lógica.
export const updateTurnoSchema = turnoBase
  .partial()
  .extend({ activo: z.boolean({ error: "activo debe ser true o false" }).optional() })
  .refine((data) => Object.keys(data).length > 0, { message: "Enviá al menos un campo para actualizar" });

export const listTurnosQuerySchema = z.object({
  ...paginacion,
  cancha: z.string().refine((v) => isValidObjectId(v), "La cancha no es un id válido").optional(),
  fecha: dia.optional(),
  desde: dia.optional(), // turnos de ese día en adelante (por ejemplo, los próximos de una cancha)
  pagado: z.enum(["true", "false"]).optional(), // solo lo respeta el backend si quien pide es admin
  orden: z.enum(["proximos", "recientes"]).default("proximos"),
});
