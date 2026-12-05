/**
 * Configuración y objetivos del interactivo `model-lab` (modelos de simulators/models).
 *
 * config = {
 *   model: "ohm-law",
 *   params?: { V: 9 },            // valores iniciales (si no, los del modelo)
 *   show?: ["V", "R"],            // parámetros que el estudiante mueve (si no, todos)
 *   outputs?: ["I"],              // resultados visibles (si no, todos)
 *   goal?: [["I", 18, 22]],       // condiciones [resultado, mínimo|null, máximo|null]
 * }
 *
 * Un objetivo lo verifica el MODELO (no la interfaz). El validador exige que el objetivo no
 * se cumpla con los valores iniciales y que exista al menos una combinación alcanzable con
 * los controles visibles (búsqueda en rejilla).
 */
import { clampParam, defaults, type Model, type ModelResult, type OutputValue } from "@/simulators/models";
import { getModel } from "./model-registry";

export type GoalCondition = [output: string, min: number | null, max: number | null];

export interface ModelLabConfig {
  model: Model;
  initial: Record<string, number>;
  show: string[];
  outputs: string[] | null;
  goal: GoalCondition[];
}

export type ModelLabRead = { ok: true; config: ModelLabConfig } | { ok: false; error: string };

function isCondition(v: unknown): v is GoalCondition {
  return (
    Array.isArray(v) &&
    v.length === 3 &&
    typeof v[0] === "string" &&
    (v[1] === null || (typeof v[1] === "number" && Number.isFinite(v[1]))) &&
    (v[2] === null || (typeof v[2] === "number" && Number.isFinite(v[2]))) &&
    !(v[1] === null && v[2] === null)
  );
}

export function readModelLab(config: Record<string, unknown>): ModelLabRead {
  const id = config.model;
  if (typeof id !== "string") return { ok: false, error: "model-lab sin modelo" };
  const model = getModel(id);
  if (!model) return { ok: false, error: `model-lab: modelo inexistente «${id}»` };
  const ids = new Set(model.params.map((p) => p.id));
  const initial = defaults(model);
  const raw = config.params;
  if (raw !== undefined) {
    if (typeof raw !== "object" || raw === null) return { ok: false, error: "model-lab: params debe ser un objeto" };
    for (const [k, v] of Object.entries(raw)) {
      if (!ids.has(k))
        return {
          ok: false,
          error: `model-lab: parámetro inexistente «${k}» en ${id}`,
        };
      if (typeof v !== "number" || !Number.isFinite(v)) return { ok: false, error: `model-lab: valor inválido para «${k}»` };
      const spec = model.params.find((p) => p.id === k)!;
      const c = clampParam(spec, v);
      if (Math.abs(c - v) > 1e-9)
        return {
          ok: false,
          error: `model-lab: «${k}» = ${v} fuera de rango o de paso en ${id}`,
        };
      initial[k] = v;
    }
  }
  let show = model.params.map((p) => p.id);
  if (config.show !== undefined) {
    if (!Array.isArray(config.show) || !config.show.every((s) => typeof s === "string" && ids.has(s)) || config.show.length === 0) {
      return { ok: false, error: `model-lab: show inválido en ${id}` };
    }
    show = config.show as string[];
  }
  let outputs: string[] | null = null;
  if (config.outputs !== undefined) {
    if (!Array.isArray(config.outputs) || !config.outputs.every((s) => typeof s === "string")) return { ok: false, error: "model-lab: outputs inválido" };
    outputs = config.outputs as string[];
  }
  const goal: GoalCondition[] = [];
  if (config.goal !== undefined) {
    if (!Array.isArray(config.goal) || !config.goal.every(isCondition) || config.goal.length === 0) return { ok: false, error: `model-lab: goal inválido en ${id}` };
    goal.push(...(config.goal as GoalCondition[]));
  }
  const probe = model.compute(initial);
  const outIds = new Set(probe.outputs.map((o) => o.id));
  for (const o of outputs ?? [])
    if (!outIds.has(o))
      return {
        ok: false,
        error: `model-lab: resultado inexistente «${o}» en ${id}`,
      };
  for (const [o] of goal)
    if (!outIds.has(o))
      return {
        ok: false,
        error: `model-lab: el objetivo usa un resultado inexistente «${o}» en ${id}`,
      };
  return { ok: true, config: { model, initial, show, outputs, goal } };
}

export function conditionMet(result: ModelResult, [id, min, max]: GoalCondition): boolean {
  const o = result.outputs.find((x) => x.id === id);
  if (!o || !Number.isFinite(o.value)) return false;
  return (min === null || o.value >= min - 1e-9) && (max === null || o.value <= max + 1e-9);
}

export function goalMet(result: ModelResult, goal: readonly GoalCondition[]): boolean {
  return goal.length > 0 && goal.every((c) => conditionMet(result, c));
}

/** Texto legible de una condición, con la etiqueta y unidad del resultado. */
export function describeCondition(output: OutputValue | undefined, [id, min, max]: GoalCondition): string {
  const label = output?.label ?? id;
  const unit = output?.unit ? ` ${output.unit}` : "";
  const f = (n: number) => n.toLocaleString("es-MX", { maximumFractionDigits: 3 });
  if (min !== null && max !== null) return `${label} entre ${f(min)} y ${f(max)}${unit}`;
  if (min !== null) return `${label} de al menos ${f(min)}${unit}`;
  return `${label} de como máximo ${f(max!)}${unit}`;
}

function samplesOf(model: Model, id: string, n: number): number[] {
  const spec = model.params.find((p) => p.id === id)!;
  if (spec.choices) return spec.choices.map((c) => c.value);
  const count = Math.floor((spec.max - spec.min) / spec.step + 1e-9) + 1;
  if (count <= n) return Array.from({ length: count }, (_, i) => clampParam(spec, spec.min + i * spec.step));
  return Array.from({ length: n }, (_, i) => clampParam(spec, spec.min + ((spec.max - spec.min) * i) / (n - 1)));
}

/**
 * Busca combinaciones de los parámetros visibles que cumplen el objetivo (rejilla de hasta
 * ~`budget` evaluaciones). Devuelve la primera encontrada o null.
 */
export function findSolution(cfg: ModelLabConfig, budget = 4000): Record<string, number> | null {
  if (!cfg.goal.length) return null;
  const d = cfg.show.length;
  const n = Math.max(2, Math.floor(Math.pow(budget, 1 / d)));
  const axes = cfg.show.map((id) => samplesOf(cfg.model, id, n));
  const idx = new Array<number>(d).fill(0);
  for (;;) {
    const p: Record<string, number> = { ...cfg.initial };
    cfg.show.forEach((id, i) => (p[id] = axes[i]![idx[i]!]!));
    if (goalMet(cfg.model.compute(p), cfg.goal)) return p;
    let k = 0;
    while (k < d) {
      idx[k]! += 1;
      if (idx[k]! < axes[k]!.length) break;
      idx[k] = 0;
      k++;
    }
    if (k === d) return null;
  }
}
