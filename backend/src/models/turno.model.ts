import { Schema, model, type InferSchemaType } from "mongoose";

export const DURACIONES = [60, 90, 120] as const;

const turnoSchema = new Schema(
  {
    cancha: { type: Schema.Types.ObjectId, ref: "Cancha", required: true },                  // relación con Cancha
    fecha: { type: Date, required: true },                                                  // fecha (día, a las 00:00 UTC)
    horaInicio: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },       // texto HH:mm
    duracionMinutos: { type: Number, required: true, enum: DURACIONES },                   // número
    nombreJugador: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 }, // texto (dato personal)
    telefono: { type: String, required: true, trim: true },                                 // texto (dato personal)
    pagado: { type: Boolean, default: false },                                              // booleano
    activo: { type: Boolean, default: true, index: true },                                  // baja lógica
    creadoPor: { type: String },
  },
  { timestamps: true, versionKey: false },
);

// Para buscar rápido los turnos de una cancha en un día (chequeo de superposición y vista pública)
turnoSchema.index({ cancha: 1, fecha: 1, activo: 1 });

export type Turno = InferSchemaType<typeof turnoSchema>;
export const TurnoModel = model("Turno", turnoSchema, "turnos");
