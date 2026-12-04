/**
 * Sincronización entre el almacenamiento local y Supabase (solo con sesión iniciada).
 * Orden: traer → fusionar (gana el más reciente) → subir progreso → subir eventos.
 * Los eventos confirmados se quitan de la bandeja local; si algo falla, quedan para el
 * siguiente intento (las claves idempotentes evitan duplicados).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getLesson, LESSONS } from "@/content/lessons";
import { readEvents, removeEvents } from "@/lib/lessons/events";
import { importLessonProgress, parseLessonProgress, readLessonSnapshot } from "@/lib/lessons/progress";
import { mergeRemote, toEventRows, toProgressRow } from "./mappers";

export interface SyncReport {
  pulled: number;
  pushed: number;
  events: number;
  at: string;
  error: string | null;
}

export async function syncAll(client: SupabaseClient, userId: string): Promise<SyncReport> {
  const report: SyncReport = { pulled: 0, pushed: 0, events: 0, at: new Date().toISOString(), error: null };
  try {
    const { data: remote, error: pullError } = await client
      .from("lesson_progress")
      .select("lesson_id, state")
      .eq("user_id", userId);
    if (pullError) throw new Error(pullError.message);
    for (const row of (remote ?? []) as { lesson_id: string; state: unknown }[]) {
      const lesson = getLesson(row.lesson_id);
      if (!lesson) continue;
      const parsed = parseLessonProgress(JSON.stringify(row.state), lesson);
      if (parsed.status !== "valid") continue;
      const merged = mergeRemote(readLessonSnapshot(lesson).progress, parsed.progress);
      if (merged) {
        importLessonProgress(lesson, merged);
        report.pulled += 1;
      }
    }

    const rows = LESSONS.map((l) => toProgressRow(userId, readLessonSnapshot(l).progress)).filter((r) => r !== null);
    if (rows.length > 0) {
      const { error } = await client.from("lesson_progress").upsert(rows, { onConflict: "user_id,lesson_id" });
      if (error) throw new Error(error.message);
      report.pushed = rows.length;
    }

    const events = readEvents();
    const eventRows = toEventRows(userId, events);
    if (eventRows.length > 0) {
      const { error } = await client
        .from("events")
        .upsert(eventRows, { onConflict: "user_id,idempotency_key", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
      removeEvents(eventRows.map((e) => e.idempotency_key));
      report.events = eventRows.length;
    }
  } catch (e) {
    report.error = e instanceof Error ? e.message : String(e);
  }
  return report;
}
