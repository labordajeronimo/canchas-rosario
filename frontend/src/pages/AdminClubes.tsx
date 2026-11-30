import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminTabs from "../components/AdminTabs";
import ConfirmModal from "../components/ConfirmModal";
import EstadoFilter from "../components/EstadoFilter";
import Pagination from "../components/Pagination";
import { useDeleteClubMutation, useGetClubesQuery, useUpdateClubMutation } from "../store/api";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";
import { mensajeError } from "../lib/format";
import type { Club, Estado } from "../lib/types";

type Accion = { tipo: "baja" | "eliminar"; club: Club } | null;

export default function AdminClubes() {
  const dispatch = useAppDispatch();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [estado, setEstado] = useState<Estado>("activos");
  const [accion, setAccion] = useState<Accion>(null);

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data: result, error, isFetching } = useGetClubesQuery({ page, limit: 10, q: qDebounced, estado });
  const [eliminar, { isLoading: eliminando }] = useDeleteClubMutation();
  const [actualizar] = useUpdateClubMutation();

  async function confirmar() {
    if (!accion) return;
    const { tipo, club } = accion;
    try {
      await eliminar({ id: club._id, permanente: tipo === "eliminar" }).unwrap();
      dispatch(mostrarToast(tipo === "eliminar" ? `"${club.nombre}" se eliminó definitivamente` : `"${club.nombre}" se dio de baja`));
      if (result && result.data.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      dispatch(mostrarToast(mensajeError(err as never, "No se pudo eliminar"), "error"));
    } finally {
      setAccion(null);
    }
  }

  async function reactivar(c: Club) {
    try {
      await actualizar({ id: c._id, body: { activo: true } }).unwrap();
      dispatch(mostrarToast(`"${c.nombre}" volvió a estar activo`));
    } catch (err) {
      dispatch(mostrarToast(mensajeError(err as never, "No se pudo reactivar"), "error"));
    }
  }

  return (
    <>
      <AdminTabs />
      <div className="page-head">
        <div>
          <h1>Clubes</h1>
          <p className="lede">Dar de baja un club oculta también sus canchas de la vista pública.</p>
        </div>
        <Link to="/admin/clubes/nuevo" className="btn btn-primary">Cargar club</Link>
      </div>

      <div className="admin-filters">
        <input className="admin-search" type="search" placeholder="Buscar por nombre o dirección" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <EstadoFilter value={estado} onChange={(e) => { setEstado(e); setPage(1); }} femenino={false} />
      </div>

      {error && <p className="alert">{mensajeError(error)}</p>}

      <div className={`table-wrap ${isFetching ? "is-loading" : ""}`}>
        <table>
          <thead>
            <tr><th>Club</th><th>Teléfono</th><th>Canchas</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            {result?.data.map((c) => (
              <tr key={c._id} className={c.activo ? "" : "row-inactive"}>
                <td><Link to={`/clubes/${c._id}`}>{c.nombre}</Link><div className="cell-sub">{c.direccion}</div></td>
                <td>{c.telefono}</td>
                <td>{c.cantidadCanchas}</td>
                <td><span className={`badge ${c.activo ? "badge-on" : "badge-off"}`}>{c.activo ? "Activo" : "De baja"}</span></td>
                <td className="actions">
                  <Link to={`/admin/clubes/${c._id}/editar`} className="btn btn-quiet btn-sm">Editar</Link>
                  {c.activo ? (
                    <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "baja", club: c })}>Dar de baja</button>
                  ) : (
                    <>
                      <button className="btn btn-quiet btn-sm" onClick={() => reactivar(c)}>Reactivar</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "eliminar", club: c })}>Eliminar definitivamente</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {result && result.data.length === 0 && (
              <tr><td colSpan={5} className="table-empty">
                {estado === "inactivos" ? "No hay clubes dados de baja." : "No hay clubes. Usá “Cargar club” para agregar el primero."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      {result && <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />}

      <ConfirmModal
        abierto={accion !== null}
        titulo={accion?.tipo === "eliminar" ? `¿Eliminar definitivamente "${accion.club.nombre}"?` : `¿Dar de baja "${accion?.club.nombre}"?`}
        confirmarTexto={accion?.tipo === "eliminar" ? "Eliminar definitivamente" : "Dar de baja"}
        peligro
        cargando={eliminando}
        onConfirmar={confirmar}
        onCancelar={() => setAccion(null)}
      >
        {accion?.tipo === "eliminar"
          ? "Se va a borrar de la base de datos y no se puede deshacer. Si el club todavía tiene canchas asociadas, no se va a poder eliminar."
          : "El club y sus canchas dejan de mostrarse en la vista pública. Vas a poder reactivarlo desde “Dados de baja”."}
      </ConfirmModal>
    </>
  );
}
