/**
 * Reglas de las evidencias que sube el alumno (F2-EVIDENCE). Coinciden con el bucket privado
 * «evidence» (supabase/migrations/20261204000200_evidence_storage.sql): mismos tipos y 10 MB.
 * El nombre del archivo en el almacén es aleatorio: nunca lleva el nombre del alumno ni el original.
 */
export const EVIDENCE_BUCKET = "evidence";
export const EVIDENCE_MAX_BYTES = 10 * 1024 * 1024;
export const CAPTION_MAX = 280;

export type EvidenceKind = "foto" | "video" | "codigo" | "documento" | "telemetria";

const TYPES: Record<string, { ext: string; kind: EvidenceKind }> = {
  "image/png": { ext: "png", kind: "foto" },
  "image/jpeg": { ext: "jpg", kind: "foto" },
  "image/webp": { ext: "webp", kind: "foto" },
  "video/mp4": { ext: "mp4", kind: "video" },
  "application/pdf": { ext: "pdf", kind: "documento" },
  "text/plain": { ext: "txt", kind: "codigo" },
  "text/csv": { ext: "csv", kind: "telemetria" },
};

export const EVIDENCE_ACCEPT = Object.keys(TYPES).join(",");

export const KIND_LABEL: Record<EvidenceKind, string> = {
  foto: "Foto",
  video: "Video",
  codigo: "Código o texto",
  documento: "Documento",
  telemetria: "Datos (CSV)",
};

export type EvidenceCheck = { ok: true; ext: string; kind: EvidenceKind } | { ok: false; error: string };

export function checkEvidenceFile(file: { type: string; size: number }): EvidenceCheck {
  const t = TYPES[file.type];
  if (!t) return { ok: false, error: "Ese tipo de archivo no se acepta. Usa una foto (PNG, JPG o WebP), un video MP4, un PDF, un texto o un CSV." };
  if (file.size <= 0) return { ok: false, error: "El archivo está vacío." };
  if (file.size > EVIDENCE_MAX_BYTES) return { ok: false, error: "El archivo pasa de 10 MB. Reduce la foto o recorta el video." };
  return { ok: true, ...t };
}

/** <id del alumno>/<uuid>.<ext>: la carpeta la exige RLS; el nombre no revela nada del alumno. */
export function evidencePath(userId: string, ext: string, uuid: string): string {
  if (!/^[0-9a-f-]{36}$/.test(userId) || !/^[0-9a-f-]{36}$/.test(uuid)) throw new Error("Identificador inválido.");
  return `${userId}/${uuid}.${ext}`;
}

export function cleanCaption(text: string): string | null {
  const t = text.replace(/\s+/g, " ").trim().slice(0, CAPTION_MAX);
  return t || null;
}

export interface EvidenceRow {
  id: string;
  owner_id: string;
  kind: EvidenceKind;
  storage_path: string;
  caption: string | null;
  lesson_id: string | null;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  evidence_id: string;
  coach_id: string | null;
  rubric_version: string;
  score: number | null;
  criteria: unknown;
  feedback: string | null;
  updated_at?: string;
  created_at: string;
}
