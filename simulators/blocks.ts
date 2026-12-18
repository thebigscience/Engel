/**
 * Intérprete de programas por bloques para la Arena Kids (simulador `blocks`, v1).
 *
 * El programa es un árbol de bloques (no texto): avanzar, girar, repetir N veces,
 * "si hay camino adelante… si no…", "repetir hasta llegar a la meta", encender la luz.
 * El intérprete es determinista y produce una traza paso a paso que la interfaz anima:
 * el robot hace exactamente lo que dice el programa, incluidos los errores (chocar).
 * Límite de pasos para que un bucle infinito no congele la página.
 */
export type Heading = 0 | 1 | 2 | 3; // 0=arriba, 1=derecha, 2=abajo, 3=izquierda
const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;

export type Block =
  | { op: "avanzar" }
  | { op: "izquierda" }
  | { op: "derecha" }
  | { op: "luz" }
  | { op: "repetir"; times: number; body: Block[] }
  | { op: "si-camino"; then: Block[]; else: Block[] }
  | { op: "hasta-meta"; body: Block[] };

export interface Level {
  id: string;
  title: string;
  /** Filas del tablero: '#' muro, '.' piso, 'S' salida, 'M' meta, '*' estrella (encender luz ahí). */
  rows: string[];
  startHeading: Heading;
  /** Bloques disponibles en la paleta (aprendizaje progresivo). */
  palette: Block["op"][];
  /** Máximo de bloques sugerido (reto opcional, no obligatorio). */
  par?: number;
  hint: string;
}

export interface World {
  width: number;
  height: number;
  walls: Set<string>;
  stars: Set<string>;
  start: { x: number; y: number; heading: Heading };
  goal: { x: number; y: number };
}

export function parseLevel(level: Level): World {
  const walls = new Set<string>();
  const stars = new Set<string>();
  let start = { x: 0, y: 0, heading: level.startHeading };
  let goal = { x: 0, y: 0 };
  level.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === "#") walls.add(`${x},${y}`);
      if (ch === "*") stars.add(`${x},${y}`);
      if (ch === "S") start = { x, y, heading: level.startHeading };
      if (ch === "M") goal = { x, y };
    }),
  );
  return { width: level.rows[0]!.length, height: level.rows.length, walls, stars, start, goal };
}

export type StepKind = "move" | "turn" | "light" | "check" | "crash";
export interface TraceStep {
  kind: StepKind;
  x: number;
  y: number;
  heading: Heading;
  lit: string[];
  /** Ruta del bloque que se ejecuta (índices), para resaltarlo en la interfaz. */
  path: number[];
  note?: string;
}

export type RunOutcome = "meta" | "choque" | "sin-terminar" | "limite";

export interface RunResult {
  outcome: RunOutcome;
  trace: TraceStep[];
  starsLit: number;
  starsTotal: number;
  blocksUsed: number;
}

export const MAX_STEPS = 300;

export function countBlocks(program: readonly Block[]): number {
  return program.reduce((n, b) => {
    if (b.op === "repetir" || b.op === "hasta-meta") return n + 1 + countBlocks(b.body);
    if (b.op === "si-camino") return n + 1 + countBlocks(b.then) + countBlocks(b.else);
    return n + 1;
  }, 0);
}

class Stop extends Error {
  constructor(public outcome: RunOutcome) {
    super(outcome);
  }
}

export function runProgram(level: Level, program: readonly Block[]): RunResult {
  const w = parseLevel(level);
  let { x, y, heading } = w.start;
  const lit = new Set<string>();
  const trace: TraceStep[] = [];
  const free = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < w.width && cy < w.height && !w.walls.has(`${cx},${cy}`);
  const atGoal = () => x === w.goal.x && y === w.goal.y;
  const push = (kind: StepKind, path: number[], note?: string) => {
    trace.push({ kind, x, y, heading, lit: [...lit], path, ...(note ? { note } : {}) });
    if (trace.length >= MAX_STEPS) throw new Stop("limite");
  };

  function exec(blocks: readonly Block[], prefix: number[]) {
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i]!;
      const path = [...prefix, i];
      switch (b.op) {
        case "avanzar": {
          const nx = x + DX[heading];
          const ny = y + DY[heading];
          if (!free(nx, ny)) {
            push("crash", path, "¡Hay un muro enfrente!");
            throw new Stop("choque");
          }
          x = nx;
          y = ny;
          push("move", path);
          break;
        }
        case "izquierda":
          heading = ((heading + 3) % 4) as Heading;
          push("turn", path);
          break;
        case "derecha":
          heading = ((heading + 1) % 4) as Heading;
          push("turn", path);
          break;
        case "luz":
          if (w.stars.has(`${x},${y}`)) lit.add(`${x},${y}`);
          push("light", path);
          break;
        case "repetir":
          for (let k = 0; k < Math.max(0, Math.min(20, Math.floor(b.times))); k++) exec(b.body, path);
          break;
        case "si-camino": {
          const open = free(x + DX[heading], y + DY[heading]);
          push("check", path, open ? "Hay camino" : "No hay camino");
          exec(open ? b.then : b.else, [...path, open ? 0 : 1]);
          break;
        }
        case "hasta-meta":
          while (!atGoal()) {
            const before = trace.length;
            exec(b.body, path);
            // Un cuerpo vacío o sin acciones repetiría para siempre.
            if (trace.length === before) throw new Stop("limite");
          }
          break;
      }
    }
  }

  let outcome: RunOutcome;
  try {
    exec(program, []);
    outcome = atGoal() ? "meta" : "sin-terminar";
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    outcome = e.outcome === "limite" && atGoal() ? "meta" : e.outcome;
  }
  // Llegar a la meta solo cuenta si se encendieron todas las estrellas.
  if (outcome === "meta" && lit.size < w.stars.size) outcome = "sin-terminar";
  return { outcome, trace, starsLit: lit.size, starsTotal: w.stars.size, blocksUsed: countBlocks(program) };
}

/** Niveles progresivos de la Arena Kids: secuencia → giros → repetición → condición → bucle. */
export const KIDS_LEVELS: Level[] = [
  {
    id: "k1-recto",
    title: "Camino recto",
    rows: ["#####", "#S.M#", "#####"],
    startHeading: 1,
    palette: ["avanzar"],
    par: 2,
    hint: "Cuenta las casillas hasta la meta.",
  },
  {
    id: "k2-esquina",
    title: "Una esquina",
    rows: ["#####", "#S..#", "###.#", "###M#", "#####"],
    startHeading: 1,
    palette: ["avanzar", "izquierda", "derecha"],
    par: 5,
    hint: "Avanza hasta la esquina y gira hacia la meta.",
  },
  {
    id: "k3-escalera",
    title: "Escalera",
    rows: ["#######", "#S.####", "##..###", "###..##", "####.M#", "#######"],
    startHeading: 1,
    palette: ["avanzar", "izquierda", "derecha", "repetir"],
    par: 6,
    hint: "El mismo dibujo se repite: avanzar, girar, avanzar, girar…",
  },
  {
    id: "k4-luces",
    title: "Enciende las luces",
    rows: ["#######", "#S*.*M#", "#######"],
    startHeading: 1,
    palette: ["avanzar", "luz", "repetir"],
    par: 4,
    hint: "En cada estrella usa el bloque de luz.",
  },
  {
    id: "k5-sensor",
    title: "¿Hay camino?",
    rows: ["#######", "#S...##", "####.##", "#M...##", "#######"],
    startHeading: 1,
    palette: ["avanzar", "izquierda", "derecha", "si-camino", "hasta-meta"],
    par: 4,
    hint: "Tu robot no sabe cuántas casillas hay: deja que su sensor decida en cada casilla.",
  },
];
