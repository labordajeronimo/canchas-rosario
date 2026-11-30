import { Link } from "react-router-dom";
import type { Club } from "../lib/types";

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function ClubCard({ club }: { club: Club }) {
  return (
    <li>
      <Link to={`/clubes/${club._id}`} className="club-card">
        <div className="club-media">
          {club.imagenUrl ? <img src={club.imagenUrl} alt="" loading="lazy" /> : <span aria-hidden>{iniciales(club.nombre)}</span>}
        </div>
        <div className="club-body">
          <h3>{club.nombre}</h3>
          <p className="row-dir">{club.direccion}</p>
          <ul className="facts" aria-label="Servicios">
            <li>{club.cantidadCanchas} {club.cantidadCanchas === 1 ? "cancha" : "canchas"}</li>
            {club.estacionamiento && <li>Estacionamiento</li>}
            {club.vestuarios && <li>Vestuarios</li>}
          </ul>
        </div>
      </Link>
    </li>
  );
}
