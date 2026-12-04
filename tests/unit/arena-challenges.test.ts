import { describe, expect, it } from "vitest";
import { LINE_CHALLENGES, MAZE_CHALLENGES, completedChallenges } from "@/content/arena-challenges";
import { createAttemptStore, isLineAttempt, isMazeAttempt, MAX_ATTEMPTS, type LineAttempt, type MazeAttempt, type StorageLike } from "@/features/arena/attempts";
import { DEFAULT_CONTROLLER, DEFAULT_ROBOT, DEFAULT_SIM, runLineSim, type ControllerParams } from "@/simulators/line-follower";
import { generateMaze, runMaze, type MazeAlgorithm } from "@/simulators/maze";
import { MAZE_PRESETS } from "@/features/arena/maze-presets";
import { TRACKS, type TrackId } from "@/simulators/track";

function lineAttempt(track: TrackId, controller: ControllerParams, baseSpeed: number, noise = DEFAULT_ROBOT.noise): LineAttempt {
  const r = runLineSim(TRACKS[track](), controller, { ...DEFAULT_ROBOT, baseSpeed, noise }, DEFAULT_SIM);
  return { id: "x", at: "2026-12-04T00:00:00Z", track, controller, baseSpeed, noise, outcome: r.outcome as LineAttempt["outcome"], metrics: r.metrics };
}
const C = (kind: ControllerParams["kind"], kp: number, kd: number, bangSpeed = 0.3): ControllerParams => ({ kind, kp, ki: 0, kd, bangSpeed });

/** Configuración de referencia que cumple cada reto (el reto no es imposible). */
const LINE_REFERENCE: Record<string, LineAttempt> = {
  "l-primera-vuelta": lineAttempt("ovalo", DEFAULT_CONTROLLER, 0.4),
  "l-binario": lineAttempt("curvas-cerradas", C("binario", 0, 0, 0.3), 0.5),
  "l-solo-p": lineAttempt("curvas-cerradas", C("P", 0.3, 0), 0.9),
  "l-precision": lineAttempt("ovalo", C("PD", 0.3, 0.015), 0.9),
  "l-cerradas": lineAttempt("curvas-cerradas", C("PD", 0.3, 0.015), 0.9),
  "l-ruido": lineAttempt("curva-s", C("P", 0.3, 0), 0.5, 0.3),
};

describe("retos de la Arena Line", () => {
  it.each(LINE_CHALLENGES.map((c) => [c.id, c] as const))("%s tiene una solución de referencia", (id, c) => {
    expect(c.check(LINE_REFERENCE[id]!)).toBe(true);
  });
  it("los retos difíciles NO se cumplen con los parámetros por defecto", () => {
    const hard = ["l-solo-p", "l-precision", "l-cerradas", "l-ruido"];
    const defaults = [
      lineAttempt("curvas-cerradas", C("P", 0.1, 0), 0.9),
      lineAttempt("ovalo", DEFAULT_CONTROLLER, 0.9),
      lineAttempt("curvas-cerradas", DEFAULT_CONTROLLER, 0.9),
      lineAttempt("curva-s", DEFAULT_CONTROLLER, 0.5, 0.3),
    ];
    for (const id of hard) {
      const c = LINE_CHALLENGES.find((x) => x.id === id)!;
      expect(defaults.some((a) => c.check(a)), id).toBe(false);
    }
  });
  it("Kd excesivo con ruido falla el reto de ruido (amplifica el ruido)", () => {
    const c = LINE_CHALLENGES.find((x) => x.id === "l-ruido")!;
    expect(c.check(lineAttempt("curva-s", C("PD", 0.3, 0.03), 0.5, 0.3))).toBe(false);
  });
});

function mazeAttempt(maze: string, algorithm: MazeAlgorithm, sensorError = 0, samples = 1): MazeAttempt {
  const m = maze.startsWith("gen-") ? generateMaze(8, 8, Number(maze.slice(4))) : MAZE_PRESETS.find((p) => p.id === maze)!.build();
  const r = runMaze(m, algorithm, { sensorError, seed: 3, samples });
  return { id: "x", at: "2026-12-04T00:00:00Z", maze, algorithm, sensorError, samples, outcome: r.outcome as MazeAttempt["outcome"], metrics: r.metrics };
}

describe("retos de la Arena Maze", () => {
  const ref: Record<string, MazeAttempt> = {
    "m-mano": mazeAttempt("gen-4", "mano-izquierda"),
    "m-isla": mazeAttempt("isla", "dfs"),
    "m-optima": mazeAttempt("isla", "dfs-luego-bfs"),
    "m-ruido": mazeAttempt("gen-4", "dfs-luego-bfs", 0.05, 5),
  };
  it.each(MAZE_CHALLENGES.map((c) => [c.id, c] as const))("%s tiene una solución de referencia", (id, c) => {
    expect(c.check(ref[id]!)).toBe(true);
  });
  it("con 5 % de error y una sola lectura el robot choca; votar por mayoría lo evita", () => {
    expect(mazeAttempt("gen-4", "dfs-luego-bfs", 0.05, 1).outcome).toBe("choque");
    expect(mazeAttempt("gen-4", "dfs-luego-bfs", 0.05, 5).outcome).toBe("meta");
  });
  it("la isla no se resuelve con un seguidor de pared", () => {
    expect(MAZE_CHALLENGES.find((c) => c.id === "m-isla")!.check(mazeAttempt("isla", "mano-izquierda"))).toBe(false);
  });
  it("completedChallenges agrega por intentos", () => {
    expect([...completedChallenges(MAZE_CHALLENGES, [ref["m-isla"]!])]).toContain("m-isla");
  });
});

describe("historial de intentos", () => {
  function memory(): StorageLike & { data: Map<string, string> } {
    const data = new Map<string, string>();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  }
  it("guarda, ordena del más reciente y limita el tamaño", () => {
    const mem = memory();
    const store = createAttemptStore("k", isLineAttempt, () => mem);
    const base = LINE_REFERENCE["l-primera-vuelta"]!;
    for (let i = 0; i < MAX_ATTEMPTS + 5; i++) store.add({ ...base, id: `a${i}` });
    const all = store.load();
    expect(all).toHaveLength(MAX_ATTEMPTS);
    expect(all[0]!.id).toBe(`a${MAX_ATTEMPTS + 4}`);
  });
  it("descarta datos corruptos sin romper", () => {
    const mem = memory();
    mem.data.set("k", "{no es json");
    expect(createAttemptStore("k", isLineAttempt, () => mem).load()).toEqual([]);
    mem.data.set("k", JSON.stringify([{ id: 1 }, LINE_REFERENCE["l-binario"]]));
    expect(createAttemptStore("k", isLineAttempt, () => mem).load()).toHaveLength(1);
    mem.data.set("m", JSON.stringify([ref0(), { ...ref0(), algorithm: "teletransporte" }]));
    expect(createAttemptStore("m", isMazeAttempt, () => mem).load()).toHaveLength(1);
  });
  it("sin almacenamiento disponible devuelve vacío", () => {
    expect(createAttemptStore("k", isLineAttempt, () => null).load()).toEqual([]);
  });
  function ref0() {
    return mazeAttempt("isla", "dfs");
  }
});
