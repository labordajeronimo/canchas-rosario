import type { Request, Response } from "express";
import type { SortOrder } from "mongoose";
import type { z } from "zod";
import { CanchaModel } from "../models/cancha.model.js";
import { ClubModel } from "../models/club.model.js";
import { TurnoModel } from "../models/turno.model.js";
import { escapeRegex } from "../schemas/common.js";
import type { listCanchasQuerySchema } from "../schemas/cancha.schema.js";
import { isAdmin } from "../middlewares/auth.middleware.js";

type ListQuery = z.infer<typeof listCanchasQuerySchema>;
const CLUB_FIELDS = "nombre direccion activo";

/** Filtro de estado: el público solo ve canchas activas de clubes activos. */
async function filtroEstado(req: Request, estado: ListQuery["estado"]) {
  if (!isAdmin(req) || estado === "activos") {
    const clubesActivos = await ClubModel.find({ activo: true }).distinct("_id");
    return { activo: true, club: { $in: clubesActivos } };
  }
  return estado === "inactivos" ? { activo: false } : {};
}

/** El club elegido tiene que existir y estar activo. */
async function validarClub(clubId: string | undefined, res: Response) {
  if (!clubId) return true;
  const club = await ClubModel.findById(clubId).select("activo").lean();
  if (!club || !club.activo) {
    res.status(400).json({ error: "Datos inválidos", detalles: [{ campo: "club", mensaje: "El club no existe o está dado de baja" }] });
    return false;
  }
  return true;
}

// GET /api/canchas
export async function listarCanchas(req: Request, res: Response) {
  const { page, limit, q, estado, club, techada, superficie, precioMax, orden } = res.locals.query as ListQuery;

  const filtro: Record<string, unknown> = await filtroEstado(req, estado);
  const and: Record<string, unknown>[] = [];
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    const clubesQueCoinciden = await ClubModel.find({ $or: [{ nombre: rx }, { direccion: rx }] }).distinct("_id");
    and.push({ $or: [{ nombre: rx }, { club: { $in: clubesQueCoinciden } }] });
  }
  if (club) and.push({ club });
  if (techada) filtro.techada = techada === "true";
  if (superficie) filtro.superficie = superficie;
  if (precioMax) filtro.precioPorHora = { $lte: precioMax };
  if (and.length) filtro.$and = and;

  const sort: Record<string, SortOrder> =
    orden === "precio-asc" ? { precioPorHora: 1 } : orden === "precio-desc" ? { precioPorHora: -1 } : { createdAt: -1 };

  const [data, total] = await Promise.all([
    CanchaModel.find(filtro).populate("club", CLUB_FIELDS).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    CanchaModel.countDocuments(filtro),
  ]);
  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

// GET /api/canchas/:id
export async function obtenerCancha(req: Request, res: Response) {
  const cancha = await CanchaModel.findById(req.params.id).populate("club", CLUB_FIELDS).lean();
  const club = cancha?.club as unknown as { activo?: boolean } | null;
  const visible = cancha && (isAdmin(req) || (cancha.activo && club?.activo));
  if (!visible) return res.status(404).json({ error: "Cancha no encontrada" });
  res.json(cancha);
}

// POST /api/canchas
export async function crearCancha(req: Request, res: Response) {
  if (!(await validarClub(req.body.club, res))) return;
  const cancha = await CanchaModel.create({ ...req.body, creadoPor: req.user!.id });
  await cancha.populate("club", CLUB_FIELDS);
  res.status(201).json(cancha);
}

// PUT / PATCH /api/canchas/:id
export async function actualizarCancha(req: Request, res: Response) {
  if (!(await validarClub(req.body.club, res))) return;
  const cancha = await CanchaModel.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate("club", CLUB_FIELDS)
    .lean();
  if (!cancha) return res.status(404).json({ error: "Cancha no encontrada" });
  res.json(cancha);
}

// DELETE /api/canchas/:id            → baja lógica (activo = false), 200
// DELETE /api/canchas/:id?permanente=true → baja física (se borra de la base), 204; 409 si tiene turnos
export async function eliminarCancha(req: Request, res: Response) {
  if (req.query.permanente === "true") {
    const cancha = await CanchaModel.findById(req.params.id).select("_id").lean();
    if (!cancha) return res.status(404).json({ error: "Cancha no encontrada" });
    const turnos = await TurnoModel.countDocuments({ cancha: cancha._id });
    if (turnos > 0) {
      return res.status(409).json({
        error: `No se puede eliminar definitivamente: la cancha tiene ${turnos} turno(s) cargado(s). Eliminalos primero o dala de baja.`,
      });
    }
    await CanchaModel.deleteOne({ _id: cancha._id });
    return res.status(204).send();
  }
  const cancha = await CanchaModel.findByIdAndUpdate(req.params.id, { activo: false }, { new: true }).lean();
  if (!cancha) return res.status(404).json({ error: "Cancha no encontrada" });
  res.json({ mensaje: "Cancha dada de baja", cancha });
}
