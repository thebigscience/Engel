/**
 * Modelo transparente de dominio de competencias (propuesta configurable, PEDAGOGY.md).
 *
 * Fuente de evidencia: bloques evaluables con `competencies` en lecciones del motor.
 * Nunca se usa tiempo en pantalla ni clics. Cada estado devuelve la razón en lenguaje
 * claro para que alumno y coach entiendan de dónde sale; el coach podrá ajustarlo en
 * fase 7. No clasifica capacidades intelectuales: describe evidencia disponible.
 *
 * Reglas (en orden):
 *  1. Sin evidencia vinculada en lecciones empezadas → "no-iniciado".
 *  2. Lección empezada sin intentos en sus ejercicios → "explorando".
 *  3. Algún ejercicio con ≥ STRUGGLE_ATTEMPTS intentos fallidos y aún sin resolver → "refuerzo".
 *  4. Todos los ejercicios resueltos y lecciones completadas → "dominio".
 *  5. Al menos MASTERY_RATIO resueltos → "practicando".
 *  6. Algún intento → "aprendiendo".
 */
import type { EngineProgress } from "./progress";
import type { LessonDefinition } from "./types";

export const MASTERY_RATIO = 0.8;
export const STRUGGLE_ATTEMPTS = 3;

export type MasteryState = "no-iniciado" | "explorando" | "aprendiendo" | "practicando" | "dominio" | "refuerzo";

export const MASTERY_LABEL: Record<MasteryState, string> = {
  "no-iniciado": "No iniciado",
  explorando: "En exploración",
  aprendiendo: "En aprendizaje",
  practicando: "En práctica",
  dominio: "Dominio demostrado",
  refuerzo: "Requiere refuerzo",
};

export interface CompetencyEvidence {
  competency: string;
  state: MasteryState;
  items: number;
  attempted: number;
  solved: number;
  reason: string;
}

export function competencyEvidence(
  competency: string,
  lessons: readonly LessonDefinition[],
  progress: ReadonlyMap<string, EngineProgress>,
): CompetencyEvidence {
  let items = 0;
  let attempted = 0;
  let solved = 0;
  let struggling = 0;
  let started = false;
  let lessonsWithItems = 0;
  let lessonsCompleted = 0;

  for (const lesson of lessons) {
    const p = progress.get(lesson.id);
    const blocks = lesson.steps
      .flatMap((s) => s.blocks)
      .filter((b) => "competencies" in b && Array.isArray(b.competencies) && b.competencies.includes(competency));
    if (blocks.length === 0) continue;
    lessonsWithItems++;
    if (p?.completedAt) lessonsCompleted++;
    if (p?.startedAt) started = true;
    for (const b of blocks) {
      items++;
      const st = p?.blocks[b.id];
      if (!st || st.attempts === 0) continue;
      attempted++;
      if (st.correct) solved++;
      else if (st.attempts >= STRUGGLE_ATTEMPTS) struggling++;
    }
  }

  const base = { competency, items, attempted, solved };
  if (items === 0 || (!started && attempted === 0)) {
    return { ...base, state: "no-iniciado", reason: items === 0 ? "Sin ejercicios vinculados todavía." : "Aún no empieza las lecciones vinculadas." };
  }
  if (attempted === 0) return { ...base, state: "explorando", reason: "Empezó la lección; todavía no responde ejercicios." };
  if (struggling > 0) {
    return {
      ...base,
      state: "refuerzo",
      reason: `${struggling} ejercicio(s) con ${STRUGGLE_ATTEMPTS} o más intentos sin resolver. Conviene repasar o pedir ayuda.`,
    };
  }
  if (solved === items && lessonsCompleted === lessonsWithItems) {
    return { ...base, state: "dominio", reason: `Resolvió ${solved} de ${items} ejercicios y completó las lecciones vinculadas.` };
  }
  if (solved / items >= MASTERY_RATIO) {
    return { ...base, state: "practicando", reason: `Resolvió ${solved} de ${items}; falta cerrar la lección o los ejercicios restantes.` };
  }
  return { ...base, state: "aprendiendo", reason: `Resolvió ${solved} de ${items} ejercicios vinculados.` };
}
