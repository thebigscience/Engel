import { describe, expect, it } from "vitest";
import { countBlocks, KIDS_LEVELS, runProgram, type Block } from "@/simulators/blocks";
import { generateMaze, hasWall, majorityError, mazeFromRows, runMaze, shortestPath, type Dir } from "@/simulators/maze";

const level = (id: string) => KIDS_LEVELS.find((l) => l.id === id)!;
const A: Block = { op: "avanzar" };
const L: Block = { op: "izquierda" };
const R: Block = { op: "derecha" };

describe("intérprete de bloques (Arena Kids)", () => {
  it("secuencia simple llega a la meta", () => {
    expect(runProgram(level("k1-recto"), [A, A]).outcome).toBe("meta");
    expect(runProgram(level("k1-recto"), [A]).outcome).toBe("sin-terminar");
  });
  it("avanzar contra un muro es un choque y se detiene ahí", () => {
    const r = runProgram(level("k1-recto"), [A, A, A]);
    expect(r.outcome).toBe("choque");
    expect(r.trace.at(-1)?.kind).toBe("crash");
  });
  it("esquina con giro a la derecha", () => {
    expect(runProgram(level("k2-esquina"), [A, A, R, A, A]).outcome).toBe("meta");
    expect(runProgram(level("k2-esquina"), [A, A, L, A]).outcome).toBe("choque");
  });
  it("la repetición resuelve la escalera con 6 bloques", () => {
    const prog: Block[] = [A, { op: "repetir", times: 3, body: [R, A, L, A] }];
    expect(countBlocks(prog)).toBe(6);
    expect(runProgram(level("k3-escalera"), prog).outcome).toBe("meta");
  });
  it("llegar sin encender las estrellas no cuenta", () => {
    expect(runProgram(level("k4-luces"), [A, A, A, A]).outcome).toBe("sin-terminar");
    const r = runProgram(level("k4-luces"), [{ op: "repetir", times: 2, body: [A, { op: "luz" }, A] }]);
    expect(r.outcome).toBe("meta");
    expect(r.starsLit).toBe(2);
  });
  it("condición + bucle hasta la meta (sensor de camino)", () => {
    const prog: Block[] = [{ op: "hasta-meta", body: [{ op: "si-camino", then: [A], else: [R] }] }];
    expect(runProgram(level("k5-sensor"), prog).outcome).toBe("meta");
  });
  it("un bucle sin fin se corta por límite", () => {
    const prog: Block[] = [{ op: "hasta-meta", body: [R] }];
    expect(runProgram(level("k5-sensor"), prog).outcome).toBe("limite");
    expect(runProgram(level("k5-sensor"), [{ op: "hasta-meta", body: [] }]).outcome).toBe("limite");
  });
});

describe("laberinto (Arena Maze)", () => {
  it("el generador produce un laberinto perfecto: todo alcanzable y paredes coherentes", () => {
    const m = generateMaze(8, 6, 42);
    for (let y = 0; y < m.height; y++)
      for (let x = 0; x < m.width; x++) {
        expect(shortestPath(m, (cx, cy, d) => hasWall(m, cx, cy, d), m.start, { x, y })).not.toBeNull();
        if (x < m.width - 1) expect(hasWall(m, x, y, 1)).toBe(hasWall(m, x + 1, y, 3));
      }
    // Perfecto ⇒ árbol: aristas abiertas = celdas − 1.
    let open = 0;
    for (let i = 0; i < m.walls.length; i++) for (const d of [1, 2] as Dir[]) if (!(m.walls[i]! & (1 << d))) open++;
    expect(open).toBe(m.width * m.height - 1);
  });

  it("es reproducible con la semilla", () => {
    expect(generateMaze(6, 6, 7).walls).toEqual(generateMaze(6, 6, 7).walls);
  });

  it("los seguidores de pared y DFS resuelven laberintos perfectos", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const m = generateMaze(7, 7, seed);
      for (const alg of ["mano-izquierda", "mano-derecha", "dfs"] as const) {
        expect(runMaze(m, alg).outcome, `${alg} semilla ${seed}`).toBe("meta");
      }
    }
  });

  it("DFS + BFS: la segunda pasada usa la ruta óptima", () => {
    const m = generateMaze(6, 6, 11, 4);
    const r = runMaze(m, "dfs-luego-bfs");
    expect(r.outcome).toBe("meta");
    expect(r.metrics.finalRunMoves).toBe(r.metrics.optimal);
  });

  it("con la meta dentro de una isla, los seguidores de pared dan vueltas y DFS sí llega", () => {
    // Meta en el centro de un anillo: la pared izquierda nunca conduce hacia adentro.
    const m = mazeFromRows(
      ["#########", "#       #", "# ##### #", "# #   # #", "# # # # #", "# #   # #", "# # ### #", "#       #", "#########"],
      { x: 2, y: 2 },
    );
    expect(runMaze(m, "mano-izquierda", { maxSteps: 400 }).outcome).toBe("limite-de-pasos");
    expect(runMaze(m, "mano-derecha", { maxSteps: 400 }).outcome).toBe("limite-de-pasos");
    expect(runMaze(m, "dfs").outcome).toBe("meta");
    const r = runMaze(m, "dfs-luego-bfs");
    expect(r.outcome).toBe("meta");
    expect(r.metrics.finalRunMoves).toBe(r.metrics.optimal);
  });

  it("votar por mayoría reduce el error de lectura (binomial)", () => {
    expect(majorityError(0.05, 1)).toBeCloseTo(0.05, 12);
    expect(majorityError(0.05, 3)).toBeCloseTo(3 * 0.05 ** 2 * 0.95 + 0.05 ** 3, 12);
    expect(majorityError(0.05, 4)).toBeCloseTo(majorityError(0.05, 5), 12); // se fuerza impar
    expect(majorityError(0.05, 5)).toBeLessThan(0.002);
  });
});
