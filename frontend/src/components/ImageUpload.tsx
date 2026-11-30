import { useRef, useState } from "react";
import { useSubirImagenMutation } from "../store/api";
import { mensajeError } from "../lib/format";

interface Props {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  carpeta: "canchas" | "clubes";
}

const MAX_MB = 5;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

/** Sube la imagen a Cloudflare R2 (vía backend) y guarda en el formulario solo la URL. */
export default function ImageUpload({ value, onChange, carpeta }: Props) {
  const [subir, { isLoading }] = useSubirImagenMutation();
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!TIPOS.includes(file.type)) return setError("Usá una imagen JPG, PNG o WEBP.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`La imagen no puede superar los ${MAX_MB} MB.`);
    try {
      const { url } = await subir({ archivo: file, carpeta }).unwrap();
      onChange(url);
    } catch (err) {
      setError(mensajeError(err as never, "No se pudo subir la imagen"));
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="upload">
      <span className="upload-label">Foto (opcional)</span>
      {value ? (
        <div className="upload-preview">
          <img src={value} alt="Vista previa de la foto" />
          <div className="upload-actions">
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => inputRef.current?.click()} disabled={isLoading}>
              Cambiar foto
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(null)} disabled={isLoading}>
              Quitar foto
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="upload-drop" onClick={() => inputRef.current?.click()} disabled={isLoading}>
          {isLoading ? "Subiendo…" : "Elegir una foto (JPG, PNG o WEBP, hasta 5 MB)"}
        </button>
      )}
      <input ref={inputRef} type="file" accept={TIPOS.join(",")} hidden onChange={(e) => handleFile(e.target.files?.[0])} />
      {error && <small className="error">{error}</small>}
    </div>
  );
}
