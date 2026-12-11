import { useGetTurnosQuery } from "../store/api";
import { formatDia, formatDuracion, horaFin, hoyArgentina } from "../lib/format";

/**
 * Próximos turnos de una cancha, para que el público vea qué horarios ya están ocupados.
 * Solo muestra fecha, hora y duración: nunca los datos del jugador (aunque mire un admin).
 */
export default function TurnosOcupados({ canchaId }: { canchaId: string }) {
  const { data, isLoading, error } = useGetTurnosQuery({ cancha: canchaId, desde: hoyArgentina(), orden: "proximos", limit: 10 });

  return (
    <section aria-labelledby="turnos-titulo">
      <h2 id="turnos-titulo" className="section-title">Turnos ocupados</h2>
      {isLoading && <p className="empty-inline">Cargando turnos…</p>}
      {error && <p className="empty-inline">No se pudieron cargar los turnos.</p>}
      {data && data.data.length === 0 && <p className="empty-inline">No hay turnos reservados próximamente: todos los horarios están libres.</p>}
      {data && data.data.length > 0 && (
        <>
          <ul className="turnos-list">
            {data.data.map((t) => (
              <li key={t._id}>
                <span className="turno-dia">{formatDia(t.fecha)}</span>
                <span className="turno-hora">{t.horaInicio} a {horaFin(t.horaInicio, t.duracionMinutos)}</span>
                <span className="turno-duracion">{formatDuracion(t.duracionMinutos)}</span>
              </li>
            ))}
          </ul>
          {data.total > data.data.length && <p className="hint">Se muestran los próximos {data.data.length} de {data.total} turnos.</p>}
        </>
      )}
    </section>
  );
}
