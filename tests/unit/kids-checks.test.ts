/**
 * Comprobaciones Kids con significado: cada meta de un laboratorio de modelo se puede alcanzar con
 * los controles visibles (búsqueda en rejilla sobre el modelo real) y no está cumplida al empezar;
 * la mayoría de los conceptos Kids se comprueban manipulando, no solo eligiendo texto; y una
 * pregunta solo se presenta como «visual» si cada opción tiene su ilustración.
 */
import { describe, expect, it } from "vitest";
import { CURRICULUM_LESSONS } from "@/content/curriculum";
import { LESSONS } from "@/content/lessons";
import { findSolution, goalMet, readModelLab } from "@/lib/lessons/model-goals";
import { allBlocks, type Block } from "@/lib/lessons/types";

const graded = (b: Block) =>
  (b.kind === "interactive" && typeof b.goal === "string" && b.gate !== "none" && b.gate !== "attempt") ||
  b.kind === "ordering" ||
  b.kind === "matching" ||
  (b.kind === "multiple-choice" && b.variant === "visual");

describe("metas de los laboratorios de modelo", () => {
  const labs = LESSONS.flatMap((l) =>
    allBlocks(l)
      .filter((b) => b.kind === "interactive" && b.interactive === "model-lab" && Array.isArray(b.config.goal))
      .map((b) => ({ lesson: l.id, block: b })),
  );

  it("hay metas que comprobar", () => {
    expect(labs.length).toBeGreaterThan(100);
  });

  it("cada meta se alcanza con los controles visibles", () => {
    const unreachable: string[] = [];
    for (const { lesson, block } of labs) {
      if (block.kind !== "interactive") continue;
      const cfg = readModelLab(block.config);
      if (!cfg.ok) {
        unreachable.push(`${lesson}/${block.id}: ${cfg.error}`);
        continue;
      }
      if (!findSolution(cfg.config)) unreachable.push(`${lesson}/${block.id}`);
    }
    expect(unreachable).toEqual([]);
  });

  it("ninguna meta Kids está cumplida antes de mover nada", () => {
    const already: string[] = [];
    for (const { lesson, block } of labs) {
      if (block.kind !== "interactive" || !lesson.startsWith("kids-")) continue;
      const cfg = readModelLab(block.config);
      if (!cfg.ok) continue;
      if (goalMet(cfg.config.model.compute(cfg.config.initial), cfg.config.goal)) already.push(`${lesson}/${block.id}`);
    }
    expect(already).toEqual([]);
  });
});

describe("comprobaciones Kids", () => {
  const kids = CURRICULUM_LESSONS.filter((l) => l.track === "kids");
  const concepts = kids.flatMap((l) => l.steps.filter((s) => s.concept).map((s) => ({ concept: s.concept!, blocks: s.blocks })));
  const byConcept = new Map<string, Block[]>();
  for (const c of concepts) byConcept.set(c.concept, [...(byConcept.get(c.concept) ?? []), ...c.blocks]);

  it("cubren los 98 conceptos Kids de la matriz", () => {
    expect(byConcept.size).toBe(98);
  });

  it("al menos el 70 % se comprueba manipulando o con una selección gráfica calificada", () => {
    const withGraded = [...byConcept.values()].filter((blocks) => blocks.some(graded)).length;
    expect(withGraded / byConcept.size).toBeGreaterThanOrEqual(0.7);
    // Valor actual documentado en docs/CURRICULUM_QUALITY_MATRIX.json.
    expect(withGraded).toBe(98);
  });

  it("una pregunta «visual» tiene ilustración en cada opción", () => {
    const fake: string[] = [];
    for (const l of LESSONS)
      for (const b of allBlocks(l))
        if (b.kind === "multiple-choice" && b.variant === "visual" && b.options.some((o) => !o.illustration)) fake.push(`${l.id}/${b.id}`);
    expect(fake).toEqual([]);
  });
});
