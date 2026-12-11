import type { Request, Response } from "express";
import type { SortOrder, Types } from "mongoose";
import type { z } from "zod";
import { TurnoModel } from "../models/turno.model.js";
import { CanchaModel } from "../models/cancha.model.js";
import { escapeRegex } from "../schemas/common.js";
import { FIN_DEL_DIA, aHora, aMinutos, hoyArgentina, type listTurnosQuerySchema } from "../schemas/turno.schema.js";
import { isAdmin } from "../middlewares/auth.middleware.js";

type ListQuery = z.infer<typeof listTurnosQuerySchema>;
type Horario = { cancha: Types.ObjectId | string; fecha: Date; horaInicio: string; duracionMinutos: number };

// El público ve que la cancha está ocupada, pero no quién reservó (sin nombreJugador, telefono ni pagado)
const CAMPOS_PUBLICOS = "cancha fecha horaInicio duracionMinutos";
const CANCHA = { path: "cancha", select: "nombre club activo", populate: { path: "club", select: "nombre" } };

const datosInvalidos = (res: Response, campo: string, mensaje: string) =>
  res.status(400).json({ error: "Datos inválidos", detalles: [{ campo, mensaje }] });

/** La cancha elegida tiene que existir y estar activa. */
async function validarCancha(canchaId: string | undefined, res: Response) {
  if (!canchaId) return true;
  const cancha = await CanchaModel.findById(canchaId).select("activo").lean();
  if (!cancha || !cancha.activo) {
    datosInvalidos(res, "cancha", "La cancha no existe o está dada de baja");
    return false;
  }
  return true;
}

/** El turno tiene que terminar a las 24:00 como máximo (si no, pasaría al día siguiente). */
function validarFin({ horaInicio, duracionMinutos }: Horario, res: Response) {
  if (aMinutos(horaInicio) + duracionMinutos > FIN_DEL_DIA) {
    datosInvalidos(res, "duracionMinutos", `Un turno que empieza a las ${horaInicio} puede durar hasta ${FIN_DEL_DIA - aMinutos(horaInicio)} minutos`);
    return false;
  }
  return true;
}

/**
 * Busca otro turno ACTIVO de la misma cancha y el mismo día que se pise con este.
 * Dos turnos se superponen si cada uno empieza antes de que termine el otro.
 * Al editar se pasa `excluirId` para no compararlo consigo mismo.
 */
async function buscarSuperpuesto(t: Horario, excluirId?: string) {
  const otros = await TurnoModel.find({
    cancha: t.cancha,
    fecha: t.fecha,
    activo: true,
    ...(excluirId && { _id: { $ne: excluirId } }),
  })
    .select("horaInicio duracionMinutos")
    .lean();
  const inicio = aMinutos(t.horaInicio);
  const fin = inicio + t.duracionMinutos;
  return otros.find((o) => {
    const oInicio = aMinutos(o.horaInicio);
    return inicio < oInicio + o.duracionMinutos && oInicio < fin;
  });
}

function conflicto(res: Response, fecha: Date, o: { horaInicio: string; duracionMinutos: number }) {
  const [a, m, d] = fecha.toISOString().slice(0, 10).split("-");
  const hasta = aHora(aMinutos(o.horaInicio) + o.duracionMinutos);
  return res.status(409).json({
    error: `La cancha ya tiene un turno el ${d}/${m}/${a} de ${o.horaInicio} a ${hasta}. Elegí otro horario.`,
  });
}

// GET /api/turnos
export async function listarTurnos(req: Request, res: Response) {
  const { page, limit, q, estado, cancha, fecha, desde, pagado, orden } = res.locals.query as ListQuery;
  const admin = isAdmin(req);

  const filtro: Record<string, unknown> =
    !admin || estado === "activos" ? { activo: true } : estado === "inactivos" ? { activo: false } : {};
  const and: Record<string, unknown>[] = [];
  if (!admin) {
    // Público: solo turnos de hoy en adelante y de canchas activas
    and.push({ cancha: { $in: await CanchaModel.find({ activo: true }).distinct("_id") } });
    and.push({ fecha: { $gte: new Date(`${hoyArgentina()}T00:00:00.000Z`) } });
  }
  if (cancha) and.push({ cancha });
  if (fecha) and.push({ fecha });
  if (desde) and.push({ fecha: { $gte: desde } });
  if (admin && pagado) filtro.pagado = pagado === "true";
  if (admin && q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filtro.$or = [{ nombreJugador: rx }, { telefono: rx }];
  }
  if (and.length) filtro.$and = and;

  const sort: Record<string, SortOrder> = orden === "recientes" ? { createdAt: -1 } : { fecha: 1, horaInicio: 1 };

  const consulta = TurnoModel.find(filtro).populate(CANCHA).sort(sort).skip((page - 1) * limit).limit(limit);
  if (!admin) consulta.select(CAMPOS_PUBLICOS);
  const [data, total] = await Promise.all([consulta.lean(), TurnoModel.countDocuments(filtro)]);
  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

// GET /api/turnos/:id
export async function obtenerTurno(req: Request, res: Response) {
  const admin = isAdmin(req);
  const consulta = TurnoModel.findById(req.params.id).populate(CANCHA);
  if (!admin) consulta.select(CAMPOS_PUBLICOS + " activo");
  const turno = await consulta.lean();
  const canchaActiva = (turno?.cancha as unknown as { activo?: boolean } | null)?.activo;
  if (!turno || (!admin && (!turno.activo || !canchaActiva))) return res.status(404).json({ error: "Turno no encontrado" });
  if (!admin) delete (turno as { activo?: boolean }).activo;
  res.json(turno);
}

// POST /api/turnos
export async function crearTurno(req: Request, res: Response) {
  if (!(await validarCancha(req.body.cancha, res))) return;
  if (!validarFin(req.body, res)) return;
  const otro = await buscarSuperpuesto(req.body);
  if (otro) return conflicto(res, req.body.fecha, otro);

  const turno = await TurnoModel.create({ ...req.body, creadoPor: req.user!.id });
  await turno.populate(CANCHA);
  res.status(201).json(turno);
}

// PUT / PATCH /api/turnos/:id
export async function actualizarTurno(req: Request, res: Response) {
  const id = req.params.id as string;
  const actual = await TurnoModel.findById(id).lean();
  if (!actual) return res.status(404).json({ error: "Turno no encontrado" });
  if (!(await validarCancha(req.body.cancha, res))) return;

  // Lo que el turno va a quedar siendo: lo que llega en el body, y lo que no llega se mantiene
  const final: Horario = {
    cancha: req.body.cancha ?? actual.cancha,
    fecha: req.body.fecha ?? actual.fecha,
    horaInicio: req.body.horaInicio ?? actual.horaInicio,
    duracionMinutos: req.body.duracionMinutos ?? actual.duracionMinutos,
  };
  if (!validarFin(final, res)) return;
  // Si queda activo (incluye reactivar con { activo: true }), no puede pisarse con otro turno activo
  if (req.body.activo ?? actual.activo) {
    const otro = await buscarSuperpuesto(final, id);
    if (otro) return conflicto(res, final.fecha, otro);
  }

  const turno = await TurnoModel.findByIdAndUpdate(id, req.body, { new: true, runValidators: true }).populate(CANCHA).lean();
  if (!turno) return res.status(404).json({ error: "Turno no encontrado" });
  res.json(turno);
}

// DELETE /api/turnos/:id                  → baja lógica (activo = false), 200
// DELETE /api/turnos/:id?permanente=true  → baja física (se borra de la base), 204
export async function eliminarTurno(req: Request, res: Response) {
  if (req.query.permanente === "true") {
    const borrado = await TurnoModel.findByIdAndDelete(req.params.id).lean();
    if (!borrado) return res.status(404).json({ error: "Turno no encontrado" });
    return res.status(204).send();
  }
  const turno = await TurnoModel.findByIdAndUpdate(req.params.id, { activo: false }, { new: true }).lean();
  if (!turno) return res.status(404).json({ error: "Turno no encontrado" });
  res.json({ mensaje: "Turno dado de baja", turno });
}
