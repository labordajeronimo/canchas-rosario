import type { Request, Response } from "express";
import type { SortOrder } from "mongoose";
import type { z } from "zod";
import { ClubModel } from "../models/club.model.js";
import { CanchaModel } from "../models/cancha.model.js";
import { escapeRegex } from "../schemas/common.js";
import type { listClubesQuerySchema } from "../schemas/club.schema.js";
import { isAdmin } from "../middlewares/auth.middleware.js";

type ListQuery = z.infer<typeof listClubesQuerySchema>;

/** Cantidad de canchas activas por club (para mostrar en el listado). */
async function contarCanchas(ids: unknown[]) {
  const conteo = await CanchaModel.aggregate<{ _id: unknown; total: number }>([
    { $match: { club: { $in: ids }, activo: true } },
    { $group: { _id: "$club", total: { $sum: 1 } } },
  ]);
  return new Map(conteo.map((c) => [String(c._id), c.total]));
}

// GET /api/clubes
export async function listarClubes(req: Request, res: Response) {
  const { page, limit, q, estado, estacionamiento, orden } = res.locals.query as ListQuery;

  const filtro: Record<string, unknown> =
    !isAdmin(req) || estado === "activos" ? { activo: true } : estado === "inactivos" ? { activo: false } : {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filtro.$or = [{ nombre: rx }, { direccion: rx }];
  }
  if (estacionamiento) filtro.estacionamiento = estacionamiento === "true";

  const sort: Record<string, SortOrder> =
    orden === "recientes" ? { fechaApertura: -1 } : orden === "antiguos" ? { fechaApertura: 1 } : { nombre: 1 };

  const [clubes, total] = await Promise.all([
    ClubModel.find(filtro).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    ClubModel.countDocuments(filtro),
  ]);
  const conteo = await contarCanchas(clubes.map((c) => c._id));
  const data = clubes.map((c) => ({ ...c, cantidadCanchas: conteo.get(String(c._id)) ?? 0 }));

  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

// GET /api/clubes/:id
export async function obtenerClub(req: Request, res: Response) {
  const club = await ClubModel.findById(req.params.id).lean();
  if (!club || (!club.activo && !isAdmin(req))) return res.status(404).json({ error: "Club no encontrado" });
  const conteo = await contarCanchas([club._id]);
  res.json({ ...club, cantidadCanchas: conteo.get(String(club._id)) ?? 0 });
}

// POST /api/clubes
export async function crearClub(req: Request, res: Response) {
  const club = await ClubModel.create({ ...req.body, creadoPor: req.user!.id });
  res.status(201).json(club);
}

// PUT / PATCH /api/clubes/:id
export async function actualizarClub(req: Request, res: Response) {
  const club = await ClubModel.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).lean();
  if (!club) return res.status(404).json({ error: "Club no encontrado" });
  res.json(club);
}

// DELETE /api/clubes/:id                  → baja lógica (sus canchas dejan de verse en la vista pública)
// DELETE /api/clubes/:id?permanente=true  → baja física; 409 si todavía tiene canchas asociadas
export async function eliminarClub(req: Request, res: Response) {
  if (req.query.permanente === "true") {
    const club = await ClubModel.findById(req.params.id).select("_id").lean();
    if (!club) return res.status(404).json({ error: "Club no encontrado" });
    const canchas = await CanchaModel.countDocuments({ club: club._id });
    if (canchas > 0) {
      return res.status(409).json({
        error: `No se puede eliminar definitivamente: el club tiene ${canchas} cancha(s) asociada(s). Eliminalas o pasalas a otro club primero.`,
      });
    }
    await ClubModel.deleteOne({ _id: club._id });
    return res.status(204).send();
  }
  const club = await ClubModel.findByIdAndUpdate(req.params.id, { activo: false }, { new: true }).lean();
  if (!club) return res.status(404).json({ error: "Club no encontrado" });
  res.json({ mensaje: "Club dado de baja", club });
}
