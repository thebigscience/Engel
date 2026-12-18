import { describe, expect, it } from "vitest";
import { isMainActivity, kidsPages, missionFraction, resumePage } from "@/features/lesson-engine/kids/pages";
import { LESSONS } from "@/content/lessons";
import type { Block } from "@/lib/lessons/types";

/**
 * Reparto de un paso Kids en partes (features/lesson-engine/kids/pages.ts): una actividad
 * principal por parte, la predicción junto a su experimento, las lecturas plegadas al final y
 * los ejemplos dibujados después de la actividad que podrían resolver.
 */
const text = (id: string): Block => ({ kind: "text", id, body: [id] });
const more = (id: string): Block => ({ kind: "more", id, title: id, body: [id] });
const example = (id: string): Block => ({ kind: "visual-example", id, title: id, frames: [] });
const link = (id: string): Block => ({ kind: "robot-link", id, title: id, body: id });
const predict = (id: string): Block => ({
  kind: "prediction",
  id,
  prompt: id,
  options: [
    { id: "a", label: "a" },
    { id: "b", label: "b" },
  ],
  expected: "a",
  reveal: id,
});
const choice = (id: string): Block =>
  ({
    kind: "multiple-choice",
    id,
    prompt: id,
    options: [
      { id: "a", label: "a", explain: "a" },
      { id: "b", label: "b", explain: "b" },
    ],
    correct: ["a"],
  }) as Block;

const ids = (pages: Block[][]) => pages.map((p) => p.map((b) => b.id));

describe("kidsPages", () => {
  it("cierra la parte después de cada actividad principal", () => {
    const r = kidsPages([text("t1"), choice("q1"), link("r1"), choice("q2")]);
    expect(ids(r.pages)).toEqual([["t1", "q1"], ["r1", "q2"]]);
  });

  it("deja la predicción en la misma parte que la actividad que la comprueba", () => {
    const r = kidsPages([predict("p"), choice("q")]);
    expect(ids(r.pages)).toEqual([["p", "q"]]);
    expect(isMainActivity(predict("p"))).toBe(false);
  });

  it("junta las lecturas plegadas aparte, para «Para saber más»", () => {
    const r = kidsPages([text("t"), more("m1"), choice("q"), more("m2")]);
    expect(ids(r.pages)).toEqual([["t", "q"]]);
    expect(r.extras.map((b) => b.id)).toEqual(["m1", "m2"]);
  });

  it("pone el ejemplo dibujado después de la actividad que sigue y lo liga a ella", () => {
    const r = kidsPages([text("t"), example("ex"), choice("q"), link("r")]);
    expect(ids(r.pages)).toEqual([["t", "q", "ex"], ["r"]]);
    expect(r.revealAfter).toEqual({ ex: "q" });
  });

  it("si no hay actividad después, el ejemplo se queda en su lugar y se ve siempre", () => {
    const r = kidsPages([choice("q"), text("t"), example("ex")]);
    expect(ids(r.pages)).toEqual([["q"], ["t", "ex"]]);
    expect(r.revealAfter).toEqual({});
  });

  it("no pierde ni repite bloques en ninguna lección Kids", () => {
    for (const lesson of LESSONS.filter((l) => l.track === "kids")) {
      for (const step of lesson.steps) {
        const r = kidsPages(step.blocks);
        const placed = [...r.pages.flat(), ...r.extras].map((b) => b.id);
        expect(placed.sort(), `${lesson.id}/${step.id}`).toEqual(step.blocks.map((b) => b.id).sort());
        for (const page of r.pages) {
          expect(page.length, `${lesson.id}/${step.id}`).toBeGreaterThan(0);
          expect(page.filter(isMainActivity).length, `${lesson.id}/${step.id}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});

describe("resumePage y missionFraction", () => {
  const pages = [[text("a"), choice("q1")], [choice("q2")], [link("r")]];

  it("retoma en la primera parte con algo pendiente", () => {
    expect(resumePage(pages, ["q2"])).toBe(1);
    expect(resumePage(pages, ["q1", "q2"])).toBe(0);
    expect(resumePage(pages, [])).toBe(0);
  });

  it("cuenta la parte dentro del paso y no se sale de 0 a 1", () => {
    expect(missionFraction(0, 4, 0, 2)).toBeCloseTo(0.125);
    expect(missionFraction(3, 4, 1, 2)).toBe(1);
    expect(missionFraction(0, 0, 0, 1)).toBe(0);
    expect(missionFraction(9, 4, 0, 1)).toBe(1);
  });
});
