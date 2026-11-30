import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { SerializedError } from "@reduxjs/toolkit";

export function formatPrecio(n: number) {
  return n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
}

export function formatFecha(iso: string) {
  // Las fechas se guardan a medianoche UTC: se muestran en UTC para no correr un día
  return new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC", day: "2-digit", month: "long", year: "numeric" });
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
