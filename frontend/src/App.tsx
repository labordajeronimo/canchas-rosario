import { Link, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Toasts from "./components/Toasts";
import ChatWidget from "./components/ChatWidget";
import Home from "./pages/Home";
import CanchaDetail from "./pages/CanchaDetail";
import Clubes from "./pages/Clubes";
import ClubDetail from "./pages/ClubDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminCanchas from "./pages/AdminCanchas";
import AdminCanchaForm from "./pages/AdminCanchaForm";
import AdminClubes from "./pages/AdminClubes";
import AdminClubForm from "./pages/AdminClubForm";
import AdminTurnos from "./pages/AdminTurnos";
import AdminTurnoForm from "./pages/AdminTurnoForm";
import AdminUsuarios from "./pages/AdminUsuarios";
import SinPermisos from "./pages/SinPermisos";
import Privacidad from "./pages/Privacidad";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          {/* Públicas */}
          <Route path="/" element={<Home />} />
          <Route path="/canchas/:id" element={<CanchaDetail />} />
          <Route path="/clubes" element={<Clubes />} />
          <Route path="/clubes/:id" element={<ClubDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />
          <Route path="/sin-permisos" element={<SinPermisos />} />
          <Route path="/privacidad" element={<Privacidad />} />

          {/* Privadas: solo admin (sin sesión → /login, rol user → /sin-permisos) */}
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={<AdminCanchas />} />
            <Route path="/admin/canchas/nueva" element={<AdminCanchaForm />} />
            <Route path="/admin/canchas/:id/editar" element={<AdminCanchaForm />} />
            <Route path="/admin/clubes" element={<AdminClubes />} />
            <Route path="/admin/clubes/nuevo" element={<AdminClubForm />} />
            <Route path="/admin/clubes/:id/editar" element={<AdminClubForm />} />
            <Route path="/admin/turnos" element={<AdminTurnos />} />
            <Route path="/admin/turnos/nuevo" element={<AdminTurnoForm />} />
            <Route path="/admin/turnos/:id/editar" element={<AdminTurnoForm />} />
            <Route path="/admin/usuarios" element={<AdminUsuarios />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer"><div className="container">Canchas Rosario. Proyecto full stack con Express, React y Better Auth. <Link to="/privacidad">Política de privacidad</Link></div></footer>
      <ChatWidget />
      <Toasts />
    </>
  );
}
