import { describe, expect, it } from "vitest";
import { getLesson, LESSONS } from "@/content/lessons";
import { STATIONS, earnedParts } from "@/features/kids/missions";
import {
  KIDS_MAT,
  classifyMotion,
  kidsSensorReading,
  kidsThresholdCheck,
  kidsThresholdSolutions,
  kidsWheelsPath,
  kidsWheelsSolutions,
  readKidsSensorGoal,
  readKidsWheelsGoal,
} from "@/lib/lessons/interactive-goals";
import { allBlocks, type InteractiveBlock, type LessonDefinition } from "@/lib/lessons/types";
import { validateLesson } from "@/lib/lessons/validate";
import { KIDS_LEVELS, runProgram } from "@/simulators/blocks";

const interactive = (l: string, id: string) => allBlocks(getLesson(l)!).find((b) => b.id === id) as InteractiveBlock;
const ids = () => new Set(LESSONS.map((x) => x.id));
const errorsOf = (l: LessonDefinition) =>
  validateLesson(l, ids())
    .filter((i) => i.severity === "error")
    .map((i) => `${i.where}: ${i.message}`);

describe("Kids ruedas: el movimiento lo decide la cinemática", () => {
  it("clasifica los casos básicos", () => {
    expect(classifyMotion(1, 1)).toBe("recto");
    expect(classifyMotion(-2, -2)).toBe("atras");
    expect(classifyMotion(0, 0)).toBe("quieto");
    expect(classifyMotion(-1, 1)).toBe("gira-izquierda");
    expect(classifyMotion(1, -1)).toBe("gira-derecha");
    expect(classifyMotion(2, 1)).toBe("curva-derecha");
    expect(classifyMotion(0, 1)).toBe("curva-izquierda"); // pivote sobre la rueda izquierda
    expect(classifyMotion(-1, -2)).toBe("curva-atras");
  });
  it("las pistas de cada interactivo llevan a la meta", () => {
    const goal = (id: string) => readKidsWheelsGoal(interactive("kids-ruedas", id).config)!;
    expect(classifyMotion(1, 1)).toBe(goal("i-recto"));
    expect(classifyMotion(2, 1)).toBe(goal("i-curva"));
    expect(classifyMotion(-1, 1)).toBe(goal("i-gira"));
    for (const id of ["i-recto", "i-curva", "i-gira"]) expect(kidsWheelsSolutions(goal(id)).length).toBeGreaterThan(0);
  });
  it("la predicción de la lección coincide con el modelo: rueda izquierda rápida curva a la derecha", () => {
    expect(classifyMotion(2, 1)).toBe("curva-derecha");
    const path = kidsWheelsPath(2, 1);
    expect(path.at(-1)!.x).toBeGreaterThan(0);
  });
  it("girar en su lugar no se desplaza", () => {
    const end = kidsWheelsPath(-1, 1).at(-1)!;
    expect(Math.hypot(end.x, end.y)).toBeLessThan(1e-9);
  });
});

describe("Kids sensor de línea", () => {
  const g = readKidsSensorGoal(interactive("kids-sensores", "i-umbral").config);
  it("lecturas en cada superficie y transición gradual en la orilla", () => {
    expect(kidsSensorReading(g, 1)).toBe(15);
    expect(kidsSensorReading(g, 7.5)).toBe(45);
    expect(kidsSensorReading(g, KIDS_MAT.tapeCenter)).toBe(85);
    expect(kidsSensorReading(g, KIDS_MAT.tapeCenter + KIDS_MAT.tapeWidth / 2)).toBeCloseTo(50, 9);
  });
  it("solo los umbrales entre el gris y el negro funcionan; la pista de 65 es válida", () => {
    expect(kidsThresholdSolutions(g)).toEqual([45, 50, 55, 60, 65, 70, 75, 80]); // 45: el gris lee 45, que no es «más oscuro que 45»;
    expect(kidsThresholdCheck(g, 65).ok).toBe(true);
  });
  it("las preguntas de comprobación coinciden con el modelo", () => {
    const bajo = kidsThresholdCheck(g, 20);
    expect(bajo.cases.find((c) => c.surface === "gris")!.saysLine).toBe(true);
    expect(kidsThresholdCheck({ white: 15, gray: 45, black: 70 }, 50).cases.find((c) => c.surface === "negro")!.saysLine).toBe(true);
  });
  it("el nivel de obstáculo existe y su pista lo resuelve", () => {
    const level = KIDS_LEVELS.find((l) => l.id === interactive("kids-sensores", "i-camino").config.level)!;
    const res = runProgram(level, [{ op: "hasta-meta", body: [{ op: "si-camino", then: [{ op: "avanzar" }], else: [{ op: "derecha" }] }] }]);
    expect(res.outcome).toBe("meta");
  });
});

describe("Kids 4 y 5 en el registro y el mapa", () => {
  it("validan sin errores", () => {
    expect(errorsOf(getLesson("kids-ruedas")!)).toEqual([]);
    expect(errorsOf(getLesson("kids-sensores")!)).toEqual([]);
  });
  it("el mapa las publica como misiones y los sensores son la recompensa de la unidad 5", () => {
    const ids = STATIONS.filter((s) => s.kind !== "future").map((s) => s.id);
    expect(ids).toContain("kids-ruedas");
    expect(ids).toContain("kids-sensores");
    expect(STATIONS.find((s) => s.id === "kids-sensores")!.reward?.part).toBe("sensors");
    const parts = STATIONS.flatMap((s) => (s.reward ? [s.reward.part] : []));
    expect(new Set(parts).size).toBe(parts.length); // ninguna pieza se promete dos veces
    expect(earnedParts([{ lessonId: "kids-sensores", completedAt: "2026-12-04T00:00:00Z" } as never])).toEqual(["sensors"]);
  });
  it("el validador rechaza metas Kids inválidas", () => {
    const base = getLesson("kids-ruedas")!;
    const broken = (interactiveId: InteractiveBlock["interactive"], config: Record<string, unknown>): LessonDefinition => ({
      ...base,
      steps: [...base.steps.slice(0, -1), { id: "x", label: "x", title: "x", blocks: [{ kind: "interactive", id: "i-x", interactive: interactiveId, config, instructions: "x", goal: "x", modelNote: "x" }] }, base.steps.at(-1)!],
    });
    expect(errorsOf(broken("kids-wheels", { goal: "volar" }))).toContain("x/i-x: kids-wheels sin movimiento objetivo válido");
    expect(errorsOf(broken("kids-line-sensor", { white: 15, gray: 81, black: 84 }))).toContain("x/i-x: kids-line-sensor: ningún umbral separa la línea del piso");
  });
});
