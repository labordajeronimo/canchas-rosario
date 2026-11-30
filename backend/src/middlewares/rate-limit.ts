import type { NextFunction, Request, Response } from "express";

/** Límite simple en memoria por usuario (protege la cuota gratuita de Gemini). */
export function rateLimit({ max, ventanaMs }: { max: number; ventanaMs: number }) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.user?.id ?? req.ip ?? "anon";
    const ahora = Date.now();
    const recientes = (hits.get(key) ?? []).filter((t) => ahora - t < ventanaMs);
    if (recientes.length >= max) {
      return res.status(429).json({ error: "Hiciste muchas consultas seguidas. Esperá unos minutos." });
    }
    recientes.push(ahora);
    hits.set(key, recientes);
    next();
  };
}
