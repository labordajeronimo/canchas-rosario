import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { turnoFormSchema, turnoNuevoFormSchema, type TurnoFormValues } from "../schemas/turno";
import { DURACIONES, type CanchaResumen } from "../lib/types";
import { detallesError, formatDuracion, hoyArgentina, mensajeError, statusError } from "../lib/format";
import { useGetCanchasQuery } from "../store/api";
import Field from "./Field";

interface Props {
  defaultValues?: Partial<TurnoFormValues>;
  /** Al editar: la cancha actual, por si está dada de baja y no aparece en el listado de activas */
  canchaActual?: CanchaResumen | null;
  editando?: boolean;
  submitLabel: string;
  onSubmit: (values: TurnoFormValues) => Promise<void>;
}

const EMPTY: TurnoFormValues = {
  cancha: "",
  fecha: "",
  horaInicio: "",
  duracionMinutos: 90,
  nombreJugador: "",
  telefono: "",
  pagado: false,
};

export default function TurnoForm({ defaultValues, canchaActual, editando = false, submitLabel, onSubmit }: Props) {
  // Selector de cancha: solo canchas activas (el backend rechaza las dadas de baja)
  const { data: canchas, isLoading: cargandoCanchas } = useGetCanchasQuery({ limit: 50, estado: "activos" });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TurnoFormValues>({
    resolver: zodResolver(editando ? turnoFormSchema : turnoNuevoFormSchema),
    defaultValues: { ...EMPTY, ...defaultValues },
  });

  useEffect(() => {
    if (defaultValues) reset({ ...EMPTY, ...defaultValues });
  }, [defaultValues, reset]);

  // Al editar, el turno puede llegar antes que la lista de canchas: el <select> todavía no tiene esa opción
  // y queda en "Elegí una cancha". Cuando llegan las opciones, se vuelve a marcar la cancha del turno.
  useEffect(() => {
    if (canchas && defaultValues?.cancha) setValue("cancha", defaultValues.cancha);
  }, [canchas, defaultValues, setValue]);

  async function submit(values: TurnoFormValues) {
    try {
      await onSubmit(values);
    } catch (err) {
      const detalles = detallesError(err as never);
      if (detalles.length) {
        // Errores 400 del backend (Zod) → se muestran en cada campo
        detalles.forEach((d) => setError(d.campo as keyof TurnoFormValues, { message: d.mensaje }));
      } else if (statusError(err as never) === 409) {
        // Se superpone con otro turno: el mensaje del backend dice con cuál
        setError("horaInicio", { message: mensajeError(err as never) });
      } else {
        setError("root", { message: mensajeError(err as never, "No se pudo guardar") });
      }
    }
  }

  const opciones = canchas?.data ?? [];
  const actualFuera = canchaActual && !opciones.some((c) => c._id === canchaActual._id);
  const sinCanchas = !cargandoCanchas && opciones.length === 0;

  return (
    <form className="form form-panel" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Cancha" error={errors.cancha?.message}>
        <select {...register("cancha")} disabled={cargandoCanchas}>
          <option value="">{cargandoCanchas ? "Cargando canchas…" : "Elegí una cancha"}</option>
          {actualFuera && (
            <option value={canchaActual._id}>
              {canchaActual.nombre}{canchaActual.club ? ` (${canchaActual.club.nombre})` : ""} · dada de baja
            </option>
          )}
          {opciones.map((c) => (
            <option key={c._id} value={c._id}>
              {c.nombre}{c.club ? ` (${c.club.nombre})` : ""}
            </option>
          ))}
        </select>
      </Field>
      {sinCanchas && (
        <p className="hint">No hay canchas activas. <Link to="/admin/canchas/nueva">Cargá una cancha</Link> antes de crear turnos.</p>
      )}

      <div className="grid-2">
        <Field label="Fecha" error={errors.fecha?.message}>
          <input type="date" min={editando ? undefined : hoyArgentina()} {...register("fecha")} />
        </Field>
        <Field label="Hora de inicio (08:00 a 23:00)" error={errors.horaInicio?.message}>
          <input type="time" min="08:00" max="23:00" {...register("horaInicio")} />
        </Field>
      </div>

      <Field label="Duración" error={errors.duracionMinutos?.message}>
        <select {...register("duracionMinutos", { setValueAs: (v) => Number(v) })}>
          {DURACIONES.map((d) => <option key={d} value={d}>{formatDuracion(d)}</option>)}
        </select>
      </Field>

      <div className="grid-2">
        <Field label="Nombre del jugador" error={errors.nombreJugador?.message}>
          <input {...register("nombreJugador")} placeholder="Martina Gómez" autoComplete="off" />
        </Field>
        <Field label="Teléfono" error={errors.telefono?.message}>
          <input type="tel" {...register("telefono")} placeholder="341 555-0101" autoComplete="off" />
        </Field>
      </div>

      <label className="check">
        <input type="checkbox" {...register("pagado")} /> Ya está pagado
      </label>

      {errors.root && <p className="alert">{errors.root.message}</p>}

      <button className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
