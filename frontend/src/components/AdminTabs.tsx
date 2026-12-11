import { NavLink } from "react-router-dom";

export default function AdminTabs() {
  return (
    <nav className="admin-tabs" aria-label="Secciones de administración">
      <NavLink to="/admin" end>Canchas</NavLink>
      <NavLink to="/admin/clubes">Clubes</NavLink>
      <NavLink to="/admin/turnos">Turnos</NavLink>
      <NavLink to="/admin/usuarios">Usuarios y sesiones</NavLink>
    </nav>
  );
}
