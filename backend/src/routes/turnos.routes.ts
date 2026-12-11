import { Router } from "express";
import { authMiddleware, optionalAuth, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody, validateId, validateQuery } from "../middlewares/validate.js";
import { createTurnoSchema, listTurnosQuerySchema, updateTurnoSchema } from "../schemas/turno.schema.js";
import * as ctrl from "../controllers/turnos.controller.js";

const router = Router();
const soloAdmin = [authMiddleware, requireRole("admin")];

// Lectura pública (optionalAuth: si quien pide es admin, ve también los datos personales y las bajas)
router.get("/", optionalAuth, validateQuery(listTurnosQuerySchema), ctrl.listarTurnos);
router.get("/:id", validateId("Turno"), optionalAuth, ctrl.obtenerTurno);

// Escritura: solo admin
router.post("/", ...soloAdmin, validateBody(createTurnoSchema), ctrl.crearTurno);
router.put("/:id", ...soloAdmin, validateId("Turno"), validateBody(updateTurnoSchema), ctrl.actualizarTurno);
router.patch("/:id", ...soloAdmin, validateId("Turno"), validateBody(updateTurnoSchema), ctrl.actualizarTurno);
router.delete("/:id", ...soloAdmin, validateId("Turno"), ctrl.eliminarTurno);

export default router;
