import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { canchaFormSchema, type CanchaFormValues } from "../schemas/cancha";
import { PAREDES, PAREDES_LABEL, SUPERFICIES, SUPERFICIE_LABEL } from "../lib/types";
import { detallesError, mensajeError } from "../lib/format";
import { useGetClubesQuery } from "../store/api";
import Field from "./Field";
import ImageUpload from "./ImageUpload";

interface Props {
  defaultValues?: Partial<CanchaFormValues>;
  submitLabel: string;
  onSubmit: (values: CanchaFormValues) => Promise<void>;
}

const EMPTY: CanchaFormValues = {
  nombre: "",
  club: "",
  precioPorHora: NaN,
  techada: false,
  superficie: "cesped-sintetico",
  paredes: "blindex",
  fechaInauguracion: "",
  imagenUrl: null,
};

export default function CanchaForm({ defaultValues, submitLabel, onSubmit }: Props) {
  const { data: clubes, isLoading: cargandoClubes } = useGetClubesQuery({ limit: 50, estado: "activos", orden: "nombre" });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CanchaFormValues>({
    resolver: zodResolver(canchaFormSchema),
    defaultValues: { ...EMPTY, ...defaultValues },
  });

  useEffect(() => {
    if (defaultValues) reset({ ...EMPTY, ...defaultValues });
  }, [defaultValues, reset]);

  async function submit(values: CanchaFormValues) {
    try {
      await onSubmit(values);
    } catch (err) {
      const detalles = detallesError(err as never);
      if (detalles.length) {
        // Errores 400 del backend (Zod) → se muestran en cada campo
        detalles.forEach((d) => setError(d.campo as keyof CanchaFormValues, { message: d.mensaje }));
      } else {
        setError("root", { message: mensajeError(err as never, "No se pudo guardar") });
      }
    }
  }

  const sinClubes = !cargandoClubes && (clubes?.data.length ?? 0) === 0;

  return (
    <form className="form form-panel" onSubmit={handleSubmit(submit)} noValidate>
      <div className="grid-2">
        <Field label="Nombre de la cancha" error={errors.nombre?.message}>
          <input {...register("nombre")} placeholder="Cancha 1" />
        </Field>
        <Field label="Club" error={errors.club?.message}>
          <select {...register("club")} disabled={cargandoClubes}>
            <option value="">{cargandoClubes ? "Cargando clubes…" : "Elegí un club"}</option>
            {clubes?.data.map((c) => <option key={c._id} value={c._id}>{c.nombre}</option>)}
          </select>
        </Field>
      </div>
      {sinClubes && (
        <p className="hint">Todavía no hay clubes activos. <Link to="/admin/clubes/nuevo">Cargá un club</Link> antes de crear canchas.</p>
      )}

      <div className="grid-2">
        <Field label="Precio por hora (ARS)" error={errors.precioPorHora?.message}>
          <input type="number" step="100" min="0" {...register("precioPorHora", { valueAsNumber: true })} placeholder="15000" />
        </Field>
        <Field label="Fecha de inauguración" error={errors.fechaInauguracion?.message}>
          <input type="date" {...register("fechaInauguracion")} />
        </Field>
      </div>

      <div className="grid-2">
        <Field label="Superficie" error={errors.superficie?.message}>
          <select {...register("superficie")}>
            {SUPERFICIES.map((s) => <option key={s} value={s}>{SUPERFICIE_LABEL[s]}</option>)}
          </select>
        </Field>
        <Field label="Paredes" error={errors.paredes?.message}>
          <select {...register("paredes")}>
            {PAREDES.map((p) => <option key={p} value={p}>{PAREDES_LABEL[p]}</option>)}
          </select>
        </Field>
      </div>

      <label className="check">
        <input type="checkbox" {...register("techada")} /> Cancha techada
      </label>

      <Controller
        name="imagenUrl"
        control={control}
        render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} carpeta="canchas" />}
      />

      {errors.root && <p className="alert">{errors.root.message}</p>}

      <button className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
