import { Router } from "express";
import { authMiddleware, optionalAuth, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody, validateId, validateQuery } from "../middlewares/validate.js";
import { createCanchaSchema, listCanchasQuerySchema, updateCanchaSchema } from "../schemas/cancha.schema.js";
import * as ctrl from "../controllers/canchas.controller.js";

const router = Router();
const soloAdmin = [authMiddleware, requireRole("admin")];

// Lectura: pública (el admin además puede ver las dadas de baja con ?estado=inactivos|todos)
router.get("/", optionalAuth, validateQuery(listCanchasQuerySchema), ctrl.listarCanchas);
router.get("/:id", validateId("Cancha"), optionalAuth, ctrl.obtenerCancha);

// Escritura: solo admin
router.post("/", ...soloAdmin, validateBody(createCanchaSchema), ctrl.crearCancha);
router.put("/:id", ...soloAdmin, validateId("Cancha"), validateBody(updateCanchaSchema), ctrl.actualizarCancha);
router.patch("/:id", ...soloAdmin, validateId("Cancha"), validateBody(updateCanchaSchema), ctrl.actualizarCancha);
router.delete("/:id", ...soloAdmin, validateId("Cancha"), ctrl.eliminarCancha);

export default router;
