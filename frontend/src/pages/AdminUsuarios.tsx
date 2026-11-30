import { Fragment, useEffect, useState } from "react";
import AdminTabs from "../components/AdminTabs";
import ConfirmModal from "../components/ConfirmModal";
import { authClient, useSession } from "../lib/auth-client";
import { useAppDispatch } from "../store";
import { mostrarToast } from "../store/toastSlice";

interface Usuario {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  createdAt: Date | string;
}

interface Sesion {
  id: string;
  token: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date | string;
  expiresAt: Date | string;
}

/** "Chrome en Windows" a partir del user agent. */
function dispositivo(ua?: string | null) {
  if (!ua) return "Dispositivo desconocido";
  const nav = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Navegador";
  const so = /Windows/.test(ua) ? "Windows" : /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return so ? `${nav} en ${so}` : nav;
}

const fechaHora = (d: Date | string) => new Date(d).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });

type Accion = { tipo: "una"; usuario: Usuario; sesion: Sesion } | { tipo: "todas"; usuario: Usuario } | null;

export default function AdminUsuarios() {
  const dispatch = useAppDispatch();
  const { data: session } = useSession();
  const [users, setUsers] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [sesiones, setSesiones] = useState<Record<string, Sesion[]>>({});
  const [accion, setAccion] = useState<Accion>(null);
  const [revocando, setRevocando] = useState(false);

  useEffect(() => {
    authClient.admin
      .listUsers({ query: { limit: 100, sortBy: "createdAt", sortDirection: "desc" } })
      .then(({ data, error }) => {
        if (error) setError(error.message ?? "No se pudieron cargar los usuarios");
        else setUsers(data.users as Usuario[]);
      })
      .finally(() => setCargando(false));
  }, []);

  async function cambiarRol(u: Usuario, role: "admin" | "user") {
    setSaving(u.id);
    const { error } = await authClient.admin.setRole({ userId: u.id, role });
    setSaving(null);
    if (error) return dispatch(mostrarToast(error.message ?? "No se pudo cambiar el rol", "error"));
    setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role } : x)));
    dispatch(mostrarToast(`${u.name || u.email} ahora es ${role}`));
  }

  async function cargarSesiones(userId: string) {
    const { data, error } = await authClient.admin.listUserSessions({ userId });
    if (error) return dispatch(mostrarToast(error.message ?? "No se pudieron cargar las sesiones", "error"));
    const activas = (data.sessions as Sesion[]).filter((s) => new Date(s.expiresAt) > new Date());
    setSesiones((prev) => ({ ...prev, [userId]: activas }));
  }

  function alternarSesiones(userId: string) {
    if (abierto === userId) return setAbierto(null);
    setAbierto(userId);
    cargarSesiones(userId);
  }

  async function confirmarRevocar() {
    if (!accion) return;
    setRevocando(true);
    const { error } =
      accion.tipo === "una"
        ? await authClient.admin.revokeUserSession({ sessionToken: accion.sesion.token })
        : await authClient.admin.revokeUserSessions({ userId: accion.usuario.id });
    setRevocando(false);
    if (error) dispatch(mostrarToast(error.message ?? "No se pudo revocar", "error"));
    else dispatch(mostrarToast(accion.tipo === "una" ? "Sesión revocada" : "Se cerraron todas sus sesiones"));
    await cargarSesiones(accion.usuario.id);
    setAccion(null);
  }

  return (
    <>
      <AdminTabs />
      <div className="page-head">
        <div>
          <h1>Usuarios y sesiones</h1>
          <p className="lede">Cambiá roles y cerrá sesiones abiertas. Los usuarios con rol user solo pueden consultar.</p>
        </div>
      </div>
      {error && <p className="alert">{error}</p>}
      {cargando && <p className="loader">Cargando usuarios…</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Nombre</th><th>Email</th><th>Alta</th><th>Rol</th><th><span className="sr-only">Sesiones</span></th></tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const yo = u.id === session?.user.id;
              const lista = sesiones[u.id];
              return (
                <Fragment key={u.id}>
                  <tr>
                    <td>{u.name} {yo && <span className="you">(vos)</span>}</td>
                    <td>{u.email}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString("es-AR")}</td>
                    <td>
                      <select
                        aria-label={`Rol de ${u.email}`}
                        value={u.role ?? "user"}
                        disabled={yo || saving === u.id}
                        title={yo ? "No podés cambiar tu propio rol" : undefined}
                        onChange={(e) => cambiarRol(u, e.target.value as "admin" | "user")}
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="actions">
                      <button className="btn btn-quiet btn-sm" aria-expanded={abierto === u.id} onClick={() => alternarSesiones(u.id)}>
                        {abierto === u.id ? "Ocultar sesiones" : "Ver sesiones"}
                      </button>
                    </td>
                  </tr>
                  {abierto === u.id && (
                    <tr className="sessions-row">
                      <td colSpan={5}>
                        {!lista ? (
                          <p className="cell-sub">Cargando sesiones…</p>
                        ) : lista.length === 0 ? (
                          <p className="cell-sub">No tiene sesiones activas.</p>
                        ) : (
                          <>
                            <ul className="sessions">
                              {lista.map((s) => {
                                const actual = s.token === session?.session.token;
                                return (
                                  <li key={s.id}>
                                    <div>
                                      <strong>{dispositivo(s.userAgent)}</strong> {actual && <span className="badge badge-on">esta sesión</span>}
                                      <div className="cell-sub">IP {s.ipAddress || "desconocida"} · inició {fechaHora(s.createdAt)} · vence {fechaHora(s.expiresAt)}</div>
                                    </div>
                                    <button
                                      className="btn btn-danger btn-sm"
                                      disabled={actual}
                                      title={actual ? "Para cerrar tu sesión actual usá “Cerrar sesión”" : undefined}
                                      onClick={() => setAccion({ tipo: "una", usuario: u, sesion: s })}
                                    >
                                      Revocar
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                            {!yo && lista.length > 1 && (
                              <button className="btn btn-danger btn-sm" onClick={() => setAccion({ tipo: "todas", usuario: u })}>
                                Revocar todas las sesiones
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        abierto={accion !== null}
        titulo={accion?.tipo === "todas" ? `¿Cerrar todas las sesiones de ${accion.usuario.email}?` : "¿Revocar esta sesión?"}
        confirmarTexto={accion?.tipo === "todas" ? "Revocar todas" : "Revocar sesión"}
        peligro
        cargando={revocando}
        onConfirmar={confirmarRevocar}
        onCancelar={() => setAccion(null)}
      >
        El usuario va a tener que volver a iniciar sesión en {accion?.tipo === "todas" ? "todos sus dispositivos" : "ese dispositivo"}.
      </ConfirmModal>
    </>
  );
}
