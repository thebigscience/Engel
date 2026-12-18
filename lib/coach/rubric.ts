/**
 * Rúbrica para revisar evidencias (F7-REVIEW). Es una propuesta de trabajo, pendiente de que un
 * coach o docente la valide (no hay revisión humana registrada): por eso tiene versión, y cada
 * revisión guarda la versión con la que se hizo.
 */
export const RUBRIC_VERSION = "evidencia-1.0";

export const RUBRIC_LEVELS = [
  { value: 0, label: "Sin evidencia" },
  { value: 1, label: "Inicial" },
  { value: 2, label: "En desarrollo" },
  { value: 3, label: "Logrado" },
  { value: 4, label: "Destacado" },
] as const;

export type RubricScore = (typeof RUBRIC_LEVELS)[number]["value"];

export const RUBRIC_CRITERIA = [
  {
    id: "funcionamiento",
    label: "Funcionamiento",
    question: "¿El robot, circuito o programa hace lo que pedía la actividad?",
  },
  {
    id: "proceso",
    label: "Proceso",
    question: "¿Se ven pruebas, mediciones o ajustes, y no solo el resultado final?",
  },
  {
    id: "explicacion",
    label: "Explicación",
    question: "¿La descripción dice qué se hizo, por qué y qué se aprendió del error?",
  },
  {
    id: "seguridad",
    label: "Seguridad y orden",
    question: "¿Conexiones, polaridad, cableado y montaje son seguros y ordenados?",
  },
] as const;

export type CriterionId = (typeof RUBRIC_CRITERIA)[number]["id"];
export type CriteriaScores = Partial<Record<CriterionId, RubricScore>>;

export const FEEDBACK_MAX = 2000;

export function levelLabel(score: number | null | undefined): string {
  return RUBRIC_LEVELS.find((l) => l.value === score)?.label ?? "Sin revisar";
}

/** Global = promedio de los criterios calificados, redondeado (0–4). Sin criterios, null. */
export function overallScore(criteria: CriteriaScores): RubricScore | null {
  const values = RUBRIC_CRITERIA.map((c) => criteria[c.id]).filter((v): v is RubricScore => v !== undefined);
  if (!values.length) return null;
  return Math.round(values.reduce<number>((a, b) => a + b, 0) / values.length) as RubricScore;
}

/** Reconstruye los criterios de la base con lista blanca: ignora claves o valores ajenos. */
export function parseCriteria(raw: unknown): CriteriaScores {
  const out: CriteriaScores = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const c of RUBRIC_CRITERIA) {
    const v = (raw as Record<string, unknown>)[c.id];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 4) out[c.id] = v as RubricScore;
  }
  return out;
}

export interface ReviewDraft {
  criteria: CriteriaScores;
  feedback: string;
}

/** Valida una revisión antes de guardarla: todos los criterios y comentario acotado. */
export function validateReview(d: ReviewDraft): { ok: true; score: RubricScore; feedback: string | null } | { ok: false; error: string } {
  const missing = RUBRIC_CRITERIA.filter((c) => d.criteria[c.id] === undefined).map((c) => c.label);
  if (missing.length) return { ok: false, error: `Falta calificar: ${missing.join(", ")}.` };
  const feedback = d.feedback.trim();
  if (feedback.length > FEEDBACK_MAX) return { ok: false, error: `El comentario admite hasta ${FEEDBACK_MAX} caracteres.` };
  return { ok: true, score: overallScore(d.criteria)!, feedback: feedback || null };
}
