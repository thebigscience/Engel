/**
 * Experimentos diseñados de los registros (content/curriculum/experiments/): cada uno declara en
 * `evidence` el cambio que hace el alumno y lo que muestra el simulador. Aquí se recalcula con el
 * mismo modelo y la misma configuración que ve el alumno en la unidad.
 */
import { describe, expect, it } from "vitest";
import { AUTHORED, CURRICULUM_SPECS, DESIGNED_EXPERIMENTS } from "@/content/curriculum";
import { EXPERIMENT_DRAFTS } from "@/content/curriculum/experiment-drafts";
import { WRITTEN_EXPERIMENT_EVIDENCE, WRITTEN_EXPERIMENT_WITHOUT_EVIDENCE } from "@/content/curriculum/experiments/evidence";
import { isNA, type ConceptUnit } from "@/lib/curriculum/units";
import { getModel } from "@/lib/lessons/model-registry";
import { defaults, type ParamSpec } from "@/simulators/models";

const units = new Map<string, ConceptUnit>(AUTHORED.flatMap((s) => s.units.map((u) => [u.id, u] as const)));
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 + 1e-4 * Math.abs(b);

function inRange(p: ParamSpec, v: number): boolean {
  if (p.choices) return p.choices.some((c) => c.value === v);
  return v >= p.min - 1e-9 && v <= p.max + 1e-9;
}

describe("experimentos diseñados de los registros", () => {
  const ids = [...Object.keys(DESIGNED_EXPERIMENTS), ...Object.keys(WRITTEN_EXPERIMENT_EVIDENCE)];

  it("los experimentos escritos en su unidad tienen evidencia o una razón registrada para no tenerla", () => {
    const written = AUTHORED.flatMap((s) => s.units).filter((u) => !isNA(u.experiment) && !DESIGNED_EXPERIMENTS[u.id]);
    expect(written.length).toBe(134);
    const missing = written.filter((u) => isNA(u.experiment) || !u.experiment.evidence).map((u) => u.id);
    expect(missing.sort()).toEqual(Object.keys(WRITTEN_EXPERIMENT_WITHOUT_EVIDENCE).sort());
    expect(Object.keys(WRITTEN_EXPERIMENT_EVIDENCE)).toHaveLength(130);
  });

  it("cubren las 176 unidades que tenían borrador y ya no queda ninguno", () => {
    expect(Object.keys(DESIGNED_EXPERIMENTS).length).toBe(176);
    expect(Object.keys(EXPERIMENT_DRAFTS)).toEqual([]);
    const published = CURRICULUM_SPECS.flatMap((s) => s.units).filter((u) => !isNA(u.experiment) && u.experiment.origin === "borrador");
    expect(published.map((u) => u.id)).toEqual([]);
  });

  it.each(ids)("%s: la evidencia coincide con el simulador de la unidad", (id) => {
    const unit = units.get(id);
    expect(unit, "la unidad existe").toBeDefined();
    const designed = DESIGNED_EXPERIMENTS[id];
    if (designed) expect(unit!.experiment).toBe(designed);
    if (!unit || isNA(unit.experiment)) throw new Error(`${id}: la unidad no tiene experimento`);
    const exp = unit.experiment;
    expect(exp.origin).toBeUndefined();
    expect(exp.options.map(([o]) => o)).toContain(exp.expected);
    expect(new Set(exp.options.map(([o]) => o)).size).toBe(exp.options.length);

    const ev = exp.evidence;
    expect(ev, "declara evidencia").toBeDefined();
    expect(isNA(unit!.sim)).toBe(false);
    if (!ev || isNA(unit!.sim)) return;
    const cfg = unit!.sim.config as { model: string; params?: Record<string, number>; show?: string[]; outputs?: string[] };
    const model = getModel(cfg.model);
    expect(model, cfg.model).toBeDefined();
    if (!model) return;

    // Solo se mueven controles que el alumno ve, dentro de su rango.
    const visible = new Set(cfg.show ?? []);
    for (const [k, v] of Object.entries({ ...(ev.from ?? {}), ...ev.to })) {
      expect(visible.has(k), `${k} es un control visible`).toBe(true);
      const p = model.params.find((x) => x.id === k);
      expect(p && inRange(p, v), `${k} = ${v} está en el rango del control`).toBe(true);
    }

    const base = { ...defaults(model), ...(cfg.params ?? {}), ...(ev.from ?? {}) };
    const r0 = model.compute(base).outputs;
    const r1 = model.compute({ ...base, ...ev.to }).outputs;
    let changed = false;
    for (const [oid, [before, after]] of Object.entries(ev.outputs)) {
      if (cfg.outputs) expect(cfg.outputs, `${oid} es una salida visible`).toContain(oid);
      const o0 = r0.find((o) => o.id === oid);
      const o1 = r1.find((o) => o.id === oid);
      expect(o0 && o1, `${oid} existe`).toBeTruthy();
      if (!o0 || !o1) continue;
      for (const [o, want] of [[o0, before], [o1, after]] as const) {
        if (typeof want === "string") expect(o.text, oid).toBe(want);
        else expect(close(o.value, want), `${oid}: ${o.value} ≈ ${want}`).toBe(true);
      }
      if (before !== after) changed = true;
    }
    // Si ninguna salida cambia, el experimento debe predecir justo eso (enseña una invariancia).
    if (!changed) expect(exp.expected, "sin cambio visible, la respuesta esperada es «igual»").toBe("igual");
  });
});
