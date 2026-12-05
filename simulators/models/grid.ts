/**
 * Algoritmos sobre cuadrículas (Rescue Maze): búsqueda, propagación, exploración y grafos.
 *
 * Cada modelo EJECUTA el algoritmo completo y registra cada paso; el parámetro «paso» solo
 * elige qué instante se muestra. Así el estudiante avanza, retrocede y compara algoritmos
 * sobre el mismo mapa, viendo la estructura de datos (pila, cola o cola de prioridad) real.
 *
 * Los mapas son escenarios de aprendizaje, no laberintos oficiales de competencia.
 */
import { defineModel, flag, out } from "./types";

export const CELL = {
  free: 0,
  wall: 1,
  visited: 2,
  frontier: 3,
  path: 4,
  start: 5,
  goal: 6,
  current: 7,
  unknown: 8,
  hidden: 9,
  robot: 10,
} as const;

export interface GridMap {
  id: string;
  name: string;
  rows: string[];
}

/** «#» pared, «.» libre, «S» inicio, «G» meta, «2»–«9» costo del terreno, «x» obstáculo oculto (solo se descubre al llegar al lado). */
export const MAPS: GridMap[] = [
  {
    id: "pasillos",
    name: "Pasillos",
    rows: ["#########", "#S..#...#", "#.#.#.#.#", "#.#...#.#", "#.#####.#", "#...#...#", "###.#.#.#", "#.....#G#", "#########"],
  },
  {
    id: "terrenos",
    name: "Terrenos con costo",
    rows: ["#########", "#S......#", "#.5555..#", "#.5##5..#", "#.5#G5..#", "#.5#.5..#", "#.......#", "#########"],
  },
  {
    id: "isla",
    name: "Meta en una isla",
    rows: ["#########", "#S......#", "#.#####.#", "#.#...#.#", "#.#.G.#.#", "#.#...#.#", "#.......#", "#########"],
  },
  {
    id: "abierto",
    name: "Sala abierta",
    rows: ["###########", "#S........#", "#.........#", "#...###...#", "#.....#...#", "#.....#..G#", "###########"],
  },
  {
    id: "obstaculo",
    name: "Obstáculo inesperado",
    rows: ["#########", "#S......#", "#.####x.#", "#.#..#..#", "#.#..#.##", "#......G#", "#########"],
  },
];

export const MAP_CHOICES = MAPS.map((m, i) => ({ value: i, label: m.name }));

interface Parsed {
  w: number;
  h: number;
  wall: boolean[];
  hidden: boolean[];
  cost: number[];
  start: number;
  goal: number;
}

export function parseMap(m: GridMap): Parsed {
  const h = m.rows.length;
  const w = m.rows[0]!.length;
  const wall: boolean[] = [];
  const hidden: boolean[] = [];
  const cost: number[] = [];
  let start = 0;
  let goal = 0;
  m.rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const i = y * w + x;
      wall.push(ch === "#");
      hidden.push(ch === "x");
      cost.push(/[2-9]/.test(ch) ? Number(ch) : 1);
      if (ch === "S") start = i;
      if (ch === "G") goal = i;
    }),
  );
  return { w, h, wall, hidden, cost, start, goal };
}

const neighbors = (g: Parsed, i: number, blocked: (j: number) => boolean): number[] => {
  const x = i % g.w;
  const y = Math.floor(i / g.w);
  const out: number[] = [];
  // Orden fijo: norte, este, sur, oeste (el mismo que usa el robot del curso).
  for (const [dx, dy] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue;
    const j = ny * g.w + nx;
    if (!blocked(j)) out.push(j);
  }
  return out;
};

const label = (g: Parsed, i: number) => `(${i % g.w},${Math.floor(i / g.w)})`;
const manhattan = (g: Parsed, a: number, b: number) => Math.abs((a % g.w) - (b % g.w)) + Math.abs(Math.floor(a / g.w) - Math.floor(b / g.w));

export type SearchAlgo = 0 | 1 | 2 | 3 | 4;
export const ALGO_NAMES = ["BFS (cola)", "DFS (pila)", "Dijkstra (cola de prioridad por costo)", "A* (costo + heurística)", "Voraz (solo heurística)"];

interface SearchStep {
  current: number;
  visited: Set<number>;
  frontier: number[];
}

export interface SearchTrace {
  steps: SearchStep[];
  path: number[];
  cost: number;
  expanded: number;
}

/** Ejecuta la búsqueda completa y guarda una instantánea por nodo expandido. */
export function search(g: Parsed, algo: SearchAlgo, weight = 1): SearchTrace {
  const blocked = (j: number) => g.wall[j]! || g.hidden[j]!;
  const came = new Map<number, number>();
  const dist = new Map<number, number>([[g.start, 0]]);
  const visited = new Set<number>();
  // Frontera explícita: lista de [nodo, prioridad, orden de llegada].
  let frontier: [number, number, number][] = [[g.start, 0, 0]];
  let order = 1;
  const steps: SearchStep[] = [];
  const h = (i: number) => manhattan(g, i, g.goal);
  while (frontier.length) {
    let pick: number;
    if (algo === 0)
      pick = 0; // cola: el más antiguo
    else if (algo === 1)
      pick = frontier.length - 1; // pila: el más reciente
    else {
      pick = 0;
      for (let k = 1; k < frontier.length; k++) {
        const a = frontier[k]!;
        const b = frontier[pick]!;
        if (a[1] < b[1] || (a[1] === b[1] && a[2] < b[2])) pick = k;
      }
    }
    const [cur] = frontier[pick]!;
    frontier.splice(pick, 1);
    if (visited.has(cur)) continue;
    visited.add(cur);
    steps.push({
      current: cur,
      visited: new Set(visited),
      frontier: frontier.map((f) => f[0]),
    });
    if (cur === g.goal) break;
    for (const nb of neighbors(g, cur, blocked)) {
      if (visited.has(nb)) continue;
      const nd = dist.get(cur)! + g.cost[nb]!;
      if (algo <= 1) {
        if (dist.has(nb) && algo === 0) continue;
        if (algo === 1 && frontier.some((f) => f[0] === nb)) frontier = frontier.filter((f) => f[0] !== nb);
        dist.set(nb, nd);
        came.set(nb, cur);
        frontier.push([nb, 0, order++]);
      } else if (!dist.has(nb) || nd < dist.get(nb)!) {
        dist.set(nb, nd);
        came.set(nb, cur);
        const pr = algo === 2 ? nd : algo === 3 ? nd + weight * h(nb) : h(nb);
        frontier = frontier.filter((f) => f[0] !== nb);
        frontier.push([nb, pr, order++]);
      }
    }
    steps[steps.length - 1]!.frontier = frontier.map((f) => f[0]);
  }
  const path: number[] = [];
  if (visited.has(g.goal)) {
    for (let c: number | undefined = g.goal; c !== undefined; c = came.get(c)) path.unshift(c);
  }
  const cost = path.slice(1).reduce((a, i) => a + g.cost[i]!, 0);
  return { steps, path, cost, expanded: visited.size };
}

function paint(g: Parsed, fill: (i: number) => number): number[] {
  return Array.from({ length: g.w * g.h }, (_, i) => (g.wall[i] ? CELL.wall : fill(i)));
}

const stepParam = {
  id: "step",
  label: "Paso que se muestra",
  unit: "",
  min: 0,
  max: 80,
  step: 1,
  value: 0,
} as const;

export const gridSearch = defineModel({
  id: "grid-search",
  title: "Búsqueda de rutas en una cuadrícula",
  visual: "grid",
  params: [
    {
      id: "map",
      label: "Mapa",
      unit: "",
      min: 0,
      max: MAPS.length - 1,
      step: 1,
      value: 0,
      choices: MAP_CHOICES.slice(0, 4),
    },
    {
      id: "algo",
      label: "Algoritmo",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ALGO_NAMES.map((l, i) => ({ value: i, label: l })),
    },
    { ...stepParam },
    {
      id: "weight",
      label: "Peso de la heurística (A*)",
      unit: "",
      min: 0,
      max: 3,
      step: 0.5,
      value: 1,
    },
  ],
  formula: [
    "BFS: saca de la COLA el nodo más antiguo → explora por niveles",
    "DFS: saca de la PILA el nodo más reciente → sigue una rama hasta el fondo",
    "Dijkstra: saca el de menor costo acumulado g(n)",
    "A*: saca el de menor f(n) = g(n) + w·h(n), con h = distancia Manhattan a la meta",
  ],
  assumptions:
    "Movimiento en 4 direcciones; costo de entrar a una celda = su número (1 si no tiene). Con w ≤ 1 la heurística Manhattan no sobreestima y A* encuentra la ruta de menor costo; con w > 1 puede no hacerlo.",
  compute: ({ map, algo, step, weight }) => {
    const g = parseMap(MAPS[map]!);
    const tr = search(g, algo as SearchAlgo, weight);
    const k = Math.min(step, tr.steps.length - 1);
    const st = tr.steps[k]!;
    const done = k === tr.steps.length - 1;
    const onPath = new Set(done ? tr.path : []);
    const front = new Set(st.frontier);
    const cells = paint(g, (i) =>
      i === g.start ? CELL.start : i === g.goal ? CELL.goal : i === st.current ? CELL.current : onPath.has(i) ? CELL.path : st.visited.has(i) ? CELL.visited : front.has(i) ? CELL.frontier : CELL.free,
    );
    const fr = st.frontier.slice(algo === 1 ? -6 : 0, algo === 1 ? undefined : 6).map((i) => label(g, i));
    return {
      outputs: [
        out("expanded", "Celdas expandidas", "", st.visited.size, 0),
        out("frontier", "Tamaño de la frontera", "", st.frontier.length, 0),
        {
          id: "fr",
          label: algo === 1 ? "Pila (tope a la derecha)" : algo === 0 ? "Cola (sale la de la izquierda)" : "Frontera",
          unit: "",
          value: st.frontier.length,
          text: fr.length ? fr.join(" ") + (st.frontier.length > 6 ? " …" : "") : "vacía",
        },
        out("len", "Pasos de la ruta encontrada", "", done ? Math.max(0, tr.path.length - 1) : 0, 0, done ? {} : { text: "aún buscando" }),
        out("cost", "Costo de la ruta", "", done ? tr.cost : 0, 0, done ? {} : { text: "aún buscando" }),
        out("total", "Expansiones totales del algoritmo", "", tr.expanded, 0),
        flag("done", "Estado", done, "Terminó", "En curso"),
      ],
      draw: { w: g.w, h: g.h, cells, costs: g.cost },
      say: `Paso ${k} de ${tr.steps.length - 1}: expande ${label(g, st.current)}.`,
    };
  },
});

/** Flood fill: distancias desde la meta (lo que usan robots de laberinto para decidir). */
export function floodFill(g: Parsed, blocked: (j: number) => boolean): number[] {
  const d = new Array<number>(g.w * g.h).fill(Infinity);
  d[g.goal] = 0;
  const q = [g.goal];
  while (q.length) {
    const c = q.shift()!;
    for (const nb of neighbors(g, c, blocked))
      if (d[nb] === Infinity) {
        d[nb] = d[c]! + 1;
        q.push(nb);
      }
  }
  return d;
}

export const floodFillModel = defineModel({
  id: "flood-fill",
  title: "Flood fill: propagar distancias desde la meta",
  visual: "grid",
  params: [
    {
      id: "map",
      label: "Mapa",
      unit: "",
      min: 0,
      max: MAPS.length - 1,
      step: 1,
      value: 0,
      choices: MAP_CHOICES.slice(0, 4),
    },
    {
      id: "wave",
      label: "Ola de propagación",
      unit: "",
      min: 0,
      max: 40,
      step: 1,
      value: 0,
    },
  ],
  formula: ["d(meta) = 0", "cada vecino libre sin número recibe d(celda) + 1", "el robot avanza siempre hacia el vecino con número menor"],
  assumptions: "Propagación en 4 direcciones sobre el mapa conocido; cada celda cuesta 1. Cuando el robot descubre una pared nueva se vuelve a propagar.",
  compute: ({ map, wave }) => {
    const g = parseMap(MAPS[map]!);
    const d = floodFill(g, (j) => g.wall[j]!);
    const shown = d.map((v) => (v <= wave ? v : -1));
    const startD = d[g.start]!;
    const cells = paint(g, (i) => (i === g.goal ? CELL.goal : i === g.start ? CELL.start : shown[i]! >= 0 ? CELL.visited : CELL.free));
    return {
      outputs: [
        out(
          "startD",
          "Distancia del inicio a la meta",
          "celdas",
          Number.isFinite(startD) && wave >= startD ? startD : 0,
          0,
          Number.isFinite(startD) && wave >= startD ? {} : { text: "la ola aún no llega" },
        ),
        out("reached", "Celdas numeradas", "", shown.filter((v) => v >= 0).length, 0),
      ],
      draw: { w: g.w, h: g.h, cells, labels: shown },
    };
  },
});

/** Robot que sigue una pared (mano derecha o izquierda) sobre la cuadrícula. */
export function wallFollow(g: Parsed, right: boolean, maxSteps = 200): { cells: number[]; reached: boolean; loop: boolean } {
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  let pos = g.start;
  let dir = 1;
  const cells = [pos];
  const seen = new Set<string>();
  const free = (i: number, d: number) => {
    const x = (i % g.w) + dirs[d]![0];
    const y = Math.floor(i / g.w) + dirs[d]![1];
    return x >= 0 && y >= 0 && x < g.w && y < g.h && !g.wall[y * g.w + x] ? y * g.w + x : -1;
  };
  for (let s = 0; s < maxSteps; s++) {
    if (pos === g.goal) return { cells, reached: true, loop: false };
    const key = `${pos}:${dir}`;
    if (seen.has(key)) return { cells, reached: false, loop: true };
    seen.add(key);
    const order = right ? [dir + 1, dir, dir + 3, dir + 2] : [dir + 3, dir, dir + 1, dir + 2];
    for (const o of order) {
      const nd = o % 4;
      const nx = free(pos, nd);
      if (nx >= 0) {
        dir = nd;
        pos = nx;
        cells.push(pos);
        break;
      }
    }
  }
  return { cells, reached: pos === g.goal, loop: false };
}

export const wallFollower = defineModel({
  id: "wall-follower",
  title: "Regla de la mano derecha o izquierda",
  visual: "grid",
  params: [
    {
      id: "map",
      label: "Mapa",
      unit: "",
      min: 0,
      max: MAPS.length - 1,
      step: 1,
      value: 0,
      choices: MAP_CHOICES.slice(0, 3),
    },
    {
      id: "hand",
      label: "Mano",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 1,
      choices: [
        { value: 1, label: "Derecha" },
        { value: 0, label: "Izquierda" },
      ],
    },
    {
      id: "step",
      label: "Movimiento que se muestra",
      unit: "",
      min: 0,
      max: 120,
      step: 1,
      value: 0,
    },
  ],
  formula: ["mano derecha: prueba girar a la derecha, luego recto, luego izquierda, luego media vuelta", "mano izquierda: el mismo orden, espejado"],
  assumptions:
    "El robot conoce solo las paredes de su celda. Si la meta está en una «isla» (sin pared conectada al borde por donde empieza), seguir una pared nunca llega: el robot entra en un ciclo.",
  compute: ({ map, hand, step }) => {
    const g = parseMap(MAPS[map]!);
    const run = wallFollow(g, hand === 1);
    const k = Math.min(step, run.cells.length - 1);
    const trail = new Set(run.cells.slice(0, k + 1));
    const pos = run.cells[k]!;
    const cells = paint(g, (i) => (i === pos ? CELL.robot : i === g.goal ? CELL.goal : i === g.start ? CELL.start : trail.has(i) ? CELL.visited : CELL.free));
    const finished = k === run.cells.length - 1;
    return {
      outputs: [
        out("moves", "Movimientos", "", k, 0),
        flag("reached", "Resultado", finished && run.reached, "Llegó a la meta", finished ? (run.loop ? "Ciclo: nunca llegará" : "No llegó") : "En camino"),
        out("total", "Movimientos hasta terminar", "", run.cells.length - 1, 0),
      ],
      draw: { w: g.w, h: g.h, cells },
      status: finished ? (run.reached ? "ok" : "bad") : undefined,
    };
  },
});

/** Exploración de un mapa desconocido: el robot solo sabe lo que ya vio (celdas vecinas). */
export function explore(g: Parsed, strategy: 0 | 1, returnHome: boolean) {
  const known = new Array<number>(g.w * g.h).fill(CELL.unknown);
  const see = (i: number) => {
    known[i] = g.wall[i] ? CELL.wall : CELL.free;
    for (const nb of neighbors(g, i, () => false)) known[nb] = g.wall[nb] ? CELL.wall : CELL.free;
  };
  let pos = g.start;
  see(pos);
  const visited = new Set([pos]);
  const trail = [pos];
  const stack = [pos];
  const bfsTo = (from: number, target: (i: number) => boolean): number[] => {
    const prev = new Map<number, number>([[from, -1]]);
    const q = [from];
    while (q.length) {
      const c = q.shift()!;
      if (target(c) && c !== from) {
        const p: number[] = [];
        for (let x = c; x !== from; x = prev.get(x)!) p.unshift(x);
        return p;
      }
      for (const nb of neighbors(g, c, (j) => known[j] !== CELL.free))
        if (!prev.has(nb)) {
          prev.set(nb, c);
          q.push(nb);
        }
    }
    return [];
  };
  for (let guard = 0; guard < 400; guard++) {
    let route: number[] = [];
    if (strategy === 0) {
      const next = neighbors(g, pos, (j) => known[j] !== CELL.free).find((j) => !visited.has(j));
      if (next !== undefined) {
        route = [next];
        stack.push(next);
      } else {
        stack.pop();
        const back = stack[stack.length - 1];
        if (back === undefined) break;
        route = [back];
      }
    } else {
      route = bfsTo(pos, (i) => known[i] === CELL.free && !visited.has(i));
      if (!route.length) break;
    }
    for (const r of route) {
      pos = r;
      visited.add(pos);
      see(pos);
      trail.push(pos);
    }
  }
  const exploredUntil = trail.length;
  if (returnHome && pos !== g.start) for (const r of bfsTo(pos, (i) => i === g.start)) trail.push(r);
  return { trail, exploredUntil, known, visited };
}

export const exploration = defineModel({
  id: "exploration",
  title: "Exploración de un laberinto desconocido",
  visual: "grid",
  params: [
    {
      id: "map",
      label: "Mapa",
      unit: "",
      min: 0,
      max: MAPS.length - 1,
      step: 1,
      value: 0,
      choices: MAP_CHOICES.slice(0, 4),
    },
    {
      id: "strategy",
      label: "Estrategia",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "DFS con retroceso (backtracking)" },
        { value: 1, label: "Frontera más cercana" },
      ],
    },
    {
      id: "ret",
      label: "Al terminar",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 1,
      choices: [
        { value: 1, label: "Regresar al inicio" },
        { value: 0, label: "Quedarse" },
      ],
    },
    {
      id: "step",
      label: "Movimiento que se muestra",
      unit: "",
      min: 0,
      max: 200,
      step: 1,
      value: 0,
    },
  ],
  formula: ["mapa de ocupación: desconocida / libre / pared", "frontera = celda libre conocida que aún no se visita", "regreso: BFS sobre las celdas conocidas"],
  assumptions: "El robot ve sus 4 vecinas al llegar a una celda, sin errores de sensor ni de posición. Con sensores reales cada celda tiene una probabilidad de estar ocupada.",
  compute: ({ map, strategy, ret, step }) => {
    const g = parseMap(MAPS[map]!);
    const run = explore(g, strategy as 0 | 1, ret === 1);
    const k = Math.min(step, run.trail.length - 1);
    // Reconstruye lo conocido hasta el paso k.
    const known = new Array<number>(g.w * g.h).fill(CELL.unknown);
    const vis = new Set<number>();
    for (let s = 0; s <= k; s++) {
      const c = run.trail[s]!;
      vis.add(c);
      known[c] = CELL.free;
      for (const nb of neighbors(g, c, () => false)) known[nb] = g.wall[nb] ? CELL.wall : CELL.free;
    }
    const pos = run.trail[k]!;
    const cells = known.map((v, i) => (i === pos ? CELL.robot : v === CELL.wall ? CELL.wall : v === CELL.unknown ? CELL.unknown : vis.has(i) ? CELL.visited : CELL.frontier));
    const freeTotal = g.wall.filter((w) => !w).length;
    const knownFree = known.filter((v) => v === CELL.free).length;
    const frontier = cells.filter((c) => c === CELL.frontier).length;
    return {
      outputs: [
        out("moves", "Movimientos", "", k, 0),
        out("known", "Celdas libres conocidas", "%", (100 * knownFree) / freeTotal, 0),
        out("visited", "Celdas visitadas", "", vis.size, 0),
        out("frontier", "Celdas de frontera", "", frontier, 0),
        out("total", "Movimientos para explorar todo", "", run.exploredUntil - 1, 0),
        flag("home", "Robot en el inicio", pos === g.start && k > 0, "Sí", "No"),
      ],
      draw: { w: g.w, h: g.h, cells },
    };
  },
});

export const replan = defineModel({
  id: "replan",
  title: "Replanificación ante un obstáculo nuevo",
  visual: "grid",
  params: [
    {
      id: "aware",
      label: "Cuando el sensor ve el obstáculo",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Sigue el plan original" },
        { value: 1, label: "Replanifica con BFS" },
      ],
    },
    {
      id: "step",
      label: "Movimiento que se muestra",
      unit: "",
      min: 0,
      max: 30,
      step: 1,
      value: 0,
    },
  ],
  formula: ["plan inicial: BFS con el mapa conocido", "si una celda del plan aparece ocupada → nuevo BFS desde la posición actual"],
  assumptions: "Mapa «Obstáculo inesperado»: una celda que el plan creía libre está bloqueada y solo se detecta desde la celda vecina.",
  compute: ({ aware, step }) => {
    const g = parseMap(MAPS[4]!);
    const known = { ...g, hidden: g.hidden.map(() => false) };
    const plan = search(known, 0).path;
    const trail = [g.start];
    let pos = g.start;
    let route = plan.slice(1);
    let replans = 0;
    let blockedAt = -1;
    for (let guard = 0; guard < 60 && pos !== g.goal; guard++) {
      const next = route[0];
      if (next === undefined) break;
      if (g.hidden[next]) {
        blockedAt = next;
        if (!aware) break;
        replans++;
        route = search({ ...g, start: pos }, 0).path.slice(1);
        continue;
      }
      pos = next;
      route = route.slice(1);
      trail.push(pos);
    }
    const k = Math.min(step, trail.length - 1);
    const cur = trail[k]!;
    const walked = new Set(trail.slice(0, k + 1));
    const planned = new Set(plan);
    const cells = paint(g, (i) =>
      i === cur ? CELL.robot : i === g.goal ? CELL.goal : g.hidden[i] && blockedAt === i && walked.size > 3 ? CELL.hidden : walked.has(i) ? CELL.visited : planned.has(i) ? CELL.path : CELL.free,
    );
    const finished = k === trail.length - 1;
    return {
      outputs: [
        out("moves", "Movimientos", "", k, 0),
        out("replans", "Replanificaciones", "", finished ? replans : 0, 0),
        flag("goal", "Resultado", finished && cur === g.goal, "Llegó a la meta", finished ? "Atorado frente al obstáculo" : "En camino"),
        out("plan", "Largo del plan inicial", "", plan.length - 1, 0),
      ],
      draw: { w: g.w, h: g.h, cells },
      status: finished ? (cur === g.goal ? "ok" : "bad") : undefined,
    };
  },
});

/** Grafo de celdas: nodos = celdas libres, aristas = vecinas libres. Nodos topológicos = no son pasillo recto. */
export function graphOf(g: Parsed) {
  const nodes: number[] = [];
  const adj = new Map<number, number[]>();
  for (let i = 0; i < g.w * g.h; i++) {
    if (g.wall[i]) continue;
    nodes.push(i);
    adj.set(
      i,
      neighbors(g, i, (j) => g.wall[j]!),
    );
  }
  const isCorridor = (i: number) => {
    const n = adj.get(i)!;
    if (n.length !== 2) return false;
    const [a, b] = n as [number, number];
    return a % g.w === b % g.w || Math.floor(a / g.w) === Math.floor(b / g.w);
  };
  const topo = nodes.filter((i) => !isCorridor(i) || i === g.start || i === g.goal);
  const edges = nodes.reduce((a, i) => a + adj.get(i)!.length, 0) / 2;
  return { nodes, adj, topo, edges };
}

export const mazeGraph = defineModel({
  id: "maze-graph",
  title: "Del laberinto al grafo: lista de adyacencia y mapa topológico",
  visual: "grid",
  params: [
    {
      id: "map",
      label: "Mapa",
      unit: "",
      min: 0,
      max: MAPS.length - 1,
      step: 1,
      value: 0,
      choices: MAP_CHOICES.slice(0, 4),
    },
    {
      id: "view",
      label: "Vista",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Cada celda es un nodo" },
        { value: 1, label: "Mapa topológico (solo lugares de decisión)" },
      ],
    },
    {
      id: "node",
      label: "Nodo seleccionado (número)",
      unit: "",
      min: 0,
      max: 40,
      step: 1,
      value: 0,
    },
  ],
  formula: ["lista de adyacencia: nodo → [vecinos conectados]", "nodo topológico: intersección, esquina, callejón, inicio o meta"],
  assumptions: "Conexiones en 4 direcciones; en la vista topológica los pasillos rectos se resumen en una sola arista.",
  compute: ({ map, view, node }) => {
    const g = parseMap(MAPS[map]!);
    const gr = graphOf(g);
    const list = view === 1 ? gr.topo : gr.nodes;
    const sel = list[Math.min(node, list.length - 1)]!;
    const nb = gr.adj.get(sel)!;
    const topoSet = new Set(gr.topo);
    const cells = paint(g, (i) =>
      i === sel ? CELL.current : nb.includes(i) ? CELL.frontier : view === 1 && topoSet.has(i) ? CELL.path : i === g.goal ? CELL.goal : i === g.start ? CELL.start : CELL.free,
    );
    const kind = nb.length >= 3 ? "intersección" : nb.length === 1 ? "callejón sin salida" : nb.length === 0 ? "aislada" : topoSet.has(sel) ? "esquina" : "pasillo";
    return {
      outputs: [
        {
          id: "sel",
          label: "Nodo",
          unit: "",
          value: sel,
          text: `${label(g, sel)}: ${kind}`,
        },
        {
          id: "adj",
          label: "Vecinos (lista de adyacencia)",
          unit: "",
          value: nb.length,
          text: nb.map((i) => label(g, i)).join(" ") || "ninguno",
        },
        out("degree", "Grado del nodo", "", nb.length, 0),
        out("nodes", "Nodos del grafo", "", list.length, 0),
        out("edges", "Aristas (cuadrícula)", "", gr.edges, 0),
      ],
      draw: { w: g.w, h: g.h, cells },
    };
  },
});

/** Estructuras de datos: la misma secuencia de operaciones en pila, cola y cola de prioridad. */
const OPS: [string, number][] = [
  ["meter", 5],
  ["meter", 2],
  ["meter", 8],
  ["sacar", 0],
  ["meter", 1],
  ["meter", 9],
  ["sacar", 0],
  ["sacar", 0],
];

export const dataStructures = defineModel({
  id: "data-structures",
  title: "Pila, cola y cola de prioridad",
  visual: "list",
  params: [
    {
      id: "kind",
      label: "Estructura",
      unit: "",
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Pila (LIFO)" },
        { value: 1, label: "Cola (FIFO)" },
        { value: 2, label: "Cola de prioridad (menor primero)" },
        { value: 3, label: "Conjunto (sin repetidos)" },
      ],
    },
    {
      id: "step",
      label: "Operaciones aplicadas",
      unit: "",
      min: 0,
      max: OPS.length,
      step: 1,
      value: 0,
    },
  ],
  formula: [
    "operaciones: meter 5, meter 2, meter 8, sacar, meter 1, meter 9, sacar, sacar",
    "pila: sale el último que entró · cola: el primero · prioridad: el menor · conjunto: no guarda repetidos ni orden de salida",
  ],
  assumptions: "Estructuras ideales sin límite de tamaño. En un conjunto «sacar» quita el menor elemento para que el resultado sea reproducible.",
  compute: ({ kind, step }) => {
    let items: number[] = [];
    const removed: number[] = [];
    for (const [op, v] of OPS.slice(0, step)) {
      if (op === "meter") {
        if (kind === 3 && items.includes(v)) continue;
        items.push(v);
      } else if (items.length) {
        let i = kind === 0 ? items.length - 1 : 0;
        if (kind >= 2) i = items.indexOf(Math.min(...items));
        removed.push(items[i]!);
        items = items.filter((_, j) => j !== i);
      }
    }
    const lastOp = step > 0 ? OPS[step - 1]! : null;
    return {
      outputs: [
        {
          id: "items",
          label: "Contenido",
          unit: "",
          value: items.length,
          text: items.length ? items.join(", ") : "vacía",
        },
        {
          id: "out",
          label: "Salieron, en orden",
          unit: "",
          value: removed.length,
          text: removed.join(", ") || "ninguno",
        },
        {
          id: "last",
          label: "Última operación",
          unit: "",
          value: step,
          text: lastOp ? `${lastOp[0]}${lastOp[0] === "meter" ? ` ${lastOp[1]}` : ""}` : "ninguna",
        },
        out(
          "removedSum",
          "Suma de los que salieron",
          "",
          removed.reduce((a, b) => a + b, 0),
          0,
        ),
        out("first", "Primer elemento que salió", "", removed[0] ?? 0, 0),
      ],
      draw: { items: items.join("|"), kind },
    };
  },
});

export const GRID_MODELS = [gridSearch, floodFillModel, wallFollower, exploration, replan, mazeGraph, dataStructures];
