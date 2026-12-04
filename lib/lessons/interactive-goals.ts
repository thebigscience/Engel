/**
 * Objetivos de interactivos evaluados con modelos puros (sin React), para que el motor,
 * el validador de contenido y las pruebas usen exactamente la misma regla.
 */
import { KIDS_LEVELS } from "@/simulators/blocks";
import { computeDivider } from "@/simulators/divider";

/** Valores normalizados E12 (tolerancia típica ±10 %): IEC 60063. */
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2] as const;
/** E12 de 100 Ω a 82 kΩ. */
export const E12_VALUES: readonly number[] = [100, 1000, 10_000].flatMap((d) => E12.map((m) => Math.round(m * d)));

export interface DividerGoal {
  vin: number;
  target: number;
  /** Tolerancia relativa aceptada (0.03 = ±3 %). */
  tolerance: number;
  /** Carga conectada a la salida (Ω); ausente = sin carga. */
  load?: number;
}

export function readDividerGoal(config: Record<string, unknown>): DividerGoal {
  const num = (k: string, d: number) => (typeof config[k] === "number" && Number.isFinite(config[k]) ? (config[k] as number) : d);
  const load = typeof config.load === "number" && config.load > 0 ? config.load : undefined;
  return { vin: num("vin", 5), target: num("target", 3.3), tolerance: num("tolerance", 0.03), ...(load ? { load } : {}) };
}

export function dividerMeetsGoal(goal: DividerGoal, r1: number, r2: number): { ok: boolean; vout: number } {
  const r = computeDivider({ vin: goal.vin, r1, r2, rl: goal.load });
  if ("error" in r) return { ok: false, vout: NaN };
  return { ok: Math.abs(r.vout - goal.target) <= goal.tolerance * goal.target, vout: r.vout };
}

/** Pares E12 que cumplen el objetivo: el validador exige al menos uno (reto posible). */
export function dividerSolutions(goal: DividerGoal): { r1: number; r2: number; vout: number }[] {
  const out: { r1: number; r2: number; vout: number }[] = [];
  for (const r1 of E12_VALUES)
    for (const r2 of E12_VALUES) {
      const res = dividerMeetsGoal(goal, r1, r2);
      if (res.ok) out.push({ r1, r2, vout: res.vout });
    }
  return out;
}

export function isKidsLevel(id: unknown): boolean {
  return typeof id === "string" && KIDS_LEVELS.some((l) => l.id === id);
}
