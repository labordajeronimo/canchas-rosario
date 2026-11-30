import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { Cancha, CanchaInput, Club, ClubInput, Estado, MensajeChat, Paginado } from "../lib/types";

export interface ListCanchasParams {
  page?: number;
  limit?: number;
  q?: string;
  club?: string;
  techada?: "true" | "false" | "";
  superficie?: string;
  precioMax?: number;
  orden?: string;
  estado?: Estado;
}

export interface ListClubesParams {
  page?: number;
  limit?: number;
  q?: string;
  estacionamiento?: "true" | "false" | "";
  orden?: string;
  estado?: Estado;
}

/** Quita parámetros vacíos para no mandar ?q=&techada= al backend. */
function limpiar<T extends object>(params: T) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")) as Partial<T>;
}

/**
 * Estado global de datos del servidor con RTK Query.
 * Cada mutación invalida sus "tags", así la vista pública y el panel admin
 * se vuelven a pedir solos después de crear, editar o eliminar.
 */
export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: "/api", credentials: "include" }),
  tagTypes: ["Cancha", "Club"],
  endpoints: (build) => ({
    // ---------- Canchas ----------
    getCanchas: build.query<Paginado<Cancha>, ListCanchasParams>({
      query: (params) => ({ url: "/canchas", params: limpiar(params) }),
      providesTags: (res) => [
        { type: "Cancha", id: "LIST" },
        ...(res?.data.map((c) => ({ type: "Cancha" as const, id: c._id })) ?? []),
      ],
    }),
    getCancha: build.query<Cancha, string>({
      query: (id) => `/canchas/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Cancha", id }],
    }),
    createCancha: build.mutation<Cancha, CanchaInput>({
      query: (body) => ({ url: "/canchas", method: "POST", body }),
      invalidatesTags: [{ type: "Cancha", id: "LIST" }, { type: "Club", id: "LIST" }],
    }),
    updateCancha: build.mutation<Cancha, { id: string; body: Partial<CanchaInput> & { activo?: boolean } }>({
      query: ({ id, body }) => ({ url: `/canchas/${id}`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Cancha", id }, { type: "Cancha", id: "LIST" }, { type: "Club", id: "LIST" }],
    }),
    deleteCancha: build.mutation<unknown, { id: string; permanente?: boolean }>({
      query: ({ id, permanente }) => ({ url: `/canchas/${id}`, method: "DELETE", params: permanente ? { permanente: true } : undefined }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Cancha", id }, { type: "Cancha", id: "LIST" }, { type: "Club", id: "LIST" }],
    }),

    // ---------- Clubes ----------
    getClubes: build.query<Paginado<Club>, ListClubesParams>({
      query: (params) => ({ url: "/clubes", params: limpiar(params) }),
      providesTags: (res) => [
        { type: "Club", id: "LIST" },
        ...(res?.data.map((c) => ({ type: "Club" as const, id: c._id })) ?? []),
      ],
    }),
    getClub: build.query<Club, string>({
      query: (id) => `/clubes/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Club", id }],
    }),
    createClub: build.mutation<Club, ClubInput>({
      query: (body) => ({ url: "/clubes", method: "POST", body }),
      invalidatesTags: [{ type: "Club", id: "LIST" }],
    }),
    updateClub: build.mutation<Club, { id: string; body: Partial<ClubInput> & { activo?: boolean } }>({
      query: ({ id, body }) => ({ url: `/clubes/${id}`, method: "PATCH", body }),
      // Las canchas muestran datos del club, por eso también se refrescan
      invalidatesTags: (_r, _e, { id }) => [{ type: "Club", id }, { type: "Club", id: "LIST" }, { type: "Cancha", id: "LIST" }],
    }),
    deleteClub: build.mutation<unknown, { id: string; permanente?: boolean }>({
      query: ({ id, permanente }) => ({ url: `/clubes/${id}`, method: "DELETE", params: permanente ? { permanente: true } : undefined }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Club", id }, { type: "Club", id: "LIST" }, { type: "Cancha", id: "LIST" }],
    }),

    // ---------- Imágenes (Cloudflare R2) ----------
    subirImagen: build.mutation<{ url: string }, { archivo: File; carpeta: "canchas" | "clubes" }>({
      query: ({ archivo, carpeta }) => {
        const form = new FormData();
        form.append("imagen", archivo);
        form.append("carpeta", carpeta);
        return { url: "/uploads", method: "POST", body: form };
      },
    }),

    // ---------- Agente LLM ----------
    preguntarAgente: build.mutation<{ respuesta: string; herramientasUsadas: string[] }, MensajeChat[]>({
      query: (mensajes) => ({
        url: "/agente",
        method: "POST",
        body: { mensajes: mensajes.map(({ rol, contenido }) => ({ rol, contenido })) },
      }),
    }),
  }),
});

export const {
  useGetCanchasQuery,
  useGetCanchaQuery,
  useCreateCanchaMutation,
  useUpdateCanchaMutation,
  useDeleteCanchaMutation,
  useGetClubesQuery,
  useGetClubQuery,
  useCreateClubMutation,
  useUpdateClubMutation,
  useDeleteClubMutation,
  useSubirImagenMutation,
  usePreguntarAgenteMutation,
} = api;
