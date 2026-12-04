import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { buildCsv, csvCell, progressMatrix } from "@/features/coach/analytics";

const lessons = LESSONS.filter((l) => l.routes.includes("line"));
const members = [
  { id: "a", name: "Ana" },
  { id: "b", name: "=HYPERLINK(\"x\")" },
];

describe("analítica del coach", () => {
  it("cruza progreso e intentos por alumno y solo de la ruta", () => {
    const m = progressMatrix(
      members,
      lessons,
      [
        { user_id: "a", lesson_id: "eng-ley-de-ohm", status: "completada", updated_at: "" },
        { user_id: "a", lesson_id: "kids-circuito-cerrado", status: "en-curso", updated_at: "" },
      ],
      [
        { user_id: "a", lesson_id: "eng-ley-de-ohm", correct: true },
        { user_id: "a", lesson_id: "eng-ley-de-ohm", correct: false },
        { user_id: "b", lesson_id: "eng-ley-de-ohm", correct: true },
      ],
    );
    expect(m[0]).toMatchObject({ status: { "eng-ley-de-ohm": "completada" }, attempts: 2, correct: 1 });
    expect(m[0]!.status["kids-circuito-cerrado"]).toBeUndefined();
    expect(m[1]).toMatchObject({ attempts: 1, correct: 1 });
  });

  it("el CSV neutraliza fórmulas y escapa comillas", () => {
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell('di "hola"')).toBe('"di ""hola"""');
    const csv = buildCsv(progressMatrix(members, lessons, [], []), lessons);
    expect(csv.split("\n")[2]).toMatch(/^"'=HYPERLINK/);
  });
});
