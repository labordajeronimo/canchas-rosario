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

export const DURACIONES = [60, 90, 120] as const;

export interface CanchaResumen {
  _id: string;
  nombre: string;
  club: { _id: string; nombre: string } | null;
  activo: boolean;
}

/** Un turno. Los datos personales (nombreJugador, telefono, pagado) solo llegan si quien pide es admin. */
export interface Turno {
  _id: string;
  cancha: CanchaResumen | null;
  fecha: string;
  horaInicio: string;
  duracionMinutos: number;
  nombreJugador?: string;
  telefono?: string;
  pagado?: boolean;
  activo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface TurnoInput {
  cancha: string;
  fecha: string;
  horaInicio: string;
  duracionMinutos: number;
  nombreJugador: string;
  telefono: string;
  pagado: boolean;
}

export interface MensajeChat {
  rol: "user" | "assistant";
  contenido: string;
  herramientas?: string[];
}
