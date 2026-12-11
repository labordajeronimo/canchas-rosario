import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { SerializedError } from "@reduxjs/toolkit";

export function formatPrecio(n: number) {
  return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}

export function formatFecha(iso: string) {
  // Las fechas se guardan a medianoche UTC: se muestran en UTC para no correr un día
  return new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" });
}

/** "sábado 12 de diciembre" (en UTC, igual que formatFecha) */
export function formatDia(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
}

/** "18:00" + 90 → "19:30" */
export function horaFin(horaInicio: string, duracionMinutos: number) {
  const [h, m] = horaInicio.split(":").map(Number);
  const fin = h * 60 + m + duracionMinutos;
  return `${String(Math.floor(fin / 60)).padStart(2, "0")}:${String(fin % 60).padStart(2, "0")}`;
}

/** 90 → "1 h 30 min" */
export function formatDuracion(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
}

/** Fecha de hoy en Argentina como "AAAA-MM-DD" */
export function hoyArgentina() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
}

export interface DetalleError {
  campo: string;
  mensaje: string;
}

type RtkError = FetchBaseQueryError | SerializedError | undefined;

/** Mensaje legible a partir de un error de RTK Query. */
export function mensajeError(err: RtkError, porDefecto = "Ocurrió un error inesperado") {
  if (!err) return porDefecto;
  if ("status" in err) {
    if (err.status === "FETCH_ERROR") return "No se pudo conectar con el servidor. Revisá tu conexión.";
    const data = err.data as { error?: string } | undefined;
    return data?.error ?? porDefecto;
  }
  return err.message ?? porDefecto;
}

/** Errores por campo que devuelve el backend en un 400 de Zod. */
export function detallesError(err: RtkError): DetalleError[] {
  if (err && "status" in err) {
    const data = err.data as { detalles?: DetalleError[] } | undefined;
    return data?.detalles ?? [];
  }
  return [];
}

export function statusError(err: RtkError) {
  return err && "status" in err ? err.status : undefined;
}
