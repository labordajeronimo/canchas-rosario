/**
 * Carga los usuarios de prueba (admin y user) y datos de ejemplo de clubes, canchas y turnos.
 *
 *   npm run seed            → crea lo que falte (no toca datos existentes)
 *   npm run seed -- --reset → borra clubes, canchas y turnos y los vuelve a cargar (los usuarios se mantienen)
 */
import mongoose from "mongoose";
import { auth } from "../lib/auth.js";
import { authDb, connectDB, mongoClient } from "../lib/db.js";
import { CanchaModel } from "../models/cancha.model.js";
import { ClubModel } from "../models/club.model.js";
import { TurnoModel } from "../models/turno.model.js";
import { hoyArgentina } from "../schemas/turno.schema.js";

async function ensureUser(email: string, password: string, name: string, role: "admin" | "user") {
  const users = authDb.collection("user");
  if (!(await users.findOne({ email }))) {
    await auth.api.signUpEmail({ body: { email, password, name } });
    console.log(`👤 Usuario creado: ${email}`);
  } else {
    console.log(`👤 Ya existía: ${email}`);
  }
  await users.updateOne({ email }, { $set: { role } });
  console.log(`   rol → ${role}`);
}

const clubes = [
  { nombre: "Pádel Oroño", direccion: "Bv. Oroño 1500, Rosario", telefono: "341 421-5500", fechaApertura: new Date("2016-04-12"), estacionamiento: false, vestuarios: true },
  { nombre: "Club Fisherton", direccion: "Av. Eva Perón 8200, Rosario", telefono: "341 456-1200", fechaApertura: new Date("2009-09-01"), estacionamiento: true, vestuarios: true },
  { nombre: "La Pared Pádel", direccion: "Mendoza 3200, Rosario", telefono: "341 438-0922", fechaApertura: new Date("2012-03-20"), estacionamiento: false, vestuarios: false },
  { nombre: "Costanera Pádel", direccion: "Av. de la Costa 500, Rosario", telefono: "341 590-3311", fechaApertura: new Date("2022-11-05"), estacionamiento: true, vestuarios: true },
  { nombre: "Arroyito Pádel", direccion: "Av. Alberdi 900, Rosario", telefono: "341 455-7788", fechaApertura: new Date("2014-07-18"), estacionamiento: false, vestuarios: true },
  { nombre: "Funes Pádel Center", direccion: "Ruta 9 km 315, Funes", telefono: "341 493-6600", fechaApertura: new Date("2023-12-01"), estacionamiento: true, vestuarios: true },
  { nombre: "Echesortu Pádel", direccion: "Mendoza 4900, Rosario", telefono: "341 432-1045", fechaApertura: new Date("2018-02-10"), estacionamiento: false, vestuarios: true },
];

type CanchaSeed = { nombre: string; club: string; precioPorHora: number; techada: boolean; superficie: "cesped-sintetico" | "cemento"; paredes: "blindex" | "muro"; fechaInauguracion: Date };
const canchas: CanchaSeed[] = [
  { nombre: "Cancha 1", club: "Pádel Oroño", precioPorHora: 18000, techada: true, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2016-04-12") },
  { nombre: "Cancha 2", club: "Pádel Oroño", precioPorHora: 18000, techada: true, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2021-03-15") },
  { nombre: "Cancha Central", club: "Club Fisherton", precioPorHora: 15000, techada: false, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2019-11-02") },
  { nombre: "Cancha Techada", club: "Club Fisherton", precioPorHora: 17500, techada: true, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2020-06-01") },
  { nombre: "Cancha 3", club: "La Pared Pádel", precioPorHora: 12000, techada: true, superficie: "cemento", paredes: "muro", fechaInauguracion: new Date("2015-06-20") },
  { nombre: "Cancha Río", club: "Costanera Pádel", precioPorHora: 20000, techada: false, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2023-09-10") },
  { nombre: "Cancha Norte", club: "Arroyito Pádel", precioPorHora: 13000, techada: false, superficie: "cemento", paredes: "muro", fechaInauguracion: new Date("2017-01-08") },
  { nombre: "Cancha Panorámica", club: "Funes Pádel Center", precioPorHora: 22000, techada: true, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2024-04-01") },
  { nombre: "Cancha 2", club: "Funes Pádel Center", precioPorHora: 19000, techada: true, superficie: "cesped-sintetico", paredes: "blindex", fechaInauguracion: new Date("2024-04-01") },
  { nombre: "Cancha Barrio", club: "Echesortu Pádel", precioPorHora: 14000, techada: true, superficie: "cesped-sintetico", paredes: "muro", fechaInauguracion: new Date("2018-02-10") },
];

// Turnos de ejemplo: `cancha` es la posición en la lista de canchas activas y `enDias`, cuántos días después de hoy.
// Se reparten en los próximos ~2 meses para que la vista pública ("Turnos ocupados") no quede vacía con el paso
// de los días. Están armados para no superponerse aunque haya una sola cancha: solo el día 1 tiene varios, seguidos.
const turnos = [
  { cancha: 0, enDias: 1, horaInicio: "18:00", duracionMinutos: 90, nombreJugador: "Martina Gómez", telefono: "341 555-0101", pagado: true },
  { cancha: 0, enDias: 1, horaInicio: "19:30", duracionMinutos: 60, nombreJugador: "Lucas Fernández", telefono: "341 555-0102", pagado: false },
  { cancha: 1, enDias: 1, horaInicio: "20:30", duracionMinutos: 120, nombreJugador: "Sofía Romero", telefono: "341 555-0103", pagado: true },
  { cancha: 2, enDias: 4, horaInicio: "09:00", duracionMinutos: 60, nombreJugador: "Juan Pérez", telefono: "341 555-0104", pagado: false },
  { cancha: 3, enDias: 9, horaInicio: "21:00", duracionMinutos: 90, nombreJugador: "Camila Díaz", telefono: "341 555-0105", pagado: false },
  { cancha: 4, enDias: 16, horaInicio: "17:30", duracionMinutos: 90, nombreJugador: "Tomás Acosta", telefono: "341 555-0106", pagado: true },
  { cancha: 0, enDias: 25, horaInicio: "22:00", duracionMinutos: 120, nombreJugador: "Valentina Ruiz", telefono: "341 555-0107", pagado: false },
  { cancha: 1, enDias: 35, horaInicio: "10:00", duracionMinutos: 60, nombreJugador: "Nicolás Herrera", telefono: "341 555-0108", pagado: true },
  { cancha: 2, enDias: 50, horaInicio: "19:00", duracionMinutos: 90, nombreJugador: "Julieta Sosa", telefono: "341 555-0109", pagado: false },
  { cancha: 3, enDias: 70, horaInicio: "20:00", duracionMinutos: 120, nombreJugador: "Federico Molina", telefono: "341 555-0110", pagado: false },
];

async function cargarTurnos() {
  // Solo se cargan si no hay turnos activos de hoy en adelante: así, si los de ejemplo ya pasaron,
  // volver a correr el seed carga nuevos (y los viejos quedan como historial, sin superponerse con estos).
  const hoyFecha = new Date(`${hoyArgentina()}T00:00:00.000Z`);
  if ((await TurnoModel.countDocuments({ activo: true, fecha: { $gte: hoyFecha } })) > 0) {
    console.log("Ya había turnos próximos cargados: no se agregaron ejemplos");
    return;
  }
  const canchasActivas = await CanchaModel.find({ activo: true }).sort({ createdAt: 1 }).select("_id").lean();
  if (!canchasActivas.length) {
    console.log("No hay canchas activas: no se cargaron turnos de ejemplo");
    return;
  }
  const hoy = hoyFecha.getTime();
  const unDia = 24 * 60 * 60 * 1000;
  await TurnoModel.insertMany(
    turnos.map(({ cancha, enDias, ...t }) => ({
      ...t,
      cancha: canchasActivas[cancha % canchasActivas.length]._id,
      fecha: new Date(hoy + enDias * unDia),
    })),
  );
  console.log(`📅 ${turnos.length} turnos de ejemplo cargados`);
}

async function main() {
  const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL, SEED_USER_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD || !SEED_USER_EMAIL || !SEED_USER_PASSWORD) {
    throw new Error("Completá SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL y SEED_USER_PASSWORD en el .env");
  }
  await connectDB();

  await ensureUser(SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, "Admin Canchas", "admin");
  await ensureUser(SEED_USER_EMAIL, SEED_USER_PASSWORD, "Usuario Común", "user");

  if (process.argv.includes("--reset")) {
    await Promise.all([TurnoModel.deleteMany({}), CanchaModel.deleteMany({}), ClubModel.deleteMany({})]);
    console.log("🧹 Clubes, canchas y turnos borrados");
  }

  if ((await ClubModel.countDocuments()) === 0) {
    const creados = await ClubModel.insertMany(clubes);
    const idPorNombre = new Map(creados.map((c) => [c.nombre, c._id]));
    await CanchaModel.insertMany(canchas.map((c) => ({ ...c, club: idPorNombre.get(c.club) })));
    console.log(`🏟️  ${creados.length} clubes y 🎾 ${canchas.length} canchas de ejemplo cargados`);
  } else {
    console.log("Ya había clubes cargados: no se agregaron ejemplos (usá --reset para recargarlos)");
  }

  await cargarTurnos();

  await mongoose.disconnect();
  await mongoClient.close();
}

main().catch(async (err) => {
  console.error(err);
  await mongoClient.close().catch(() => {});
  process.exit(1);
});
