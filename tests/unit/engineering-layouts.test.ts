/**
 * Composición de Engineering por disciplina (SCA-05): cada concepto Engineering tiene
 * disciplina; cada disciplina reparte todos los tipos de bloque exactamente una vez y en un
 * orden propio (no la misma plantilla con otros nombres); y todos los pasos compilados se
 * pueden agrupar en secciones (ningún bloque queda fuera).
 */
import { describe, expect, it } from "vitest";
import { CURRICULUM_LESSONS } from "@/content/curriculum";
import { disciplineOf, disciplineReason, DISCIPLINE_NAME } from "@/content/curriculum/disciplines";
import { CONCEPT_SECTIONS } from "@/lib/curriculum/catalog";
import { DISCIPLINES } from "@/lib/lessons/types";
import { conceptParts } from "@/features/lesson-engine/engineering/ConceptRenderer";
import { BLOCK_SUFFIXES, DISCIPLINE_LAYOUTS, GENERAL_LAYOUT } from "@/features/lesson-engine/engineering/layouts";

const engConcepts = CONCEPT_SECTIONS.filter((s) => s.pathway !== "kids").flatMap((s) => s.concepts.map((c) => c.id));

describe("disciplinas de Engineering", () => {
  it("cada concepto Engineering tiene disciplina; Kids no", () => {
    expect(engConcepts.filter((id) => !disciplineOf(id))).toEqual([]);
    expect(disciplineOf("1.3-007")).toBeUndefined();
  });

  it("se usan las ocho disciplinas y cada una tiene nombre", () => {
    const used = new Set(engConcepts.map((id) => disciplineOf(id)));
    expect([...used].sort()).toEqual([...DISCIPLINES].sort());
    for (const d of DISCIPLINES) expect(DISCIPLINE_NAME[d].length).toBeGreaterThan(3);
  });

  it("las excepciones a la sección tienen razón", () => {
    expect(disciplineOf("2.4-016")).toBe("control");
    expect(disciplineReason("2.4-016")).toMatch(/control/);
    expect(disciplineOf("2.1-006")).toBe("fisica");
    expect(disciplineOf("2.4-003")).toBe("matematicas");
  });
});

describe("composición por disciplina", () => {
  it("cada disciplina reparte todos los tipos de bloque exactamente una vez", () => {
    for (const layout of [GENERAL_LAYOUT, ...Object.values(DISCIPLINE_LAYOUTS)]) {
      const suffixes = layout.flatMap((p) => p.suffixes);
      expect([...suffixes].sort()).toEqual([...BLOCK_SUFFIXES].sort());
    }
  });

  it("cada disciplina tiene una secuencia de secciones propia", () => {
    const seen = new Map<string, string>();
    for (const [d, layout] of Object.entries(DISCIPLINE_LAYOUTS)) {
      const seq = layout.map((p) => `${p.title}:${p.suffixes.join("+")}`).join(" | ");
      expect(seen.has(seq), `${d} repite ${seen.get(seq)}`).toBe(false);
      seen.set(seq, d);
    }
  });

  it("programación pone el código antes de la ejecución; matemáticas la derivación antes de la simulación", () => {
    const idx = (d: keyof typeof DISCIPLINE_LAYOUTS, suffix: string) => DISCIPLINE_LAYOUTS[d].findIndex((p) => p.suffixes.includes(suffix));
    expect(idx("programacion", "code")).toBeLessThan(idx("programacion", "sim"));
    expect(idx("matematicas", "formula")).toBeLessThan(idx("matematicas", "sim"));
    expect(idx("electronica", "mistakes")).toBeLessThan(idx("electronica", "physical"));
    expect(idx("vision", "visual")).toBe(0);
  });

  it("todos los pasos compilados de Engineering se agrupan en secciones de su disciplina", () => {
    const steps = CURRICULUM_LESSONS.filter((l) => l.track !== "kids").flatMap((l) => l.steps.map((s) => ({ lesson: l.id, step: s })));
    expect(steps.length).toBeGreaterThan(250);
    const ungrouped = steps.filter(({ step }) => !conceptParts(step)).map(({ lesson, step }) => `${lesson}/${step.id}`);
    expect(ungrouped).toEqual([]);
    for (const { step } of steps) {
      expect(step.discipline, step.id).toBe(disciplineOf(step.concept!));
      const grouped = conceptParts(step)!.flatMap((g) => g.blocks.map((b) => b.id));
      expect(grouped.sort(), step.id).toEqual(step.blocks.map((b) => b.id).sort());
    }
  });
});
