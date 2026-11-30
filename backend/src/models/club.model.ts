import { Schema, model, type InferSchemaType } from "mongoose";

const clubSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true, unique: true },   // texto
    direccion: { type: String, required: true, trim: true },              // texto
    telefono: { type: String, required: true, trim: true },               // texto
    fechaApertura: { type: Date, required: true },                        // fecha
    estacionamiento: { type: Boolean, default: false },                   // booleano
    vestuarios: { type: Boolean, default: false },                        // booleano
    imagenUrl: { type: String, default: null },                           // URL en Cloudflare R2
    activo: { type: Boolean, default: true, index: true },                // baja lógica
    creadoPor: { type: String },
  },
  { timestamps: true, versionKey: false },
);

export type Club = InferSchemaType<typeof clubSchema>;
export const ClubModel = model("Club", clubSchema, "clubes");
