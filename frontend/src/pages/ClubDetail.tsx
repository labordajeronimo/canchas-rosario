import { Link, useParams } from "react-router-dom";
import CanchaCard from "../components/CanchaCard";
import { useGetCanchasQuery, useGetClubQuery } from "../store/api";
import { useSession } from "../lib/auth-client";
import { formatFecha, mensajeError, statusError } from "../lib/format";

export default function ClubDetail() {
  const { id } = useParams();
  const { data: session } = useSession();
  const { data: club, error, isLoading } = useGetClubQuery(id!);
  const { data: canchas } = useGetCanchasQuery({ club: id, limit: 50, orden: "precio-asc" }, { skip: !club });

  if (error)
    return (
      <div className="empty">
        <p>{statusError(error) === 404 ? "Este club no existe o fue dado de baja." : mensajeError(error)}</p>
        <Link to="/clubes" className="btn btn-quiet">Ver todos los clubes</Link>
      </div>
    );
  if (isLoading || !club) return <p className="loader">Cargando…</p>;

  return (
    <article className="detail">
      <Link to="/clubes" className="back">Volver a clubes</Link>
      {!club.activo && <p className="alert">Este club está dado de baja: no se muestra en la vista pública.</p>}
      <header className="detail-head">
        <div>
          <h1>{club.nombre}</h1>
          <p className="detail-club">{club.direccion}</p>
        </div>
        <a className="btn btn-quiet" href={`tel:${club.telefono.replace(/[^0-9+]/g, "")}`}>Llamar al {club.telefono}</a>
      </header>

      {club.imagenUrl && <img className="detail-photo" src={club.imagenUrl} alt={`Foto de ${club.nombre}`} />}

      <dl className="specs specs-card">
        <div><dt>Canchas</dt><dd>{club.cantidadCanchas}</dd></div>
        <div><dt>Estacionamiento</dt><dd>{club.estacionamiento ? "Sí" : "No"}</dd></div>
        <div><dt>Vestuarios</dt><dd>{club.vestuarios ? "Sí" : "No"}</dd></div>
        <div><dt>Abierto desde</dt><dd>{formatFecha(club.fechaApertura)}</dd></div>
      </dl>

      <h2 className="section-title">Canchas de {club.nombre}</h2>
      {canchas && canchas.data.length === 0 && <p className="empty-inline">Este club todavía no tiene canchas cargadas.</p>}
      <ul className="rows">{canchas?.data.map((c) => <CanchaCard key={c._id} cancha={c} />)}</ul>

      {session?.user.role === "admin" && (
        <Link to={`/admin/clubes/${club._id}/editar`} className="btn btn-primary">Editar club</Link>
      )}
    </article>
  );
}
