import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CanchaForm from "../components/CanchaForm";
import { useCreateCanchaMutation, useGetCanchaQuery, useUpdateCanchaMutation } from "../store/api";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";
import { mensajeError } from "../lib/format";
import type { CanchaFormValues } from "../schemas/cancha";

export default function AdminCanchaForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: cancha, error } = useGetCanchaQuery(id!, { skip: !editing });
  const [crear] = useCreateCanchaMutation();
  const [actualizar] = useUpdateCanchaMutation();

  const defaults = useMemo<Partial<CanchaFormValues> | undefined>(() => {
    if (!cancha) return undefined;
    return {
      nombre: cancha.nombre,
      club: cancha.club?._id ?? "",
      precioPorHora: cancha.precioPorHora,
      techada: cancha.techada,
      superficie: cancha.superficie,
      paredes: cancha.paredes,
      fechaInauguracion: cancha.fechaInauguracion.slice(0, 10),
      imagenUrl: cancha.imagenUrl,
    };
  }, [cancha]);

  async function onSubmit(values: CanchaFormValues) {
    // .unwrap() lanza el error del backend para que el formulario lo muestre
    if (editing) await actualizar({ id: id!, body: values }).unwrap();
    else await crear(values).unwrap();
    dispatch(mostrarToast(editing ? "Cambios guardados" : "Cancha creada"));
    navigate("/admin");
  }

  if (error) return <p className="alert">{mensajeError(error)}</p>;
  if (editing && !cancha) return <p className="loader">Cargando…</p>;

  return (
    <div className="narrow">
      <Link to="/admin" className="back">Volver a canchas</Link>
      <h1>{editing ? "Editar cancha" : "Cargar cancha"}</h1>
      <CanchaForm defaultValues={defaults} submitLabel={editing ? "Guardar cambios" : "Crear cancha"} onSubmit={onSubmit} />
    </div>
  );
}
