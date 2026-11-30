import { createAgent, tool, HumanMessage, AIMessage, type BaseMessage } from "langchain";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import { CanchaModel } from "../models/cancha.model.js";
import { ClubModel } from "../models/club.model.js";
import { escapeRegex } from "../schemas/common.js";
import { env } from "./env.js";

/* ----------------------------------------------------------------------------
 * Herramientas: el modelo NO accede a la base directamente; solo puede llamar
 * a estas funciones, que consultan Mongo y devuelven datos públicos (activos).
 * -------------------------------------------------------------------------- */

const formatoPrecio = (n: number) => `$${n.toLocaleString("es-AR")}`;

async function clubesActivosIds() {
  return ClubModel.find({ activo: true }).distinct("_id");
}

const buscarCanchas = tool(
  async ({ texto, techada, superficie, paredes, precioMax, club }) => {
    const filtro: Record<string, unknown> = { activo: true, club: { $in: await clubesActivosIds() } };
    if (techada !== undefined) filtro.techada = techada;
    if (superficie) filtro.superficie = superficie;
    if (paredes) filtro.paredes = paredes;
    if (precioMax) filtro.precioPorHora = { $lte: precioMax };
    if (club) {
      const ids = await ClubModel.find({ activo: true, nombre: new RegExp(escapeRegex(club), "i") }).distinct("_id");
      filtro.club = { $in: ids };
    }
    if (texto) filtro.nombre = new RegExp(escapeRegex(texto), "i");

    const canchas = await CanchaModel.find(filtro).populate("club", "nombre direccion").sort({ precioPorHora: 1 }).limit(15).lean();
    if (!canchas.length) return "No hay canchas que cumplan esos criterios.";
    return JSON.stringify(
      canchas.map((c) => {
        const cl = c.club as unknown as { nombre: string; direccion: string };
        return {
          id: String(c._id),
          nombre: c.nombre,
          club: cl?.nombre,
          direccion: cl?.direccion,
          precioPorHora: formatoPrecio(c.precioPorHora),
          techada: c.techada,
          superficie: c.superficie,
          paredes: c.paredes,
        };
      }),
    );
  },
  {
    name: "buscar_canchas",
    description:
      "Busca canchas de pádel activas. Todos los filtros son opcionales. Devuelve hasta 15 canchas ordenadas de la más barata a la más cara.",
    schema: z.object({
      texto: z.string().optional().describe("Parte del nombre de la cancha"),
      club: z.string().optional().describe("Parte del nombre del club"),
      techada: z.boolean().optional().describe("true = solo techadas, false = solo al aire libre"),
      superficie: z.enum(["cesped-sintetico", "cemento"]).optional(),
      paredes: z.enum(["blindex", "muro"]).optional(),
      precioMax: z.number().optional().describe("Precio máximo por hora en pesos"),
    }),
  },
);

const buscarClubes = tool(
  async ({ texto, estacionamiento, vestuarios }) => {
    const filtro: Record<string, unknown> = { activo: true };
    if (texto) {
      const rx = new RegExp(escapeRegex(texto), "i");
      filtro.$or = [{ nombre: rx }, { direccion: rx }];
    }
    if (estacionamiento !== undefined) filtro.estacionamiento = estacionamiento;
    if (vestuarios !== undefined) filtro.vestuarios = vestuarios;
    const clubes = await ClubModel.find(filtro).sort({ nombre: 1 }).limit(15).lean();
    if (!clubes.length) return "No hay clubes que cumplan esos criterios.";
    const conteo = await CanchaModel.aggregate<{ _id: unknown; total: number; min: number }>([
      { $match: { club: { $in: clubes.map((c) => c._id) }, activo: true } },
      { $group: { _id: "$club", total: { $sum: 1 }, min: { $min: "$precioPorHora" } } },
    ]);
    const porClub = new Map(conteo.map((c) => [String(c._id), c]));
    return JSON.stringify(
      clubes.map((c) => ({
        nombre: c.nombre,
        direccion: c.direccion,
        telefono: c.telefono,
        estacionamiento: c.estacionamiento,
        vestuarios: c.vestuarios,
        abiertoDesde: c.fechaApertura.getFullYear(),
        canchasActivas: porClub.get(String(c._id))?.total ?? 0,
        precioDesde: porClub.get(String(c._id)) ? formatoPrecio(porClub.get(String(c._id))!.min) : null,
      })),
    );
  },
  {
    name: "buscar_clubes",
    description: "Busca clubes de pádel activos, con su cantidad de canchas y el precio más barato.",
    schema: z.object({
      texto: z.string().optional().describe("Parte del nombre o de la dirección del club"),
      estacionamiento: z.boolean().optional(),
      vestuarios: z.boolean().optional(),
    }),
  },
);

const estadisticas = tool(
  async () => {
    const [resumen] = await CanchaModel.aggregate<{ total: number; promedio: number; min: number; max: number; techadas: number }>([
      { $match: { activo: true, club: { $in: await clubesActivosIds() } } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          promedio: { $avg: "$precioPorHora" },
          min: { $min: "$precioPorHora" },
          max: { $max: "$precioPorHora" },
          techadas: { $sum: { $cond: ["$techada", 1, 0] } },
        },
      },
    ]);
    const clubes = await ClubModel.countDocuments({ activo: true });
    if (!resumen) return JSON.stringify({ clubes, canchas: 0 });
    return JSON.stringify({
      clubes,
      canchas: resumen.total,
      techadas: resumen.techadas,
      alAireLibre: resumen.total - resumen.techadas,
      precioPromedio: formatoPrecio(Math.round(resumen.promedio)),
      precioMinimo: formatoPrecio(resumen.min),
      precioMaximo: formatoPrecio(resumen.max),
    });
  },
  {
    name: "estadisticas_generales",
    description: "Cantidad de clubes y canchas activas, cuántas son techadas y precios mínimo, máximo y promedio.",
    schema: z.object({}),
  },
);

export const herramientas = [buscarCanchas, buscarClubes, estadisticas];

const SYSTEM_PROMPT = `Sos el asistente de Canchas Rosario, una app para consultar canchas de pádel de Rosario y alrededores.
Respondé siempre en español rioplatense, de forma breve y concreta.
Para cualquier dato sobre canchas, clubes o precios usá SIEMPRE las herramientas: nunca inventes canchas, clubes, precios ni direcciones.
Si las herramientas no devuelven resultados, decilo y sugerí ampliar la búsqueda.
Los precios son por hora y en pesos argentinos. No podés reservar ni modificar datos: solo consultar.
Si te preguntan algo que no tiene que ver con canchas de pádel, explicá amablemente que solo podés ayudar con eso.`;

export const agenteConfigurado = Boolean(env.GEMINI_API_KEY);

let agente: ReturnType<typeof createAgent> | null = null;
function getAgente() {
  if (!agente) {
    const model = new ChatGoogleGenerativeAI({ model: env.GEMINI_MODEL, apiKey: env.GEMINI_API_KEY, temperature: 0.2 });
    agente = createAgent({ model, tools: herramientas, systemPrompt: SYSTEM_PROMPT });
  }
  return agente;
}

export interface MensajeChat {
  rol: "user" | "assistant";
  contenido: string;
}

/** Ejecuta el agente con el historial de la conversación y devuelve la respuesta final. */
export async function preguntarAlAgente(historial: MensajeChat[]) {
  const messages: BaseMessage[] = historial.map((m) =>
    m.rol === "user" ? new HumanMessage(m.contenido) : new AIMessage(m.contenido),
  );
  const resultado = await getAgente().invoke({ messages });
  const salida = resultado.messages as BaseMessage[];
  const nuevos = salida.slice(messages.length);

  const herramientasUsadas = [
    ...new Set(nuevos.flatMap((m) => (AIMessage.isInstance(m) ? (m.tool_calls ?? []).map((t) => t.name) : []))),
  ];
  const ultimo = salida[salida.length - 1];
  const texto =
    typeof ultimo.content === "string"
      ? ultimo.content
      : ultimo.content.map((b) => ("text" in b && typeof b.text === "string" ? b.text : "")).join("");

  return { respuesta: texto.trim() || "No pude generar una respuesta. Probá reformular la pregunta.", herramientasUsadas };
}
