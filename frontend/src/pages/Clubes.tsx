import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ClubCard from "../components/ClubCard";
import Pagination from "../components/Pagination";
import { useGetClubesQuery } from "../store/api";
import { mensajeError } from "../lib/format";

export default function Clubes() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? 1);
  const q = params.get("q") ?? "";
  const estacionamiento = (params.get("estacionamiento") ?? "") as "" | "true";
  const [busqueda, setBusqueda] = useState(q);
  const { data, error, isLoading, isFetching } = useGetClubesQuery({ page, limit: 6, q, estacionamiento, orden: "nombre" });

  function update(next: Record<string, string>) {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    if (!("page" in next)) p.delete("page");
    setParams(p);
  }

  useEffect(() => {
    const t = setTimeout(() => {
      if (busqueda !== q) update({ q: busqueda });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Clubes</h1>
          <p className="lede">Dónde están las canchas, cómo contactarlos y qué servicios tienen.</p>
        </div>
      </div>
      <section className="toolbar" aria-label="Filtros">
        <label className="select select-grow">
          <span>Buscar</span>
          <input type="search" placeholder="Nombre o dirección" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={estacionamiento === "true"} onChange={(e) => update({ estacionamiento: e.target.checked ? "true" : "" })} />
          Con estacionamiento
        </label>
        {data && <p className="count">{data.total} {data.total === 1 ? "club" : "clubes"}</p>}
      </section>

      {error && <p className="alert">No se pudieron cargar los clubes: {mensajeError(error)}</p>}
      {isLoading && <p className="loader">Cargando clubes…</p>}
      {data &&
        (data.data.length === 0 ? (
          <div className="empty"><p>No hay clubes con esos filtros.</p></div>
        ) : (
          <ul className={`club-grid ${isFetching ? "is-loading" : ""}`}>
            {data.data.map((c) => <ClubCard key={c._id} club={c} />)}
          </ul>
        ))}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: String(p) })} />}
    </>
  );
}
