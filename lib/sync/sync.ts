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
import { foldEventIds, mergeRemote, toEventRows, toProgressRow } from "./mappers";

export interface SyncReport {
  pulled: number;
  pushed: number;
  events: number;
  at: string;
  error: string | null;
  warning?: string;
}

/** Error de PostgREST cuando la tabla aún no tiene las columnas de concepto, intento o experimento. */
const MISSING_CONCEPT_COLUMNS = /(concept_id|attempt_id|experiment_id).*(column|schema cache)|column.*(concept_id|attempt_id|experiment_id)/i;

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
      const upsertEvents = (rows: readonly object[]) => client.from("events").upsert(rows, { onConflict: "user_id,idempotency_key", ignoreDuplicates: true });
      let { error } = await upsertEvents(eventRows);
      if (error && MISSING_CONCEPT_COLUMNS.test(error.message)) {
        // Base sin la migración de conceptos: se suben igual, con los ids dentro de `data`.
        ({ error } = await upsertEvents(eventRows.map(foldEventIds)));
        if (!error) report.warning = "Falta aplicar la migración 20261205000100_event_concepts: los ids de concepto se guardaron dentro de data.";
      }
      if (error) throw new Error(error.message);
      removeEvents(eventRows.map((e) => e.idempotency_key));
      report.events = eventRows.length;
    }
  } catch (e) {
    report.error = e instanceof Error ? e.message : String(e);
  }
  return report;
}
