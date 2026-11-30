import { Link, NavLink, useNavigate } from "react-router-dom";
import { signOut, useSession } from "../lib/auth-client";
import { useAppDispatch } from "../store";
import { reiniciarChat, cerrarChat } from "../store/chatSlice";
import { api } from "../store/api";

export default function Navbar() {
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const role = session?.user.role ?? "user";
  const isAdmin = role === "admin";

  async function handleLogout() {
    await signOut();
    // Limpia el estado global de la sesión anterior
    dispatch(reiniciarChat());
    dispatch(cerrarChat());
    dispatch(api.util.resetApiState());
    navigate("/", { replace: true });
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="Canchas Rosario, inicio">
          <span className="brand-ball" aria-hidden />
          Canchas Rosario
        </Link>
        <nav className="nav-links" aria-label="Principal">
          <NavLink to="/" end>Canchas</NavLink>
          <NavLink to="/clubes">Clubes</NavLink>
          {isAdmin && <NavLink to="/admin">Administrar</NavLink>}
        </nav>
        <div className="nav-user">
          {isPending ? null : session ? (
            <>
              <span className="user-chip" title={session.user.email}>
                {session.user.name || session.user.email}
                <span className={`role role-${role}`}>{role}</span>
              </span>
              <button className="btn btn-quiet" onClick={handleLogout}>Cerrar sesión</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-quiet">Ingresar</Link>
              <Link to="/registro" className="btn btn-primary">Crear cuenta</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
