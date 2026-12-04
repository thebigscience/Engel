/**
 * Conversión pura entre el progreso local del motor y las filas de Supabase.
 * Privacidad: el texto de respuestas abiertas NUNCA se sube; se reemplaza por su longitud.
 */
import type { LearningEvent } from "@/lib/lessons/events";
import type { BlockState, EngineProgress } from "@/lib/lessons/progress";

export interface ProgressRow {
  user_id: string;
  lesson_id: string;
  content_major: number;
  status: "en-curso" | "completada";
  state: EngineProgress;
  updated_at: string;
}

export interface EventRow {
  user_id: string;
  type: string;
  lesson_id: string;
  block_id: string | null;
  content_version: string;
  data: Record<string, string | number | boolean | null> | null;
  client_at: string;
  idempotency_key: string;
}

export const REDACTED = "[texto no sincronizado]";

function redactBlock(b: BlockState): BlockState {
  if (b.last?.kind !== "open") return b;
  return { ...b, last: { kind: "open", value: `${REDACTED}:${b.last.value.length}` } };
}

export function redactProgress(p: EngineProgress): EngineProgress {
  const blocks: Record<string, BlockState> = {};
  for (const [id, b] of Object.entries(p.blocks)) blocks[id] = redactBlock(b);
  return { ...p, blocks };
}

export function isRedacted(value: string): boolean {
  return value.startsWith(REDACTED);
}

/** Solo se sube progreso iniciado; null si no hay nada que guardar. */
export function toProgressRow(userId: string, p: EngineProgress): ProgressRow | null {
  if (!p.startedAt && Object.keys(p.blocks).length === 0) return null;
  return {
    user_id: userId,
    lesson_id: p.lessonId,
    content_major: p.contentMajor,
    status: p.completedAt ? "completada" : "en-curso",
    state: redactProgress(p),
    updated_at: p.updatedAt ?? new Date(0).toISOString(),
  };
}

export function toEventRows(userId: string, events: readonly LearningEvent[]): EventRow[] {
  return events
    .filter((e) => e.id.length >= 8)
    .map((e) => ({
      user_id: userId,
      type: e.type,
      lesson_id: e.lessonId,
      block_id: e.blockId ?? null,
      content_version: e.contentVersion,
      data: e.data ?? null,
      client_at: e.at,
      idempotency_key: e.id,
    }));
}

function time(p: EngineProgress | null): number {
  return p?.updatedAt ? Date.parse(p.updatedAt) || 0 : 0;
}

/**
 * Elige la versión más reciente. Si gana la remota, conserva el texto local de respuestas
 * abiertas (que nunca se subió). Devuelve null si la local ya es la más reciente.
 */
export function mergeRemote(local: EngineProgress, remote: EngineProgress): EngineProgress | null {
  if (time(remote) <= time(local)) return null;
  const blocks: Record<string, BlockState> = { ...remote.blocks };
  for (const [id, b] of Object.entries(blocks)) {
    const mine = local.blocks[id];
    if (b.last?.kind === "open" && isRedacted(b.last.value) && mine?.last?.kind === "open") {
      blocks[id] = { ...b, last: mine.last };
    }
  }
  return { ...remote, blocks };
}
