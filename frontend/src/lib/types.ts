export const SUPERFICIES = ["cesped-sintetico", "cemento"] as const;
export const PAREDES = ["blindex", "muro"] as const;

export type Superficie = (typeof SUPERFICIES)[number];
export type Paredes = (typeof PAREDES)[number];
export type Estado = "activos" | "inactivos" | "todos";

export const SUPERFICIE_LABEL: Record<Superficie, string> = {
  "cesped-sintetico": "Césped sintético",
  cemento: "Cemento",
};
export const PAREDES_LABEL: Record<Paredes, string> = {
  blindex: "Blindex",
  muro: "Muro",
};

export interface ClubResumen {
  _id: string;
  nombre: string;
  direccion: string;
  activo: boolean;
}

export interface Cancha {
  _id: string;
  nombre: string;
  club: ClubResumen | null;
  precioPorHora: number;
  techada: boolean;
  superficie: Superficie;
  paredes: Paredes;
  fechaInauguracion: string;
  imagenUrl: string | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Club {
  _id: string;
  nombre: string;
  direccion: string;
  telefono: string;
  fechaApertura: string;
  estacionamiento: boolean;
  vestuarios: boolean;
  imagenUrl: string | null;
  activo: boolean;
  cantidadCanchas: number;
  createdAt: string;
  updatedAt: string;
}

export interface Paginado<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CanchaInput {
  nombre: string;
  club: string;
  precioPorHora: number;
  techada: boolean;
  superficie: Superficie;
  paredes: Paredes;
  fechaInauguracion: string;
  imagenUrl?: string | null;
}

export interface ClubInput {
  nombre: string;
  direccion: string;
  telefono: string;
  fechaApertura: string;
  estacionamiento: boolean;
  vestuarios: boolean;
  imagenUrl?: string | null;
}

export interface MensajeChat {
  rol: "user" | "assistant";
  contenido: string;
  herramientas?: string[];
}
