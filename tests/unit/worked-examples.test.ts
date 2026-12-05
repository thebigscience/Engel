import { describe, expect, it } from "vitest";
import { CURRICULUM_SPECS } from "@/content/curriculum";
import { WORKED } from "@/content/curriculum/worked";
import { LESSONS } from "@/content/lessons";
import { workedMissingParts, type WorkedExampleBlock } from "@/lib/lessons/types";

const units = CURRICULUM_SPECS.flatMap((s) => s.units.map((u) => ({ spec: s, unit: u })));
const byId = new Map(units.map((x) => [x.unit.id, x]));

function texts(b: Omit<WorkedExampleBlock, "kind" | "id">): string[] {
  return [
    b.title,
    b.problem ?? "",
    b.context,
    ...b.given,
    b.unknown ?? "",
    ...(b.assumptions ?? []),
    b.principle ?? "",
    b.plan ?? "",
    ...b.steps.flatMap((s) => [s.label, s.work, s.why ?? ""]),
    b.result,
    b.check ?? "",
    b.meaning ?? "",
    b.pitfall ?? "",
    b.variation?.prompt ?? "",
    b.variation?.answer ?? "",
  ];
}

describe("ejemplos resueltos de 13 partes", () => {
  it("cada concepto de Engineering con fórmula tiene un ejemplo resuelto", () => {
    const missing = units.filter(({ spec, unit }) => spec.track === "engineering" && unit.formula && !unit.worked).map(({ unit }) => unit.id);
    expect(missing).toEqual([]);
  });

  it("cada entrada del registro corresponde a un concepto de Engineering publicado", () => {
    for (const id of Object.keys(WORKED)) {
      const hit = byId.get(id);
      expect(hit, id).toBeDefined();
      expect(hit!.spec.track, id).toBe("engineering");
    }
  });

  it("todos los ejemplos de Engineering tienen las 13 partes", () => {
    const blocks = LESSONS.filter((l) => l.track === "engineering").flatMap((l) =>
      l.steps.flatMap((s) => s.blocks.filter((b): b is WorkedExampleBlock => b.kind === "worked-example").map((b) => ({ where: `${l.id}/${b.id}`, b }))),
    );
    expect(blocks.length).toBeGreaterThanOrEqual(Object.keys(WORKED).length);
    for (const { where, b } of blocks) expect(workedMissingParts(b), where).toEqual([]);
  });

  it("ningún texto calculado muestra NaN, Infinity ni undefined", () => {
    for (const [id, entry] of Object.entries(WORKED)) {
      for (const t of texts(entry.block)) expect(t, id).not.toMatch(/NaN|Infinity|undefined/);
    }
  });

  it("el ejemplo no resuelve el mismo ejercicio de comprobación del concepto", () => {
    const clashes: string[] = [];
    for (const [id, entry] of Object.entries(WORKED)) {
      const check = byId.get(id)?.unit.check;
      if (!check || check.kind !== "num" || entry.value === undefined) continue;
      const tol = Math.max(Math.abs(check.answer) * check.tol, 1e-9);
      if (Math.abs(entry.value - check.answer) <= tol) clashes.push(`${id}: ${entry.value} ≈ ${check.answer}`);
    }
    expect(clashes).toEqual([]);
  });
});
