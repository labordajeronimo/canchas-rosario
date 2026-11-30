import { useEffect, useRef } from "react";

interface Props {
  abierto: boolean;
  titulo: string;
  children: React.ReactNode;
  confirmarTexto: string;
  peligro?: boolean;
  cargando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/**
 * Ventana modal de confirmación (se usa antes de toda eliminación).
 * Usa <dialog> nativo: atrapa el foco, se cierra con Esc y marca el resto de la página como inerte.
 */
export default function ConfirmModal({ abierto, titulo, children, confirmarTexto, peligro, cargando, onConfirmar, onCancelar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (abierto && !dialog.open) {
      dialog.showModal();
      cancelarRef.current?.focus(); // el foco arranca en la opción segura
    }
    if (!abierto && dialog.open) dialog.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-titulo"
      onCancel={(e) => {
        e.preventDefault();
        if (!cargando) onCancelar();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !cargando) onCancelar(); // clic en el fondo
      }}
    >
      <div className="modal-body">
        <h2 id="modal-titulo">{titulo}</h2>
        <div className="modal-text">{children}</div>
        <div className="modal-actions">
          <button ref={cancelarRef} type="button" className="btn btn-quiet" onClick={onCancelar} disabled={cargando}>
            Cancelar
          </button>
          <button type="button" className={`btn ${peligro ? "btn-danger-solid" : "btn-primary"}`} onClick={onConfirmar} disabled={cargando}>
            {cargando ? "Procesando…" : confirmarTexto}
          </button>
        </div>
      </div>
    </dialog>
  );
}
