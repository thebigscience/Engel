/**
 * Analítica del coach derivada de evidencias (progreso e intentos), sin tiempo ni clics.
 * Funciones puras: se prueban sin red.
 */
/** Lo que el panel necesita de cada lección: la lección completa o su esquema ligero. */
type LessonRef = { id: string; title: string };

export interface MemberRow {
  id: string;
  name: string;
}
export interface ProgressRow {
  user_id: string;
  lesson_id: string;
  status: "en-curso" | "completada";
  updated_at: string;
}
export interface AttemptRow {
  user_id: string;
  lesson_id: string;
  correct: boolean;
}
export interface MatrixRowOut {
  member: MemberRow;
  status: Record<string, "en-curso" | "completada">;
  attempts: number;
  correct: number;
}

export function progressMatrix(
  members: readonly MemberRow[],
  lessons: readonly LessonRef[],
  progress: readonly ProgressRow[],
  attempts: readonly AttemptRow[],
): MatrixRowOut[] {
  const ids = new Set(lessons.map((l) => l.id));
  return members.map((member) => {
    const status: Record<string, "en-curso" | "completada"> = {};
    for (const p of progress) if (p.user_id === member.id && ids.has(p.lesson_id)) status[p.lesson_id] = p.status;
    const mine = attempts.filter((a) => a.user_id === member.id && ids.has(a.lesson_id));
    return { member, status, attempts: mine.length, correct: mine.filter((a) => a.correct).length };
  });
}

/** Celda CSV segura: comillas escapadas y sin fórmulas inyectables en hojas de cálculo. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(rows: readonly MatrixRowOut[], lessons: readonly LessonRef[]): string {
  const header = ["Alumno", ...lessons.map((l) => l.title), "Intentos", "Aciertos"];
  const lines = rows.map((r) => [r.member.name, ...lessons.map((l) => r.status[l.id] ?? "sin empezar"), r.attempts, r.correct]);
  return [header, ...lines].map((line) => line.map(csvCell).join(",")).join("\n") + "\n";
}
