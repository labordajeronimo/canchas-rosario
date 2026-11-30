import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = Router();

// GET /api/me — usuario de la sesión actual
router.get("/", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

export default router;
