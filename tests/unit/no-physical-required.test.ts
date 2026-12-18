import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { PHYSICAL_NOTE, PHYSICAL_TITLE } from "@/lib/curriculum/units";
import { allBlocks, type Block } from "@/lib/lessons/types";

/**
 * Regla de producto: todo lo que hay en la plataforma se puede hacer sin componentes físicos.
 * Lo que se hace con un kit real es una extensión opcional y nunca cuenta para terminar.
 */
const GRADED = new Set(["multiple-choice", "prediction", "ordering", "matching", "sort", "anatomy", "numeric", "open-response"]);
/** Acciones que solo se pueden hacer con objetos reales. */
const HANDS_ON = /\b(mide con (una regla|un multímetro|un cronómetro|un vernier|una báscula)|con un adulto|arma (el|un) circuito|toma una foto|sube una foto|en tu (placa|protoboard real|kit))\b/i;

function texts(block: Block): string[] {
  const b = block as unknown as Record<string, unknown>;
  return ["prompt", "question", "instructions", "goal"].map((k) => b[k]).filter((v): v is string => typeof v === "string");
}

describe("nada en la plataforma necesita componentes físicos", () => {
  const blocks = LESSONS.flatMap((lesson) => allBlocks(lesson).map((block) => ({ lesson: lesson.id, block })));

  it("ninguna actividad evaluada pide hacer algo con objetos reales", () => {
    const offending = blocks.filter(({ block }) => GRADED.has(block.kind) && texts(block).some((t) => HANDS_ON.test(t)));
    expect(offending.map(({ lesson, block }) => `${lesson}/${block.id}`)).toEqual([]);
  });

  it("lo que se hace con un kit aparece marcado como opcional", () => {
    const physical = blocks.filter(({ block }) => block.kind === "callout" && block.id.endsWith("-physical"));
    expect(physical.length).toBeGreaterThan(0);
    for (const { lesson, block } of physical) {
      if (block.kind !== "callout") continue;
      expect(block.title, `${lesson}/${block.id}`).toBe(PHYSICAL_TITLE);
      expect(block.body.startsWith(PHYSICAL_NOTE), `${lesson}/${block.id}`).toBe(true);
    }
    const titles = blocks.flatMap(({ block }) => (block.kind === "callout" ? [block.title] : []));
    expect(titles).not.toContain("Implementación física");
  });

  it("en Kids, la parte con kit dentro de «En tu robot» dice que es opcional", () => {
    const robot = blocks.filter(({ block }) => block.kind === "robot-link" && HANDS_ON.test(block.body));
    for (const { lesson, block } of robot) {
      if (block.kind !== "robot-link") continue;
      expect(block.body, `${lesson}/${block.id}`).toMatch(/opcional/);
    }
  });

  it("el código de referencia no se presenta como requisito de una placa", () => {
    const notes = blocks.flatMap(({ lesson, block }) => (block.kind === "code" ? [{ lesson, id: block.id, note: block.executionNote ?? "" }] : []));
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.filter((n) => /requiere una placa|se carga en una placa real/i.test(n.note)).map((n) => `${n.lesson}/${n.id}`)).toEqual([]);
  });
});
