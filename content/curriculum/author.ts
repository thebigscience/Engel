/**
 * Ayudantes de autoría para las unidades de concepto (lib/curriculum/units.ts).
 *
 * Solo acortan la escritura: no agregan contenido. `lab()` arma una simulación del
 * laboratorio de modelos (model-lab) y toma la nota del modelo de sus supuestos, para que la
 * lección diga siempre qué simplifica el simulador. El validador de lecciones comprueba
 * después que el objetivo no se cumpla de entrada y que exista una combinación que lo cumpla.
 */
import { getModel } from "@/lib/lessons/model-registry";
import type { ChoiceTuple, CheckSpec, NA, SimSpec } from "@/lib/curriculum/units";
import type { CodeBlock, FormulaBlock, WorkedExampleBlock } from "@/lib/lessons/types";

export const na = (reason: string): NA => ({ na: reason });

type Cond = [output: string, min: number | null, max: number | null];

interface LabOptions {
  /** Valores iniciales distintos de los del modelo. */
  params?: Record<string, number>;
  /** Controles visibles (el resto queda fijo). */
  show: string[];
  /** Resultados visibles (por omisión, todos). */
  outputs?: string[];
  /** Qué hacer, en una o dos frases. */
  text: string;
  /** Objetivo en palabras y las condiciones que el modelo verifica. */
  goal?: string;
  when?: Cond[];
  hints?: string[];
  /** Nota del modelo; por omisión, los supuestos declarados por el modelo. */
  note?: string;
}

export function lab(model: string, o: LabOptions): SimSpec {
  const m = getModel(model);
  if (!m) throw new Error(`modelo inexistente: ${model}`);
  if (Boolean(o.goal) !== Boolean(o.when?.length)) throw new Error(`${model}: objetivo y condiciones van juntos`);
  return {
    engine: "model-lab",
    config: {
      model,
      ...(o.params ? { params: o.params } : {}),
      show: o.show,
      ...(o.outputs ? { outputs: o.outputs } : {}),
      ...(o.when ? { goal: o.when } : {}),
    },
    instructions: o.text,
    ...(o.goal ? { goal: o.goal } : {}),
    modelNote: o.note ?? m.assumptions,
    ...(o.hints ? { hints: o.hints } : {}),
  };
}

/** Simulación con objetivo obligatorio (comprobación o reto). */
export function task(model: string, o: LabOptions & { goal: string; when: Cond[] }): SimSpec & { goal: string } {
  return lab(model, o) as SimSpec & { goal: string };
}

/** Pregunta de una o varias respuestas. */
export function mc(prompt: string, options: ChoiceTuple[], correct: string | string[], hints?: string[]): CheckSpec {
  return { kind: "mc", prompt, options, correct: Array.isArray(correct) ? correct : [correct], ...(hints ? { hints } : {}) };
}

/** Pregunta numérica con tolerancia relativa. */
export function num(
  prompt: string,
  unit: string,
  answer: number,
  solution: string,
  o: { tol?: number; ok?: string; bad?: string; miscon?: [number, string][]; hints?: string[] } = {},
): CheckSpec {
  return {
    kind: "num",
    prompt,
    unit,
    answer,
    tol: o.tol ?? 0.05,
    solution,
    correct: o.ok ?? "Correcto.",
    incorrect: o.bad ?? "Revisa el planteamiento paso a paso.",
    ...(o.miscon ? { miscon: o.miscon } : {}),
    ...(o.hints ? { hints: o.hints } : {}),
  };
}

export function order(prompt: string, items: string[], correct: string, incorrect: string): CheckSpec {
  return { kind: "order", prompt, items, correct, incorrect };
}

export function match(prompt: string, pairs: [string, string][], correct: string, incorrect: string): CheckSpec {
  return { kind: "match", prompt, pairs, correct, incorrect };
}

/** Comprobación hecha con el simulador (el objetivo la califica). */
export function simCheck(sim: SimSpec & { goal: string }): CheckSpec {
  return { kind: "sim", sim };
}

// Justificaciones reutilizables de elementos que no aplican.
export const NA_CODE_KIDS = na("En primaria este concepto se trabaja con objetos y simuladores; el código por bloques aparece en las misiones de programación.");
export const NA_CODE_CONCEPT = na("Es un concepto de diseño o de análisis: no hay un programa propio que escribir para él.");
export const NA_PHYSICAL_DIGITAL = na("Concepto puramente digital o matemático: se practica en la simulación y en el código, no con montaje.");
export const NA_EXPERIMENT_DEF = na("Es una definición o una clasificación: se comprueba clasificando ejemplos, no prediciendo un resultado.");
export const NA_CHALLENGE_DEF = na("La comprobación con ejemplos ya es la aplicación; un reto adicional repetiría la misma actividad.");

/** Clasificación completa: todos los elementos en su grupo. */
export function sorter(id: string, text: string, hints?: string[]): SimSpec & { goal: string } {
  const m = getModel(id);
  if (!m || m.visual !== "sorter") throw new Error(`clasificación inexistente: ${id}`);
  const n = m.params.length;
  return task(id, {
    show: m.params.map((p) => p.id),
    text,
    goal: `Los ${n} elementos quedan en su grupo correcto.`,
    when: [["correct", n, null]],
    ...(hints ? { hints } : {}),
  });
}

/** Diagrama: tocar la parte que responde la pregunta número `q` del diagrama. */
export function diagram(id: string, q: number, text: string, hints?: string[]): SimSpec & { goal: string } {
  const m = getModel(id);
  if (!m || m.visual !== "diagram") throw new Error(`diagrama inexistente: ${id}`);
  const question = m.params.find((p) => p.id === "q")?.choices?.[q]?.label;
  if (!question) throw new Error(`${id}: pregunta ${q} inexistente`);
  return task(id, { params: { q }, show: ["part"], text, goal: question, when: [["match", 1, null]], ...(hints ? { hints } : {}) });
}

const NOT_RUN = "Código de referencia: aquí no se ejecuta y la lección no necesita placa. Si tienes una, puedes cargarlo con el IDE de Arduino.";

/** Fragmento de código con explicación por línea. */
export function code(
  language: "arduino" | "cpp" | "python" | "shell",
  title: string,
  purpose: string,
  source: string,
  lines: [line: number, explain: string][],
  o: { io?: string; pitfalls?: string[]; note?: string } = {},
): Omit<CodeBlock, "kind" | "id"> {
  return {
    language,
    title,
    purpose,
    source,
    lines: lines.map(([line, explain]) => ({ line, explain })),
    ...(o.io ? { io: o.io } : {}),
    ...(o.pitfalls ? { pitfalls: o.pitfalls } : {}),
    executionNote: o.note ?? (language === "python" ? "Se ejecuta en Python 3 en una computadora o Raspberry Pi; esta plataforma no lo ejecuta." : NOT_RUN),
  };
}

/** Fórmula con variables [símbolo, significado, unidad], origen, interpretación y validez. */
export function formula(
  name: string,
  expression: string,
  variables: [symbol: string, meaning: string, unit: string][],
  origin: string,
  interpretation: string,
  validity: string[],
  rearranged?: string[],
): Omit<FormulaBlock, "kind" | "id"> {
  return {
    name,
    expression,
    variables: variables.map(([symbol, meaning, unit]) => ({ symbol, meaning, unit })),
    origin,
    interpretation,
    validity,
    ...(rearranged ? { rearranged } : {}),
  };
}

/** Ejemplo resuelto: pasos [etiqueta, cálculo, por qué]. */
export function worked(
  title: string,
  context: string,
  given: string[],
  steps: [label: string, work: string, why?: string][],
  result: string,
  check?: string,
): Omit<WorkedExampleBlock, "kind" | "id"> {
  return { title, context, given, steps: steps.map(([label, work, why]) => ({ label, work, ...(why ? { why } : {}) })), result, ...(check ? { check } : {}) };
}
