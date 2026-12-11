import { useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import TurnoForm from "../components/TurnoForm";
import { useCreateTurnoMutation, useGetTurnoQuery, useUpdateTurnoMutation } from "../store/api";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";
import { mensajeError } from "../lib/format";
import type { TurnoFormValues } from "../schemas/turno";

export default function AdminTurnoForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: turno, error } = useGetTurnoQuery(id!, { skip: !editing });
  const [crear] = useCreateTurnoMutation();
  const [actualizar] = useUpdateTurnoMutation();

  const defaults = useMemo<Partial<TurnoFormValues> | undefined>(() => {
    if (!turno) return undefined;
    return {
      cancha: turno.cancha?._id ?? "",
      fecha: turno.fecha.slice(0, 10),
      horaInicio: turno.horaInicio,
      duracionMinutos: turno.duracionMinutos,
      nombreJugador: turno.nombreJugador ?? "",
      telefono: turno.telefono ?? "",
      pagado: turno.pagado ?? false,
    };
  }, [turno]);

  async function onSubmit(values: TurnoFormValues) {
    if (editing) await actualizar({ id: id!, body: values }).unwrap();
    else await crear(values).unwrap();
    dispatch(mostrarToast(editing ? "Cambios guardados" : "Turno creado"));
    navigate("/admin/turnos");
  }

  if (error) return <p className="alert">{mensajeError(error)}</p>;
  if (editing && !turno) return <p className="loader">Cargando…</p>;

  return (
    <div className="narrow">
      <Link to="/admin/turnos" className="back">Volver a turnos</Link>
      <h1>{editing ? "Editar turno" : "Cargar turno"}</h1>
      <TurnoForm
        defaultValues={defaults}
        canchaActual={turno?.cancha}
        editando={editing}
        submitLabel={editing ? "Guardar cambios" : "Crear turno"}
        onSubmit={onSubmit}
      />
    </div>
  );
}
