import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminTabs from "../components/AdminTabs";
import ConfirmModal from "../components/ConfirmModal";
import EstadoFilter from "../components/EstadoFilter";
import Pagination from "../components/Pagination";
import { useDeleteTurnoMutation, useGetCanchasQuery, useGetTurnosQuery, useUpdateTurnoMutation } from "../store/api";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";
import { formatDia, formatFecha, horaFin, mensajeError } from "../lib/format";
import type { Estado, Turno } from "../lib/types";

type Accion = { tipo: "baja" | "reactivar" | "eliminar"; turno: Turno } | null;

/** "12 de diciembre de 2026, 18:00 a 19:30" para los textos de los avisos */
const describir = (t: Turno) => `${formatFecha(t.fecha)}, ${t.horaInicio} a ${horaFin(t.horaInicio, t.duracionMinutos)}`;

const TEXTOS = {
  baja: {
    titulo: "¿Dar de baja el turno?",
    boton: "Dar de baja",
    cuerpo: "El turno deja de mostrarse en la vista pública y ese horario queda libre. Vas a poder reactivarlo desde “Dados de baja”.",
    ok: "se dio de baja",
  },
  reactivar: {
    titulo: "¿Reactivar el turno?",
    boton: "Reactivar",
    cuerpo: "El turno vuelve a ocupar ese horario. Si mientras tanto se cargó otro turno que se superpone, no se va a poder reactivar.",
    ok: "volvió a estar activo",
  },
  eliminar: {
    titulo: "¿Eliminar definitivamente el turno?",
    boton: "Eliminar definitivamente",
    cuerpo: "Se va a borrar de la base de datos y no se puede deshacer.",
    ok: "se eliminó definitivamente",
  },
};

export default function AdminTurnos() {
  const dispatch = useAppDispatch();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [cancha, setCancha] = useState("");
  const [fecha, setFecha] = useState("");
  const [estado, setEstado] = useState<Estado>("activos");
  const [accion, setAccion] = useState<Accion>(null);

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data: canchas } = useGetCanchasQuery({ limit: 50, estado: "todos" });
  const { data: result, error, isFetching } = useGetTurnosQuery({ page, limit: 10, q: qDebounced, cancha, fecha, estado });
  const [eliminar, { isLoading: eliminando }] = useDeleteTurnoMutation();
  const [actualizar, { isLoading: reactivando }] = useUpdateTurnoMutation();

  async function confirmar() {
    if (!accion) return;
    const { tipo, turno } = accion;
    try {
      if (tipo === "reactivar") await actualizar({ id: turno._id, body: { activo: true } }).unwrap();
      else await eliminar({ id: turno._id, permanente: tipo === "eliminar" }).unwrap();
      dispatch(mostrarToast(`El turno del ${describir(turno)} ${TEXTOS[tipo].ok}`));
      if (result && result.data.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      // Por ejemplo, 409 al reactivar si ese horario ya está ocupado por otro turno
      dispatch(mostrarToast(mensajeError(err as never, "No se pudo completar la acción"), "error"));
    } finally {
      setAccion(null);
    }
  }

  return (
    <>
      <AdminTabs />
      <div className="page-head">
        <div>
          <h1>Turnos</h1>
          <p className="lede">Reservas de cada cancha. La vista pública solo muestra fecha, hora y duración, nunca los datos del jugador.</p>
        </div>
        <Link to="/admin/turnos/nuevo" className="btn btn-primary">Cargar turno</Link>
      </div>

      <div className="admin-filters">
        <input className="admin-search" type="search" placeholder="Buscar por jugador o teléfono" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="Filtrar por cancha" value={cancha} onChange={(e) => { setCancha(e.target.value); setPage(1); }}>
          <option value="">Todas las canchas</option>
          {canchas?.data.map((c) => (
            <option key={c._id} value={c._id}>{c.nombre}{c.club ? ` (${c.club.nombre})` : ""}</option>
          ))}
        </select>
        <input type="date" aria-label="Filtrar por fecha" value={fecha} onChange={(e) => { setFecha(e.target.value); setPage(1); }} />
        <EstadoFilter value={estado} onChange={(e) => { setEstado(e); setPage(1); }} femenino={false} />
      </div>

      {error && <p className="alert">{mensajeError(error)}</p>}

      <div className={`table-wrap ${isFetching ? "is-loading" : ""}`}>
        <table>
          <thead>
            <tr><th>Fecha y hora</th><th>Cancha</th><th>Jugador</th><th>Pago</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            {result?.data.map((t) => (
              <tr key={t._id} className={t.activo ? "" : "row-inactive"}>
                <td>
                  <span className="turno-hora">{t.horaInicio} a {horaFin(t.horaInicio, t.duracionMinutos)}</span>
                  <div className="cell-sub">{formatDia(t.fecha)}</div>
                </td>
                <td>
                  {t.cancha ? <Link to={`/canchas/${t.cancha._id}`}>{t.cancha.nombre}</Link> : "Cancha eliminada"}
                  {t.cancha?.club && <div className="cell-sub">{t.cancha.club.nombre}</div>}
                </td>
                <td>{t.nombreJugador}<div className="cell-sub">{t.telefono}</div></td>
                <td><span className={`badge ${t.pagado ? "badge-on" : "badge-off"}`}>{t.pagado ? "Pagado" : "Pendiente"}</span></td>
                <td><span className={`badge ${t.activo ? "badge-on" : "badge-off"}`}>{t.activo ? "Activo" : "De baja"}</span></td>
                <td className="actions">
                  <Link to={`/admin/turnos/${t._id}/editar`} className="btn btn-quiet btn-sm">Editar</Link>
                  {t.activo ? (
                    <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "baja", turno: t })}>Dar de baja</button>
                  ) : (
                    <>
                      <button className="btn btn-quiet btn-sm" onClick={() => setAccion({ tipo: "reactivar", turno: t })}>Reactivar</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "eliminar", turno: t })}>Eliminar definitivamente</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {result && result.data.length === 0 && (
              <tr><td colSpan={6} className="table-empty">
                {estado === "inactivos" ? "No hay turnos dados de baja." : "No hay turnos con estos filtros. Usá “Cargar turno” para agregar uno."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      {result && <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />}

      <ConfirmModal
        abierto={accion !== null}
        titulo={accion ? TEXTOS[accion.tipo].titulo : ""}
        confirmarTexto={accion ? TEXTOS[accion.tipo].boton : ""}
        peligro={accion?.tipo !== "reactivar"}
        cargando={eliminando || reactivando}
        onConfirmar={confirmar}
        onCancelar={() => setAccion(null)}
      >
        {accion && (
          <>
            <p><strong>{accion.turno.cancha?.nombre ?? "Cancha"}</strong>, {describir(accion.turno)}{accion.turno.nombreJugador && ` (${accion.turno.nombreJugador})`}.</p>
            <p>{TEXTOS[accion.tipo].cuerpo}</p>
          </>
        )}
      </ConfirmModal>
    </>
  );
}
