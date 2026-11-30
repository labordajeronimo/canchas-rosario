import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../store";
import { quitarToast, type Toast } from "../store/toastSlice";

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(quitarToast(toast.id)), 4000);
    return () => clearTimeout(t);
  }, [dispatch, toast.id]);
  return (
    <div className={`toast toast-${toast.tipo}`} role={toast.tipo === "error" ? "alert" : "status"}>
      <span>{toast.mensaje}</span>
      <button type="button" aria-label="Cerrar aviso" onClick={() => dispatch(quitarToast(toast.id))}>×</button>
    </div>
  );
}

export default function Toasts() {
  const toasts = useAppSelector((s) => s.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => <ToastItem key={t.id} toast={t} />)}
    </div>
  );
}
