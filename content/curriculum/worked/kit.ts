/**
 * Herramientas para escribir ejemplos resueltos de 13 partes.
 *
 * Los números de cada ejemplo se CALCULAN aquí con las mismas fórmulas que muestra el
 * ejemplo (no se escriben a mano), así la aritmética del texto siempre es correcta. Los
 * valores de componentes que no vienen de una hoja de datos se presentan como ilustrativos.
 */
import type { WorkedExampleBlock } from "@/lib/lessons/types";

export type Worked = Omit<WorkedExampleBlock, "kind" | "id">;

export interface WorkedEntry {
  block: Worked;
  /** Valor numérico del resultado (no se muestra): la prueba verifica que no repite la respuesta del ejercicio del concepto. */
  value?: number;
}

/** Formato corto: hasta `d` decimales, sin ceros sobrantes, punto decimal. */
export function f(n: number, d = 2): string {
  const v = Number(n.toFixed(d));
  return Object.is(v, -0) ? "0" : String(v);
}

export const rad = (deg: number) => (deg * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
export const G = 9.81;

export interface WorkedSpec {
  title: string;
  problem: string;
  context: string;
  given: string[];
  unknown: string;
  assumptions: string[];
  principle: string;
  plan: string;
  steps: [label: string, work: string, why?: string][];
  result: string;
  check: string;
  meaning: string;
  pitfall: string;
  variation: [prompt: string, answer: string];
  value?: number;
}

export function ex(o: WorkedSpec): WorkedEntry {
  return {
    block: {
      title: o.title,
      problem: o.problem,
      context: o.context,
      given: o.given,
      unknown: o.unknown,
      assumptions: o.assumptions,
      principle: o.principle,
      plan: o.plan,
      steps: o.steps.map(([label, work, why]) => ({ label, work, ...(why ? { why } : {}) })),
      result: o.result,
      check: o.check,
      meaning: o.meaning,
      pitfall: o.pitfall,
      variation: { prompt: o.variation[0], answer: o.variation[1] },
    },
    ...(o.value !== undefined ? { value: o.value } : {}),
  };
}
