import { describe, expect, it } from "vitest";
import { getLesson, LESSONS, unitStatus } from "@/content/lessons";
import { ROUTES } from "@/content/routes";
import {
  LINE_TUNER,
  lineTunerReferenceWorks,
  lineTunerRun,
  mazeExplorerRun,
  mazeExplorerSolutions,
  onGrid,
  readLineTunerGoal,
  readMazeExplorerGoal,
} from "@/lib/lessons/interactive-goals-arena";
import { allBlocks, type InteractiveBlock, type LessonDefinition, type NumericBlock } from "@/lib/lessons/types";
import { validateLesson } from "@/lib/lessons/validate";
import { lineError, sensorOffsets } from "@/simulators/line-follower";
import { majorityError } from "@/simulators/maze";

const block = (lessonId: string, id: string) => allBlocks(getLesson(lessonId)!).find((b) => b.id === id);
const numeric = (l: string, id: string) => block(l, id) as NumericBlock;
const interactive = (l: string, id: string) => block(l, id) as InteractiveBlock;
const ids = () => new Set(LESSONS.map((x) => x.id));
const errorsOf = (l: LessonDefinition) =>
  validateLesson(l, ids())
    .filter((i) => i.severity === "error")
    .map((i) => `${i.where}: ${i.message}`);
const grid = (r: { min: number; max: number; step: number }) =>
  Array.from({ length: Math.round((r.max - r.min) / r.step) + 1 }, (_, i) => Math.round((r.min + i * r.step) * 1000) / 1000);

describe("Line 7: números contra simulators/line-follower.ts", () => {
  it("el error del ejercicio es el promedio ponderado del modelo", () => {
    const e = lineError([0, 0.6, 0.8, 0, 0], sensorOffsets(5, 0.012));
    expect(numeric("eng-control-linea", "n-error").answer).toBeCloseTo(e!, 9);
    expect(e).toBeCloseTo(0.514, 3);
  });
  it("respuestas de ruedas y término D", () => {
    expect(numeric("eng-control-linea", "n-ruedas").answer).toBeCloseTo(0.8, 9);
    expect(numeric("eng-control-linea", "n-derivada").answer).toBeCloseTo(-0.4, 9);
  });
  it("ejemplo resuelto: PD con saturación", () => {
    const u = 0.3 * 1.1 + (0.015 * (1.1 - 0.8)) / 0.01;
    expect(u).toBeCloseTo(0.78, 9);
    const sat = (x: number) => Math.min(1, Math.max(-1, x));
    expect(sat(0.9 - u)).toBeCloseTo(0.12, 9);
    expect(sat(0.9 + u)).toBe(1);
  });
});

describe("Line 7: metas del sintonizador", () => {
  const p = readLineTunerGoal(interactive("eng-control-linea", "i-p").config)!;
  const pd = readLineTunerGoal(interactive("eng-control-linea", "i-pd").config)!;
  it("las referencias cumplen y están en la rejilla de los deslizadores", () => {
    expect(lineTunerReferenceWorks(p)).toBe(true);
    expect(lineTunerReferenceWorks(pd)).toBe(true);
    expect(onGrid(0.015, LINE_TUNER.kd)).toBe(true);
    expect(onGrid(0.0155, LINE_TUNER.kd)).toBe(false);
  });
  it("la predicción es correcta: el binario se sale de la curva en S a 0.9 m/s", () => {
    const r = lineTunerRun(p, { kind: "binario", kp: 0, kd: 0 });
    expect(r.outcome).toBe("fuera-de-pista");
    expect(r.ok).toBe(false);
  });
  it("las pistas de i-p: Kp = 0.1 falla; 0.2 y 0.3 completan", () => {
    expect(lineTunerRun(p, { kind: "P", kp: 0.1, kd: 0 }).ok).toBe(false);
    expect(lineTunerRun(p, { kind: "P", kp: 0.2, kd: 0 }).ok).toBe(true);
    expect(lineTunerRun(p, { kind: "P", kp: 0.3, kd: 0 }).ok).toBe(true);
  });
  it("la pista de i-pd es cierta: ningún Kp del deslizador cumple solo con P", () => {
    for (const kp of grid(LINE_TUNER.kp).filter((k) => k > 0)) expect(lineTunerRun(pd, { kind: "P", kp, kd: 0 }).ok, `Kp ${kp}`).toBe(false);
  });
  it("con Kp = 0.3, Kd entre 0.015 y 0.03 cumple", () => {
    for (const kd of grid({ min: 0.015, max: 0.03, step: 0.001 })) expect(lineTunerRun(pd, { kind: "PD", kp: 0.3, kd }).ok, `Kd ${kd}`).toBe(true);
    expect(lineTunerRun(pd, { kind: "PD", kp: 0.3, kd: 0.005 }).ok).toBe(false);
  });
  it("un controlador no permitido no cuenta aunque complete", () => {
    expect(lineTunerRun(p, { kind: "PD", kp: 0.3, kd: 0.015 }).reason).toBe("este reto no permite ese controlador");
  });
});

describe("Maze 7: algoritmos contra simulators/maze.ts", () => {
  const isla = readMazeExplorerGoal(interactive("eng-navegacion-laberinto", "i-isla").config)!;
  const optima = readMazeExplorerGoal(interactive("eng-navegacion-laberinto", "i-optima").config)!;
  it("en la isla los seguidores de pared no llegan y DFS sí (la predicción es correcta)", () => {
    expect(mazeExplorerRun(isla, "mano-izquierda").outcome).toBe("limite-de-pasos");
    expect(mazeExplorerRun(isla, "mano-derecha").outcome).toBe("limite-de-pasos");
    expect(mazeExplorerSolutions(isla)).toEqual(["dfs"]);
  });
  it("solo DFS + BFS garantiza la ruta más corta; DFS llega pero sin segunda pasada", () => {
    expect(mazeExplorerSolutions(optima)).toEqual(["dfs-luego-bfs"]);
    const dfs = mazeExplorerRun(optima, "dfs");
    expect(dfs.outcome).toBe("meta");
    expect(dfs.metrics.finalRunMoves).toBeNull();
    const best = mazeExplorerRun(optima, "dfs-luego-bfs");
    expect(best.metrics.finalRunMoves).toBe(best.metrics.optimal);
  });
  it("la reproducción empieza en la salida y tiene un estado por paso", () => {
    const r = mazeExplorerRun(optima, "mano-izquierda");
    expect(r.replay).toHaveLength(r.metrics.steps + 1);
    expect(r.replay[0]).toMatchObject({ x: 0, y: 0 });
  });
  it("ejercicios de robustez y máscara", () => {
    expect(numeric("eng-navegacion-laberinto", "n-mayoria").answer / 100).toBeCloseTo(majorityError(0.05, 3), 12);
    expect(numeric("eng-navegacion-laberinto", "n-alguno").answer).toBeCloseTo(63.4, 1);
    expect(numeric("eng-navegacion-laberinto", "n-mascara").answer).toBe(1 | 8);
  });
});

describe("registro y validador", () => {
  it("las dos lecciones validan sin errores y abren sus unidades", () => {
    expect(errorsOf(getLesson("eng-control-linea")!)).toEqual([]);
    expect(errorsOf(getLesson("eng-navegacion-laberinto")!)).toEqual([]);
    expect(unitStatus("line", ROUTES.line.units.find((u) => u.code === "7")!)).toBe("disponible");
    expect(unitStatus("maze", ROUTES.maze.units.find((u) => u.code === "7")!)).toBe("disponible");
  });
  it("rechaza metas inválidas o imposibles", () => {
    const base = getLesson("eng-control-linea")!;
    const broken = (interactiveId: InteractiveBlock["interactive"], config: Record<string, unknown>): LessonDefinition => ({
      ...base,
      steps: [...base.steps, { id: "extra", label: "Extra", title: "Extra", blocks: [{ kind: "interactive", id: "i-x", interactive: interactiveId, config, instructions: "x", goal: "x", modelNote: "x" }] }],
    });
    expect(errorsOf(broken("line-tuner", { track: "luna", baseSpeed: 0.5, kinds: ["P"] }))).toContain("extra/i-x: line-tuner sin pista, velocidad o controladores válidos");
    // Referencia fuera de la rejilla del deslizador
    expect(
      errorsOf(broken("line-tuner", { track: "ovalo", baseSpeed: 0.4, kinds: ["PD"], reference: { kind: "PD", kp: 0.3, kd: 0.0155 } })).some((e) => e.includes("referencia")),
    ).toBe(true);
    // Meta inalcanzable con la referencia declarada
    expect(
      errorsOf(broken("line-tuner", { track: "curvas-cerradas", baseSpeed: 0.9, kinds: ["P"], maxMeanDevCm: 0.3, reference: { kind: "P", kp: 0.5, kd: 0 } })).some((e) => e.includes("referencia")),
    ).toBe(true);
    expect(errorsOf(broken("maze-explorer", { maze: "isla", algorithms: ["mano-izquierda"], target: "meta" }))).toContain("extra/i-x: maze-explorer: ningún algoritmo disponible cumple la meta");
    expect(errorsOf(broken("maze-explorer", { maze: "nada", algorithms: ["dfs"], target: "meta" }))).toContain("extra/i-x: maze-explorer sin laberinto, algoritmos o meta válidos");
  });
});
