import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSession } from "../lib/auth-client";
import { useAppDispatch, useAppSelector } from "../store";
import { agregarMensaje, alternarChat, cerrarChat, reiniciarChat } from "../store/chatSlice";
import { usePreguntarAgenteMutation } from "../store/api";
import { mensajeError } from "../lib/format";

const SUGERENCIAS = [
  "¿Qué canchas techadas hay por menos de $16.000?",
  "¿Qué clubes tienen estacionamiento?",
  "¿Cuál es el precio promedio por hora?",
  "¿Qué horarios están ocupados mañana en Pádel Oroño?",
];

const NOMBRE_HERRAMIENTA: Record<string, string> = {
  buscar_canchas: "canchas",
  buscar_clubes: "clubes",
  estadisticas_generales: "estadísticas",
  buscar_turnos_ocupados: "turnos",
};

/** Asistente conversacional (Gemini + LangChain) que consulta los datos de la app con herramientas. */
export default function ChatWidget() {
  const dispatch = useAppDispatch();
  const { abierto, mensajes } = useAppSelector((s) => s.chat);
  const { data: session } = useSession();
  const [preguntar, { isLoading }] = usePreguntarAgenteMutation();
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listaRef.current?.scrollTo({ top: listaRef.current.scrollHeight });
  }, [mensajes, isLoading, abierto]);

  async function enviar(pregunta: string) {
    const contenido = pregunta.trim();
    if (!contenido || isLoading) return;
    setError(null);
    setTexto("");
    const nuevo = { rol: "user" as const, contenido };
    dispatch(agregarMensaje(nuevo));
    try {
      const historial = [...mensajes, nuevo].slice(-12);
      const res = await preguntar(historial).unwrap();
      dispatch(agregarMensaje({ rol: "assistant", contenido: res.respuesta, herramientas: res.herramientasUsadas }));
    } catch (err) {
      setError(mensajeError(err as never, "El asistente no pudo responder"));
    }
  }

  return (
    <>
      <button
        type="button"
        className={`chat-fab ${abierto ? "is-open" : ""}`}
        aria-expanded={abierto}
        aria-controls="chat-panel"
        onClick={() => dispatch(alternarChat())}
      >
        {abierto ? "Cerrar" : "Preguntale al asistente"}
      </button>

      {abierto && (
        <section id="chat-panel" className="chat" aria-label="Asistente de canchas">
          <header className="chat-head">
            <div>
              <h2>Asistente</h2>
              <p>Consulta canchas y clubes cargados en la app</p>
            </div>
            <div className="chat-head-actions">
              {mensajes.length > 0 && (
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => dispatch(reiniciarChat())}>
                  Nueva conversación
                </button>
              )}
              <button type="button" className="chat-close" aria-label="Cerrar asistente" onClick={() => dispatch(cerrarChat())}>×</button>
            </div>
          </header>

          {!session ? (
            <div className="chat-empty">
              <p>Iniciá sesión para usar el asistente.</p>
              <Link to="/login" className="btn btn-primary" onClick={() => dispatch(cerrarChat())}>Ingresar</Link>
            </div>
          ) : (
            <>
              <div className="chat-list" ref={listaRef}>
                {mensajes.length === 0 && (
                  <div className="chat-empty">
                    <p>Preguntame por precios, clubes o tipos de cancha.</p>
                    <div className="chat-suggestions">
                      {SUGERENCIAS.map((s) => (
                        <button key={s} type="button" onClick={() => enviar(s)}>{s}</button>
                      ))}
                    </div>
                  </div>
                )}
                {mensajes.map((m, i) => (
                  <div key={i} className={`bubble bubble-${m.rol}`}>
                    <p>{m.contenido}</p>
                    {m.herramientas && m.herramientas.length > 0 && (
                      <small>Consultó: {m.herramientas.map((h) => NOMBRE_HERRAMIENTA[h] ?? h).join(", ")}</small>
                    )}
                  </div>
                ))}
                {isLoading && <div className="bubble bubble-assistant bubble-typing">Buscando en la base…</div>}
                {error && <p className="chat-error" role="alert">{error}</p>}
              </div>
              <form
                className="chat-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  enviar(texto);
                }}
              >
                <label className="sr-only" htmlFor="chat-input">Tu pregunta</label>
                <input
                  id="chat-input"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder="Escribí tu pregunta"
                  maxLength={1000}
                  autoComplete="off"
                />
                <button className="btn btn-primary" disabled={isLoading || !texto.trim()}>Enviar</button>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
