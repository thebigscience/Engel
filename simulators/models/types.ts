/**
 * Modelos paramétricos del laboratorio genérico `model-lab`.
 *
 * Un modelo es una función pura: parámetros con unidades → resultados con unidades (y, si
 * aplica, series para graficar). Todo resultado sale de una ecuación o de un algoritmo
 * documentado en `formula` y `assumptions`; nunca de valores escritos a mano para que
 * «parezca» correcto. Una misma ecuación sirve a varios conceptos con distinta configuración
 * (parámetros visibles, valores iniciales y objetivo), como pide la matriz curricular.
 */

export interface ParamSpec<K extends string = string> {
  id: K;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Etiqueta breve para primaria. */
  kids?: string;
  /** Si existe, el parámetro se elige entre estas opciones (p. ej. tipo de superficie). */
  /** Opciones discretas; `kids` es la etiqueta para Kids, sin símbolos (μ, ρ, NiMH…). */
  choices?: { value: number; label: string; kids?: string }[];
}

export interface OutputValue {
  id: string;
  label: string;
  unit: string;
  value: number;
  digits?: number;
  /** Texto en lugar del número (estado categórico: «sube», «patina»…). */
  text?: string;
  kids?: string;
  /**
   * Color del estado: bueno (verde), malo (rojo) o neutro. Sin él, un estado sí/no se pinta
   * verde en «sí» y rojo en «no».
   */
  tone?: "good" | "bad" | "neutral";
}

export interface Point {
  x: number;
  y: number;
}

export interface SeriesSpec {
  id: string;
  label: string;
  xLabel: string;
  xUnit: string;
  yLabel: string;
  yUnit: string;
  points: Point[];
  /** Línea escalonada (señales digitales). */
  step?: boolean;
  /** Serie de referencia (se dibuja punteada). */
  reference?: boolean;
  /** Nombres para Kids, sin símbolos ni términos técnicos (la gráfica es la misma). */
  kids?: { label?: string; xLabel?: string; yLabel?: string };
}

export type Status = "ok" | "warn" | "bad";

export interface ModelResult {
  outputs: OutputValue[];
  series?: SeriesSpec[];
  /** Frase corta, en lenguaje sencillo, de lo que pasa. */
  say?: string;
  status?: Status;
  /** Datos extra para el dibujo (p. ej. posiciones). */
  draw?: Record<string, number | string | boolean | number[]>;
}

export type Params = Readonly<Record<string, number>>;

export type VisualId =
  | "bars"
  | "short"
  | "logic-level"
  | "line-scale"
  | "calibration"
  | "bumper"
  | "wheel"
  | "gears"
  | "lever"
  | "ramp"
  | "tip"
  | "robot-path"
  | "motor"
  | "water"
  | "bulbs"
  | "battery"
  | "led"
  | "spectrum"
  | "ir-sensor"
  | "lamp"
  | "sound"
  | "plot"
  | "pose"
  | "arm"
  | "scatter"
  | "grid-policy"
  | "cone"
  | "camera"
  | "grid"
  | "image"
  | "code"
  | "list"
  | "sorter"
  | "diagram";

export interface Model {
  id: string;
  title: string;
  params: ParamSpec[];
  compute(p: Params): ModelResult;
  /** Ecuaciones o algoritmo, en texto Unicode. */
  formula: string[];
  /** Hipótesis y límites del modelo. */
  assumptions: string;
  visual: VisualId;
  /**
   * Banco de trabajo dedicado (features/lesson-engine/workbenches). El modelo sigue siendo la
   * fuente de verdad de los resultados y del objetivo; el banco solo cambia la interfaz.
   */
  bench?: BenchId;
}

export type BenchId = "convolution" | "pid" | "kalman" | "grid-slam";

/** Definición tipada: el compilador conoce los ids de los parámetros dentro de `compute`. */
export interface ModelDef<K extends string> extends Omit<Model, "params" | "compute"> {
  params: ParamSpec<K>[];
  compute(p: Readonly<Record<K, number>>): ModelResult;
}

export function defineModel<const K extends string>(def: ModelDef<K>): Model {
  return def as unknown as Model;
}

export function defaults(model: Model): Record<string, number> {
  return Object.fromEntries(model.params.map((p) => [p.id, p.value]));
}

export function clampParam(spec: ParamSpec, value: number): number {
  if (spec.choices) return spec.choices.some((c) => c.value === value) ? value : spec.value;
  if (!Number.isFinite(value)) return spec.value;
  const v = Math.min(spec.max, Math.max(spec.min, value));
  const steps = Math.round((v - spec.min) / spec.step);
  return Number((spec.min + steps * spec.step).toFixed(6));
}

export const out = (id: string, label: string, unit: string, value: number, digits = 2, extra: Partial<OutputValue> = {}): OutputValue => ({
  id,
  label,
  unit,
  value,
  digits,
  ...extra,
});

/**
 * Estado sí/no. Por omisión «sí» es lo bueno (verde) y «no» lo malo (rojo). «neutral» es para
 * estados que no son ni buenos ni malos (LED encendido, sobre la línea, chocó); «inverted»
 * cuando «sí» es lo malo («Bloqueado»).
 */
export const flag = (
  id: string,
  label: string,
  yes: boolean,
  yesText: string,
  noText: string,
  colors: "default" | "neutral" | "inverted" = "default",
): OutputValue => ({
  id,
  label,
  unit: "",
  value: yes ? 1 : 0,
  text: yes ? yesText : noText,
  ...(colors === "neutral" ? { tone: "neutral" as const } : colors === "inverted" ? { tone: yes ? ("bad" as const) : ("good" as const) } : {}),
});

export const range = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

export const G = 9.81;
