import type { Request, Response } from "express";
import { z } from "zod";
import { agenteConfigurado, preguntarAlAgente } from "../lib/agent.js";

export const agenteSchema = z.object({
  mensajes: z
    .array(
      z.object({
        rol: z.enum(["user", "assistant"]),
        contenido: z.string().trim().min(1, "El mensaje no puede estar vacío").max(1000, "Máximo 1000 caracteres"),
      }),
    )
    .min(1, "Enviá al menos un mensaje")
    .max(20, "La conversación es demasiado larga: empezá una nueva")
    .refine((m) => m[m.length - 1].rol === "user", "El último mensaje tiene que ser del usuario"),
});

// POST /api/agente
export async function consultarAgente(req: Request, res: Response) {
  if (!agenteConfigurado) return res.status(503).json({ error: "El asistente no está configurado" });
  try {
    const resultado = await preguntarAlAgente(req.body.mensajes);
    res.json(resultado);
  } catch (err) {
    console.error("[agente]", err);
    const status = (err as { status?: number }).status;
    if (status === 429) return res.status(429).json({ error: "El asistente recibió muchas consultas. Probá en un minuto." });
    res.status(502).json({ error: "El asistente no pudo responder. Probá de nuevo." });
  }
}
