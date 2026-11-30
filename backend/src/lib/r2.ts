import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "./env.js";

export const r2Configurado = Boolean(
  env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET && env.R2_PUBLIC_URL,
);

// Cloudflare R2 es compatible con la API de S3
const client = r2Configurado
  ? new S3Client({
      region: "auto",
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
    })
  : null;

const EXTENSIONES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const TIPOS_PERMITIDOS = Object.keys(EXTENSIONES);

/** Sube la imagen al bucket y devuelve su URL pública (lo único que se guarda en Mongo). */
export async function subirImagen(buffer: Buffer, mimetype: string, carpeta: string) {
  if (!client) throw new Error("R2 no configurado");
  const key = `${carpeta}/${randomUUID()}.${EXTENSIONES[mimetype]}`;
  await client.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return `${env.R2_PUBLIC_URL}/${key}`;
}
