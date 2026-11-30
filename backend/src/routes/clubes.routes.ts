import { Router } from "express";
import { authMiddleware, optionalAuth, requireRole } from "../middlewares/auth.middleware.js";
import { validateBody, validateId, validateQuery } from "../middlewares/validate.js";
import { createClubSchema, listClubesQuerySchema, updateClubSchema } from "../schemas/club.schema.js";
import * as ctrl from "../controllers/clubes.controller.js";

const router = Router();
const soloAdmin = [authMiddleware, requireRole("admin")];

router.get("/", optionalAuth, validateQuery(listClubesQuerySchema), ctrl.listarClubes);
router.get("/:id", validateId("Club"), optionalAuth, ctrl.obtenerClub);

router.post("/", ...soloAdmin, validateBody(createClubSchema), ctrl.crearClub);
router.put("/:id", ...soloAdmin, validateId("Club"), validateBody(updateClubSchema), ctrl.actualizarClub);
router.patch("/:id", ...soloAdmin, validateId("Club"), validateBody(updateClubSchema), ctrl.actualizarClub);
router.delete("/:id", ...soloAdmin, validateId("Club"), ctrl.eliminarClub);

export default router;
