import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AUTHORED, CURRICULUM_SPECS } from "@/content/curriculum";
import { NA_EXPERIMENT_DEF } from "@/content/curriculum/author";
import { DIFFERENTIATION_EVIDENCE } from "@/content/curriculum/differentiation";
import { PLATFORM_RESOURCES } from "@/content/resources";
import { CONCEPTS, DIFFERENTIATION, RESOURCES, STRUCTURE_ELEMENTS } from "@/lib/curriculum/catalog";
import { publishedCoverageReport } from "@/lib/curriculum/coverage";
import { deriveExperiment } from "@/lib/curriculum/experiments";
import { EXPERIMENT_DRAFTS } from "@/content/curriculum/experiment-drafts";
import { isNA } from "@/lib/curriculum/units";
import { getModel } from "@/lib/lessons/model-registry";
import { INTERACTIVE_IDS } from "@/lib/lessons/validate";
import { defaults } from "@/simulators/models";

const report = publishedCoverageReport();
const root = process.cwd();

describe("cobertura de la matriz curricular", () => {
  it("los 399 conceptos tienen unidad publicada y ninguna sección queda incompleta", () => {
    expect(CONCEPTS).toHaveLength(399);
    expect(report.totals.covered).toBe(399);
    for (const s of report.sections) expect(s.missing, s.code).toEqual([]);
  });

  it("cada concepto tiene los 14 elementos presentes o justificados", () => {
    expect(report.elements).toHaveLength(14);
    for (const e of report.elements) expect(e.missing, `${e.id} ${e.element}`).toBe(0);
    for (const c of report.concepts) expect(c.present + c.notApplicable.length, c.id).toBe(14);
  });

  it("registra los 28 recursos y las 12 filas de diferenciación, cada uno con estado y faltantes", () => {
    expect(RESOURCES).toHaveLength(28);
    expect(PLATFORM_RESOURCES.map((r) => r.id)).toEqual(RESOURCES.map((r) => r.id));
    for (const r of PLATFORM_RESOURCES) {
      expect(r.summary.length, r.id).toBeGreaterThan(20);
      if (r.status !== "integrado") expect(r.gaps.length, `${r.id} debe decir qué falta`).toBeGreaterThan(0);
    }
    expect(DIFFERENTIATION).toHaveLength(12);
    expect(DIFFERENTIATION_EVIDENCE.map((d) => d.id)).toEqual(DIFFERENTIATION.map((d) => d.id));
    expect(STRUCTURE_ELEMENTS).toHaveLength(14);
  });

  it("los recursos apuntan a modelos, interactivos y páginas que existen", () => {
    const interactive = new Set<string>(INTERACTIVE_IDS);
    for (const r of PLATFORM_RESOURCES) {
      for (const id of r.uses) expect(Boolean(getModel(id)) || interactive.has(id), `${r.id}: ${id}`).toBe(true);
      for (const w of r.where) {
        const path = w.href.split("?")[0]!.replace(/^\//, "");
        const candidates = [join(root, "app", path, "page.tsx"), join(root, "app", path.split("/")[0]!, "[id]", "page.tsx"), join(root, "app", path.split("/")[0]!, "[ruta]", "[slug]", "page.tsx"), join(root, "app", path.split("/")[0]!, "[ruta]", "page.tsx")];
        expect(candidates.some((c) => existsSync(c)), `${r.id}: ${w.href}`).toBe(true);
      }
    }
  });

  it("el grafo de conocimiento no tiene ciclos, extremos inexistentes ni conceptos aislados", () => {
    expect(report.graph.nodes).toHaveLength(399);
    const { crossRoute, ...problems } = report.graphIssues;
    expect(problems).toEqual({ dangling: [], selfLoops: [], duplicates: [], cycles: [], order: [], isolated: [], unknownLessonPrerequisites: [] });
    // Los cruces permitidos son siempre de Maze o especialización hacia fundamentos de Line.
    for (const e of crossRoute) expect(e.from.startsWith("2."), `${e.from} → ${e.to}`).toBe(true);
    // Cada concepto de Engineering que no abre su lección tiene al menos un «requiere» o una secuencia.
    expect(report.graph.edges.filter((e) => e.kind === "requiere").length).toBeGreaterThan(250);
  });

  it("docs/CURRICULUM_COVERAGE.json coincide con el contenido (node scripts/curriculum-coverage.mjs)", () => {
    const saved = JSON.parse(readFileSync(join(root, "docs", "CURRICULUM_COVERAGE.json"), "utf8"));
    expect(saved).toEqual(JSON.parse(JSON.stringify(report)));
    expect(existsSync(join(root, "docs", "CURRICULUM_COVERAGE.md"))).toBe(true);
  });
});

describe("experimentos de predicción: diseñados y borradores del modelo", () => {
  const units = CURRICULUM_SPECS.flatMap((s) => s.units.map((u) => ({ u, kids: s.track === "kids" })));
  const authored = new Map(AUTHORED.flatMap((s) => s.units.map((u) => [u.id, u] as const)));

  it("ninguna unidad conserva la razón genérica de «definición» por defecto", () => {
    for (const { u } of units) expect(u.experiment, u.id).not.toBe(NA_EXPERIMENT_DEF);
  });

  it("solo hay borradores para unidades sin experimento diseñado, y se publican marcados", () => {
    for (const id of Object.keys(EXPERIMENT_DRAFTS)) expect(authored.get(id)?.experiment, id).toBe(NA_EXPERIMENT_DEF);
    const published = units.filter(({ u }) => !isNA(u.experiment) && u.experiment.origin === "borrador").map(({ u }) => u.id);
    expect(published.sort()).toEqual(Object.keys(EXPERIMENT_DRAFTS).sort());
    for (const { u } of units) {
      const a = authored.get(u.id)!;
      if (!isNA(a.experiment)) expect(u.experiment, u.id).toBe(a.experiment);
    }
  });

  it("cada borrador sigue siendo cierto: su respuesta coincide con evaluar el mismo modelo", () => {
    let checked = 0;
    for (const { u } of units) {
      const d = EXPERIMENT_DRAFTS[u.id];
      if (!d || isNA(u.sim)) continue;
      const model = getModel(d.source.model)!;
      expect((u.sim.config as { model?: string }).model, u.id).toBe(d.source.model);
      const cfg = u.sim.config as { params?: Record<string, number>; show?: string[] };
      const base = { ...defaults(model), ...(cfg.params ?? {}) };
      const step = model.params.find((p) => ["step", "wave"].includes(p.id) && (cfg.show ?? []).includes(p.id));
      const states = step ? [base, { ...base, [step.id]: step.max }] : [base];
      const ok = states.some((s) => {
        const before = model.compute({ ...s, [d.source.param]: d.source.from }).outputs.find((o) => o.id === d.source.output)!;
        const after = model.compute({ ...s, [d.source.param]: d.source.to }).outputs.find((o) => o.id === d.source.output)!;
        if (d.expected === "despues") return before.text !== after.text && d.options.some(([, label]) => label === after.text);
        return Math.abs(after.value - d.source.after) <= 1e-9 * Math.max(1, Math.abs(d.source.after)) && d.expected === (after.value > before.value ? "sube" : "baja");
      });
      expect(ok, u.id).toBe(true);
      expect(d.options.map(([id]) => id)).toContain(d.expected);
      checked++;
    }
    // Todos los borradores se comprueban (desde la segunda reingeniería no queda ninguno).
    expect(checked).toBe(Object.keys(EXPERIMENT_DRAFTS).length);
  });

  it("el registro de borradores coincide con lo que propone hoy la ayuda de autoría", () => {
    for (const s of AUTHORED) {
      for (const a of s.units) {
        if (a.experiment !== NA_EXPERIMENT_DEF || isNA(a.sim)) continue;
        const d = deriveExperiment(a.sim, s.track === "kids");
        expect(Boolean(EXPERIMENT_DRAFTS[a.id]), `${a.id}: vuelve a ejecutar scripts/draft-experiments.mjs`).toBe(Boolean(d));
        if (d) expect(EXPERIMENT_DRAFTS[a.id]!.expected, a.id).toBe(d.expected);
      }
    }
  });

  it("solo se deriva de laboratorios de modelo con cantidades, no de clasificaciones, diagramas ni trazas", () => {
    for (const { u, kids } of units) {
      if (isNA(u.sim) || u.sim.engine !== "model-lab") continue;
      const model = getModel((u.sim.config as { model: string }).model)!;
      if (model.visual === "sorter" || model.visual === "diagram" || model.id.startsWith("prog-")) expect(deriveExperiment(u.sim, kids), u.id).toBeNull();
    }
  });
});
