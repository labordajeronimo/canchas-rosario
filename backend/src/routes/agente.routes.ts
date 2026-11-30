import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validate.js";
import { rateLimit } from "../middlewares/rate-limit.js";
import { agenteSchema, consultarAgente } from "../controllers/agente.controller.js";

const router = Router();

// Cualquier usuario logueado (user o admin) puede usar el asistente
router.post("/", authMiddleware, rateLimit({ max: 20, ventanaMs: 10 * 60 * 1000 }), validateBody(agenteSchema), consultarAgente);

export default router;
