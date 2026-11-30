import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ClubForm from "../components/ClubForm";
import { useCreateClubMutation, useGetClubQuery, useUpdateClubMutation } from "../store/api";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";
import { mensajeError } from "../lib/format";
import type { ClubFormValues } from "../schemas/club";

export default function AdminClubForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: club, error } = useGetClubQuery(id!, { skip: !editing });
  const [crear] = useCreateClubMutation();
  const [actualizar] = useUpdateClubMutation();

  const defaults = useMemo<Partial<ClubFormValues> | undefined>(() => {
    if (!club) return undefined;
    return {
      nombre: club.nombre,
      direccion: club.direccion,
      telefono: club.telefono,
      fechaApertura: club.fechaApertura.slice(0, 10),
      estacionamiento: club.estacionamiento,
      vestuarios: club.vestuarios,
      imagenUrl: club.imagenUrl,
    };
  }, [club]);

  async function onSubmit(values: ClubFormValues) {
    if (editing) await actualizar({ id: id!, body: values }).unwrap();
    else await crear(values).unwrap();
    dispatch(mostrarToast(editing ? "Cambios guardados" : "Club creado"));
    navigate("/admin/clubes");
  }

  if (error) return <p className="alert">{mensajeError(error)}</p>;
  if (editing && !club) return <p className="loader">Cargando…</p>;

  return (
    <div className="narrow">
      <Link to="/admin/clubes" className="back">Volver a clubes</Link>
      <h1>{editing ? "Editar club" : "Cargar club"}</h1>
      <ClubForm defaultValues={defaults} submitLabel={editing ? "Guardar cambios" : "Crear club"} onSubmit={onSubmit} />
    </div>
  );
}
