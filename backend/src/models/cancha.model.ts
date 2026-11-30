import { Schema, model, type InferSchemaType } from "mongoose";

export const SUPERFICIES = ["cesped-sintetico", "cemento"] as const;
export const PAREDES = ["blindex", "muro"] as const;

const canchaSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },                         // texto
    club: { type: Schema.Types.ObjectId, ref: "Club", required: true, index: true }, // relación con Club
    precioPorHora: { type: Number, required: true, min: 0 },                       // número
    techada: { type: Boolean, default: false },                                    // booleano
    superficie: { type: String, enum: SUPERFICIES, required: true },
    paredes: { type: String, enum: PAREDES, required: true },
    fechaInauguracion: { type: Date, required: true },                             // fecha
    imagenUrl: { type: String, default: null },                                    // URL en Cloudflare R2
    activo: { type: Boolean, default: true, index: true },                         // baja lógica
    creadoPor: { type: String },
  },
  { timestamps: true, versionKey: false },
);

export type Cancha = InferSchemaType<typeof canchaSchema>;
export const CanchaModel = model("Cancha", canchaSchema, "canchas");
