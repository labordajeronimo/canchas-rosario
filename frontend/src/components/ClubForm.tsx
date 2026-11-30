import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { clubFormSchema, type ClubFormValues } from "../schemas/club";
import { detallesError, mensajeError, statusError } from "../lib/format";
import Field from "./Field";
import ImageUpload from "./ImageUpload";

interface Props {
  defaultValues?: Partial<ClubFormValues>;
  submitLabel: string;
  onSubmit: (values: ClubFormValues) => Promise<void>;
}

const EMPTY: ClubFormValues = {
  nombre: "",
  direccion: "",
  telefono: "",
  fechaApertura: "",
  estacionamiento: false,
  vestuarios: false,
  imagenUrl: null,
};

export default function ClubForm({ defaultValues, submitLabel, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ClubFormValues>({
    resolver: zodResolver(clubFormSchema),
    defaultValues: { ...EMPTY, ...defaultValues },
  });

  useEffect(() => {
    if (defaultValues) reset({ ...EMPTY, ...defaultValues });
  }, [defaultValues, reset]);

  async function submit(values: ClubFormValues) {
    try {
      await onSubmit(values);
    } catch (err) {
      const detalles = detallesError(err as never);
      if (detalles.length) {
        detalles.forEach((d) => setError(d.campo as keyof ClubFormValues, { message: d.mensaje }));
      } else if (statusError(err as never) === 409) {
        setError("nombre", { message: "Ya existe un club con ese nombre" });
      } else {
        setError("root", { message: mensajeError(err as never, "No se pudo guardar") });
      }
    }
  }

  return (
    <form className="form form-panel" onSubmit={handleSubmit(submit)} noValidate>
      <Field label="Nombre del club" error={errors.nombre?.message}>
        <input {...register("nombre")} placeholder="Pádel Oroño" />
      </Field>
      <Field label="Dirección" error={errors.direccion?.message}>
        <input {...register("direccion")} placeholder="Bv. Oroño 1500, Rosario" />
      </Field>
      <div className="grid-2">
        <Field label="Teléfono" error={errors.telefono?.message}>
          <input type="tel" {...register("telefono")} placeholder="341 421-5500" />
        </Field>
        <Field label="Fecha de apertura" error={errors.fechaApertura?.message}>
          <input type="date" {...register("fechaApertura")} />
        </Field>
      </div>
      <div className="checks">
        <label className="check"><input type="checkbox" {...register("estacionamiento")} /> Tiene estacionamiento</label>
        <label className="check"><input type="checkbox" {...register("vestuarios")} /> Tiene vestuarios</label>
      </div>

      <Controller
        name="imagenUrl"
        control={control}
        render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} carpeta="clubes" />}
      />

      {errors.root && <p className="alert">{errors.root.message}</p>}

      <button className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
