import { Link, useParams } from "react-router-dom";
import Court from "../components/Court";
import TurnosOcupados from "../components/TurnosOcupados";
import { useGetCanchaQuery } from "../store/api";
import { useSession } from "../lib/auth-client";
import { formatFecha, formatPrecio, mensajeError, statusError } from "../lib/format";
import { PAREDES_LABEL, SUPERFICIE_LABEL } from "../lib/types";

export default function CanchaDetail() {
  const { id } = useParams();
  const { data: session } = useSession();
  const { data: cancha, error, isLoading } = useGetCanchaQuery(id!);

  if (error)
    return (
      <div className="empty">
        <p>{statusError(error) === 404 ? "Esta cancha no existe o fue dada de baja." : mensajeError(error)}</p>
        <Link to="/" className="btn btn-quiet">Ver todas las canchas</Link>
      </div>
    );
  if (isLoading || !cancha) return <p className="loader">Cargando…</p>;

  return (
    <article className="detail">
      <Link to="/" className="back">Volver al listado</Link>
      {!cancha.activo && <p className="alert">Esta cancha está dada de baja: no se muestra en la vista pública.</p>}
      <header className="detail-head">
        <div>
          <h1>{cancha.nombre}</h1>
          <p className="detail-club">
            {cancha.club ? <Link to={`/clubes/${cancha.club._id}`}>{cancha.club.nombre}</Link> : "Club sin datos"}
            {cancha.club && `, ${cancha.club.direccion}`}
          </p>
        </div>
        <p className="detail-price">
          <strong>{formatPrecio(cancha.precioPorHora)}</strong>
          <span>por hora</span>
        </p>
      </header>

      {cancha.imagenUrl && <img className="detail-photo" src={cancha.imagenUrl} alt={`Foto de ${cancha.nombre}`} />}

      <div className="detail-plan">
        <Court horizontal superficie={cancha.superficie} paredes={cancha.paredes} techada={cancha.techada} className="detail-court" />
        <dl className="specs">
          <div><dt>Superficie</dt><dd>{SUPERFICIE_LABEL[cancha.superficie]}</dd></div>
          <div><dt>Paredes</dt><dd>{PAREDES_LABEL[cancha.paredes]}</dd></div>
          <div><dt>Techo</dt><dd>{cancha.techada ? "Techada" : "Al aire libre"}</dd></div>
          <div><dt>Inaugurada</dt><dd>{formatFecha(cancha.fechaInauguracion)}</dd></div>
        </dl>
      </div>

      <TurnosOcupados canchaId={cancha._id} />

      {session?.user.role === "admin" && (
        <Link to={`/admin/canchas/${cancha._id}/editar`} className="btn btn-primary">Editar cancha</Link>
      )}
    </article>
  );
}
