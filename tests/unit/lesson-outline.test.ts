/**
 * Esquemas ligeros de lección: el archivo generado coincide con las lecciones, y validar o
 * resumir el progreso con el esquema da exactamente lo mismo que con la lección completa.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { OUTLINES } from "@/content/lessons/outlines";
import { outlineOf } from "@/lib/lessons/outline";
import { initialProgress, stepSatisfied, summarize, validateProgress, withResponse, withStarted, withStep, type EngineProgress } from "@/lib/lessons/progress";
import { gateOf } from "@/lib/lessons/types";

describe("esquemas de lección", () => {
  it("content/lessons/outlines.json coincide con las lecciones (node scripts/lesson-outlines.mjs)", () => {
    expect(JSON.parse(readFileSync("content/lessons/outlines.json", "utf8"))).toEqual(JSON.parse(JSON.stringify(LESSONS.map(outlineOf))));
  });

  it("el progreso se valida y se resume igual con el esquema que con la lección completa", () => {
    const at = "2026-12-05T10:00:00.000Z";
    for (const lesson of LESSONS) {
      const outline = OUTLINES.find((o) => o.id === lesson.id)!;
      const gated = lesson.steps.flatMap((s) => s.blocks).filter((b) => gateOf(b) !== "none");
      const states: EngineProgress[] = [initialProgress(lesson), withStarted(initialProgress(lesson), at)];
      // Responder la mitad de los bloques con requisito (bien) y uno mal, y saltar al último paso.
      let p = withStarted(initialProgress(lesson), at);
      gated.forEach((b, i) => {
        if (i % 2 === 0) p = withResponse(p, b.id, { kind: "choice", value: ["x"] }, { correct: true, message: "" }, at);
      });
      if (gated[1]) p = withResponse(p, gated[1].id, { kind: "choice", value: ["y"] }, { correct: false, message: "" }, at);
      states.push(p, { ...p, step: lesson.steps.length - 1, maxStep: lesson.steps.length - 1 }, withStep(lesson, p, 1, at));
      for (const s of states) {
        const data = JSON.parse(JSON.stringify(s));
        expect(validateProgress(data, outline), lesson.id).toBe(validateProgress(data, lesson));
        expect(summarize(outline, s), lesson.id).toEqual(summarize(lesson, s));
        lesson.steps.forEach((_, i) => expect(stepSatisfied(outline, s, i), `${lesson.id} paso ${i}`).toBe(stepSatisfied(lesson, s, i)));
      }
    }
  });

  it("las páginas ligeras no importan el catálogo completo de lecciones", () => {
    const light = [
      "content/lessons/outlines.ts",
      "content/lessons/route-path.ts",
      "features/kids/missions.ts",
      "features/kids/useKidsProgress.ts",
      "components/academy/UnitLessons.tsx",
      "features/coach/CoachLive.tsx",
    ];
    for (const f of light) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/from "@\/content\/lessons"|from "\.\/index"|from "@\/content\/curriculum"/);
    }
  });
});
