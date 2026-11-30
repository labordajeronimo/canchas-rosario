import type { Estado } from "../lib/types";

const OPCIONES: { value: Estado; label: string }[] = [
  { value: "activos", label: "Activas" },
  { value: "inactivos", label: "Dadas de baja" },
  { value: "todos", label: "Todas" },
];

export default function EstadoFilter({ value, onChange, femenino = true }: { value: Estado; onChange: (e: Estado) => void; femenino?: boolean }) {
  return (
    <div className="segmented" role="group" aria-label="Estado">
      {OPCIONES.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {femenino ? o.label : o.label.replace("Activas", "Activos").replace("Dadas", "Dados").replace("Todas", "Todos")}
        </button>
      ))}
    </div>
  );
}
