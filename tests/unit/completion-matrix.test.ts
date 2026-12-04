import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseMatrix, STATUSES, summarize } from "@/lib/meta/completion";

const md = readFileSync("docs/COMPLETION_MATRIX.md", "utf8");
const rows = parseMatrix(md);

describe("matriz de finalización", () => {
  it("tiene filas con estados válidos e IDs únicos", () => {
    expect(rows.length).toBeGreaterThan(50);
    for (const r of rows) expect(STATUSES as readonly string[], r.id).toContain(r.status);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
  });

  it("un BLOCKED explica su bloqueo", () => {
    for (const line of md.split(/\r?\n/)) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells[5] === "BLOCKED") expect(cells[9], cells[0]).not.toMatch(/^—?$/);
    }
  });

  it("el porcentaje solo cuenta VERIFIED", () => {
    const s = summarize(rows);
    expect(s.verified).toBe(rows.filter((r) => r.status === "VERIFIED").length);
    expect(s.percent).toBeCloseTo((100 * s.verified) / s.total, 0);
  });
});
