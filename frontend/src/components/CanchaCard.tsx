import { Link } from "react-router-dom";
import Court from "./Court";
import { formatPrecio } from "../lib/format";
import { PAREDES_LABEL, SUPERFICIE_LABEL, type Cancha } from "../lib/types";

/** Fila del listado: foto (o plano en miniatura), datos y precio. */
export default function CanchaCard({ cancha }: { cancha: Cancha }) {
  return (
    <li>
      <Link to={`/canchas/${cancha._id}`} className="row">
        {cancha.imagenUrl ? (
          <img className="row-photo" src={cancha.imagenUrl} alt="" loading="lazy" />
        ) : (
          <Court className="row-court" superficie={cancha.superficie} paredes={cancha.paredes} techada={cancha.techada} />
        )}
        <div className="row-main">
          <h3>{cancha.nombre} <span className="row-club">en {cancha.club?.nombre ?? "club sin datos"}</span></h3>
          <p className="row-dir">{cancha.club?.direccion}</p>
          <ul className="facts" aria-label="Características">
            <li>{cancha.techada ? "Techada" : "Al aire libre"}</li>
            <li>{SUPERFICIE_LABEL[cancha.superficie]}</li>
            <li>Paredes de {PAREDES_LABEL[cancha.paredes].toLowerCase()}</li>
          </ul>
        </div>
        <p className="row-price">
          <strong>{formatPrecio(cancha.precioPorHora)}</strong>
          <span>por hora</span>
        </p>
      </Link>
    </li>
  );
}
