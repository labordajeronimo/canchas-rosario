/**
 * Especificación Swagger 2.0 de la API, servida en /api/docs (UI) y /api/docs.json (JSON).
 * No se define `host`: Swagger UI usa el mismo dominio desde el que se abre,
 * así que funciona tanto en local como detrás del rewrite /api/* de Render.
 */
const ref = (name: string) => ({ $ref: `#/definitions/${name}` });
const json = ["application/json"];

const r = {
  ok: (description: string, schema?: object) => ({ description, ...(schema ? { schema } : {}) }),
  e400: { description: "Datos inválidos", schema: ref("ErrorValidacion") },
  e401: { description: "Sin sesión", schema: ref("Error") },
  e403: { description: "Sin permisos (requiere rol admin)", schema: ref("Error") },
  e404: (que: string) => ({ description: `${que} inexistente`, schema: ref("Error") }),
};

const idParam = (que: string) => ({ name: "id", in: "path", required: true, type: "string", description: `ObjectId de ${que}` });
const paginacionParams = [
  { name: "page", in: "query", type: "integer", minimum: 1, default: 1 },
  { name: "limit", in: "query", type: "integer", minimum: 1, maximum: 50, default: 6 },
  { name: "q", in: "query", type: "string", description: "Texto a buscar" },
  {
    name: "estado",
    in: "query",
    type: "string",
    enum: ["activos", "inactivos", "todos"],
    default: "activos",
    description: "Solo para admin. Para el resto siempre se devuelven los activos.",
  },
];
const permanenteParam = {
  name: "permanente",
  in: "query",
  type: "boolean",
  description: "true = baja física (se borra de la base). Sin este parámetro se hace baja lógica (activo = false).",
};
const adminSec = [{ cookieAuth: [] }];

interface CrudOpciones {
  /** Texto extra para el listado (por ejemplo, qué campos ve el público) */
  descripcionListado?: string;
  /** Cuándo responde 409 cada operación (si no se indica, esa operación no tiene 409) */
  conflictos?: { crear?: string; modificar?: string; eliminar?: string };
}

const e409 = (description?: string) => (description ? { 409: { description, schema: ref("Error") } } : {});

function crud(recurso: string, tag: string, singular: string, def: string, extraListParams: object[], opciones: CrudOpciones = {}) {
  const { descripcionListado, conflictos = {} } = opciones;
  return {
    [`/${recurso}`]: {
      get: {
        tags: [tag],
        summary: `Listar ${recurso} (paginado)`,
        ...(descripcionListado ? { description: descripcionListado } : {}),
        parameters: [...paginacionParams, ...extraListParams],
        responses: { 200: r.ok("Listado paginado", { allOf: [ref("Paginado"), { properties: { data: { type: "array", items: ref(def) } } }] }), 400: r.e400 },
      },
      post: {
        tags: [tag],
        summary: `Crear ${singular}`,
        security: adminSec,
        consumes: json,
        parameters: [{ name: "body", in: "body", required: true, schema: ref(`${def}Input`) }],
        responses: { 201: r.ok("Creado", ref(def)), 400: r.e400, 401: r.e401, 403: r.e403, ...e409(conflictos.crear) },
      },
    },
    [`/${recurso}/{id}`]: {
      get: {
        tags: [tag],
        summary: `Obtener ${singular} por id`,
        parameters: [idParam(singular)],
        responses: { 200: r.ok("Encontrado", ref(def)), 404: r.e404(singular) },
      },
      put: {
        tags: [tag],
        summary: `Modificar ${singular}`,
        description: "Actualización parcial. Enviar `activo: true` reactiva un registro dado de baja.",
        security: adminSec,
        consumes: json,
        parameters: [idParam(singular), { name: "body", in: "body", required: true, schema: ref(`${def}Update`) }],
        responses: { 200: r.ok("Modificado", ref(def)), 400: r.e400, 401: r.e401, 403: r.e403, 404: r.e404(singular), ...e409(conflictos.modificar) },
      },
      patch: {
        tags: [tag],
        summary: `Modificar ${singular} (parcial)`,
        security: adminSec,
        consumes: json,
        parameters: [idParam(singular), { name: "body", in: "body", required: true, schema: ref(`${def}Update`) }],
        responses: { 200: r.ok("Modificado", ref(def)), 400: r.e400, 401: r.e401, 403: r.e403, 404: r.e404(singular), ...e409(conflictos.modificar) },
      },
      delete: {
        tags: [tag],
        summary: `Eliminar ${singular} (baja lógica o física)`,
        security: adminSec,
        parameters: [idParam(singular), permanenteParam],
        responses: {
          200: r.ok("Baja lógica realizada"),
          204: r.ok("Baja física realizada"),
          401: r.e401,
          403: r.e403,
          404: r.e404(singular),
          ...e409(conflictos.eliminar),
        },
      },
    },
  };
}

const authOp = (tag: string, summary: string, method: "get" | "post", body?: object, security = false) => ({
  [method]: {
    tags: [tag],
    summary,
    ...(security ? { security: adminSec } : {}),
    ...(body ? { consumes: json, parameters: [{ name: "body", in: "body", required: true, schema: body }] } : {}),
    responses: { 200: r.ok("OK"), 400: r.ok("Datos inválidos"), 401: r.ok("Credenciales inválidas o sin sesión"), ...(security ? { 403: r.e403 } : {}) },
  },
});

export const swaggerSpec = {
  swagger: "2.0",
  info: {
    title: "Canchas Rosario API",
    version: "2.0.0",
    description:
      "API REST de canchas de pádel, clubes y turnos de Rosario. La autenticación usa Better Auth con cookies de sesión: " +
      "iniciá sesión desde la app (o con POST /auth/sign-in/email) y las llamadas protegidas usan esa cookie.",
  },
  basePath: "/api",
  schemes: ["https", "http"],
  produces: json,
  securityDefinitions: {
    cookieAuth: { type: "apiKey", in: "header", name: "Cookie", description: "Cookie de sesión de Better Auth (better-auth.session_token)" },
  },
  tags: [
    { name: "Canchas", description: "Canchas de pádel (modelo 1)" },
    { name: "Clubes", description: "Clubes de pádel (modelo 2)" },
    { name: "Turnos", description: "Reservas de canchas (modelo 3)" },
    { name: "Imágenes", description: "Subida a Cloudflare R2" },
    { name: "Agente", description: "Asistente con IA (Gemini + LangChain)" },
    { name: "Autenticación", description: "Better Auth: registro, login, logout y sesión" },
    { name: "Administración", description: "Better Auth (plugin admin): usuarios, roles y sesiones" },
    { name: "Sistema" },
  ],
  paths: {
    ...crud("canchas", "Canchas", "cancha", "Cancha", [
      { name: "club", in: "query", type: "string", description: "Id del club" },
      { name: "techada", in: "query", type: "boolean" },
      { name: "superficie", in: "query", type: "string", enum: ["cesped-sintetico", "cemento"] },
      { name: "precioMax", in: "query", type: "number" },
      { name: "orden", in: "query", type: "string", enum: ["recientes", "precio-asc", "precio-desc"], default: "recientes" },
    ], { conflictos: { eliminar: "La cancha tiene turnos cargados (solo baja física)" } }),
    ...crud("clubes", "Clubes", "club", "Club", [
      { name: "estacionamiento", in: "query", type: "boolean" },
      { name: "orden", in: "query", type: "string", enum: ["nombre", "recientes", "antiguos"], default: "nombre" },
    ], { conflictos: { eliminar: "El club tiene canchas asociadas (solo baja física)" } }),
    ...crud("turnos", "Turnos", "turno", "Turno", [
      { name: "cancha", in: "query", type: "string", description: "Id de la cancha" },
      { name: "fecha", in: "query", type: "string", format: "date", description: "Turnos de ese día (AAAA-MM-DD)" },
      { name: "desde", in: "query", type: "string", format: "date", description: "Turnos de ese día en adelante (AAAA-MM-DD)" },
      { name: "pagado", in: "query", type: "boolean", description: "Solo para admin" },
      { name: "orden", in: "query", type: "string", enum: ["proximos", "recientes"], default: "proximos", description: "proximos = por fecha y hora; recientes = últimos cargados" },
    ], {
      descripcionListado:
        "Público: solo turnos activos, de hoy en adelante y de canchas activas, **sin datos personales** " +
        "(se devuelven cancha, fecha, horaInicio y duracionMinutos). Admin: todos los campos, y con `estado` también los dados de baja. " +
        "`q` busca por nombre del jugador o teléfono (solo admin).",
      conflictos: {
        crear: "Se superpone con otro turno activo de la misma cancha y fecha",
        modificar: "Se superpone con otro turno activo de la misma cancha y fecha (también al reactivar con activo: true)",
      },
    }),
    "/uploads": {
      post: {
        tags: ["Imágenes"],
        summary: "Subir una imagen a Cloudflare R2 (devuelve la URL pública)",
        security: adminSec,
        consumes: ["multipart/form-data"],
        parameters: [
          { name: "imagen", in: "formData", type: "file", required: true, description: "JPG, PNG o WEBP de hasta 5 MB" },
          { name: "carpeta", in: "formData", type: "string", enum: ["canchas", "clubes"] },
        ],
        responses: {
          201: r.ok("Subida", { type: "object", properties: { url: { type: "string" } } }),
          400: r.ok("Archivo inválido", ref("Error")),
          401: r.e401,
          403: r.e403,
          503: r.ok("Almacenamiento no configurado", ref("Error")),
        },
      },
    },
    "/agente": {
      post: {
        tags: ["Agente"],
        summary: "Hacerle una pregunta al asistente (requiere sesión)",
        security: adminSec,
        consumes: json,
        parameters: [{ name: "body", in: "body", required: true, schema: ref("AgenteInput") }],
        responses: {
          200: r.ok("Respuesta", { type: "object", properties: { respuesta: { type: "string" }, herramientasUsadas: { type: "array", items: { type: "string" } } } }),
          400: r.e400,
          401: r.e401,
          429: r.ok("Demasiadas consultas", ref("Error")),
          503: r.ok("Asistente no configurado", ref("Error")),
        },
      },
    },
    "/me": { get: { tags: ["Autenticación"], summary: "Usuario de la sesión actual", security: adminSec, responses: { 200: r.ok("Usuario"), 401: r.e401 } } },
    "/health": { get: { tags: ["Sistema"], summary: "Health check", responses: { 200: r.ok("OK") } } },
    "/auth/sign-up/email": authOp("Autenticación", "Registro con email y contraseña (rol user por defecto)", "post", ref("SignUp")),
    "/auth/sign-in/email": authOp("Autenticación", "Inicio de sesión con email y contraseña", "post", ref("SignIn")),
    "/auth/sign-in/social": authOp("Autenticación", "Inicio de sesión con GitHub o Google", "post", {
      type: "object",
      required: ["provider"],
      properties: { provider: { type: "string", enum: ["github", "google"] }, callbackURL: { type: "string" } },
    }),
    "/auth/sign-out": authOp("Autenticación", "Cierre de sesión", "post", { type: "object" }),
    "/auth/get-session": authOp("Autenticación", "Sesión actual (o null)", "get"),
    "/auth/admin/list-users": authOp("Administración", "Listar usuarios", "get", undefined, true),
    "/auth/admin/set-role": authOp("Administración", "Cambiar el rol de un usuario", "post", {
      type: "object",
      required: ["userId", "role"],
      properties: { userId: { type: "string" }, role: { type: "string", enum: ["user", "admin"] } },
    }, true),
    "/auth/admin/list-user-sessions": authOp("Administración", "Listar sesiones de un usuario", "post", {
      type: "object",
      required: ["userId"],
      properties: { userId: { type: "string" } },
    }, true),
    "/auth/admin/revoke-user-session": authOp("Administración", "Revocar una sesión", "post", {
      type: "object",
      required: ["sessionToken"],
      properties: { sessionToken: { type: "string" } },
    }, true),
    "/auth/admin/revoke-user-sessions": authOp("Administración", "Revocar todas las sesiones de un usuario", "post", {
      type: "object",
      required: ["userId"],
      properties: { userId: { type: "string" } },
    }, true),
  },
  definitions: {
    Error: { type: "object", properties: { error: { type: "string" } } },
    ErrorValidacion: {
      type: "object",
      properties: {
        error: { type: "string", example: "Datos inválidos" },
        detalles: { type: "array", items: { type: "object", properties: { campo: { type: "string" }, mensaje: { type: "string" } } } },
      },
    },
    Paginado: {
      type: "object",
      properties: { total: { type: "integer" }, page: { type: "integer" }, limit: { type: "integer" }, totalPages: { type: "integer" } },
    },
    ClubResumen: { type: "object", properties: { _id: { type: "string" }, nombre: { type: "string" }, direccion: { type: "string" }, activo: { type: "boolean" } } },
    Cancha: {
      type: "object",
      properties: {
        _id: { type: "string" },
        nombre: { type: "string", example: "Cancha 1" },
        club: ref("ClubResumen"),
        precioPorHora: { type: "number", example: 18000 },
        techada: { type: "boolean" },
        superficie: { type: "string", enum: ["cesped-sintetico", "cemento"] },
        paredes: { type: "string", enum: ["blindex", "muro"] },
        fechaInauguracion: { type: "string", format: "date-time" },
        imagenUrl: { type: "string" },
        activo: { type: "boolean" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
    CanchaInput: {
      type: "object",
      required: ["nombre", "club", "precioPorHora", "superficie", "paredes", "fechaInauguracion"],
      properties: {
        nombre: { type: "string", minLength: 3, maxLength: 80 },
        club: { type: "string", description: "Id de un club activo" },
        precioPorHora: { type: "number", minimum: 1 },
        techada: { type: "boolean", default: false },
        superficie: { type: "string", enum: ["cesped-sintetico", "cemento"] },
        paredes: { type: "string", enum: ["blindex", "muro"] },
        fechaInauguracion: { type: "string", format: "date", example: "2021-03-15" },
        imagenUrl: { type: "string" },
      },
    },
    CanchaUpdate: { allOf: [{ $ref: "#/definitions/CanchaInput" }, { properties: { activo: { type: "boolean" } } }], description: "Todos los campos son opcionales" },
    Club: {
      type: "object",
      properties: {
        _id: { type: "string" },
        nombre: { type: "string", example: "Pádel Oroño" },
        direccion: { type: "string" },
        telefono: { type: "string" },
        fechaApertura: { type: "string", format: "date-time" },
        estacionamiento: { type: "boolean" },
        vestuarios: { type: "boolean" },
        imagenUrl: { type: "string" },
        activo: { type: "boolean" },
        cantidadCanchas: { type: "integer" },
      },
    },
    ClubInput: {
      type: "object",
      required: ["nombre", "direccion", "telefono", "fechaApertura"],
      properties: {
        nombre: { type: "string", minLength: 3, maxLength: 80 },
        direccion: { type: "string", minLength: 5 },
        telefono: { type: "string", example: "341 456-7890" },
        fechaApertura: { type: "string", format: "date", example: "2018-05-01" },
        estacionamiento: { type: "boolean", default: false },
        vestuarios: { type: "boolean", default: false },
        imagenUrl: { type: "string" },
      },
    },
    ClubUpdate: { allOf: [{ $ref: "#/definitions/ClubInput" }, { properties: { activo: { type: "boolean" } } }], description: "Todos los campos son opcionales" },
    CanchaResumen: {
      type: "object",
      properties: {
        _id: { type: "string" },
        nombre: { type: "string", example: "Cancha 1" },
        club: { type: "object", properties: { _id: { type: "string" }, nombre: { type: "string", example: "Pádel Oroño" } } },
        activo: { type: "boolean" },
      },
    },
    Turno: {
      type: "object",
      description: "nombreJugador, telefono, pagado, activo y las fechas de registro solo se devuelven a un admin.",
      properties: {
        _id: { type: "string" },
        cancha: ref("CanchaResumen"),
        fecha: { type: "string", format: "date-time", example: "2026-12-20T00:00:00.000Z" },
        horaInicio: { type: "string", example: "18:00" },
        duracionMinutos: { type: "integer", enum: [60, 90, 120] },
        nombreJugador: { type: "string", example: "Martina Gómez" },
        telefono: { type: "string", example: "341 555-0101" },
        pagado: { type: "boolean" },
        activo: { type: "boolean" },
        createdAt: { type: "string", format: "date-time" },
        updatedAt: { type: "string", format: "date-time" },
      },
    },
    TurnoInput: {
      type: "object",
      required: ["cancha", "fecha", "horaInicio", "duracionMinutos", "nombreJugador", "telefono"],
      properties: {
        cancha: { type: "string", description: "Id de una cancha activa" },
        fecha: { type: "string", format: "date", example: "2026-12-20", description: "AAAA-MM-DD. Al crear no puede ser pasada (hora de Argentina)" },
        horaInicio: { type: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$", example: "18:00", description: "HH:mm entre 08:00 y 23:00. El turno tiene que terminar a las 24:00 como máximo" },
        duracionMinutos: { type: "integer", enum: [60, 90, 120], example: 90 },
        nombreJugador: { type: "string", minLength: 3, maxLength: 60, example: "Martina Gómez" },
        telefono: { type: "string", example: "341 555-0101", description: "Mismo formato que el teléfono de un club" },
        pagado: { type: "boolean", default: false },
      },
    },
    TurnoUpdate: { allOf: [{ $ref: "#/definitions/TurnoInput" }, { properties: { activo: { type: "boolean" } } }], description: "Todos los campos son opcionales" },
    AgenteInput: {
      type: "object",
      required: ["mensajes"],
      properties: {
        mensajes: {
          type: "array",
          items: { type: "object", properties: { rol: { type: "string", enum: ["user", "assistant"] }, contenido: { type: "string" } } },
          example: [{ rol: "user", contenido: "¿Qué canchas techadas hay por menos de 16000?" }],
        },
      },
    },
    SignUp: { type: "object", required: ["name", "email", "password"], properties: { name: { type: "string" }, email: { type: "string" }, password: { type: "string", minLength: 8 } } },
    SignIn: { type: "object", required: ["email", "password"], properties: { email: { type: "string" }, password: { type: "string" } } },
  },
};
