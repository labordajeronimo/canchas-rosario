/**
 * Carga los usuarios de prueba (admin y user) y datos de ejemplo de clubes y canchas.
 *
 *   npm run seed            → crea lo que falte (no toca datos existentes)
 *   npm run seed -- --reset → borra clubes y canchas y los vuelve a cargar (los usuarios se mantienen)
 */
import mongoose from "mongoose";
import { auth } from "../lib/auth.js";
import { authDb, connectDB, mongoClient } from "../lib/db.js";
import { CanchaModel } from "../models/cancha.model.js";
import { ClubModel } from "../models/club.model.js";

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

async function main() {
  const { SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL, SEED_USER_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD || !SEED_USER_EMAIL || !SEED_USER_PASSWORD) {
    throw new Error("Completá SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL y SEED_USER_PASSWORD en el .env");
  }
  await connectDB();

  await ensureUser(SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, "Admin Canchas", "admin");
  await ensureUser(SEED_USER_EMAIL, SEED_USER_PASSWORD, "Usuario Común", "user");

  if (process.argv.includes("--reset")) {
    await Promise.all([CanchaModel.deleteMany({}), ClubModel.deleteMany({})]);
    console.log("🧹 Clubes y canchas borrados");
  }

  if ((await ClubModel.countDocuments()) === 0) {
    const creados = await ClubModel.insertMany(clubes);
    const idPorNombre = new Map(creados.map((c) => [c.nombre, c._id]));
    await CanchaModel.insertMany(canchas.map((c) => ({ ...c, club: idPorNombre.get(c.club) })));
    console.log(`🏟️  ${creados.length} clubes y 🎾 ${canchas.length} canchas de ejemplo cargados`);
  } else {
    console.log("Ya había clubes cargados: no se agregaron ejemplos (usá --reset para recargarlos)");
  }

  await mongoose.disconnect();
  await mongoClient.close();
}

main().catch(async (err) => {
  console.error(err);
  await mongoClient.close().catch(() => {});
  process.exit(1);
});
