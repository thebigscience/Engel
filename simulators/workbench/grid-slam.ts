/**
 * SLAM de cuadrícula simplificado para un laberinto de celdas.
 *
 * El robot recorre un laberinto que no conoce (recorrido en profundidad que vuelve al inicio,
 * así que revisita celdas: cierre de ciclo). Cada orden «avanzar» puede fallar por
 * deslizamiento (la rueda patina y el robot no cambia de celda, pero la odometría cuenta el
 * avance). Después de cada acción, cuatro sensores dicen si hay pared al frente, a la
 * izquierda, a la derecha y atrás; cada lectura se equivoca con cierta probabilidad.
 *
 * Se comparan tres cosas:
 * 1. el entorno real (solo lo conoce el simulador);
 * 2. el mapa que se arma confiando en la odometría;
 * 3. SLAM con un filtro de partículas Rao-Blackwellizado (como FastSLAM): cada partícula
 *    guarda una hipótesis de pose y su propio mapa de paredes en log-odds. La partícula pesa
 *    más cuando sus lecturas coinciden con lo que su mapa ya sabía; se remuestrea cuando el
 *    número efectivo de partículas cae por debajo de la mitad.
 *
 * Simplificaciones declaradas: poses discretas (celda y una de 4 orientaciones), giros
 * exactos, el robot conoce el tamaño del laberinto y su celda inicial, ruido independiente y
 * el filtro conoce las probabilidades de deslizamiento y de error del sensor. No es un SLAM
 * métrico con lidar ni con cámara.
 */
import { mulberry32 } from "../random";

export type Dir = 0 | 1 | 2 | 3; // N, E, S, O
export type Action = "F" | "L" | "R";

const DX = [0, 1, 0, -1] as const;
const DY = [-1, 0, 1, 0] as const;
export const DIR_NAME = ["norte", "este", "sur", "oeste"] as const;
export const ACTION_NAME: Record<Action, string> = { F: "avanzar", L: "girar a la izquierda", R: "girar a la derecha" };

export interface Maze {
  id: string;
  label: string;
  w: number;
  h: number;
  /** Paredes por arista; ver edgeIndex. */
  walls: boolean[];
}

export interface Pose {
  x: number;
  y: number;
  d: Dir;
}

/**
 * Aristas: horizontales (h+1 renglones × w) y luego verticales (h renglones × (w+1)).
 * La arista horizontal (x, y) está arriba de la celda (x, y); la vertical (x, y), a su izquierda.
 */
export const edgeCount = (w: number, h: number) => (h + 1) * w + h * (w + 1);
const hEdge = (w: number, x: number, y: number) => y * w + x;
const vEdge = (w: number, h: number, x: number, y: number) => (h + 1) * w + y * (w + 1) + x;

export function edgeIndex(w: number, h: number, x: number, y: number, d: Dir): number {
  if (d === 0) return hEdge(w, x, y);
  if (d === 2) return hEdge(w, x, y + 1);
  if (d === 3) return vEdge(w, h, x, y);
  return vEdge(w, h, x + 1, y);
}

export function isBoundary(w: number, h: number, e: number): boolean {
  const nh = (h + 1) * w;
  if (e < nh) {
    const y = Math.floor(e / w);
    return y === 0 || y === h;
  }
  const x = (e - nh) % (w + 1);
  return x === 0 || x === w;
}

/** Segmento de una arista en coordenadas de celda (esquinas de la cuadrícula). */
export function edgeSegment(w: number, h: number, e: number): { x1: number; y1: number; x2: number; y2: number } {
  const nh = (h + 1) * w;
  if (e < nh) {
    const y = Math.floor(e / w);
    const x = e % w;
    return { x1: x, y1: y, x2: x + 1, y2: y };
  }
  const k = e - nh;
  const y = Math.floor(k / (w + 1));
  const x = k % (w + 1);
  return { x1: x, y1: y, x2: x, y2: y + 1 };
}

/** Lee un laberinto en ASCII: «+--+» paredes horizontales y «|» verticales; celdas de 3 caracteres. */
export function parseMaze(id: string, label: string, rows: readonly string[]): Maze {
  const h = (rows.length - 1) / 2;
  const w = (rows[0]!.length - 1) / 3;
  const walls = new Array<boolean>(edgeCount(w, h)).fill(false);
  for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) walls[hEdge(w, x, y)] = rows[2 * y]!.slice(3 * x + 1, 3 * x + 3) === "--";
  for (let y = 0; y < h; y++) for (let x = 0; x <= w; x++) walls[vEdge(w, h, x, y)] = rows[2 * y + 1]![3 * x] === "|";
  return { id, label, w, h, walls };
}

export const MAZES: readonly Maze[] = [
  parseMaze("pasillos", "Pasillos con un ciclo", [
    "+--+--+--+--+--+",
    "|     |        |",
    "+  +  +  +--+  +",
    "|  |     |     |",
    "+  +--+--+  +--+",
    "|  |        |  |",
    "+  +  +--+  +  +",
    "|     |        |",
    "+--+  +  +--+  +",
    "|        |     |",
    "+--+--+--+--+--+",
  ]),
  parseMaze("habitaciones", "Habitaciones abiertas", [
    "+--+--+--+--+--+",
    "|           |  |",
    "+  +--+--+  +  +",
    "|  |        |  |",
    "+  +  +--+--+  +",
    "|     |        |",
    "+--+  +  +  +--+",
    "|        |     |",
    "+  +--+--+--+  +",
    "|              |",
    "+--+--+--+--+--+",
  ]),
];

export const wallAt = (m: Maze, x: number, y: number, d: Dir) => m.walls[edgeIndex(m.w, m.h, x, y, d)]!;

/** Recorrido en profundidad desde (0, 0) mirando al sur que visita todas las celdas y vuelve al inicio. */
export function explorationRoute(m: Maze): Action[] {
  const seen = new Set<number>();
  const actions: Action[] = [];
  let heading: Dir = 2;
  const face = (d: Dir) => {
    const turn = (d - heading + 4) % 4;
    if (turn === 1) actions.push("R");
    else if (turn === 3) actions.push("L");
    else if (turn === 2) actions.push("R", "R");
    heading = d;
  };
  const visit = (x: number, y: number) => {
    seen.add(y * m.w + x);
    for (const d of [0, 1, 2, 3] as Dir[]) {
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || wallAt(m, x, y, d) || seen.has(ny * m.w + nx)) continue;
      face(d);
      actions.push("F");
      visit(nx, ny);
      face(((d + 2) % 4) as Dir);
      actions.push("F");
    }
  };
  visit(0, 0);
  return actions;
}

const turn = (d: Dir, a: Action): Dir => (a === "L" ? (((d + 3) % 4) as Dir) : a === "R" ? (((d + 1) % 4) as Dir) : d);
const inside = (m: { w: number; h: number }, x: number, y: number) => x >= 0 && y >= 0 && x < m.w && y < m.h;

export interface SlamOptions {
  maze: number;
  /** Probabilidad de que «avanzar» no mueva al robot (0–1). */
  slip: number;
  /** Probabilidad de que una lectura de pared salga al revés (0–1). */
  sensorErr: number;
  particles: number;
  seed: number;
}

export interface SlamStep {
  action: Action | null;
  slipped: boolean;
  truth: Pose;
  odom: Pose;
  best: Pose;
  /** Lecturas absolutas (N, E, S, O): true = pared. */
  reading: boolean[];
  /** Partículas por celda. */
  cloud: number[];
  /** Mapa de la mejor partícula: 1 pared, −1 libre, 0 desconocido. */
  slamMap: number[];
  odomMap: number[];
  ess: number;
  resampled: boolean;
}

export interface SlamRun {
  maze: Maze;
  steps: SlamStep[];
  /** Aristas que el robot sensó desde sus poses reales. */
  observed: boolean[];
  accSlam: number;
  accOdom: number;
  poseErrSlam: number;
  poseErrOdom: number;
  finalErrSlam: number;
  finalErrOdom: number;
  slips: number;
  resamples: number;
}

const L_MAX = 8;
const sigmoid = (l: number) => 1 / (1 + Math.exp(-l));
const toMap = (l: Float64Array) => Array.from(l, (v) => (v > 0.4 ? 1 : v < -0.4 ? -1 : 0));
const dist = (a: Pose, b: Pose) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

interface Particle {
  pose: Pose;
  map: Float64Array;
  w: number;
}

function initialMap(m: Maze): Float64Array {
  // El robot conoce el tamaño del laberinto: las aristas del perímetro empiezan como pared.
  const l = new Float64Array(edgeCount(m.w, m.h));
  for (let e = 0; e < l.length; e++) if (isBoundary(m.w, m.h, e)) l[e] = L_MAX;
  return l;
}

function sense(m: Maze, p: Pose, err: number, rnd: () => number): boolean[] {
  return ([0, 1, 2, 3] as Dir[]).map((d) => wallAt(m, p.x, p.y, d) !== rnd() < err);
}

function integrate(m: Maze, map: Float64Array, p: Pose, reading: readonly boolean[], lHit: number) {
  for (const d of [0, 1, 2, 3] as Dir[]) {
    const e = edgeIndex(m.w, m.h, p.x, p.y, d);
    if (isBoundary(m.w, m.h, e)) continue;
    map[e] = Math.max(-L_MAX, Math.min(L_MAX, map[e]! + (reading[d] ? lHit : -lHit)));
  }
}

export function runSlam(o: SlamOptions): SlamRun {
  const m = MAZES[Math.max(0, Math.min(MAZES.length - 1, Math.round(o.maze)))]!;
  const rnd = mulberry32(o.seed);
  const route = explorationRoute(m);
  const n = Math.max(1, Math.round(o.particles));
  const err = Math.min(0.45, Math.max(0, o.sensorErr));
  const errModel = Math.max(0.01, err);
  const lHit = Math.log((1 - errModel) / errModel);
  const slipModel = Math.min(0.9, Math.max(0, o.slip));

  const start: Pose = { x: 0, y: 0, d: 2 };
  let truth = { ...start };
  let odom = { ...start };
  const odomMap = initialMap(m);
  let parts: Particle[] = Array.from({ length: n }, () => ({ pose: { ...start }, map: initialMap(m), w: 1 / n }));
  const observed = new Array<boolean>(edgeCount(m.w, m.h)).fill(false);
  const steps: SlamStep[] = [];
  let slips = 0;
  let resamples = 0;

  const record = (action: Action | null, slipped: boolean, reading: boolean[], ess: number, resampled: boolean) => {
    let bi = 0;
    for (let i = 1; i < parts.length; i++) if (parts[i]!.w > parts[bi]!.w) bi = i;
    const cloud = new Array<number>(m.w * m.h).fill(0);
    for (const p of parts) cloud[p.pose.y * m.w + p.pose.x]! += 1;
    steps.push({ action, slipped, truth: { ...truth }, odom: { ...odom }, best: { ...parts[bi]!.pose }, reading, cloud, slamMap: toMap(parts[bi]!.map), odomMap: toMap(odomMap), ess, resampled });
  };

  const observe = (reading: boolean[]) => {
    for (const d of [0, 1, 2, 3] as Dir[]) observed[edgeIndex(m.w, m.h, truth.x, truth.y, d)] = true;
    integrate(m, odomMap, odom, reading, lHit);
    let total = 0;
    for (const p of parts) {
      let lik = 1;
      for (const d of [0, 1, 2, 3] as Dir[]) {
        const pw = sigmoid(p.map[edgeIndex(m.w, m.h, p.pose.x, p.pose.y, d)]!);
        const pz = pw * (1 - errModel) + (1 - pw) * errModel;
        lik *= reading[d] ? pz : 1 - pz;
      }
      p.w *= lik;
      integrate(m, p.map, p.pose, reading, lHit);
      total += p.w;
    }
    if (!(total > 0)) for (const p of parts) p.w = 1 / parts.length;
    else for (const p of parts) p.w /= total;
    const ess = 1 / parts.reduce((s, p) => s + p.w * p.w, 0);
    return ess;
  };

  const resample = () => {
    // Remuestreo sistemático (baja varianza).
    const out: Particle[] = [];
    const step = 1 / n;
    let u = rnd() * step;
    let c = parts[0]!.w;
    let i = 0;
    for (let j = 0; j < n; j++) {
      while (u > c && i < parts.length - 1) c += parts[++i]!.w;
      const src = parts[i]!;
      out.push({ pose: { ...src.pose }, map: new Float64Array(src.map), w: 1 / n });
      u += step;
    }
    parts = out;
    resamples++;
  };

  const first = sense(m, truth, err, rnd);
  const ess0 = observe(first);
  record(null, false, first, ess0, false);

  const act = (a: Action): boolean => {
    let slipped = false;
    if (a === "F") {
      slipped = rnd() < o.slip;
      if (slipped) slips++;
      else truth = { ...truth, x: truth.x + DX[truth.d], y: truth.y + DY[truth.d] };
      const ox = odom.x + DX[odom.d];
      const oy = odom.y + DY[odom.d];
      if (inside(m, ox, oy)) odom = { ...odom, x: ox, y: oy };
      for (const p of parts) {
        if (rnd() < slipModel) continue;
        const nx = p.pose.x + DX[p.pose.d];
        const ny = p.pose.y + DY[p.pose.d];
        if (!inside(m, nx, ny)) continue;
        // Atravesar una pared que la partícula cree firme es poco probable.
        const pw = sigmoid(p.map[edgeIndex(m.w, m.h, p.pose.x, p.pose.y, p.pose.d)]!);
        p.w *= Math.max(0.02, 1 - pw);
        p.pose = { ...p.pose, x: nx, y: ny };
      }
    } else {
      truth = { ...truth, d: turn(truth.d, a) };
      odom = { ...odom, d: turn(odom.d, a) };
      for (const p of parts) p.pose = { ...p.pose, d: turn(p.pose.d, a) };
    }
    const reading = sense(m, truth, err, rnd);
    const ess = observe(reading);
    const resampled = ess < n / 2;
    record(a, slipped, reading, ess, resampled);
    if (resampled) resample();
    return slipped;
  };

  // El explorador sigue un recorrido planeado sobre el laberinto real y repite «avanzar» hasta
  // llegar a la siguiente celda (como un robot que avanza hasta ver la nueva celda con sus
  // sensores de pasillo). Cada repetición la cuenta la odometría como un avance más.
  for (const a of route) {
    if (a !== "F") act(a);
    else for (let tries = 0; tries < 6 && act("F"); tries++);
  }

  const accuracy = (map: number[]) => {
    let ok = 0;
    let total = 0;
    for (let e = 0; e < observed.length; e++) {
      if (!observed[e] || isBoundary(m.w, m.h, e)) continue;
      total++;
      if (map[e] === (m.walls[e] ? 1 : -1)) ok++;
    }
    return total ? (100 * ok) / total : 100;
  };
  const last = steps.at(-1)!;
  const mean = (f: (s: SlamStep) => number) => steps.reduce((s, x) => s + f(x), 0) / steps.length;
  return {
    maze: m,
    steps,
    observed,
    accSlam: accuracy(last.slamMap),
    accOdom: accuracy(last.odomMap),
    poseErrSlam: mean((s) => dist(s.best, s.truth)),
    poseErrOdom: mean((s) => dist(s.odom, s.truth)),
    finalErrSlam: dist(last.best, last.truth),
    finalErrOdom: dist(last.odom, last.truth),
    slips,
    resamples,
  };
}
