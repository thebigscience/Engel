/**
 * Servicio del coach para evidencias, revisiones y eventos (F2-EVIDENCE, F7-REVIEW,
 * F7-ANALYTICS, F2-HISTORY). Corre en el servidor con el cliente administrativo, así que cada
 * función comprueba en código que el alumno es del coach (listStudents / managesStudent), además
 * de las políticas RLS que protegen el camino del navegador.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { RUBRIC_VERSION, validateReview, type CriteriaScores } from "./rubric";
import type { EventRow } from "./insights";
import { audit, listStudents, managesStudent } from "./service";
import { EVIDENCE_BUCKET, type EvidenceRow, type ReviewRow } from "@/lib/evidence";

const EVENT_COLUMNS = "user_id, type, lesson_id, block_id, data, client_at";
const PAGE = 1000;
export const EVENTS_CAP = 20_000;
const SIGNED_SECONDS = 600;

/** Eventos de varios alumnos desde una fecha, por páginas (PostgREST devuelve hasta 1000 filas). */
export async function fetchEvents(admin: SupabaseClient, userIds: readonly string[], sinceIso: string): Promise<{ events: EventRow[]; truncated: boolean }> {
  if (!userIds.length) return { events: [], truncated: false };
  const events: EventRow[] = [];
  for (let from = 0; from < EVENTS_CAP; from += PAGE) {
    const { data, error } = await admin
      .from("events")
      .select(EVENT_COLUMNS)
      .in("user_id", userIds as string[])
      .gte("client_at", sinceIso)
      .order("client_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as EventRow[];
    events.push(...rows);
    if (rows.length < PAGE) return { events, truncated: false };
  }
  return { events, truncated: true };
}

export function sinceDays(days: number, now = new Date()): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

/** Alumnos del coach (todos o los de un equipo suyo) y sus eventos recientes. */
export async function groupActivity(admin: SupabaseClient, coachId: string, opts: { teamId?: string; days: number }) {
  const all = await listStudents(admin, coachId);
  const students = opts.teamId ? all.filter((s) => s.teams.some((t) => t.id === opts.teamId)) : all;
  const { events, truncated } = await fetchEvents(
    admin,
    students.map((s) => s.id),
    sinceDays(opts.days),
  );
  return {
    students: students.map((s) => ({ id: s.id, name: [s.displayName, s.familyName].filter(Boolean).join(" "), username: s.username })),
    events,
    truncated,
  };
}

export interface CoachEvidenceItem extends EvidenceRow {
  student: string;
  url: string | null;
  review: ReviewRow | null;
}

/** Evidencias de los alumnos del coach, la más reciente primero, con URL temporal y su revisión. */
export async function coachEvidence(admin: SupabaseClient, coachId: string): Promise<CoachEvidenceItem[]> {
  const students = await listStudents(admin, coachId);
  if (!students.length) return [];
  const names = new Map(students.map((s) => [s.id, [s.displayName, s.familyName].filter(Boolean).join(" ")]));
  const { data: rows } = await admin
    .from("evidence")
    .select("id, owner_id, kind, storage_path, caption, lesson_id, created_at")
    .in("owner_id", [...names.keys()])
    .order("created_at", { ascending: false })
    .limit(200);
  const evidence = (rows ?? []) as EvidenceRow[];
  if (!evidence.length) return [];
  const [{ data: reviews }, { data: signed }] = await Promise.all([
    admin
      .from("reviews")
      .select("id, evidence_id, coach_id, rubric_version, score, criteria, feedback, created_at, updated_at")
      .in(
        "evidence_id",
        evidence.map((e) => e.id),
      )
      .eq("coach_id", coachId),
    admin.storage.from(EVIDENCE_BUCKET).createSignedUrls(
      evidence.map((e) => e.storage_path),
      SIGNED_SECONDS,
    ),
  ]);
  const byEvidence = new Map(((reviews ?? []) as ReviewRow[]).map((r) => [r.evidence_id, r]));
  const urls = new Map(((signed ?? []) as { path: string | null; signedUrl: string | null }[]).map((s) => [s.path ?? "", s.signedUrl]));
  return evidence.map((e) => ({ ...e, student: names.get(e.owner_id) ?? "", url: urls.get(e.storage_path) ?? null, review: byEvidence.get(e.id) ?? null }));
}

/** Guarda (o corrige) la revisión del coach sobre una evidencia de su alumno. */
export async function saveReview(
  admin: SupabaseClient,
  coachId: string,
  evidenceId: string,
  draft: { criteria: CriteriaScores; feedback: string },
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const { data: ev } = await admin.from("evidence").select("id, owner_id").eq("id", evidenceId).maybeSingle();
  if (!ev || !(await managesStudent(admin, coachId, ev.owner_id as string))) return { ok: false, status: 404, error: "Evidencia no encontrada." };
  const v = validateReview(draft);
  if (!v.ok) return { ok: false, status: 400, error: v.error };
  const { error } = await admin.from("reviews").upsert(
    {
      evidence_id: evidenceId,
      coach_id: coachId,
      rubric_version: RUBRIC_VERSION,
      score: v.score,
      criteria: draft.criteria,
      feedback: v.feedback,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "evidence_id,coach_id" },
  );
  if (error) return { ok: false, status: 500, error: "No se pudo guardar la revisión." };
  // La auditoría no guarda el comentario: solo quién revisó qué y con qué nivel.
  await audit(admin, coachId, "evidence.review", ev.owner_id as string, { evidence: evidenceId, score: v.score, rubric: RUBRIC_VERSION });
  return { ok: true };
}
