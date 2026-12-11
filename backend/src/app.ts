import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { env } from "./lib/env.js";
import { swaggerSpec } from "./docs/swagger.js";
import canchasRoutes from "./routes/canchas.routes.js";
import clubesRoutes from "./routes/clubes.routes.js";
import turnosRoutes from "./routes/turnos.routes.js";
import uploadsRoutes from "./routes/uploads.routes.js";
import agenteRoutes from "./routes/agente.routes.js";
import meRoutes from "./routes/me.routes.js";
import { errorHandler, notFound } from "./middlewares/error.js";

export const app = express();

// Render está detrás de un proxy: necesario para cookies "secure" e IP real
app.set("trust proxy", 1);

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));

// Better Auth va ANTES de express.json() (lee el body por su cuenta)
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// Documentación Swagger 2.0
app.get("/api/docs.json", (_req, res) => {
  res.json(swaggerSpec);
});
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: "Canchas Rosario API" }));

app.use("/api/canchas", canchasRoutes);
app.use("/api/clubes", clubesRoutes);
app.use("/api/turnos", turnosRoutes);
app.use("/api/uploads", uploadsRoutes);
app.use("/api/agente", agenteRoutes);
app.use("/api/me", meRoutes);

app.use(notFound);
app.use(errorHandler);
