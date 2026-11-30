import type { NextFunction, Request, Response } from "express";
import multer from "multer";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: "Ruta no encontrada" });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof multer.MulterError) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "La imagen supera los 5 MB" : "No se pudo procesar el archivo";
    return res.status(400).json({ error: msg });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ error: "El cuerpo de la petición no es un JSON válido" });
  }
  // Índice único de Mongo (por ejemplo, nombre de club repetido)
  if (typeof err === "object" && err && "code" in err && (err as { code: number }).code === 11000) {
    return res.status(409).json({ error: "Ya existe un registro con ese nombre" });
  }
  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
}
