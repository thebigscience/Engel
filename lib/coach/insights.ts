/**
 * Analítica del grupo e historial por alumno (F7-ANALYTICS, F2-HISTORY), derivados de los
 * eventos que el alumno ya sincroniza (lib/lessons/events.ts → public.events). Funciones puras:
 * se prueban sin red. No mide tiempo frente a la pantalla ni clics: solo lo que el alumno resolvió.
 */

export interface EventRow {
  user_id: string;
  type: string;
  lesson_id: string;
  block_id: string | null;
  data: Record<string, unknown> | null;
  client_at: string;
}

export interface StudentRef {
  id: string;
  name: string;
}

/** Un intento de ejercicio: «exercise_attempted» con data.correct. */
function isAttempt(e: EventRow): e is EventRow & { block_id: string } {
  return e.type === "exercise_attempted" && e.block_id !== null && typeof e.data?.correct === "boolean";
}

export interface LessonSummary {
  lessonId: string;
  started: number;
  completed: number;
  attempts: number;
  correct: number;
  hints: number;
  /** Aciertos / intentos; null sin intentos. */
  accuracy: number | null;
}

/** Por lección: cuántos alumnos la empezaron y terminaron, intentos, aciertos y pistas. */
export function lessonSummaries(events: readonly EventRow[]): LessonSummary[] {
  const by = new Map<string, { started: Set<string>; completed: Set<string>; attempts: number; correct: number; hints: number }>();
  const get = (id: string) => {
    let v = by.get(id);
    if (!v) by.set(id, (v = { started: new Set(), completed: new Set(), attempts: 0, correct: 0, hints: 0 }));
    return v;
  };
  for (const e of events) {
    const s = get(e.lesson_id);
    if (e.type === "lesson_started" || e.type === "step_completed" || isAttempt(e)) s.started.add(e.user_id);
    if (e.type === "lesson_completed") {
      s.started.add(e.user_id);
      s.completed.add(e.user_id);
    }
    if (isAttempt(e)) {
      s.attempts += 1;
      if (e.data!.correct === true) s.correct += 1;
    }
    if (e.type === "hint_requested") s.hints += 1;
  }
  return [...by.entries()]
    .map(([lessonId, v]) => ({
      lessonId,
      started: v.started.size,
      completed: v.completed.size,
      attempts: v.attempts,
      correct: v.correct,
      hints: v.hints,
      accuracy: v.attempts ? v.correct / v.attempts : null,
    }))
    .sort((a, b) => b.started - a.started || a.lessonId.localeCompare(b.lessonId));
}

export interface HardExercise {
  lessonId: string;
  blockId: string;
  attempts: number;
  students: number;
  accuracy: number;
}

/** Ejercicios con menos aciertos (al menos `minAttempts` intentos), del más difícil al más fácil. */
export function hardestExercises(events: readonly EventRow[], { minAttempts = 3, limit = 5 } = {}): HardExercise[] {
  const by = new Map<string, { lessonId: string; blockId: string; attempts: number; correct: number; students: Set<string> }>();
  for (const e of events) {
    if (!isAttempt(e)) continue;
    const key = `${e.lesson_id}|${e.block_id}`;
    let v = by.get(key);
    if (!v) by.set(key, (v = { lessonId: e.lesson_id, blockId: e.block_id, attempts: 0, correct: 0, students: new Set() }));
    v.attempts += 1;
    if (e.data!.correct === true) v.correct += 1;
    v.students.add(e.user_id);
  }
  return [...by.values()]
    .filter((v) => v.attempts >= minAttempts)
    .map((v) => ({ lessonId: v.lessonId, blockId: v.blockId, attempts: v.attempts, students: v.students.size, accuracy: v.correct / v.attempts }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, limit);
}

export type AttentionReason = "sin-actividad" | "inactivo" | "pocos-aciertos";

export interface StudentStatus {
  student: StudentRef;
  attempts: number;
  correct: number;
  accuracy: number | null;
  completed: number;
  lastActivity: string | null;
  reasons: AttentionReason[];
}

export const ATTENTION = { inactiveDays: 7, minAttempts: 5, lowAccuracy: 0.6 } as const;

/**
 * Estado de cada alumno y por qué podría necesitar apoyo: nunca entró, lleva más de 7 días sin
 * actividad, o acierta menos del 60 % con al menos 5 intentos. Es una alerta para mirar, no una
 * calificación.
 */
export function studentStatuses(students: readonly StudentRef[], events: readonly EventRow[], now: Date): StudentStatus[] {
  return students
    .map((student) => {
      const own = events.filter((e) => e.user_id === student.id);
      const attempts = own.filter(isAttempt);
      const correct = attempts.filter((e) => e.data!.correct === true).length;
      const completed = new Set(own.filter((e) => e.type === "lesson_completed").map((e) => e.lesson_id)).size;
      const last = own.reduce<string | null>((m, e) => (m === null || e.client_at > m ? e.client_at : m), null);
      const accuracy = attempts.length ? correct / attempts.length : null;
      const reasons: AttentionReason[] = [];
      if (!last) reasons.push("sin-actividad");
      else if (now.getTime() - Date.parse(last) > ATTENTION.inactiveDays * 86_400_000) reasons.push("inactivo");
      if (attempts.length >= ATTENTION.minAttempts && accuracy !== null && accuracy < ATTENTION.lowAccuracy) reasons.push("pocos-aciertos");
      return { student, attempts: attempts.length, correct, accuracy, completed, lastActivity: last, reasons };
    })
    .sort((a, b) => b.reasons.length - a.reasons.length || a.student.name.localeCompare(b.student.name, "es"));
}

export const REASON_LABEL: Record<AttentionReason, string> = {
  "sin-actividad": "Todavía no empieza",
  inactivo: `Sin actividad en más de ${ATTENTION.inactiveDays} días`,
  "pocos-aciertos": `Acierta menos del ${Math.round(ATTENTION.lowAccuracy * 100)} %`,
};

export type HistoryKind = "inicio" | "paso" | "intento" | "resuelto" | "pista" | "completada" | "simulador" | "arena";

export interface HistoryItem {
  at: string;
  kind: HistoryKind;
  lessonId: string;
  blockId: string | null;
  correct?: boolean;
  attempts?: number;
}

const KIND: Record<string, HistoryKind> = {
  lesson_started: "inicio",
  step_completed: "paso",
  exercise_attempted: "intento",
  exercise_answered: "resuelto",
  hint_requested: "pista",
  lesson_completed: "completada",
  simulator_experiment_completed: "simulador",
  arena_run_completed: "arena",
};

/** Historial de un alumno, del más reciente al más antiguo. Cada intento queda; nada se sobrescribe. */
export function studentHistory(events: readonly EventRow[], studentId: string): HistoryItem[] {
  return events
    .filter((e) => e.user_id === studentId && KIND[e.type])
    .map((e) => {
      const item: HistoryItem = { at: e.client_at, kind: KIND[e.type]!, lessonId: e.lesson_id, blockId: e.block_id };
      if (e.type === "exercise_attempted" && typeof e.data?.correct === "boolean") item.correct = e.data.correct;
      if (e.type === "exercise_answered" && typeof e.data?.attempts === "number") item.attempts = e.data.attempts;
      return item;
    })
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

export const HISTORY_LABEL: Record<HistoryKind, string> = {
  inicio: "Empezó la lección",
  paso: "Terminó un paso",
  intento: "Intentó un ejercicio",
  resuelto: "Resolvió un ejercicio",
  pista: "Pidió una pista",
  completada: "Completó la lección",
  simulador: "Completó un experimento en el simulador",
  arena: "Corrió su robot en la arena",
};

export function percent(x: number | null): string {
  return x === null ? "—" : `${Math.round(x * 100)} %`;
}
