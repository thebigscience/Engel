/**
 * Laberinto en cuadrícula para la Arena Maze (simulador `maze`, v1).
 *
 * Cada celda guarda sus paredes como máscara de bits: N=1, E=2, S=4, W=8. El robot ocupa
 * una celda y mira hacia una de las 4 direcciones. Sus sensores (frente, izquierda,
 * derecha) detectan si hay pared adyacente; con `sensorError` > 0 cada lectura se invierte
 * con esa probabilidad (semilla reproducible). Con `samples` > 1 el robot lee cada sensor
 * varias veces y decide por mayoría (filtro de votación): con error p y 3 lecturas, el
 * error efectivo baja a 3p²(1−p) + p³. Modelo discreto: no simula giros continuos
 * ni deslizamiento; eso se estudia en la Arena Line y en el laboratorio de cinemática.
 *
 * Algoritmos:
 * - Seguidor de pared (mano izquierda o derecha): funciona en laberintos sin ciclos que
 *   rodeen la meta (simplemente conexos); en laberintos con islas puede girar para siempre.
 * - Exploración en profundidad (DFS) con retroceso: construye un mapa con lo que sensa y
 *   garantiza visitar todo lo alcanzable.
 * - Ruta más corta (BFS) sobre el mapa conocido: óptima en número de celdas.
 */
import { mulberry32 } from "./random";

export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;
export type Dir = 0 | 1 | 2 | 3; // 0=N, 1=E, 2=S, 3=W
const BIT = [N, E, S, W] as const;
const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;

export interface Maze {
  width: number;
  height: number;
  walls: number[];
  start: { x: number; y: number; dir: Dir };
  goal: { x: number; y: number };
}

export const idx = (m: { width: number }, x: number, y: number) => y * m.width + x;

export function hasWall(m: Maze, x: number, y: number, d: Dir): boolean {
  return (m.walls[idx(m, x, y)]! & BIT[d]) !== 0;
}

function removeWall(m: Maze, x: number, y: number, d: Dir) {
  m.walls[idx(m, x, y)]! &= ~BIT[d];
  const nx = x + DX[d];
  const ny = y + DY[d];
  m.walls[idx(m, nx, ny)]! &= ~BIT[((d + 2) % 4) as Dir];
}

/** Laberinto perfecto (sin ciclos) por retroceso recursivo con semilla. */
export function generateMaze(width: number, height: number, seed: number, extraOpenings = 0): Maze {
  const rand = mulberry32(seed);
  const m: Maze = {
    width,
    height,
    walls: Array.from({ length: width * height }, () => N | E | S | W),
    start: { x: 0, y: 0, dir: 1 },
    goal: { x: width - 1, y: height - 1 },
  };
  const visited = new Array<boolean>(width * height).fill(false);
  const stack: [number, number][] = [[0, 0]];
  visited[0] = true;
  while (stack.length) {
    const [x, y] = stack.at(-1)!;
    const options = ([0, 1, 2, 3] as Dir[]).filter((d) => {
      const nx = x + DX[d];
      const ny = y + DY[d];
      return nx >= 0 && ny >= 0 && nx < width && ny < height && !visited[idx(m, nx, ny)];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = options[Math.floor(rand() * options.length)]!;
    removeWall(m, x, y, d);
    const nx = x + DX[d];
    const ny = y + DY[d];
    visited[idx(m, nx, ny)] = true;
    stack.push([nx, ny]);
  }
  // Aberturas extra: crean ciclos (laberinto imperfecto).
  for (let k = 0; k < extraOpenings; k++) {
    const x = Math.floor(rand() * (width - 1));
    const y = Math.floor(rand() * height);
    removeWall(m, x, y, 1);
  }
  return m;
}

/** Construye un laberinto desde un dibujo ASCII (para escenarios de prueba diseñados). */
export function mazeFromRows(rows: string[], goal: { x: number; y: number }): Maze {
  // Formato: celdas en posiciones impares; '#' pared, ' ' paso. (2w+1) × (2h+1).
  const height = (rows.length - 1) / 2;
  const width = (rows[0]!.length - 1) / 2;
  const m: Maze = { width, height, walls: new Array(width * height).fill(0), start: { x: 0, y: 0, dir: 1 }, goal };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cy = 2 * y + 1;
      const cx = 2 * x + 1;
      let w = 0;
      if (rows[cy - 1]![cx] === "#") w |= N;
      if (rows[cy]![cx + 1] === "#") w |= E;
      if (rows[cy + 1]![cx] === "#") w |= S;
      if (rows[cy]![cx - 1] === "#") w |= W;
      m.walls[idx(m, x, y)] = w;
    }
  }
  return m;
}

/** Ruta más corta (BFS) entre dos celdas usando la función de paredes dada. */
export function shortestPath(
  m: { width: number; height: number },
  wall: (x: number, y: number, d: Dir) => boolean,
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number }[] | null {
  const prev = new Map<number, number>();
  const start = idx(m, from.x, from.y);
  const target = idx(m, to.x, to.y);
  const queue = [start];
  prev.set(start, -1);
  while (queue.length) {
    const c = queue.shift()!;
    if (c === target) break;
    const x = c % m.width;
    const y = Math.floor(c / m.width);
    for (const d of [0, 1, 2, 3] as Dir[]) {
      if (wall(x, y, d)) continue;
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= m.width || ny >= m.height) continue;
      const n = idx(m, nx, ny);
      if (prev.has(n)) continue;
      prev.set(n, c);
      queue.push(n);
    }
  }
  if (!prev.has(target)) return null;
  const path: { x: number; y: number }[] = [];
  for (let c = target; c !== -1; c = prev.get(c)!) path.unshift({ x: c % m.width, y: Math.floor(c / m.width) });
  return path;
}

export type MazeAlgorithm = "mano-izquierda" | "mano-derecha" | "dfs" | "dfs-luego-bfs";
export type MazeAction = "avanzar" | "girar-izquierda" | "girar-derecha" | "media-vuelta" | "nada";

export interface Sensed {
  front: boolean;
  left: boolean;
  right: boolean;
}

export interface MazeFrame {
  step: number;
  x: number;
  y: number;
  dir: Dir;
  action: MazeAction;
  sensed: Sensed;
  phase: "explorando" | "regresando" | "ruta-optima" | "terminado";
}

export type MazeOutcome = "en-curso" | "meta" | "sin-salida" | "limite-de-pasos" | "choque";

export interface MazeRun {
  step(): MazeFrame;
  readonly frame: MazeFrame;
  readonly outcome: MazeOutcome;
  /** Paredes conocidas por el robot (−1 = desconocido) */
  readonly known: number[];
  readonly visits: number[];
  metrics(): { steps: number; uniqueCells: number; moves: number; optimal: number | null; finalRunMoves: number | null };
}

export interface MazeRunOptions {
  maxSteps?: number;
  /** Probabilidad de que una lectura de pared salga invertida (0–1). */
  sensorError?: number;
  seed?: number;
  /** Lecturas por sensor en cada decisión; se decide por mayoría (se fuerza impar). */
  samples?: number;
}

/** Probabilidad de error tras votar por mayoría con n lecturas independientes. */
export function majorityError(p: number, n: number): number {
  const k = Math.max(1, Math.floor(n)) | 1;
  let total = 0;
  for (let wrong = Math.floor(k / 2) + 1; wrong <= k; wrong++) total += binom(k, wrong) * p ** wrong * (1 - p) ** (k - wrong);
  return total;
}

function binom(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

export function createMazeRun(m: Maze, algorithm: MazeAlgorithm, opts: MazeRunOptions = {}): MazeRun {
  const { maxSteps = 2000, sensorError = 0, seed = 1, samples = 1 } = opts;
  const votes = Math.max(1, Math.floor(samples)) | 1; // impar para que no haya empates
  const rand = mulberry32(seed);
  let x = m.start.x;
  let y = m.start.y;
  let dir: Dir = m.start.dir;
  let steps = 0;
  let moves = 0;
  let outcome: MazeOutcome = "en-curso";
  const known = new Array<number>(m.width * m.height).fill(-1);
  const visits = new Array<number>(m.width * m.height).fill(0);
  visits[idx(m, x, y)] = 1;
  // DFS: pila de celdas para retroceder y conjunto de visitadas.
  const dfsStack: { x: number; y: number }[] = [{ x, y }];
  const seen = new Set<number>([idx(m, x, y)]);
  let phase: MazeFrame["phase"] = "explorando";
  let plan: { x: number; y: number }[] = [];
  let finalRunMoves: number | null = null;
  let finalStartMoves = 0;
  const optimal = shortestPath(m, (cx, cy, d) => hasWall(m, cx, cy, d), m.start, m.goal);

  const rel = (offset: number) => ((dir + offset + 4) % 4) as Dir;
  function sense(): Sensed {
    const read = (d: Dir) => {
      const truth = hasWall(m, x, y, d);
      let yes = 0;
      for (let i = 0; i < votes; i++) if (sensorError > 0 && rand() < sensorError ? !truth : truth) yes++;
      return yes * 2 > votes;
    };
    const s = { front: read(rel(0)), left: read(rel(-1)), right: read(rel(1)) };
    // El robot registra lo que cree ver (incluye la pared trasera solo si ya la conocía).
    let mask = known[idx(m, x, y)]! === -1 ? 0 : known[idx(m, x, y)]!;
    for (const [d, isWall] of [
      [rel(0), s.front],
      [rel(-1), s.left],
      [rel(1), s.right],
    ] as [Dir, boolean][]) {
      mask = isWall ? mask | BIT[d] : mask & ~BIT[d];
    }
    known[idx(m, x, y)] = mask;
    return s;
  }

  const knownWall = (cx: number, cy: number, d: Dir) => {
    const k = known[idx(m, cx, cy)]!;
    if (k === -1) return true;
    return (k & BIT[d]) !== 0;
  };

  function turnTowards(target: Dir): MazeAction {
    const diff = (target - dir + 4) % 4;
    if (diff === 0) return "avanzar";
    if (diff === 1) return "girar-derecha";
    if (diff === 3) return "girar-izquierda";
    return "media-vuelta";
  }

  function dirTo(nx: number, ny: number): Dir {
    for (const d of [0, 1, 2, 3] as Dir[]) if (x + DX[d] === nx && y + DY[d] === ny) return d;
    return dir;
  }

  // Tras girar hacia un pasaje abierto, el seguidor de pared debe avanzar (si no, giraría
  // en el sitio para siempre en zonas abiertas).
  let mustAdvance = false;

  function decide(s: Sensed): MazeAction {
    if (algorithm === "mano-izquierda" || algorithm === "mano-derecha") {
      if (mustAdvance && !s.front) {
        mustAdvance = false;
        return "avanzar";
      }
      mustAdvance = false;
      const left = algorithm === "mano-izquierda";
      if (left ? !s.left : !s.right) {
        mustAdvance = true;
        return left ? "girar-izquierda" : "girar-derecha";
      }
      if (!s.front) return "avanzar";
      if (left ? !s.right : !s.left) {
        mustAdvance = true;
        return left ? "girar-derecha" : "girar-izquierda";
      }
      return "media-vuelta";
    }
    // DFS: primero un vecino sin visitar (frente, izquierda, derecha); si no hay, retroceder
    // hacia la celda anterior de la pila (sin sacarla hasta llegar).
    if (phase === "explorando") {
      for (const off of [0, -1, 1, 2]) {
        const d = rel(off);
        const nx = x + DX[d];
        const ny = y + DY[d];
        if (!knownWall(x, y, d) && nx >= 0 && ny >= 0 && nx < m.width && ny < m.height && !seen.has(idx(m, nx, ny))) {
          return turnTowards(d);
        }
      }
      const back = dfsStack[dfsStack.length - 2];
      if (!back) return "nada";
      return turnTowards(dirTo(back.x, back.y));
    }
    if (phase === "regresando" || phase === "ruta-optima") {
      const next = plan[0];
      if (!next) return "nada";
      return turnTowards(dirTo(next.x, next.y));
    }
    return "nada";
  }

  let frame: MazeFrame = { step: 0, x, y, dir, action: "nada", sensed: { front: false, left: false, right: false }, phase };

  function step(): MazeFrame {
    if (outcome !== "en-curso") return frame;
    const s = sense();
    const action = decide(s);
    steps += 1;
    if (action === "girar-izquierda") dir = rel(-1);
    else if (action === "girar-derecha") dir = rel(1);
    else if (action === "media-vuelta") dir = rel(2);
    if (action === "avanzar") {
      if (hasWall(m, x, y, dir)) {
        outcome = "choque";
      } else {
        x += DX[dir];
        y += DY[dir];
        moves += 1;
        visits[idx(m, x, y)]! += 1;
        if (phase === "explorando" && (algorithm === "dfs" || algorithm === "dfs-luego-bfs")) {
          const id = idx(m, x, y);
          const back = dfsStack[dfsStack.length - 2];
          if (!seen.has(id)) {
            seen.add(id);
            dfsStack.push({ x, y });
          } else if (back && back.x === x && back.y === y) {
            dfsStack.pop(); // retroceso completado
          }
        }
        if ((phase === "regresando" || phase === "ruta-optima") && plan[0]?.x === x && plan[0]?.y === y) plan.shift();
      }
    } else if (action === "nada" && phase === "explorando") {
      // Exploración completa (el robot volvió al inicio de la pila).
      if (algorithm === "dfs") outcome = "sin-salida";
      else {
        const p = shortestPath(m, knownWall, { x, y }, m.goal);
        if (!p) outcome = "sin-salida";
        else {
          phase = "ruta-optima";
          plan = p.slice(1);
          finalStartMoves = moves;
        }
      }
    }

    const atGoal = x === m.goal.x && y === m.goal.y;
    if (outcome === "en-curso") {
      if (algorithm === "dfs-luego-bfs") {
        if (phase === "ruta-optima" && atGoal) {
          phase = "terminado";
          finalRunMoves = moves - finalStartMoves;
          outcome = "meta";
        }
      } else if (atGoal) {
        outcome = "meta";
      }
    }
    if (outcome === "en-curso" && steps >= maxSteps) outcome = "limite-de-pasos";
    frame = { step: steps, x, y, dir, action, sensed: s, phase };
    return frame;
  }

  return {
    step,
    get frame() {
      return frame;
    },
    get outcome() {
      return outcome;
    },
    known,
    visits,
    metrics() {
      return {
        steps,
        uniqueCells: visits.filter((v) => v > 0).length,
        moves,
        optimal: optimal ? optimal.length - 1 : null,
        finalRunMoves,
      };
    },
  };
}

export function runMaze(m: Maze, algorithm: MazeAlgorithm, opts?: MazeRunOptions) {
  const run = createMazeRun(m, algorithm, opts);
  while (run.outcome === "en-curso") run.step();
  return { outcome: run.outcome, metrics: run.metrics() };
}
