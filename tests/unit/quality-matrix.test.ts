/**
 * Matriz de calidad curricular: el archivo docs/CURRICULUM_QUALITY_MATRIX.json coincide con el
 * contenido, las cinco métricas se calculan por separado y los elementos 7-008, 7-013 y 7-014
 * se comprueban sobre las pantallas compiladas (antes se daban por cumplidos sin mirar).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONCEPT_STEPS, CURRICULUM_LESSONS, CURRICULUM_SPECS } from "@/content/curriculum";
import { HUMAN_REVIEWS, LESSON_REVIEWS } from "@/content/curriculum/reviews";
import { LESSONS } from "@/content/lessons";
import { conceptCoverage } from "@/lib/curriculum/coverage";
import { QUALITY_STATES, qualityReport } from "@/lib/curriculum/quality";
import { collectEvidence, ENGINE_MODULES, SCIENCE_TEST_FILES } from "@/lib/curriculum/quality-evidence";
import { assessmentIssues, recordsLearning, shownConnections, unitElements, type ConceptUnit } from "@/lib/curriculum/units";
import { displayOrder } from "@/features/lesson-engine/blocks";
import type { LessonStep } from "@/lib/lessons/types";

const root = process.cwd();
const ids = new Set(conceptCoverage().flatMap((r) => r.interactives));
const evidence = collectEvidence(root, ids);
const report = qualityReport(evidence);

describe("matriz de calidad curricular", () => {
  it("docs/CURRICULUM_QUALITY_MATRIX.json coincide con el contenido (node scripts/quality-matrix.mjs)", () => {
    const file = JSON.parse(readFileSync(join(root, "docs/CURRICULUM_QUALITY_MATRIX.json"), "utf8"));
    expect(file).toEqual(JSON.parse(JSON.stringify(report)));
  });

  it("evalúa los 399 conceptos en los 14 estados, cada uno con evidencia", () => {
    expect(report.concepts).toHaveLength(399);
    expect(QUALITY_STATES).toHaveLength(14);
    for (const c of report.concepts) {
      for (const { key } of QUALITY_STATES) expect(c.states[key].evidence.length, `${c.id} ${key}`).toBeGreaterThan(10);
    }
  });

  it("las cinco métricas son independientes: registrar no es verificar", () => {
    const m = report.metrics;
    expect(Object.keys(m)).toEqual(["estructural", "funcional", "cientifica", "pedagogica", "humana"]);
    for (const x of Object.values(m)) {
      expect(x.denominator).toBe(399);
      expect(x.definition.length).toBeGreaterThan(60);
    }
    // Sin revisiones humanas registradas, la validación humana es 0 % aunque la estructura esté completa.
    expect(HUMAN_REVIEWS).toHaveLength(0);
    expect(LESSON_REVIEWS).toHaveLength(0);
    expect(m.humana.numerator).toBe(0);
    expect(m.estructural.numerator).toBe(399);
    expect(m.cientifica.numerator).toBeLessThan(399);
    for (const c of report.concepts) expect(c.states.validacionHumana.status).toBe("pendiente");
  });

  it("la verificación científica cita pruebas que de verdad nombran el modelo o importan su motor", () => {
    for (const f of SCIENCE_TEST_FILES) expect(existsSync(join(root, f)), f).toBe(true);
    for (const [id, files] of evidence.scienceTests) {
      const needle = ENGINE_MODULES[id] ?? id;
      for (const f of files) expect(readFileSync(join(root, f), "utf8"), `${id} en ${f}`).toContain(`"${needle}"`);
    }
    // Las pruebas de contenido no cuentan como verificación científica.
    expect(SCIENCE_TEST_FILES.some((f) => f.includes("lesson-content"))).toBe(false);
  });

  it("sin arduino-cli, el código C++ queda bloqueado en vez de darse por compilado", () => {
    expect(evidence.compilerVerified).toBe(false);
    const cpp = report.concepts.filter((c) => {
      const u = CURRICULUM_SPECS.flatMap((s) => s.units).find((x) => x.id === c.id)!;
      return "language" in u.code && (u.code.language === "cpp" || u.code.language === "arduino");
    });
    expect(cpp.length).toBeGreaterThan(0);
    for (const c of cpp) expect(c.states.bloqueoExterno.status, c.id).toBe("bloqueado");
  });
});

/* ----------------------------------------------- 7-008, 7-013 y 7-014 ya no son constantes */

const base = CURRICULUM_SPECS.find((s) => s.track !== "kids")!.units[0]!;
const steps = CONCEPT_STEPS.get(base.id)!;

describe("elementos de la sección 7 comprobados sobre las pantallas", () => {
  it("7-008: dos opciones sin objetivo en el simulador, u opciones incorrectas sin explicar, no son evaluación significativa", () => {
    const binary: ConceptUnit = {
      ...base,
      check: { kind: "mc", prompt: "¿?", options: [["a", "Sí", "Correcto."], ["b", "No", "Porque la corriente no cambia."]], correct: ["a"] },
    };
    const noGoal: LessonStep[] = steps.map((s) => ({ ...s, blocks: s.blocks.filter((b) => b.kind !== "interactive") }));
    expect(assessmentIssues(binary, noGoal).join(" ")).toMatch(/dos opciones/);
    expect(unitElements(binary, noGoal)["7-008"]).toBe(false);

    const unexplained: ConceptUnit = {
      ...base,
      check: { kind: "mc", prompt: "¿?", options: [["a", "Uno", "Correcto."], ["b", "Dos", "No."], ["c", "Tres", "Porque se suman."]], correct: ["a"] },
    };
    expect(assessmentIssues(unexplained, steps).join(" ")).toMatch(/sin explicación: b/);
  });

  it("7-013: sin conexiones mostradas no se cumple; cada concepto publicado muestra al menos una", () => {
    const bare: LessonStep[] = steps.map((s) => ({ ...s, blocks: s.blocks.filter((b) => b.kind !== "connections" && b.kind !== "concept" && !b.id.endsWith("-links")) }));
    expect(shownConnections(bare)).toBe(0);
    expect(unitElements(base, bare)["7-013"]).toBe(false);
    for (const [id, st] of CONCEPT_STEPS) expect(shownConnections(st), id).toBeGreaterThan(0);
  });

  it("Kids: el último concepto de cada misión conecta con la siguiente misión o con la anterior", () => {
    for (const l of CURRICULUM_LESSONS.filter((x) => x.track === "kids")) {
      const last = l.steps[l.steps.length - 1]!;
      const links = last.blocks.find((b) => b.id.endsWith("-links"));
      expect(links, l.id).toBeTruthy();
    }
  });

  it("7-014: sin bloque calificable o sin id de concepto, no se registra el aprendizaje", () => {
    expect(recordsLearning(base.id, steps)).toBe(true);
    expect(recordsLearning(base.id, steps.map((s) => ({ ...s, concept: undefined })))).toBe(false);
    expect(recordsLearning(base.id, steps.map((s) => ({ ...s, blocks: s.blocks.filter((b) => b.kind === "text") })))).toBe(false);
  });
});

describe("opción múltiple", () => {
  it("el orden mostrado no delata la respuesta: la correcta no queda casi siempre arriba", () => {
    const blocks = LESSONS.flatMap((l) => l.steps.flatMap((s) => s.blocks)).flatMap((b) => (b.kind === "multiple-choice" ? [b] : []));
    const authoredFirst = blocks.filter((b) => b.correct.includes(b.options[0]!.id)).length;
    const shownFirst = blocks.filter((b) => b.correct.includes(displayOrder(b)[0]!.id)).length;
    // Los autores escriben casi siempre primero la correcta; la vista baraja de forma estable.
    expect(authoredFirst / blocks.length).toBeGreaterThan(0.9);
    expect(shownFirst / blocks.length).toBeLessThan(0.6);
  });

  it("las etiquetas que son letras o números se muestran en su orden natural", () => {
    const letters = displayOrder({ id: "x", options: [{ id: "b", label: "B", explain: "" }, { id: "a", label: "A", explain: "" }, { id: "c", label: "C", explain: "" }] });
    expect(letters.map((o) => o.label)).toEqual(["A", "B", "C"]);
    const numbers = displayOrder({ id: "x", options: [{ id: "a", label: "6", explain: "" }, { id: "b", label: "3", explain: "" }, { id: "c", label: "2", explain: "" }] });
    expect(numbers.map((o) => o.label)).toEqual(["2", "3", "6"]);
  });
});
