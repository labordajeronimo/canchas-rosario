import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminTabs from "../components/AdminTabs";
import ConfirmModal from "../components/ConfirmModal";
import EstadoFilter from "../components/EstadoFilter";
import Pagination from "../components/Pagination";
import { useDeleteCanchaMutation, useGetCanchasQuery, useUpdateCanchaMutation } from "../store/api";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";
import { formatPrecio, mensajeError } from "../lib/format";
import type { Cancha, Estado } from "../lib/types";

type Accion = { tipo: "baja" | "eliminar"; cancha: Cancha } | null;

export default function AdminCanchas() {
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

  const { data: result, error, isFetching } = useGetCanchasQuery({ page, limit: 10, q: qDebounced, estado });
  const [eliminar, { isLoading: eliminando }] = useDeleteCanchaMutation();
  const [actualizar] = useUpdateCanchaMutation();

  async function confirmar() {
    if (!accion) return;
    const { tipo, cancha } = accion;
    try {
      await eliminar({ id: cancha._id, permanente: tipo === "eliminar" }).unwrap();
      dispatch(mostrarToast(tipo === "eliminar" ? `"${cancha.nombre}" se eliminó definitivamente` : `"${cancha.nombre}" se dio de baja`));
      if (result && result.data.length === 1 && page > 1) setPage(page - 1);
    } catch (err) {
      dispatch(mostrarToast(mensajeError(err as never, "No se pudo eliminar"), "error"));
    } finally {
      setAccion(null);
    }
  }

  async function reactivar(c: Cancha) {
    try {
      await actualizar({ id: c._id, body: { activo: true } }).unwrap();
      dispatch(mostrarToast(`"${c.nombre}" volvió a estar activa`));
    } catch (err) {
      dispatch(mostrarToast(mensajeError(err as never, "No se pudo reactivar"), "error"));
    }
  }

  return (
    <>
      <AdminTabs />
      <div className="page-head">
        <div>
          <h1>Canchas</h1>
          <p className="lede">Dar de baja oculta la cancha de la vista pública y se puede revertir. Eliminar definitivamente la borra de la base.</p>
        </div>
        <Link to="/admin/canchas/nueva" className="btn btn-primary">Cargar cancha</Link>
      </div>

      <div className="admin-filters">
        <input className="admin-search" type="search" placeholder="Buscar por cancha o club" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <EstadoFilter value={estado} onChange={(e) => { setEstado(e); setPage(1); }} />
      </div>

      {error && <p className="alert">{mensajeError(error)}</p>}

      <div className={`table-wrap ${isFetching ? "is-loading" : ""}`}>
        <table>
          <thead>
            <tr><th>Cancha</th><th>Club</th><th>Precio/h</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr>
          </thead>
          <tbody>
            {result?.data.map((c) => (
              <tr key={c._id} className={c.activo ? "" : "row-inactive"}>
                <td><Link to={`/canchas/${c._id}`}>{c.nombre}</Link></td>
                <td>{c.club?.nombre ?? "—"}{c.club && !c.club.activo && <span className="badge badge-off">club de baja</span>}</td>
                <td>{formatPrecio(c.precioPorHora)}</td>
                <td><span className={`badge ${c.activo ? "badge-on" : "badge-off"}`}>{c.activo ? "Activa" : "De baja"}</span></td>
                <td className="actions">
                  <Link to={`/admin/canchas/${c._id}/editar`} className="btn btn-quiet btn-sm">Editar</Link>
                  {c.activo ? (
                    <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "baja", cancha: c })}>Dar de baja</button>
                  ) : (
                    <>
                      <button className="btn btn-quiet btn-sm" onClick={() => reactivar(c)}>Reactivar</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "eliminar", cancha: c })}>Eliminar definitivamente</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {result && result.data.length === 0 && (
              <tr><td colSpan={5} className="table-empty">
                {estado === "inactivos" ? "No hay canchas dadas de baja." : "No hay canchas. Usá “Cargar cancha” para agregar la primera."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      {result && <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />}

      <ConfirmModal
        abierto={accion !== null}
        titulo={accion?.tipo === "eliminar" ? `¿Eliminar definitivamente "${accion.cancha.nombre}"?` : `¿Dar de baja "${accion?.cancha.nombre}"?`}
        confirmarTexto={accion?.tipo === "eliminar" ? "Eliminar definitivamente" : "Dar de baja"}
        peligro
        cargando={eliminando}
        onConfirmar={confirmar}
        onCancelar={() => setAccion(null)}
      >
        {accion?.tipo === "eliminar"
          ? "Se va a borrar de la base de datos y no se puede deshacer."
          : "Deja de mostrarse en la vista pública. Vas a poder reactivarla desde “Dadas de baja”."}
      </ConfirmModal>
    </>
  );
}
