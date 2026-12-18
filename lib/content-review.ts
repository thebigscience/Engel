/**
 * Revisión docente del contenido (lección por lección).
 *
 * Una persona con cuenta de coach (docente, especialista o el propio coach) abre una lección,
 * revisa la lista de comprobación y deja su veredicto. Las revisiones se guardan en
 * public.content_reviews; el equipo de contenido las exporta y las registra en
 * content/curriculum/reviews.ts (LESSON_REVIEWS), de donde salen para la matriz de calidad.
 * Nada aquí crea revisiones: solo valida y transforma las que alguien hizo.
 */
import type { HumanReview } from "@/lib/curriculum/quality";
import { majorVersion } from "@/lib/lessons/types";

export const REVIEWER_ROLES = [
  { id: "docente", label: "Docente" },
  { id: "especialista", label: "Especialista técnico" },
  { id: "coach", label: "Coach" },
] as const;
export type ReviewerRole = (typeof REVIEWER_ROLES)[number]["id"];

export const REVIEW_CHECKS = [
  { id: "exactitud", label: "Exactitud técnica", question: "¿Los datos, las fórmulas y las explicaciones son correctos?" },
  { id: "nivel", label: "Adecuada a la edad", question: "¿El lenguaje y la dificultad corresponden a la ruta?" },
  { id: "ejercicios", label: "Ejercicios", question: "¿Las respuestas y la retroalimentación de cada ejercicio son correctas?" },
  { id: "seguridad", label: "Seguridad", question: "¿Las indicaciones de seguridad son correctas y suficientes?" },
  { id: "claridad", label: "Claridad", question: "¿Un estudiante la entiende sin que el coach la explique?" },
] as const;
export type ReviewCheckId = (typeof REVIEW_CHECKS)[number]["id"];
export type ReviewChecks = Partial<Record<ReviewCheckId, boolean>>;

export type ReviewVerdict = "aprobado" | "cambios";
export const VERDICT_LABEL: Record<ReviewVerdict, string> = { aprobado: "Aprobada", cambios: "Necesita cambios" };

export const REVIEW_NOTES_MAX = 4000;

/** Revisión tal como se exporta y se registra en content/curriculum/reviews.ts. */
export interface LessonReview {
  lesson: string;
  version: string;
  role: ReviewerRole;
  /** Fecha AAAA-MM-DD en que se guardó la revisión. */
  date: string;
  verdict: ReviewVerdict;
  checks: ReviewChecks;
  notes: string;
}

/** Fila de public.content_reviews. */
export interface ContentReviewRow {
  id: string;
  lesson_id: string;
  lesson_version: string;
  reviewer_id: string;
  reviewer_role: ReviewerRole;
  verdict: ReviewVerdict;
  checks: ReviewChecks | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ReviewDraft {
  role: ReviewerRole | "";
  verdict: ReviewVerdict | "";
  checks: ReviewChecks;
  notes: string;
}

export function parseChecks(raw: unknown): ReviewChecks {
  const out: ReviewChecks = {};
  if (!raw || typeof raw !== "object") return out;
  for (const c of REVIEW_CHECKS) {
    const v = (raw as Record<string, unknown>)[c.id];
    if (typeof v === "boolean") out[c.id] = v;
  }
  return out;
}

/**
 * Valida una revisión antes de guardarla. Aprobar exige marcar toda la lista: si algo no se
 * cumple, el veredicto es «necesita cambios» y la nota dice qué cambiar.
 */
export function validateReviewDraft(d: ReviewDraft): { ok: true; role: ReviewerRole; verdict: ReviewVerdict; notes: string } | { ok: false; error: string } {
  if (!REVIEWER_ROLES.some((r) => r.id === d.role)) return { ok: false, error: "Indica con qué rol revisas." };
  if (d.verdict !== "aprobado" && d.verdict !== "cambios") return { ok: false, error: "Elige si la lección queda aprobada o necesita cambios." };
  const notes = d.notes.trim();
  if (notes.length > REVIEW_NOTES_MAX) return { ok: false, error: `Las notas admiten hasta ${REVIEW_NOTES_MAX} caracteres.` };
  if (d.verdict === "aprobado" && REVIEW_CHECKS.some((c) => d.checks[c.id] !== true)) {
    return { ok: false, error: "Para aprobar, la lección debe cumplir toda la lista. Si algo falla, marca «Necesita cambios»." };
  }
  if (d.verdict === "cambios" && notes.length < 10) return { ok: false, error: "Escribe en las notas qué hay que cambiar." };
  return { ok: true, role: d.role as ReviewerRole, verdict: d.verdict, notes };
}

/** Filas de la base → formato de registro. Sin identificadores de personas. */
export function exportReviews(rows: readonly ContentReviewRow[]): LessonReview[] {
  return [...rows]
    .sort((a, b) => a.lesson_id.localeCompare(b.lesson_id) || a.updated_at.localeCompare(b.updated_at))
    .map((r) => ({
      lesson: r.lesson_id,
      version: r.lesson_version,
      role: r.reviewer_role,
      date: r.updated_at.slice(0, 10),
      verdict: r.verdict,
      checks: parseChecks(r.checks),
      notes: r.notes,
    }));
}

/**
 * Revisiones de lección → revisiones por concepto para la matriz de calidad. Una revisión de una
 * versión mayor anterior no cuenta: la lección cambió desde entonces. Las lecciones escritas a mano
 * no tienen conceptos de la matriz y no aportan aquí (sus revisiones quedan en el registro).
 */
export function conceptReviews(
  reviews: readonly LessonReview[],
  lessons: readonly { id: string; version: string; curriculum?: { concepts: string[] } }[],
): HumanReview[] {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  return reviews.flatMap((r) => {
    const lesson = byId.get(r.lesson);
    if (!lesson?.curriculum || majorVersion(lesson.version) !== majorVersion(r.version)) return [];
    return lesson.curriculum.concepts.map((concept) => ({ concept, role: r.role, date: r.date, verdict: r.verdict, notes: r.notes }));
  });
}

/** Estado de revisión de una lección para la lista: la peor opinión vigente manda. */
export function lessonReviewState(rows: readonly Pick<ContentReviewRow, "lesson_version" | "verdict">[], currentVersion: string): "sin-revisar" | "cambios" | "aprobada" {
  const current = rows.filter((r) => majorVersion(r.lesson_version) === majorVersion(currentVersion));
  if (!current.length) return "sin-revisar";
  return current.some((r) => r.verdict === "cambios") ? "cambios" : "aprobada";
}
