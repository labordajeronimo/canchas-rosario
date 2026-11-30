import type { Request, Response } from "express";
import { r2Configurado, subirImagen, TIPOS_PERMITIDOS } from "../lib/r2.js";

// POST /api/uploads  (multipart/form-data, campo "imagen", opcional "carpeta" = canchas | clubes)
export async function subirImagenController(req: Request, res: Response) {
  if (!r2Configurado) return res.status(503).json({ error: "El almacenamiento de imágenes no está configurado" });
  const file = req.file;
  if (!file) return res.status(400).json({ error: "Falta la imagen (campo 'imagen')" });
  if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
    return res.status(400).json({ error: "Formato no permitido. Usá JPG, PNG o WEBP" });
  }
  const carpeta = req.body?.carpeta === "clubes" ? "clubes" : "canchas";
  const url = await subirImagen(file.buffer, file.mimetype, carpeta);
  res.status(201).json({ url });
}
