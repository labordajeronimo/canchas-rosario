import type { NextFunction, Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import type { ZodType } from "zod";

function detalles(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.map((i) => ({ campo: i.path.join(".") || "(body)", mensaje: i.message }));
}

/** Valida req.body con Zod. Si falla responde 400 con el detalle por campo. */
export function validateBody(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Datos inválidos", detalles: detalles(result.error.issues) });
    }
    req.body = result.data;
    next();
  };
}

/** Valida req.query con Zod y deja el resultado tipado en res.locals.query. */
export function validateQuery(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({ error: "Parámetros inválidos", detalles: detalles(result.error.issues) });
    }
    res.locals.query = result.data;
    next();
  };
}

/** 404 si el :id no tiene formato de ObjectId (no puede existir). */
export function validateId(entidad: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ error: `${entidad} no encontrada` });
    next();
  };
}
