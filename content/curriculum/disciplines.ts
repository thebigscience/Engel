/**
 * Disciplina de cada concepto Engineering (SCA-05).
 *
 * La disciplina decide la composición del paso (features/lesson-engine/engineering/layouts.ts):
 * una lección de matemáticas va de la intuición a la derivación y al problema; una de
 * programación, del problema al algoritmo, al código y a su ejecución; una de electrónica, del
 * componente al cálculo, la medición y el diagnóstico. Por defecto manda la sección de la matriz;
 * las secciones mixtas (2.1, 2.4, 2.5, 3.2, 4.1) se reparten concepto por concepto con su razón.
 */
import type { Discipline } from "@/lib/lessons/types";

export const DISCIPLINE_NAME: Record<Discipline, string> = {
  matematicas: "Matemáticas",
  fisica: "Física",
  electronica: "Electrónica",
  mecanica: "Mecánica",
  programacion: "Programación",
  vision: "Visión por computadora",
  control: "Control",
  navegacion: "Navegación y autonomía",
};

const BY_SECTION: Record<string, Discipline> = {
  "2.1": "mecanica",
  "2.2": "electronica",
  "2.3": "programacion",
  "2.4": "matematicas",
  "2.5": "electronica",
  "2.6": "vision",
  "2.7": "navegacion",
  "3.1": "mecanica",
  "3.2": "electronica",
  "3.3": "matematicas",
  "3.4": "programacion",
  "3.5": "navegacion",
  "3.6": "vision",
  "3.7": "navegacion",
  "4.1": "programacion",
};

const range = (section: string, from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `${section}-${String(from + i).padStart(3, "0")}`);

/** Excepciones a la sección, agrupadas por la razón. */
const OVERRIDES: readonly { ids: readonly string[]; discipline: Discipline; why: string }[] = [
  { ids: range("2.1", 4, 7), discipline: "fisica", why: "Cinemática, dinámica, leyes de Newton e inercia son física: fenómeno, modelo y ecuación antes que el mecanismo." },
  { ids: range("2.4", 10, 19), discipline: "control", why: "Error, setpoint, ON/OFF, P, I, D, PID, saturación, estabilidad y sintonización son teoría de control: objetivo, modelo, respuesta y ajuste." },
  { ids: ["2.5-001", "3.2-001", "3.2-002"], discipline: "fisica", why: "Reflectancia, ondas sonoras y tiempo de vuelo son el fenómeno físico que mide el sensor." },
  { ids: ["2.5-015"], discipline: "control", why: "Seguir la línea con PID es un lazo de control sobre la posición medida." },
  { ids: [...range("2.5", 7, 7), ...range("2.5", 9, 14), "2.5-016"], discipline: "navegacion", why: "Intersecciones, huecos, obstáculos, rampas, pérdida de línea, velocidad y zonas especiales son decisiones de navegación sobre la pista." },
  { ids: ["3.2-016"], discipline: "matematicas", why: "El filtro complementario es una combinación ponderada de dos estimaciones: se deriva y se interpreta." },
  { ids: range("4.1", 1, 7), discipline: "mecanica", why: "Brazos, grados de libertad, cinemática de brazos, motores paso a paso, poleas y cuatro barras son mecanismos." },
  { ids: range("4.1", 8, 10), discipline: "electronica", why: "Sensores ambientales, pantallas y buzzers son componentes que se conectan y se miden." },
  { ids: range("4.1", 15, 17), discipline: "matematicas", why: "Redes neuronales y aprendizaje se entienden por su modelo matemático (funciones, error, recompensa)." },
];

const OVERRIDE_OF: ReadonlyMap<string, { discipline: Discipline; why: string }> = new Map(OVERRIDES.flatMap((o) => o.ids.map((id) => [id, { discipline: o.discipline, why: o.why }] as const)));

/** Disciplina de un concepto Engineering; `undefined` para Kids (1.x). */
export function disciplineOf(conceptId: string): Discipline | undefined {
  const override = OVERRIDE_OF.get(conceptId);
  if (override) return override.discipline;
  return BY_SECTION[conceptId.split("-")[0] ?? ""];
}

/** Razón de una excepción (para documentación y pruebas). */
export function disciplineReason(conceptId: string): string | undefined {
  return OVERRIDE_OF.get(conceptId)?.why;
}
