/**
 * Tipos de experiencia Kids (SCA-04): cada concepto Kids tiene un tipo justificado, cada tipo
 * produce una secuencia de pantallas propia (no la misma plantilla con otro nombre), los datos
 * de anatomía coinciden con los dibujos, la clasificación se califica, y la versión 2 de las
 * lecciones Kids invalida el progreso guardado con la composición anterior.
 */
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CURRICULUM_LESSONS, CURRICULUM_SPECS } from "@/content/curriculum";
import { KIDS_EXPERIENCES, KIDS_EXPERIENCE_OF, type KidsExperience } from "@/content/curriculum/kids-experiences";
import { kidsScreens, type KidsParts } from "@/lib/curriculum/kids-compose";
import { Anatomy } from "@/features/kids/anatomy";
import { gradeSort } from "@/lib/lessons/grading";
import { validateRegistry } from "@/lib/lessons/validate";
import type { Block, SortBlock } from "@/lib/lessons/types";

const kidsSpecs = CURRICULUM_SPECS.filter((s) => s.track === "kids");
const kidsConcepts = kidsSpecs.flatMap((s) => s.units.map((u) => u.id));
const kidsLessons = CURRICULUM_LESSONS.filter((l) => l.track === "kids");

describe("tipos de experiencia Kids", () => {
  it("cada concepto Kids tiene un tipo y una razón, y no sobran asignaciones", () => {
    const missing = kidsConcepts.filter((id) => !KIDS_EXPERIENCE_OF[id]);
    expect(missing).toEqual([]);
    const extra = Object.keys(KIDS_EXPERIENCE_OF).filter((id) => !kidsConcepts.includes(id));
    expect(extra).toEqual([]);
    for (const id of kidsConcepts) expect(KIDS_EXPERIENCE_OF[id]!.why.length, id).toBeGreaterThan(30);
  });

  it("se usan los diez tipos", () => {
    const used = new Set(Object.values(KIDS_EXPERIENCE_OF).map((e) => e.kind));
    expect([...used].sort()).toEqual([...KIDS_EXPERIENCES].sort());
  });

  it("los tipos que necesitan contenido propio lo traen", () => {
    for (const [id, e] of Object.entries(KIDS_EXPERIENCE_OF)) {
      if (e.kind === "exploracion-componentes") expect(e.anatomy, id).toBeDefined();
      if (e.kind === "diagnostico") expect(e.fault, id).toBeDefined();
      if (e.fault) expect(e.fault.causes.some(([c]) => c === e.fault!.cause), id).toBe(true);
    }
  });

  it("cada tipo compone una secuencia de pantallas distinta", () => {
    const b = (id: string): Block => ({ kind: "text", id, body: ["x"] });
    const parts: KidsParts = {
      question: b("q"),
      explain: b("e"),
      science: b("s"),
      predict: b("p"),
      sim: b("sim"),
      checks: [b("c")],
      challenge: b("ch"),
      safety: b("sa"),
      robot: b("r"),
      mistakes: b("m"),
      code: b("co"),
      relations: b("l"),
    };
    const sequences = new Map<string, KidsExperience>();
    for (const kind of KIDS_EXPERIENCES) {
      const seq = kidsScreens(kind, parts, { anatomy: b("a"), symptom: b("y"), investigate: b("i"), fix: b("f"), sort: b("so") })
        .map((s) => s.label)
        .join(" → ");
      expect(sequences.has(seq), `${kind} repite la secuencia de ${sequences.get(seq)}`).toBe(false);
      sequences.set(seq, kind);
    }
  });

  it("las lecciones compiladas siguen el tipo de cada concepto y ningún bloque se pierde ni se repite", () => {
    for (const lesson of kidsLessons) {
      const ids = lesson.steps.flatMap((s) => s.blocks.map((b) => b.id));
      expect(new Set(ids).size, lesson.id).toBe(ids.length);
      for (const concept of lesson.curriculum?.concepts ?? []) {
        const steps = lesson.steps.filter((s) => s.concept === concept);
        const blocks = steps.flatMap((s) => s.blocks);
        const kind = KIDS_EXPERIENCE_OF[concept]!.kind;
        expect(steps.length, concept).toBeGreaterThanOrEqual(2);
        expect(blocks.some((x) => x.kind === "robot-link"), concept).toBe(true);
        if (kind === "exploracion-componentes") expect(steps[0]!.blocks.some((x) => x.kind === "anatomy"), concept).toBe(true);
        if (kind === "diagnostico") {
          expect(steps[0]!.label, concept).toBe("Algo falla");
          expect(blocks.some((x) => x.id.endsWith("-diagnose") && x.kind === "multiple-choice"), concept).toBe(true);
        }
        if (KIDS_EXPERIENCE_OF[concept]!.sort) expect(blocks.some((x) => x.kind === "sort"), concept).toBe(true);
      }
    }
  });

  it("las lecciones Kids pasan el validador y llevan la versión 2", () => {
    expect(validateRegistry(kidsLessons).filter((i) => i.severity === "error")).toEqual([]);
    for (const l of kidsLessons) expect(l.version.startsWith("2."), l.id).toBe(true);
  });
});

describe("anatomía de componentes", () => {
  it("cada parte nombrada existe en el dibujo", () => {
    for (const [id, e] of Object.entries(KIDS_EXPERIENCE_OF)) {
      if (!e.anatomy) continue;
      const html = renderToStaticMarkup(createElement(Anatomy, { component: e.anatomy.component, active: null, title: "t" }));
      for (const p of e.anatomy.parts) expect(html.includes(`data-part="${p.id}"`), `${id}: ${p.id}`).toBe(true);
    }
  });

  it("resalta solo la parte elegida", () => {
    const html = renderToStaticMarkup(createElement(Anatomy, { component: "led", active: "anodo", title: "t" }));
    expect(html.match(/data-state="on"/g)?.length).toBe(1);
    expect(html).toContain('data-part="anodo" class');
  });
});

describe("clasificación calificada", () => {
  const block: SortBlock = {
    kind: "sort",
    id: "s",
    prompt: "p",
    bins: [
      { id: "a", label: "A" },
      { id: "b", label: "B" },
    ],
    items: [
      { id: "x", label: "X", bin: "a" },
      { id: "y", label: "Y", bin: "b" },
      { id: "z", label: "Z", bin: "a" },
    ],
    feedback: { correct: "bien", incorrect: "revisa" },
  };

  it("acierta solo si todo está en su categoría", () => {
    expect(gradeSort(block, { x: "a", y: "b", z: "a" }).correct).toBe(true);
    const wrong = gradeSort(block, { x: "a", y: "a", z: "a" });
    expect(wrong.correct).toBe(false);
    expect(wrong.message).toContain("1 elemento");
  });

  it("una respuesta incompleta o con categorías inventadas no se califica", () => {
    expect(gradeSort(block, { x: "a", y: "b" }).invalid).toBe(true);
    expect(gradeSort(block, { x: "a", y: "b", z: "c" }).invalid).toBe(true);
  });
});
