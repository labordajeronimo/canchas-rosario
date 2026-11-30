import { Router } from "express";
import multer from "multer";
import { authMiddleware, requireRole } from "../middlewares/auth.middleware.js";
import { subirImagenController } from "../controllers/uploads.controller.js";

const router = Router();
// En memoria: el archivo pasa directo a R2, nunca se guarda en el servidor ni en Mongo
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.post("/", authMiddleware, requireRole("admin"), upload.single("imagen"), subirImagenController);

export default router;
