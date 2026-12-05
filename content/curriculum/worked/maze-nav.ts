/**
 * Ejemplos resueltos de Rescue Maze, secciones 3.5 (navegación y mapeo), 3.6 (visión para
 * rescate) y 3.7 (autonomía). Los laberintos son cuadrículas pequeñas definidas aquí; los
 * recorridos (mano derecha, BFS, DFS, flood fill, fronteras, localización) se ejecutan en código
 * y el texto reporta lo que ocurrió. Las letras y colores de las víctimas, y el tamaño de la
 * baldosa, los fijan las reglas vigentes: aquí son ejemplos.
 */
import { components, rgbToHsv, thresholdDark, type Img } from "@/simulators/models/vision";
import { deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu robot.";
const RULES = "Las letras, colores y tamaños oficiales los fijan las reglas vigentes.";

/* ---------- Laberintos en cuadrícula ---------- */

/** Direcciones: 0 = N, 1 = E, 2 = S, 3 = O. y crece hacia el norte. */
const DX = [0, 1, 0, -1];
const DY = [1, 0, -1, 0];
const DIR = ["N", "E", "S", "O"];
type Cell = string;
const cid = (x: number, y: number): Cell => `(${x},${y})`;
const xy = (c: Cell) => c.slice(1, -1).split(",").map(Number) as [number, number];
const ek = (a: Cell, b: Cell) => (a < b ? `${a}|${b}` : `${b}|${a}`);

interface Maze {
  w: number;
  h: number;
  open: Set<string>;
}

/** Conexiones abiertas escritas como "00-10 10-20" (x y de un dígito). */
function maze(w: number, h: number, edges: string): Maze {
  const open = new Set<string>();
  for (const e of edges.trim().split(/\s+/)) {
    const [a, b] = e.split("-") as [string, string];
    open.add(ek(cid(+a[0]!, +a[1]!), cid(+b[0]!, +b[1]!)));
  }
  return { w, h, open };
}

function allOpen(w: number, h: number): Maze {
  const parts: string[] = [];
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      if (x + 1 < w) parts.push(`${x}${y}-${x + 1}${y}`);
      if (y + 1 < h) parts.push(`${x}${y}-${x}${y + 1}`);
    }
  return maze(w, h, parts.join(" "));
}

const without = (m: Maze, edges: string): Maze => {
  const open = new Set(m.open);
  for (const e of edges.trim().split(/\s+/)) {
    const [a, b] = e.split("-") as [string, string];
    open.delete(ek(cid(+a[0]!, +a[1]!), cid(+b[0]!, +b[1]!)));
  }
  return { ...m, open };
};

function isOpen(m: Maze, c: Cell, d: number): boolean {
  const [x, y] = xy(c);
  const nx = x + DX[d]!;
  const ny = y + DY[d]!;
  if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) return false;
  return m.open.has(ek(c, cid(nx, ny)));
}

const step = (c: Cell, d: number): Cell => {
  const [x, y] = xy(c);
  return cid(x + DX[d]!, y + DY[d]!);
};

function neighbours(m: Maze, c: Cell, blocked: Set<Cell> = new Set()): Cell[] {
  return [0, 1, 2, 3].filter((d) => isOpen(m, c, d)).map((d) => step(c, d)).filter((n) => !blocked.has(n));
}

function cells(m: Maze): Cell[] {
  const out: Cell[] = [];
  for (let y = m.h - 1; y >= 0; y--) for (let x = 0; x < m.w; x++) out.push(cid(x, y));
  return out;
}

function bfs(m: Maze, from: Cell, blocked: Set<Cell> = new Set()) {
  const dist = new Map<Cell, number>([[from, 0]]);
  const parent = new Map<Cell, Cell>();
  const q = [from];
  const order: Cell[] = [];
  while (q.length) {
    const u = q.shift()!;
    order.push(u);
    for (const v of neighbours(m, u, blocked))
      if (!dist.has(v)) {
        dist.set(v, dist.get(u)! + 1);
        parent.set(v, u);
        q.push(v);
      }
  }
  const path = (to: Cell) => {
    const p = [to];
    while (p[0] !== from && parent.has(p[0]!)) p.unshift(parent.get(p[0]!)!);
    return p[0] === from ? p : [];
  };
  return { dist, order, path };
}

function dfsPath(m: Maze, from: Cell, to: Cell) {
  const seen = new Set<Cell>([from]);
  const stack = [from];
  let expanded = 0;
  while (stack.length) {
    const top = stack[stack.length - 1]!;
    if (top === to) break;
    const next = neighbours(m, top).find((n) => !seen.has(n));
    if (next) {
      seen.add(next);
      stack.push(next);
      expanded++;
    } else stack.pop();
  }
  return { path: stack, expanded };
}

/** Seguidor de pared: prioridades derecha/recto/izquierda/atrás (o la simétrica). */
function follow(m: Maze, start: Cell, heading: number, goal: Cell, hand: "derecha" | "izquierda", max = 200) {
  const turns = hand === "derecha" ? [1, 0, 3, 2] : [3, 0, 1, 2];
  let c = start;
  let d = heading;
  const seen = new Set<string>();
  const trail = [c];
  for (let moves = 0; moves < max; moves++) {
    if (c === goal) return { reached: true, moves, trail };
    const state = `${c}${d}`;
    if (seen.has(state)) return { reached: false, moves, trail };
    seen.add(state);
    const nd = turns.map((t) => (d + t) % 4).find((k) => isOpen(m, c, k))!;
    d = nd;
    c = step(c, d);
    trail.push(c);
  }
  return { reached: false, moves: max, trail };
}

const gridText = (m: Maze, val: (c: Cell) => string) =>
  Array.from({ length: m.h }, (_, r) => {
    const y = m.h - 1 - r;
    return Array.from({ length: m.w }, (_, x) => val(cid(x, y)).padStart(2, " ")).join(" ");
  }).join(" / ");

/** Laberinto de árbol de 4 × 3 (todas las paredes unidas): inicio (0,0), meta (3,2). */
const TREE = maze(4, 3, "00-01 01-02 02-12 12-11 11-21 21-22 22-32 00-10 10-20 20-30 30-31");
const TREE_EDGES = "(0,0)–(0,1)–(0,2)–(1,2)–(1,1)–(2,1)–(2,2)–(3,2); (0,0)–(1,0)–(2,0)–(3,0)–(3,1)";

/** Laberinto de 4 × 3 con ramas: dos intersecciones en T. */
const BRANCHED = maze(4, 3, "00-01 01-02 02-12 12-22 22-32 12-11 11-10 10-20 20-30 30-31 11-21");
const BRANCHED_EDGES = "(0,0)–(0,1)–(0,2)–(1,2)–(2,2)–(3,2); (1,2)–(1,1)–(2,1); (1,1)–(1,0)–(2,0)–(3,0)–(3,1)";

/* ---------- 3.5 Navegación ---------- */

function wallThreshold(): WorkedEntry {
  const [mu1, s1, mu2, s2] = [6, 1.5, 36, 3];
  const [hi1, lo2] = [mu1 + 3 * s1, mu2 - 3 * s2];
  const T = (hi1 + lo2) / 2;
  return ex({
    title: "Elegir el umbral de pared con la dispersión de las lecturas",
    problem: `Con pared junto al robot, el sensor lateral lee ${mu1} ± ${s1} cm (media ± desviación estándar). Sin pared, ve la siguiente a ${mu2} ± ${s2} cm. ¿Dónde pones el umbral y a cuántas desviaciones queda de cada caso?`,
    context: "Un buen umbral queda lejos de las dos nubes de lecturas, no pegado a una.",
    given: [`Con pared: μ = ${mu1} cm, σ = ${s1} cm`, `Sin pared: μ = ${mu2} cm, σ = ${s2} cm`],
    unknown: "Umbral y margen en desviaciones estándar.",
    assumptions: ["Lecturas aproximadamente normales: el 99.7 % cae a ±3σ.", ILUS],
    principle: "Intervalos de ±3σ; el umbral en medio del hueco entre ambos.",
    plan: "Calcular los intervalos, el hueco y su punto medio.",
    steps: [
      ["Con pared", `${mu1} ± 3·${s1} → hasta ${hi1} cm`],
      ["Sin pared", `${mu2} ± 3·${s2} → desde ${lo2} cm`],
      ["Umbral", `(${hi1} + ${lo2})/2 = ${f(T, 2)} cm`],
      ["Márgenes", `(${f(T, 2)} − ${mu1})/${s1} = ${f((T - mu1) / s1, 1)}σ; (${mu2} − ${f(T, 2)})/${s2} = ${f((mu2 - T) / s2, 1)}σ`],
    ],
    result: `Umbral de ${f(T, 1)} cm: queda a ${f((T - mu1) / s1, 1)}σ de las lecturas con pared y a ${f((mu2 - T) / s2, 1)}σ de las lecturas sin pared.`,
    check: `${hi1} < ${f(T, 1)} < ${lo2}: el umbral cae en el hueco entre los dos intervalos.`,
    meaning: "Medir μ y σ en la pista (no suponerlos) es lo que hace confiable la detección.",
    pitfall: "Poner el umbral justo encima de la lectura típica con pared: el ruido lo cruza a menudo.",
    variation: ["Si σ con pared subiera a 3 cm, ¿hasta dónde llegaría su intervalo?", `${mu1 + 9} cm: el hueco se reduce y el umbral debe recalcularse.`],
    value: T,
  });
}

function wallFollowP(): WorkedEntry {
  const [e0, v, dt] = [4, 15, 0.01];
  const sim = (kp: number) => {
    let e = e0;
    const at: number[] = [];
    for (let i = 1; i <= 300; i++) {
      const psi = Math.max(-45, Math.min(45, -kp * e));
      e += v * Math.sin(rad(psi)) * dt;
      if (i % 100 === 0) at.push(e);
    }
    return at;
  };
  const [low, high] = [0.5, 3];
  const a = sim(low);
  const b = sim(high);
  return ex({
    title: "Corregir la distancia a la pared con un control P",
    problem: `El robot sigue la pared izquierda a ${v} cm/s y arranca ${e0} cm más cerca de lo deseado. El rumbo que pide el control es ψ = −Kp·error. Compara Kp = ${low} y Kp = ${high} °/cm durante 3 s.`,
    context: "El error es la diferencia entre la distancia medida y la deseada; el control lo convierte en un giro.",
    given: [`Error inicial: ${e0} cm`, `v = ${v} cm/s`, `Kp = ${low} y ${high} °/cm`, "Rumbo limitado a ±45°"],
    unknown: "Error a 1, 2 y 3 s con cada ganancia.",
    assumptions: ["El robot adopta el rumbo pedido de inmediato y el sensor está a la altura del eje: este modelo no oscila. Un robot real, con el sensor adelantado y retardo, sí puede oscilar con Kp alto.", ILUS],
    principle: "de/dt = v·sen ψ, con ψ = −Kp·e; integración numérica con dt = 0.01 s.",
    plan: "Simular los 3 s con cada ganancia y comparar.",
    steps: [
      [`Kp = ${low}`, `1 s: ${f(a[0]!, 2)} cm; 2 s: ${f(a[1]!, 2)} cm; 3 s: ${f(a[2]!, 2)} cm`],
      [`Kp = ${high}`, `1 s: ${f(b[0]!, 2)} cm; 2 s: ${f(b[1]!, 2)} cm; 3 s: ${f(b[2]!, 2)} cm`],
    ],
    result: `Con Kp = ${low} quedan ${f(a[2]!, 1)} cm de error a los 3 s; con Kp = ${high}, ${f(b[2]!, 2)} cm.`,
    check: `Para errores pequeños e(t) ≈ e₀·exp(−v·Kp·t·π/180): con Kp = ${low}, ${f(e0 * Math.exp((-v * low * 3 * Math.PI) / 180), 2)} cm a los 3 s, cerca de la simulación.`,
    meaning: "Más ganancia corrige más rápido; el límite lo ponen el retardo y la posición del sensor, que se prueban en el robot real.",
    pitfall: "Corregir hacia la pared cuando el error dice «demasiado cerca»: el signo del control importa.",
    variation: ["Con Kp = 1 °/cm, ¿qué constante de tiempo tiene la corrección?", `1/(15·1·π/180) = ${f(1 / ((v * Math.PI) / 180), 2)} s.`],
    value: a[2],
  });
}

function rightHand(): WorkedEntry {
  const r = follow(TREE, cid(0, 0), 0, cid(3, 2), "derecha");
  const shortest = bfs(TREE, cid(0, 0)).dist.get(cid(3, 2))!;
  return ex({
    title: "La mano derecha en un laberinto con todas las paredes unidas",
    problem: `Laberinto de 4 × 3 con estas conexiones: ${TREE_EDGES}. El robot sale de (0,0) mirando al norte y aplica la mano derecha (derecha, recto, izquierda, atrás). ¿Llega a la meta (3,2)? ¿Con cuántos movimientos?`,
    context: "Si todas las paredes están unidas al borde, seguir una pared recorre todo el contorno y pasa por la meta.",
    given: [`Conexiones: ${TREE_EDGES}`, "Inicio (0,0) mirando al norte; meta (3,2)"],
    unknown: "Recorrido y número de movimientos.",
    assumptions: ["Cada movimiento es una baldosa; girar no cuenta como movimiento."],
    principle: "En cada baldosa, la primera dirección abierta en el orden derecha, recto, izquierda, atrás.",
    plan: "Simular la regla hasta llegar o repetir un estado.",
    steps: [
      ["Recorrido", r.trail.join(" → ")],
      ["Movimientos", `${r.moves}`],
      ["Camino más corto", `${shortest} (BFS)`],
    ],
    result: `${r.reached ? "Llega" : "No llega"} en ${r.moves} movimientos; el camino más corto tiene ${shortest}.`,
    check: `El recorrido entra al callejón de (3,1) y regresa: la regla no sabe dónde está la meta, solo sigue la pared.`,
    meaning: "La regla garantiza llegar en laberintos simplemente conexos, no llegar rápido.",
    pitfall: "Seguir recto antes de probar la derecha: el robot pierde la pared y la garantía.",
    variation: ["¿Cuántos movimientos extra hace la regla respecto del camino más corto?", `${r.moves - shortest}.`],
    value: r.moves,
  });
}

function leftHand(): WorkedEntry {
  const R = follow(TREE, cid(0, 0), 0, cid(3, 2), "derecha");
  const L = follow(TREE, cid(0, 0), 0, cid(3, 2), "izquierda");
  const island = without(allOpen(3, 3), "11-10 11-01 11-21");
  const Ri = follow(island, cid(0, 0), 0, cid(1, 1), "derecha");
  const Li = follow(island, cid(0, 0), 0, cid(1, 1), "izquierda");
  return ex({
    title: "Mano izquierda contra mano derecha, y la meta en una isla",
    problem: `En el mismo laberinto de 4 × 3 (${TREE_EDGES}), compara la mano izquierda con la derecha. Luego, en un laberinto de 3 × 3 cuya meta (1,1) solo se abre al norte y está rodeada por paredes sueltas, prueba ambas reglas.`,
    context: "Las dos reglas recorren el mismo contorno en sentidos opuestos; ninguna llega a lo que no está en ese contorno.",
    given: [`Laberinto A: ${TREE_EDGES}; meta (3,2)`, "Laberinto B: 3 × 3 abierto salvo las paredes sur, este y oeste de (1,1); meta (1,1)", "Inicio (0,0) mirando al norte"],
    unknown: "Movimientos de cada regla en A y resultado en B.",
    assumptions: ["Se detecta un ciclo cuando se repite la misma baldosa con el mismo rumbo."],
    principle: "Mano izquierda: izquierda, recto, derecha, atrás.",
    plan: "Simular las dos reglas en ambos laberintos.",
    steps: [
      ["A, mano derecha", `${R.moves} movimientos`],
      ["A, mano izquierda", `${L.trail.join(" → ")}: ${L.moves} movimientos`],
      ["B, mano derecha", Ri.reached ? `llega en ${Ri.moves}` : `ciclo tras ${Ri.moves} movimientos sin llegar`],
      ["B, mano izquierda", Li.reached ? `llega en ${Li.moves}` : `ciclo tras ${Li.moves} movimientos sin llegar`],
    ],
    result: `En A la izquierda tarda ${L.moves} y la derecha ${R.moves}. En B ${!Ri.reached && !Li.reached ? "ninguna llega: las dos dan vueltas por el anillo exterior" : "al menos una llega"}.`,
    check: "En B las paredes de la meta no tocan el borde: forman una isla que ningún seguidor de pared exterior alcanza.",
    meaning: "Cuál regla conviene depende del mapa; si puede haber islas, hace falta un algoritmo con memoria (Trémaux, BFS sobre el mapa).",
    pitfall: "Concluir que la izquierda «es mejor» por un solo laberinto.",
    variation: ["En A, ¿cuántos movimientos ahorra la izquierda?", `${R.moves - L.moves}.`],
    value: L.moves,
  });
}

function cornerTable(): WorkedEntry {
  const combos = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [!!(i & 4), !!(i & 2), !!(i & 1)] as const);
  const kind = ([fw, lw, rw]: readonly [boolean, boolean, boolean]) => {
    const open = [!fw, !lw, !rw].filter(Boolean).length;
    if (open === 0) return "callejón";
    if (fw && open === 1) return "esquina";
    if (!fw && lw && rw) return "pasillo";
    return "intersección";
  };
  const action = ([fw, lw, rw]: readonly [boolean, boolean, boolean]) => (!rw ? "girar a la derecha" : !fw ? "seguir recto" : !lw ? "girar a la izquierda" : "media vuelta");
  const reads = [6, 6, 7, 6, 31, 33];
  const jumpAt = reads.findIndex((r, i) => i > 0 && r - reads[i - 1]! > 10);
  const corners = combos.filter((c) => kind(c) === "esquina").length;
  return ex({
    title: "Las ocho combinaciones de tres sensores",
    problem: "Con sensores al frente, a la izquierda y a la derecha, ¿qué tipos de baldosa hay en las 8 combinaciones de pared / libre y qué hace la mano derecha en cada una? Además, el sensor derecho lee 6, 6, 7, 6, 31, 33 cm al avanzar: ¿cuándo termina la pared?",
    context: "Una esquina tiene pared al frente y en un solo lado; un salto brusco en la lectura lateral indica que la pared terminó.",
    given: ["F = frente, I = izquierda, D = derecha; 1 = pared", `Lecturas laterales: ${reads.join(", ")} cm`],
    unknown: "Clasificación, acción y momento del salto.",
    assumptions: ["La parte trasera es por donde llegó el robot (abierta).", "Salto: aumento de más de 10 cm entre lecturas seguidas."],
    principle: "Esquina: frente cerrado y un solo lado abierto. Mano derecha: derecha, recto, izquierda, atrás.",
    plan: "Recorrer las 8 combinaciones y buscar el salto en la serie.",
    steps: [
      ...combos.map((c) => [`F${+c[0]} I${+c[1]} D${+c[2]}`, `${kind(c)}: ${action(c)}`] as [string, string]),
      ["Salto lateral", `lectura ${jumpAt + 1}: ${reads[jumpAt - 1]} → ${reads[jumpAt]} cm`],
    ],
    result: `Hay ${corners} esquinas, 1 pasillo, 1 callejón y ${8 - corners - 2} intersecciones; la pared derecha termina en la lectura ${jumpAt + 1}.`,
    check: `${corners} + 1 + 1 + ${8 - corners - 2} = 8 combinaciones.`,
    meaning: "Con la tabla, la decisión es una búsqueda, no una cadena de if difícil de revisar.",
    pitfall: "Decidir el giro con el salto lateral apenas aparece: el robot aún no llega al centro de la baldosa abierta.",
    variation: ["F0 I1 D0: ¿qué tipo y qué acción?", "Intersección: girar a la derecha."],
    value: corners,
  });
}

function degreeCount(): WorkedEntry {
  const m = allOpen(4, 3);
  const degs = new Map(cells(m).map((c) => [c, neighbours(m, c).length]));
  const by = (k: number) => [...degs].filter(([, d]) => d === k).map(([c]) => c);
  return ex({
    title: "Contar intersecciones por grado",
    problem: "En una sala de 4 × 3 baldosas sin paredes interiores, ¿cuántas baldosas son esquinas (grado 2), intersecciones en T (grado 3) y cruces (grado 4)?",
    context: "En el grafo, una intersección es un nodo de grado 3 (en T) o 4 (cruce): ahí el robot tiene que decidir.",
    given: ["Sala de 4 × 3 sin paredes interiores"],
    unknown: "Número de nodos de cada grado.",
    assumptions: ["El borde de la sala es pared."],
    principle: "Grado = salidas abiertas. Suma de grados = 2 × aristas.",
    plan: "Calcular el grado de cada baldosa y agrupar.",
    steps: [
      ["Grados (norte arriba)", gridText(m, (c) => String(degs.get(c)))],
      ["Grado 2", by(2).join(", ")],
      ["Grado 3", by(3).join(", ")],
      ["Grado 4", by(4).join(", ")],
    ],
    result: `${by(2).length} esquinas, ${by(3).length} T y ${by(4).length} cruces: ${by(3).length + by(4).length} lugares de decisión.`,
    check: `Suma de grados ${[...degs.values()].reduce((a, b) => a + b, 0)} = 2 × ${m.open.size} aristas.`,
    meaning: "En salas abiertas casi todo es intersección: guardar las salidas sin explorar de cada una es indispensable.",
    pitfall: "Contar paredes en lugar de salidas.",
    variation: ["Si se agrega una pared entre (1,1) y (2,1), ¿cuántos cruces quedan?", `${(() => {
      const m2 = without(m, "11-21");
      return cells(m2).filter((c) => neighbours(m2, c).length === 4).length;
    })()}.`],
    value: by(3).length + by(4).length,
  });
}

function deadEndFill(): WorkedEntry {
  const keep = new Set([cid(0, 0), cid(3, 2)]);
  const alive = new Set(cells(TREE));
  const rounds: Cell[][] = [];
  for (;;) {
    const ends = [...alive].filter((c) => !keep.has(c) && neighbours(TREE, c).filter((n) => alive.has(n)).length <= 1);
    if (!ends.length) break;
    ends.forEach((c) => alive.delete(c));
    rounds.push(ends);
  }
  return ex({
    title: "Rellenar callejones hasta dejar el camino",
    problem: `En el laberinto de 4 × 3 (${TREE_EDGES}), rellena una y otra vez las baldosas de grado 1 que no sean el inicio (0,0) ni la meta (3,2). ¿Qué queda?`,
    context: "Un callejón visitado no aporta nada: marcarlo como bloqueado reduce el laberinto a sus caminos útiles.",
    given: [`Conexiones: ${TREE_EDGES}`],
    unknown: "Baldosas rellenadas en cada ronda y camino restante.",
    assumptions: ["Mapa completo conocido."],
    principle: "Una baldosa con una sola salida (que no es inicio ni meta) no puede estar en el camino.",
    plan: "Repetir: buscar baldosas de grado 1 entre las vivas y quitarlas.",
    steps: rounds.map((r, i) => [`Ronda ${i + 1}`, r.join(", ")] as [string, string]).concat([["Quedan", [...alive].join(", ")]]),
    result: `Tras ${rounds.length} rondas quedan ${alive.size} baldosas: el camino de (0,0) a (3,2).`,
    check: `El camino restante tiene ${alive.size - 1} movimientos, igual que el BFS: ${bfs(TREE, cid(0, 0)).dist.get(cid(3, 2))}.`,
    meaning: "El robot puede rellenar mientras explora: al salir de un callejón lo marca y no vuelve a entrar.",
    pitfall: "Rellenar la baldosa de inicio porque tiene grado 1.",
    variation: ["¿Cuántas baldosas se rellenaron en total?", `${rounds.flat().length}.`],
    value: rounds.length,
  });
}

function markovLocalization(): WorkedEntry {
  const doors = [1, 0, 0, 1, 0, 1, 0, 0];
  const hit = 0.9;
  const truth = 0;
  let p = doors.map(() => 1 / doors.length);
  const sense = (z: number) => {
    const q = p.map((v, i) => v * (doors[i] === z ? hit : 1 - hit));
    const s = q.reduce((a, b) => a + b, 0);
    p = q.map((v) => v / s);
  };
  const move = () => {
    const q = p.map(() => 0);
    p.forEach((v, i) => {
      q[(i + 1) % p.length]! += v;
    });
    p = q;
  };
  const log: [string, string][] = [];
  const K = 6;
  for (let k = 0; k < K; k++) {
    if (k > 0) move();
    sense(doors[truth + k]!);
    const top = Math.max(...p);
    const best = p.map((v, i) => (Math.abs(v - top) < 1e-9 ? i : -1)).filter((i) => i >= 0);
    log.push([`Lectura ${k + 1} (${doors[truth + k] ? "abertura" : "pared"})`, `${best.length > 1 ? `empate entre las celdas ${best.slice(0, -1).join(", ")} y ${best[best.length - 1]}` : `celda más probable ${best[0]}`} con ${f(top * 100, 1)} %; real ${truth + k}: ${f(p[truth + k]! * 100, 1)} %`]);
  }
  return ex({
    title: "Localizarse en un pasillo en anillo con aberturas",
    problem: `Un pasillo de ${doors.length} baldosas da la vuelta a un bloque (después de la última sigue la primera) y tiene aberturas laterales en [${doors.join(", ")}] (1 = abertura). El robot no sabe dónde está; lee el lado (acierta el ${hit * 100} %) y avanza una baldosa, seis veces. ¿Cómo evoluciona la creencia?`,
    context: "Una lectura sola es ambigua; moverse y volver a medir descarta posiciones.",
    given: [`Mapa: [${doors.join(", ")}]`, `Acierto del sensor: ${hit}`, "Creencia inicial uniforme"],
    unknown: "Creencia en la celda real tras cada lectura.",
    assumptions: ["Movimiento exacto de una baldosa por el anillo.", ILUS],
    principle: "Corrección: p(i) ∝ p(i)·P(lectura | i). Predicción: la creencia se desplaza con el movimiento.",
    plan: "Alternar corrección y predicción y anotar la celda más probable.",
    steps: log,
    result: `Tras cuatro lecturas empatan la celda real (3) y la 0, que sería la posición actual si hubiera salido de la 5: el patrón abertura, pared, pared, abertura aparece dos veces en el anillo. La quinta lectura no los separa; la sexta sí, y la celda real termina con ${f(p[truth + K - 1]! * 100, 1)} %.`,
    check: `La creencia inicial era ${f(100 / doors.length, 1)} % por celda; la suma de la creencia sigue siendo 1 en cada paso.`,
    meaning: "En el laberinto se usa el patrón de paredes de cada baldosa: cuanto más distinto el patrón, más rápido se localiza.",
    pitfall: "Corregir sin normalizar: los números se vuelven diminutos y dejan de compararse bien.",
    variation: ["Con un sensor perfecto, ¿cuántas celdas quedan posibles tras la primera lectura «abertura»?", `${doors.filter(Boolean).length}.`],
    value: p[truth + K - 1],
  });
}

function mappingPose(): WorkedEntry {
  const L = 30;
  const d = 60;
  const place = (err: number) => {
    const [x, y] = [d * Math.cos(rad(err)), d * Math.sin(rad(err))];
    return { x, y, i: Math.round(x / L), j: Math.round(y / L) };
  };
  const a = place(10);
  const b = place(20);
  const crit = deg(Math.asin(L / 2 / d));
  return ex({
    title: "Un error de rumbo coloca la pared en otra baldosa",
    problem: `El robot está en el centro de la baldosa (0, 0) y ve una pared a ${d} cm al frente. Cree mirar exactamente al este, pero su rumbo real tiene un error. ¿En qué baldosa queda registrada la lectura con 10° y con 20° de error? ¿Desde qué error cambia de baldosa?`,
    context: "Para mapear, cada lectura se convierte de coordenadas locales a globales con la pose: si la pose está mal, el mapa también.",
    given: [`Distancia: ${d} cm`, `Baldosa: ${L} cm`, "Errores: 10° y 20°"],
    unknown: "Baldosa registrada y error crítico.",
    assumptions: [`${"La baldosa de 30 cm es hipotética: confirma la medida en las reglas vigentes."}`],
    principle: "Punto = (d·cos e, d·sen e); baldosa = (round(x/L), round(y/L)). Cambia de fila cuando d·sen e > L/2.",
    plan: "Calcular el punto y su baldosa para cada error.",
    steps: [
      ["10°", `(${f(a.x, 1)}, ${f(a.y, 1)}) → baldosa (${a.i}, ${a.j})`],
      ["20°", `(${f(b.x, 1)}, ${f(b.y, 1)}) → baldosa (${b.i}, ${b.j})`],
      ["Error crítico", `asen(${L / 2}/${d}) = ${f(crit, 1)}°`],
    ],
    result: `Con 10° la lectura cae en (${a.i}, ${a.j}), la correcta; con 20° cae en (${b.i}, ${b.j}), una fila más arriba. Basta un error de ${f(crit, 1)}° para equivocarse a ${d} cm.`,
    check: `A ${d / 2} cm el error crítico sería ${f(deg(Math.asin(L / 2 / (d / 2))), 1)}°: las lecturas lejanas son las más sensibles al rumbo.`,
    meaning: "Conviene mapear con lecturas cercanas y corregir el rumbo con las paredes antes de registrar.",
    pitfall: "Confiar en lecturas lejanas para el mapa porque «el sensor las mide bien»: la distancia está bien, la dirección no.",
    variation: ["Con la pared a 90 cm, ¿cuál es el error crítico?", `${f(deg(Math.asin(L / 2 / 90)), 1)}°.`],
    value: crit,
  });
}

function topological(): WorkedEntry {
  const keepAlways = new Set([cid(0, 0), cid(3, 2)]);
  const all = cells(BRANCHED);
  const isNode = (c: Cell) => keepAlways.has(c) || neighbours(BRANCHED, c).length !== 2;
  const nodes = all.filter(isNode);
  const edges: string[] = [];
  const seen = new Set<string>();
  for (const n of nodes)
    for (const first of neighbours(BRANCHED, n)) {
      let prev = n;
      let cur = first;
      let len = 1;
      while (!isNode(cur)) {
        const nxt = neighbours(BRANCHED, cur).find((x) => x !== prev)!;
        prev = cur;
        cur = nxt;
        len++;
      }
      const k = ek(n, cur);
      if (!seen.has(k)) {
        seen.add(k);
        edges.push(`${n}–${cur}: ${len}`);
      }
    }
  return ex({
    title: "Del mapa de baldosas al mapa de lugares de decisión",
    problem: `Convierte el laberinto de 4 × 3 (${BRANCHED_EDGES}) en un mapa topológico: conserva el inicio, la meta y las baldosas que no son de grado 2, y convierte cada pasillo en una arista con su longitud.`,
    context: "Las baldosas de un pasillo no ofrecen decisiones: basta con saber cuánto mide.",
    given: [`Conexiones: ${BRANCHED_EDGES}`],
    unknown: "Nodos y aristas con costo.",
    assumptions: ["Costo = número de movimientos."],
    principle: "Se eliminan las baldosas de grado 2; cada cadena se reemplaza por una arista.",
    plan: "Elegir los nodos y recorrer cada cadena desde ellos.",
    steps: [
      ["Nodos", nodes.join(", ")],
      ["Aristas", edges.join("; ")],
    ],
    result: `El mapa pasa de ${all.length} baldosas a ${nodes.length} nodos y ${edges.length} aristas.`,
    check: `La suma de los costos (${edges.reduce((s, e) => s + Number(e.split(": ")[1]), 0)}) es igual a las ${BRANCHED.open.size} conexiones del laberinto: no se pierde información de distancias.`,
    meaning: "Planificar sobre el mapa topológico revisa menos nodos; para moverse, el robot sigue el pasillo baldosa a baldosa.",
    pitfall: "Quitar también la baldosa de la meta porque tiene grado 1 o 2.",
    variation: ["¿Cuántas baldosas de grado 2 se eliminaron?", `${all.length - nodes.length}.`],
    value: nodes.length,
  });
}

function occupancyLogOdds(): WorkedEntry {
  const [pOcc, pFree] = [0.8, 0.25];
  const obs = ["+", "+", "−", "+"];
  const lPos = Math.log(pOcc / pFree);
  const lNeg = Math.log((1 - pOcc) / (1 - pFree));
  let l = 0;
  const steps: [string, string][] = [];
  for (const o of obs) {
    l += o === "+" ? lPos : lNeg;
    steps.push([`Observa «${o}»`, `log-odds ${f(l, 3)} → p = ${f(1 / (1 + Math.exp(-l)), 3)}`]);
  }
  const pFinal = 1 / (1 + Math.exp(-l));
  const direct = (pOcc ** 3 * (1 - pOcc)) / (pOcc ** 3 * (1 - pOcc) + pFree ** 3 * (1 - pFree));
  return ex({
    title: "Acumular evidencia de pared con log-odds",
    problem: `Una celda empieza al 50 %. El sensor dice «ocupado» con probabilidad ${pOcc} si hay pared y ${pFree} si no la hay. Observa ${obs.join(", ")}. ¿Qué probabilidad queda?`,
    context: "Sumar logaritmos de razones evita multiplicar números diminutos y hace cada actualización una suma.",
    given: [`P(+ | ocupado) = ${pOcc}`, `P(+ | libre) = ${pFree}`, `Observaciones: ${obs.join(", ")}`],
    unknown: "Probabilidad final de ocupación.",
    assumptions: ["Observaciones independientes; previa de 50 % (log-odds 0)."],
    principle: `l += ln(P(z|ocupado)/P(z|libre)); «+» suma ${f(lPos, 3)} y «−» suma ${f(lNeg, 3)}. p = 1/(1 + e^(−l)).`,
    plan: "Sumar la contribución de cada observación y convertir a probabilidad.",
    steps,
    result: `La celda queda en ${f(pFinal * 100, 1)} % de ocupación: tres «+» pesan más que un «−».`,
    check: `Con Bayes directo: 0.8³·0.2 / (0.8³·0.2 + 0.25³·0.75) = ${f(direct, 3)}, lo mismo.`,
    meaning: "El orden de las observaciones no importa; solo cuántas hay de cada tipo.",
    pitfall: "Dejar que el log-odds crezca sin límite: una celda que cambia (una puerta) ya no podría actualizarse. Se recorta a un máximo.",
    variation: ["¿Cuántos «+» seguidos desde 50 % hacen falta para pasar de 95 %?", `${Math.ceil(Math.log(19) / lPos)}.`],
    value: pFinal,
  });
}

function frontierSizes(): WorkedEntry {
  const seen = new Set<Cell>();
  const sizes: [string, string][] = [];
  const order: Cell[] = [];
  const visit = (c: Cell) => {
    seen.add(c);
    order.push(c);
    const frontier = new Set<Cell>();
    for (const v of seen) for (const n of neighbours(TREE, v)) if (!seen.has(n)) frontier.add(n);
    sizes.push([`Visita ${order.length}: ${c}`, `frontera {${[...frontier].join(", ")}} (${frontier.size})`]);
    for (const n of neighbours(TREE, c)) if (!seen.has(n)) visit(n);
  };
  visit(cid(0, 0));
  return ex({
    title: "La frontera crece, se encoge y se vacía",
    problem: `Explora en profundidad el laberinto de 4 × 3 (${TREE_EDGES}) desde (0,0), con vecinos en orden N, E, S, O. Después de cada baldosa visitada, ¿qué baldosas forman la frontera (conocidas, alcanzables y sin visitar)?`,
    context: "La frontera es la lista de trabajo pendiente: cuando queda vacía, el mapa alcanzable está completo.",
    given: [`Conexiones: ${TREE_EDGES}`, "Al visitar una baldosa se conocen sus salidas"],
    unknown: "Frontera tras cada visita.",
    assumptions: ["Sensores perfectos."],
    principle: "Frontera = vecinos abiertos de las visitadas que aún no se visitan.",
    plan: "Simular la exploración y calcular la frontera tras cada visita.",
    steps: sizes,
    result: `La exploración visita las ${order.length} baldosas; la frontera llega a ${Math.max(...sizes.map(([, t]) => Number(t.match(/\((\d+)\)$/)![1])))} baldosas y termina vacía.`,
    check: `La última visita deja la frontera en 0 y ${order.length} = ${TREE.w * TREE.h} baldosas del laberinto.`,
    meaning: "El robot sabe que terminó por la frontera vacía, no porque «ya pasó mucho tiempo».",
    pitfall: "Terminar cuando el robot vuelve al inicio: puede quedar frontera en otra rama.",
    variation: ["¿Qué tamaño tiene la frontera tras visitar solo (0,0)?", "2: (0,1) y (1,0)."],
    value: order.length,
  });
}

function nearestFrontier(): WorkedEntry {
  const visited = new Set([cid(0, 0), cid(0, 1), cid(0, 2), cid(1, 2), cid(1, 1)]);
  const robot = cid(1, 1);
  const frontier = [...new Set([...visited].flatMap((v) => neighbours(TREE, v)).filter((n) => !visited.has(n)))];
  const known = new Set([...visited, ...frontier]);
  const blocked = new Set(cells(TREE).filter((c) => !known.has(c)));
  const { dist, path } = bfs(TREE, robot, blocked);
  const ranked = frontier.map((c) => [c, dist.get(c)!] as const).sort((a, b) => a[1] - b[1]);
  return ex({
    title: "Ir a la frontera más cercana",
    problem: `El robot visitó ${[...visited].join(", ")} y está en ${robot}. ¿Qué baldosas son frontera, a cuántos movimientos está cada una (solo por lo conocido) y a cuál va?`,
    context: "BFS sobre el mapa conocido encuentra la frontera más cercana; así se evitan regresos largos.",
    given: [`Visitadas: ${[...visited].join(", ")}`, `Robot en ${robot}`, `Laberinto: ${TREE_EDGES}`],
    unknown: "Frontera, distancias y elección.",
    assumptions: ["Solo se planifica por baldosas visitadas o de frontera."],
    principle: "BFS desde el robot; se elige la frontera de menor distancia.",
    plan: "Calcular la frontera, correr BFS y ordenar.",
    steps: [...ranked.map(([c, d]) => [c, `${d} movimientos: ${path(c).join(" → ")}`] as [string, string])],
    result: `Va a ${ranked[0]![0]}, a ${ranked[0]![1]} movimiento${ranked[0]![1] === 1 ? "" : "s"}; ${ranked[1]![0]} queda a ${ranked[1]![1]}.`,
    check: `Ir primero a ${ranked[1]![0]} obligaría a volver después ${ranked[1]![1]} baldosas hasta aquí para explorar ${ranked[0]![0]}.`,
    meaning: "En salas abiertas la diferencia con el retroceso en profundidad es grande; en un árbol estrecho, menor.",
    pitfall: "Planificar a través de baldosas desconocidas: el camino puede no existir.",
    variation: ["Si el robot estuviera en (0,0), ¿cuál sería la frontera más cercana?", "(1,0), a 1 movimiento."],
    value: ranked[1]![1],
  });
}

function planCost(): WorkedEntry {
  const [tMove, tTurn] = [1.5, 1.0];
  const plans: [string, number[]][] = [
    ["En L", [1, 1, 1, 0, 0, 0]],
    ["En escalera", [1, 0, 1, 0, 1, 0]],
  ];
  const turns = (p: number[]) => p.reduce((n, d, i) => n + (d !== (i === 0 ? 1 : p[i - 1]!) ? 1 : 0), 0);
  const time = (p: number[]) => p.length * tMove + turns(p) * tTurn;
  return ex({
    title: "Dos caminos igual de cortos que no tardan lo mismo",
    problem: `En una sala abierta, el robot va de (0,0) a (3,3) mirando al este. Compara el camino en L (E, E, E, N, N, N) con el de escalera (E, N, E, N, E, N). Cada movimiento tarda ${tMove} s y cada giro de 90°, ${tTurn} s.`,
    context: "La calidad de un plan se mide con el costo que importa: movimientos, tiempo o riesgo.",
    given: plans.map(([n, p]) => `${n}: ${p.map((d) => DIR[d]).join(", ")}`).concat([`Movimiento: ${tMove} s`, `Giro: ${tTurn} s`]),
    unknown: "Giros y tiempo de cada plan.",
    assumptions: ["El robot empieza mirando al este.", ILUS],
    principle: "tiempo = movimientos·t_mov + giros·t_giro.",
    plan: "Contar giros y sumar tiempos.",
    steps: plans.map(([n, p]) => [n, `${p.length} movimientos, ${turns(p)} giros → ${time(p)} s`] as [string, string]),
    result: `Ambos tienen ${plans[0]![1].length} movimientos, pero la L tarda ${time(plans[0]![1])} s y la escalera ${time(plans[1]![1])} s.`,
    check: `La diferencia, ${time(plans[1]![1]) - time(plans[0]![1])} s, es exactamente ${turns(plans[1]![1]) - turns(plans[0]![1])} giros de ${tTurn} s.`,
    meaning: "BFS minimiza baldosas, no giros: si los giros cuestan, el estado del plan debe incluir el rumbo.",
    pitfall: "Dar por óptimo el primer camino de BFS porque «es el más corto».",
    variation: ["Si girar costara 3 s, ¿cuánto tardaría la escalera?", `${plans[1]![1].length * tMove + turns(plans[1]![1]) * 3} s.`],
    value: time(plans[1]![1]),
  });
}

function dfsVsBfs(): WorkedEntry {
  const m = allOpen(4, 4);
  const [s, g] = [cid(0, 0), cid(3, 0)];
  const d = dfsPath(m, s, g);
  const b = bfs(m, s);
  const bPath = b.path(g);
  const bExpanded = b.order.indexOf(g);
  return ex({
    title: "DFS en una sala abierta",
    problem: "En una sala de 4 × 4 sin paredes, busca un camino de (0,0) a (3,0) con DFS (vecinos en orden N, E, S, O) y con BFS. ¿Qué camino da cada uno y cuántas baldosas expanden?",
    context: "DFS sigue la primera opción hasta el fondo; en un espacio abierto eso puede alejarlo mucho de la meta.",
    given: ["Sala de 4 × 4 abierta", "Inicio (0,0), meta (3,0)", "Orden de vecinos: N, E, S, O"],
    unknown: "Caminos y baldosas expandidas.",
    assumptions: ["DFS se detiene al llegar a la meta; BFS al sacarla de la cola."],
    principle: "DFS: pila. BFS: cola, garantiza el menor número de movimientos.",
    plan: "Ejecutar ambos y comparar.",
    steps: [
      ["DFS", `${d.path.join(" → ")} (${d.path.length - 1} movimientos, ${d.expanded} expansiones)`],
      ["BFS", `${bPath.join(" → ")} (${bPath.length - 1} movimientos, ${bExpanded} expansiones antes de la meta)`],
    ],
    result: `DFS da un camino de ${d.path.length - 1} movimientos; BFS, de ${bPath.length - 1}.`,
    check: `BFS no puede dar menos de ${Math.abs(3 - 0) + Math.abs(0 - 0)} movimientos (distancia Manhattan sin paredes) y da exactamente eso.`,
    meaning: "DFS usa poca memoria y sirve para explorar; para planificar rutas se usa BFS o A*.",
    pitfall: "Cambiar el orden de vecinos para que DFS «salga bien» en un mapa: en otro mapa volverá a fallar.",
    variation: ["Con orden E, N, S, O, ¿qué camino da DFS?", "(0,0) → (1,0) → (2,0) → (3,0): ahora coincide con BFS, por suerte del orden."],
    value: d.path.length - 1,
  });
}

function floodFill(): WorkedEntry {
  const m0 = allOpen(3, 3);
  const goal = cid(0, 2);
  const start = cid(0, 0);
  const d0 = bfs(m0, goal).dist;
  const m1 = without(m0, "01-02 11-12");
  const d1 = bfs(m1, goal).dist;
  const at = cid(0, 1);
  const choice = neighbours(m1, at).sort((a, b) => d1.get(a)! - d1.get(b)!)[0]!;
  return ex({
    title: "Flood fill: la ola desde la meta y las paredes nuevas",
    problem: "En un laberinto de 3 × 3 la meta es (0,2). El robot supone al inicio que no hay paredes. Calcula la distancia de cada baldosa a la meta. Luego descubre paredes entre (0,1)–(0,2) y (1,1)–(1,2): vuelve a propagar. ¿A dónde se mueve desde (0,1)?",
    context: "Flood fill es un BFS desde la meta; cada pared nueva obliga a propagar otra vez.",
    given: ["3 × 3, meta (0,2), inicio (0,0)", "Paredes descubiertas: (0,1)–(0,2), (1,1)–(1,2)"],
    unknown: "Distancias antes y después; movimiento desde (0,1).",
    assumptions: ["Lo no observado se supone abierto (optimista)."],
    principle: "dist(meta) = 0; cada vecina abierta, +1. El robot se mueve a la vecina con menor valor.",
    plan: "Propagar con todo abierto, agregar las paredes y propagar de nuevo.",
    steps: [
      ["Sin paredes (norte arriba)", gridText(m0, (c) => String(d0.get(c)))],
      ["Con las paredes", gridText(m1, (c) => String(d1.get(c)))],
      ["Desde (0,1)", `vecinas ${neighbours(m1, at).map((n) => `${n}=${d1.get(n)}`).join(", ")} → ${choice}`],
    ],
    result: `El inicio pasa de ${d0.get(start)} a ${d1.get(start)}; desde (0,1) el robot va a ${choice}.`,
    check: `El valor de cada baldosa es 1 + el menor de sus vecinas abiertas; por ejemplo (0,1) = 1 + ${Math.min(...neighbours(m1, at).map((n) => d1.get(n)!))} = ${d1.get(at)}.`,
    meaning: "Es la técnica clásica de los concursos de micro-ratones: el robot siempre baja hacia la meta.",
    pitfall: "No volver a propagar tras ver una pared: el robot sigue empujando contra ella.",
    variation: ["Si además hubiera pared entre (2,1) y (2,2), ¿se podría llegar a la meta desde (0,0)?", `${bfs(without(m1, "21-22"), goal).dist.has(start) ? "Sí" : "No: la meta quedaría aislada"}.`],
    value: d1.get(start),
  });
}

function replan(): WorkedEntry {
  const m = allOpen(3, 3);
  const [s, g] = [cid(0, 0), cid(2, 2)];
  const plan = bfs(m, s).path(g);
  const k = 2;
  const here = plan[k]!;
  const blockedCell = plan[k + 1]!;
  const blocked = new Set([blockedCell]);
  const rest = bfs(m, here, blocked).path(g);
  const known = bfs(m, s, blocked).path(g);
  const fromStart = k + (known.length - 1);
  return ex({
    title: "Replanificar desde donde está el robot",
    problem: `En una sala de 3 × 3, el plan BFS de (0,0) a (2,2) es ${plan.join(" → ")}. Tras ${k} movimientos, en ${here}, el robot descubre que ${blockedCell} está bloqueada. ¿Cuántos movimientos totales hace si replanifica desde ahí, y cuántos si vuelve al inicio y planifica de nuevo?`,
    context: "El robot ya avanzó: replanificar desde su posición aprovecha ese avance.",
    given: [`Plan original: ${plan.join(" → ")}`, `Bloqueo: ${blockedCell}`],
    unknown: "Movimientos con cada estrategia.",
    assumptions: ["Ninguna otra baldosa está bloqueada."],
    principle: "Marcar la baldosa bloqueada y correr BFS desde la posición actual.",
    plan: "Replanificar desde la posición actual y comparar con volver al inicio.",
    steps: [
      ["Nuevo plan", `${rest.join(" → ")} (${rest.length - 1} movimientos)`],
      ["Total replanificando", `${k} + ${rest.length - 1} = ${k + rest.length - 1}`],
      ["Volviendo al inicio", `${k} de ida + ${k} de regreso + ${known.length - 1} = ${fromStart + k}`],
    ],
    result: `Replanificando desde ${here} hace ${k + rest.length - 1} movimientos; volviendo al inicio, ${fromStart + k}.`,
    check: `Si el bloqueo se hubiera conocido desde el principio, el camino tendría ${known.length - 1} movimientos: el descubrimiento tardío costó ${k + rest.length - 1 - (known.length - 1)}.`,
    meaning: "En mapas pequeños basta repetir BFS; algoritmos como D* Lite reutilizan cálculos en mapas grandes.",
    pitfall: "Seguir el plan viejo y empujar contra el bloqueo.",
    variation: ["Si el bloqueo se descubre en el primer movimiento, ¿cuántos movimientos en total?", `${(() => {
      const b2 = new Set([plan[1]!]);
      return bfs(m, s, b2).path(g).length - 1;
    })()} (sin haber avanzado).`],
    value: k + rest.length - 1,
  });
}

function loopClosure(): WorkedEntry {
  const [side, bias] = [90, 2];
  let [x, y, th] = [0, 0, 0];
  const corners: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    x += side * Math.cos(rad(th));
    y += side * Math.sin(rad(th));
    corners.push([x, y]);
    th += 90 + bias;
  }
  const [ex_, ey] = [x, y];
  const err = Math.hypot(ex_, ey);
  return ex({
    title: "Cerrar el ciclo y repartir la corrección",
    problem: `El robot recorre un cuadrado de ${side} cm por lado; cree girar 90° pero cada giro real es de ${90 + bias}°. Al terminar reconoce la baldosa de inicio por su patrón de paredes. ¿Qué error revela el cierre y cómo se reparte entre las esquinas?`,
    context: "Al volver a un lugar conocido, la diferencia entre la pose estimada y la guardada mide el error acumulado.",
    given: [`Lado: ${side} cm`, `Error por giro: +${bias}°`, "Pose estimada al volver: (0, 0)"],
    unknown: "Error del ciclo y corrección de cada esquina.",
    assumptions: ["Avances exactos; solo fallan los giros.", ILUS],
    principle: "Corrección lineal: la esquina k de N recibe k/N del error total.",
    plan: "Simular el recorrido real, medir el error al cerrar y repartirlo.",
    steps: [
      ...corners.map(([cx, cy], i) => [`Esquina ${i + 1} real`, `(${f(cx, 1)}, ${f(cy, 1)}) cm`] as [string, string]),
      ["Error del ciclo", `(${f(ex_, 1)}, ${f(ey, 1)}) cm → ${f(err, 1)} cm`],
      ["Corrección", [1, 2, 3, 4].map((k) => `esquina ${k}: ${f((k / 4) * err, 1)} cm`).join("; ")],
    ],
    result: `El cierre revela ${f(err, 1)} cm de error; cada esquina se corrige en proporción: de ${f(err / 4, 1)} cm la primera a ${f(err, 1)} cm la última.`,
    check: `Sin cerrar el ciclo, en la segunda vuelta el error seguiría creciendo; con ${bias}° por giro el rumbo ya va ${4 * bias}° desviado tras una vuelta.`,
    meaning: "Repartir la corrección a lo largo del recorrido es la idea base de la optimización de grafos en SLAM.",
    pitfall: "Corregir solo la pose final: las paredes registradas a mitad del recorrido siguen desplazadas.",
    variation: ["Con 1° de error por giro, ¿el error del ciclo es la mitad?", `Aproximadamente: ${(() => {
      let [a, b, t] = [0, 0, 0];
      for (let i = 0; i < 4; i++) {
        a += side * Math.cos(rad(t));
        b += side * Math.sin(rad(t));
        t += 91;
      }
      return f(Math.hypot(a, b), 1);
    })()} cm.`],
    value: err,
  });
}

function particleWeights(): WorkedEntry {
  const sigma = 2;
  const z = 17;
  const parts: [string, number][] = [
    ["A", 12],
    ["B", 18],
    ["C", 25],
  ];
  const lik = parts.map(([, e]) => Math.exp(-((z - e) ** 2) / (2 * sigma ** 2)));
  const s = lik.reduce((a, b) => a + b, 0);
  const w = lik.map((v) => v / s);
  const neff = 1 / w.reduce((a, b) => a + b * b, 0);
  return ex({
    title: "Pesar hipótesis de trayectoria con una lectura",
    problem: `Tres partículas de SLAM tienen poses y mapas distintos. Según su mapa, el sensor frontal debería leer ${parts.map(([n, e]) => `${n}: ${e} cm`).join(", ")}. Lee ${z} cm con ruido σ = ${sigma} cm. ¿Qué peso recibe cada una y cuántas partículas «efectivas» quedan?`,
    context: "Las hipótesis que explican mejor lo que se ve ganan peso; las que lo contradicen lo pierden.",
    given: parts.map(([n, e]) => `${n}: espera ${e} cm`).concat([`Lectura: ${z} cm`, `σ = ${sigma} cm`]),
    unknown: "Pesos normalizados y número efectivo.",
    assumptions: ["Pesos previos iguales; ruido gaussiano.", ILUS],
    principle: "w ∝ exp(−(z − esperado)²/(2σ²)); N_ef = 1/Σw².",
    plan: "Calcular verosimilitudes, normalizar y medir la dispersión.",
    steps: [
      ...parts.map(([n, e], i) => [n, `exp(−(${z} − ${e})²/${2 * sigma ** 2}) = ${f(lik[i]!, 4)} → w = ${f(w[i]!, 3)}`] as [string, string]),
      ["N efectivo", `1/(${w.map((v) => f(v, 3)).join("² + ")}²) = ${f(neff, 2)}`],
    ],
    result: `B se queda con ${f(w[1]! * 100, 1)} % del peso; quedan ${f(neff, 2)} partículas efectivas de 3.`,
    check: `${w.map((v) => f(v, 3)).join(" + ")} = 1.`,
    meaning: "Cuando N efectivo baja mucho se remuestrea: se copian las partículas pesadas y se descartan las demás.",
    pitfall: "Usar σ demasiado pequeña: una sola lectura ruidosa elimina hipótesis correctas.",
    variation: ["Con σ = 4 cm, ¿qué peso recibiría A?", `${f(Math.exp(-25 / 32) / (Math.exp(-25 / 32) + Math.exp(-1 / 32) + Math.exp(-64 / 32)), 3)}.`],
    value: w[1],
  });
}

/* ---------- 3.6 Visión para rescate ---------- */

function shadowSegment(): WorkedEntry {
  const px = [225, 222, 220, 150, 148, 152, 40, 38, 42, 45, 150, 220];
  const truth = px.map((_, i) => (i >= 6 && i <= 9 ? 1 : 0));
  const run = (T: number) => {
    const m = thresholdDark({ w: px.length, h: 1, c: 1, d: px } as Img, T).d;
    const wrong = m.filter((v, i) => v !== truth[i]).length;
    const regions = m.reduce((n, v, i) => n + (v && !m[i - 1] ? 1 : 0), 0);
    return { m, wrong, regions };
  };
  const a = run(180);
  const b = run(100);
  return ex({
    title: "La sombra que el umbral confunde con la marca",
    problem: `Una fila de la imagen cruza la pared (≈ 220), una sombra (≈ 150) y la marca oscura (≈ 40): [${px.join(", ")}]. Compara los umbrales 180 y 100: píxeles mal clasificados y regiones.`,
    context: "La calidad de la segmentación se mide con los errores y con cuántas regiones aparecen.",
    given: [`Fila: [${px.join(", ")}]`, "Marca real: posiciones 6 a 9"],
    unknown: "Errores y regiones con cada umbral.",
    assumptions: ["Oscuro = marca."],
    principle: "Marcado si gris < T; una región es una racha de unos.",
    plan: "Aplicar ambos umbrales y comparar con la verdad.",
    steps: [
      ["T = 180", `[${a.m.join("")}] → ${a.wrong} errores, ${a.regions} región${a.regions === 1 ? "" : "es"}`],
      ["T = 100", `[${b.m.join("")}] → ${b.wrong} errores, ${b.regions} región`],
    ],
    result: `Con 180 la sombra se une a la marca en una sola región con ${a.wrong} píxeles de más; con 100 la segmentación es perfecta.`,
    check: "Cualquier umbral entre 46 y 148 separa la marca de la sombra en esta fila.",
    meaning: "Elige el umbral con imágenes que incluyan sombras reales de la pista, no solo con la marca bien iluminada.",
    pitfall: "Subir el umbral «para no perder la marca»: se gana sombra, no marca.",
    variation: ["Si la sombra bajara a 90, ¿serviría T = 100?", "No: la sombra quedaría marcada; habría que bajar el umbral o usar uno adaptativo."],
    value: a.wrong,
  });
}

function whiteBalance(): WorkedEntry {
  const wall = [255, 232, 180] as const;
  const mark = [240, 200, 50] as const;
  const gains = wall.map((v) => 255 / v);
  const fixed = mark.map((v, i) => Math.min(255, v * gains[i]!)) as unknown as [number, number, number];
  const hw = rgbToHsv(...wall);
  const hm = rgbToHsv(...mark);
  const hf = rgbToHsv(...fixed);
  const hwf = rgbToHsv(255, 255, 255);
  return ex({
    title: "Pared blanca bajo una lámpara cálida",
    problem: `Bajo una lámpara cálida, la pared blanca se lee RGB (${wall.join(", ")}) y una marca amarilla (${mark.join(", ")}). ¿Qué saturación tiene cada una? Si corriges el balance de blancos con la pared como referencia, ¿qué queda?`,
    context: "Una luz cálida tiene más rojo y verde que azul: tiñe de amarillo todo lo blanco.",
    given: [`Pared: (${wall.join(", ")})`, `Marca: (${mark.join(", ")})`],
    unknown: "Saturaciones antes y después de corregir.",
    assumptions: [RULES, "Muestras ilustrativas."],
    principle: "Ganancia por canal = 255 / valor de la pared; corregido = valor · ganancia.",
    plan: "Calcular HSV, las ganancias y el color corregido.",
    steps: [
      ["Pared", `H = ${f(hw[0], 0)}°, S = ${f(hw[1] * 100, 0)} %`],
      ["Marca", `H = ${f(hm[0], 0)}°, S = ${f(hm[1] * 100, 0)} %`],
      ["Ganancias", gains.map((g) => f(g, 3)).join(", ")],
      ["Marca corregida", `(${fixed.map((v) => f(v, 0)).join(", ")}) → H = ${f(hf[0], 0)}°, S = ${f(hf[1] * 100, 0)} %`],
      ["Pared corregida", `(255, 255, 255) → S = ${f(hwf[1] * 100, 0)} %`],
    ],
    result: `Antes de corregir, la pared tiene ${f(hw[1] * 100, 0)} % de saturación y la marca ${f(hm[1] * 100, 0)} %: exigir S ≥ 40 % ya las separa. Tras corregir, la pared queda en 0 % y la marca en ${f(hf[1] * 100, 0)} %.`,
    check: `La pared corregida es blanca pura: las ganancias se eligieron para eso.`,
    meaning: "Medir la pared al inicio de la ronda y corregir con ella hace que los umbrales de color sirvan con distintas lámparas.",
    pitfall: "Clasificar solo por tono: la pared cálida y la marca amarilla tienen tonos parecidos.",
    variation: ["¿Qué ganancia tiene el canal azul?", `${f(gains[2]!, 3)}.`],
    value: hw[1],
  });
}

const L5 = (rows: string[]) => rows.join("").split("").map((c) => (c === "#" ? 1 : 0));
const rot5 = (b: number[]) => Array.from({ length: 25 }, (_, i) => b[(4 - (i % 5)) * 5 + Math.floor(i / 5)]!);
const LETTERS: Record<string, number[]> = {
  H: L5(["#...#", "#...#", "#####", "#...#", "#...#"]),
  S: L5([".####", "#....", ".###.", "....#", "####."]),
  U: L5(["#...#", "#...#", "#...#", "#...#", ".###."]),
};
const same = (a: number[], b: number[]) => a.filter((v, i) => v === b[i]).length / a.length;

function symbolRotation(): WorkedEntry {
  const seen = rot5(LETTERS.U!);
  const plain = Object.entries(LETTERS).map(([k, t]) => [k, same(seen, t)] as const).sort((a, b) => b[1] - a[1]);
  const rotTry = Object.entries(LETTERS)
    .flatMap(([k, t]) => {
      let r = t;
      return [0, 1, 2, 3].map((q) => {
        const s = same(seen, r);
        r = rot5(r);
        return [k, q * 90, s] as const;
      });
    })
    .sort((a, b) => b[2] - a[2]);
  const hSym = same(rot5(rot5(LETTERS.H!)), LETTERS.H!);
  return ex({
    title: "Reconocer una letra girada",
    problem: "Las plantillas de 5 × 5 de H, S y U se comparan píxel a píxel con lo que ve la cámara. El robot ve una U girada 90°. ¿Qué letra elige comparando solo con las plantillas derechas? ¿Y si prueba las cuatro rotaciones de cada plantilla?",
    context: "Algunas letras se parecen a sí mismas giradas (simetría); otras se parecen a otra letra.",
    given: ["Plantillas binarias de 5 × 5 de H, S y U", "Imagen: U girada 90°"],
    unknown: "Letra elegida con y sin rotaciones.",
    assumptions: [RULES, "Similitud = fracción de píxeles iguales."],
    principle: "Se elige la plantilla (y rotación) con mayor similitud.",
    plan: "Comparar con las plantillas derechas y luego con sus cuatro rotaciones.",
    steps: [
      ["Sin rotar", plain.map(([k, s]) => `${k} ${f(s, 2)}`).join(", ")],
      ["Mejor con rotaciones", rotTry.slice(0, 3).map(([k, q, s]) => `${k} a ${q}°: ${f(s, 2)}`).join("; ")],
      ["Simetría de la H", `H girada 180° contra H: ${f(hSym, 2)}`],
    ],
    result: `${plain[0]![1] === plain[1]![1] ? `Sin rotar empatan ${plain[0]![0]} y ${plain[1]![0]} (${f(plain[0]![1], 2)}): no puede decidir` : `Sin rotar elige ${plain[0]![0]} (${f(plain[0]![1], 2)})`}; probando rotaciones elige ${rotTry[0]![0]} a ${rotTry[0]![1]}° con similitud ${f(rotTry[0]![2], 2)}.`,
    check: `La H coincide consigo misma girada 180° (${f(hSym, 2)}): por eso se reconoce de cabeza aunque no se pruebe esa rotación.`,
    meaning: "Probar rotaciones (o usar características que no cambian al girar) hace al reconocedor robusto.",
    pitfall: "Dar por buena la mejor similitud aunque sea baja: hay que fijar un mínimo para decir «no reconozco».",
    variation: ["¿Qué similitud tiene la U girada 90° con la H derecha?", `${f(same(seen, LETTERS.H!), 2)}.`],
    value: rotTry[0]![2],
  });
}

function shapeFeatures(): WorkedEntry {
  const N = 9;
  const disk: number[] = [];
  const square: number[] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      disk.push(Math.hypot(x - 4, y - 4) <= 3.6 ? 1 : 0);
      square.push(x >= 1 && x <= 7 && y >= 1 && y <= 7 ? 1 : 0);
    }
  const feat = (d: number[]) => {
    const c = components({ w: N, h: N, c: 1, d } as Img)[0]!;
    const xs = d.map((v, i) => (v ? i % N : -1)).filter((v) => v >= 0);
    const ys = d.map((v, i) => (v ? Math.floor(i / N) : -1)).filter((v) => v >= 0);
    const bw = Math.max(...xs) - Math.min(...xs) + 1;
    const bh = Math.max(...ys) - Math.min(...ys) + 1;
    return { area: c.area, bw, bh, extent: c.area / (bw * bh) };
  };
  const D = feat(disk);
  const S = feat(square);
  return ex({
    title: "La extensión distingue un círculo de un cuadrado",
    problem: "En una imagen de 9 × 9 hay un disco (radio 3.6 px) y, en otra, un cuadrado de 7 × 7. Calcula su área, su rectángulo contenedor y su extensión (área / área del rectángulo).",
    context: "Las características útiles cambian poco con lo que no importa (posición, brillo) y mucho entre clases.",
    given: ["Disco: píxeles a ≤ 3.6 del centro (4, 4)", "Cuadrado: 7 × 7"],
    unknown: "Área, rectángulo y extensión de cada forma.",
    assumptions: ["Formas ya segmentadas."],
    principle: "Extensión = área / (ancho·alto del rectángulo contenedor); un círculo ideal da π/4 ≈ 0.785 y un cuadrado, 1.",
    plan: "Contar píxeles, medir el rectángulo y dividir.",
    steps: [
      ["Disco", `área ${D.area}, rectángulo ${D.bw} × ${D.bh} → extensión ${f(D.extent, 3)}`],
      ["Cuadrado", `área ${S.area}, rectángulo ${S.bw} × ${S.bh} → extensión ${f(S.extent, 3)}`],
    ],
    result: `El disco tiene extensión ${f(D.extent, 2)} y el cuadrado ${f(S.extent, 2)}: la diferencia basta para separarlos aunque las áreas (${D.area} y ${S.area}) se parezcan.`,
    check: `π/4 = ${f(Math.PI / 4, 3)}: el disco pixelado se acerca al valor ideal.`,
    meaning: "Con imágenes muy pequeñas la pixelación aleja los valores del ideal: conviene medir las características con fotos reales.",
    pitfall: "Clasificar por área: depende de la distancia a la que esté el objeto.",
    variation: ["¿Qué extensión tiene un cuadrado girado 45°?", "Alrededor de 0.5: la extensión no es invariante a la rotación."],
    value: D.extent,
  });
}

function templateNoise(): WorkedEntry {
  const t = LETTERS.S!;
  const ncc = (a: number[], b: number[]) => {
    const ma = a.reduce((s, v) => s + v, 0) / a.length;
    const mb = b.reduce((s, v) => s + v, 0) / b.length;
    let num = 0;
    let da = 0;
    let db = 0;
    a.forEach((v, i) => {
      num += (v - ma) * (b[i]! - mb);
      da += (v - ma) ** 2;
      db += (b[i]! - mb) ** 2;
    });
    return num / Math.sqrt(da * db);
  };
  const order = [0, 12, 24, 6, 18, 3, 21, 9];
  const noisy = (k: number) => t.map((v, i) => (order.slice(0, k).includes(i) ? 1 - v : v));
  const ks = [0, 2, 4, 8];
  return ex({
    title: "Cuánto ruido aguanta la comparación con plantilla",
    problem: `La plantilla de la S (5 × 5) se compara con imágenes en las que el ruido invirtió 0, 2, 4 y 8 píxeles. Calcula la correlación normalizada en cada caso y compárala con la de la plantilla de la U.`,
    context: "El ruido baja la similitud con la plantilla correcta; mejorar la imagen sube la confianza más que cambiar el algoritmo.",
    given: ["Plantillas de 5 × 5", `Píxeles invertidos: ${ks.join(", ")}`],
    unknown: "Correlación con la S y con la U.",
    assumptions: ["Píxeles invertidos en posiciones fijas, para que el ejemplo sea reproducible."],
    principle: "NCC = Σ(a − ā)(b − b̄) / √(Σ(a − ā)²·Σ(b − b̄)²): 1 es idéntica.",
    plan: "Invertir píxeles y calcular la correlación con ambas plantillas.",
    steps: ks.map((k) => [`${k} invertidos`, `con S: ${f(ncc(noisy(k), t), 3)}; con U: ${f(ncc(noisy(k), LETTERS.U!), 3)}`] as [string, string]),
    result: `Con 8 píxeles invertidos la correlación con la S baja a ${f(ncc(noisy(8), t), 2)}; ${ncc(noisy(8), t) > ncc(noisy(8), LETTERS.U!) ? "todavía gana a la U" : "ya no gana a la U"} (${f(ncc(noisy(8), LETTERS.U!), 2)}).`,
    check: "Sin ruido la correlación con la S es exactamente 1.",
    meaning: "Iluminación pareja, enfoque y suficiente resolución mantienen el ruido bajo; un umbral de aceptación evita confundir letras dudosas.",
    pitfall: "Probar el reconocedor solo con imágenes limpias y concluir que es fiable.",
    variation: ["8 de 25 píxeles, ¿qué porcentaje de la imagen es?", "32 %."],
    value: ncc(noisy(8), t),
  });
}

function knn(): WorkedEntry {
  const train: [number, number, string][] = [
    [0.78, 1.0, "círculo"],
    [0.8, 1.05, "círculo"],
    [0.76, 0.95, "círculo"],
    [0.98, 1.0, "cuadrado"],
    [0.95, 1.1, "cuadrado"],
    [0.97, 0.9, "cuadrado"],
  ];
  const q: [number, number] = [0.86, 1.02];
  const d = train.map(([a, b, c]) => [Math.hypot(a - q[0], b - q[1]), c] as const).sort((x, y) => x[0] - y[0]);
  const vote = (k: number) => {
    const c = d.slice(0, k).map(([, l]) => l);
    const n = c.filter((l) => l === "círculo").length;
    return n * 2 > k ? "círculo" : "cuadrado";
  };
  return ex({
    title: "Clasificar con los vecinos más cercanos",
    problem: `Seis ejemplos etiquetados con (extensión, relación de aspecto). Una región nueva tiene (${q.join(", ")}). ¿Qué clase le asigna kNN con k = 1 y con k = 3?`,
    context: "kNN no entrena: guarda los ejemplos y vota con los más parecidos.",
    given: train.map(([a, b, c]) => `(${a}, ${b}): ${c}`).concat([`Consulta: (${q.join(", ")})`]),
    unknown: "Distancias y clase asignada.",
    assumptions: ["Distancia euclidiana; las dos características tienen escalas parecidas.", ILUS],
    principle: "Ordenar por distancia y votar entre los k primeros.",
    plan: "Calcular distancias, ordenar y votar.",
    steps: [
      ["Distancias", d.map(([v, l]) => `${f(v, 3)} (${l})`).join(", ")],
      ["k = 1", vote(1)],
      ["k = 3", `${d.slice(0, 3).map(([, l]) => l).join(", ")} → ${vote(3)}`],
    ],
    result: `Con k = 1 es «${vote(1)}»; con k = 3, «${vote(3)}». La consulta cae entre ambas clases: la extensión no la decide con claridad.`,
    check: `La extensión de la consulta (${q[0]}) está a ${f(q[0] - 0.78, 2)} del círculo más típico y a ${f(0.98 - q[0], 2)} del cuadrado más típico.`,
    meaning: "Si las características separan bien las clases, casi cualquier clasificador funciona; si no, ninguno.",
    pitfall: "Mezclar características de escalas muy distintas (área en píxeles con extensión 0–1): el área domina la distancia.",
    variation: ["Con la consulta (0.79, 1.0), ¿qué da k = 3?", "Círculo: sus tres vecinos más cercanos son círculos."],
  });
}

function confusion(): WorkedEntry {
  const labels = ["H", "S", "U"];
  const M = [
    [27, 2, 1],
    [3, 25, 2],
    [4, 1, 25],
  ];
  const total = M.flat().reduce((a, b) => a + b, 0);
  const diag = M.reduce((s, r, i) => s + r[i]!, 0);
  return ex({
    title: "Leer la matriz de confusión del conjunto de prueba",
    problem: `Probaste el clasificador con ${total} fotos que nunca vio (30 por letra). Filas: letra real; columnas: letra predicha. ¿Qué exactitud tiene y qué letra se reconoce peor?`,
    context: "La exactitud total esconde qué errores se cometen; la matriz los muestra.",
    given: labels.map((l, i) => `Real ${l}: ${M[i]!.map((v, j) => `${labels[j]} ${v}`).join(", ")}`),
    unknown: "Exactitud y sensibilidad por letra.",
    assumptions: ["Fotos de prueba tomadas en otra sesión, lugar y luz que las de entrenamiento.", ILUS],
    principle: "Exactitud = diagonal / total. Sensibilidad de una letra = aciertos / fotos de esa letra.",
    plan: "Sumar la diagonal y dividir cada fila.",
    steps: [
      ["Exactitud", `${diag}/${total} = ${f((diag / total) * 100, 1)} %`],
      ...labels.map((l, i) => [`Sensibilidad ${l}`, `${M[i]![i]}/30 = ${f((M[i]![i]! / 30) * 100, 1)} %`] as [string, string]),
      ["Error más común", `U predicha como H: ${M[2]![0]}`],
    ],
    result: `Exactitud de ${f((diag / total) * 100, 1)} %; la S y la U se reconocen peor (${f((25 / 30) * 100, 1)} %), y la confusión más frecuente es U → H.`,
    check: `Las filas suman 30 cada una y el total es ${total}.`,
    meaning: "Con esto se decide qué mejorar (por ejemplo, más fotos de U giradas) y luego se evalúa en un conjunto de prueba nuevo.",
    pitfall: "Ajustar el clasificador mirando este mismo conjunto de prueba: deja de medir casos nuevos.",
    variation: ["¿Qué precisión tiene la predicción «H» (aciertos entre todas las veces que dijo H)?", `${27}/${27 + 3 + 4} = ${f((27 / 34) * 100, 1)} %.`],
    value: diag / total,
  });
}

function multiView(): WorkedEntry {
  const [prior, hit, fa] = [0.3, 0.85, 0.1];
  const post = (k: number) => (hit ** k * prior) / (hit ** k * prior + fa ** k * (1 - prior));
  return ex({
    title: "Confirmar una víctima desde varias posiciones",
    problem: `De los candidatos que la cámara marca al explorar, el ${prior * 100} % son víctimas reales. El detector acierta el ${hit * 100} % y da falsa alarma en el ${fa * 100} %. ¿Qué confianza hay con 1, 2 y 3 vistas que coinciden?`,
    context: "Confirmar desde otra posición reduce las falsas alarmas, siempre que las vistas sean independientes.",
    given: [`Previa: ${prior}`, `Acierto: ${hit}`, `Falsa alarma: ${fa}`],
    unknown: "Confianza con 1, 2 y 3 vistas.",
    assumptions: ["Vistas independientes: posición y luz distintas.", ILUS],
    principle: "P(víctima | k sí) = hit^k·p / (hit^k·p + fa^k·(1 − p)).",
    plan: "Aplicar la fórmula para k = 1, 2, 3.",
    steps: [1, 2, 3].map((k) => [`${k} vista${k > 1 ? "s" : ""}`, `${f(post(k) * 100, 1)} %`] as [string, string]),
    result: `Una vista da ${f(post(1) * 100, 1)} %; dos, ${f(post(2) * 100, 1)} %; tres, ${f(post(3) * 100, 1)} %.`,
    check: `Cada vista multiplica la razón a favor por ${hit}/${fa} = ${f(hit / fa, 1)}.`,
    meaning: "Moverse un poco y volver a mirar cuesta segundos; una víctima falsa marcada puede costar puntos.",
    pitfall: "Tomar tres fotos desde el mismo lugar y contarlas como tres vistas: repiten el mismo error.",
    variation: ["Con previa 0.5, ¿qué confianza da una vista?", `${f(((hit * 0.5) / (hit * 0.5 + fa * 0.5)) * 100, 1)} %.`],
    value: post(2),
  });
}

function associate(): WorkedEntry {
  const [rx, ry, th] = [90, 60, 90];
  const [fwd, left] = [25, 5];
  const gx = rx + Math.cos(rad(th)) * fwd - Math.sin(rad(th)) * left;
  const gy = ry + Math.sin(rad(th)) * fwd + Math.cos(rad(th)) * left;
  const records: [string, number, number][] = [
    ["V1", 30, 30],
    ["V2", 88, 82],
  ];
  const gate = 10;
  const dists = records.map(([n, x, y]) => [n, Math.hypot(x - gx, y - gy)] as const).sort((a, b) => a[1] - b[1]);
  const match = dists[0]![1] <= gate;
  return ex({
    title: "¿Víctima nueva o la misma de antes?",
    problem: `El robot está en (${rx}, ${ry}) cm mirando al norte y ve una víctima ${fwd} cm al frente y ${left} cm a la izquierda. Ya hay registros ${records.map(([n, x, y]) => `${n} en (${x}, ${y})`).join(" y ")}. Con un radio de asociación de ${gate} cm, ¿es nueva?`,
    context: "Registrar dos veces la misma víctima es un error tan real como no verla.",
    given: [`Pose: (${rx}, ${ry}), θ = ${th}°`, `Detección: ${fwd} cm al frente, ${left} cm a la izquierda`, ...records.map(([n, x, y]) => `${n}: (${x}, ${y})`), `Radio: ${gate} cm`],
    unknown: "Posición global y decisión.",
    assumptions: ["Marco del robot: x al frente, y a la izquierda."],
    principle: "Global = pose ⊕ local; se asocia al registro más cercano si su distancia es menor que el radio.",
    plan: "Convertir a coordenadas del mapa y comparar con los registros.",
    steps: [
      ["Global", `(${rx} − ${left}, ${ry} + ${fwd}) = (${f(gx, 0)}, ${f(gy, 0)})`],
      ...dists.map(([n, dd]) => [`Distancia a ${n}`, `${f(dd, 1)} cm`] as [string, string]),
    ],
    result: match ? `Está a ${f(dists[0]![1], 1)} cm de ${dists[0]![0]}: es la misma víctima, no se registra otra vez.` : "Ningún registro está dentro del radio: es una víctima nueva.",
    check: "Mirando al norte, «al frente» suma a y y «a la izquierda» resta a x.",
    meaning: "El radio debe cubrir el error de la pose y de la estimación de distancia, pero ser menor que la separación entre víctimas.",
    pitfall: "Un radio enorme: dos víctimas cercanas se fusionan en una.",
    variation: ["Si el robot mirara al este (θ = 0°), ¿dónde quedaría la detección?", `(${rx + fwd}, ${ry + left}).`],
    value: dists[0]![1],
  });
}

/* ---------- 3.7 Autonomía ---------- */

function oneCycle(): WorkedEntry {
  const reads = { frente: 8, izquierda: 35, derecha: 7 };
  const T = 18;
  const walls = Object.fromEntries(Object.entries(reads).map(([k, v]) => [k, v < T])) as Record<keyof typeof reads, boolean>;
  const act = !walls.derecha ? "girar a la derecha" : !walls.frente ? "avanzar" : !walls.izquierda ? "girar a la izquierda" : "media vuelta";
  const [v, b] = [12, 14];
  const t = ((Math.PI / 2) * (b / 2)) / v;
  return ex({
    title: "Una vuelta completa de percepción, planificación y acción",
    problem: `Los sensores leen frente ${reads.frente}, izquierda ${reads.izquierda} y derecha ${reads.derecha} cm. La percepción usa umbral de ${T} cm, la planificación la mano derecha y la acción gira en el lugar a ±${v} cm/s con vía de ${b} cm. Sigue el dato por los tres bloques.`,
    context: "Separar los bloques permite probar cada uno por su cuenta: entra un dato, sale otro.",
    given: [`Lecturas: ${JSON.stringify(reads).replace(/"/g, "")}`, `Umbral: ${T} cm`, `Ruedas: ±${v} cm/s, b = ${b} cm`],
    unknown: "Paredes, acción y órdenes a los motores.",
    assumptions: [ILUS],
    principle: "Percepción: pared si lectura < umbral. Planificación: mano derecha. Acción: giro de 90° en el lugar, t = (π/2·b/2)/v.",
    plan: "Pasar el dato por cada bloque.",
    steps: [
      ["Percepción", `paredes: frente ${walls.frente ? "sí" : "no"}, izquierda ${walls.izquierda ? "sí" : "no"}, derecha ${walls.derecha ? "sí" : "no"}`],
      ["Planificación", act],
      ["Acción", `izquierda −${v}, derecha +${v} cm/s durante ${f(t, 3)} s`],
    ],
    result: `El robot decide ${act} y manda (−${v}, +${v}) cm/s durante ${f(t, 2)} s.`,
    check: `Cada rueda recorre ${v}·${f(t, 3)} = ${f(v * t, 2)} cm = un cuarto de la circunferencia de radio ${b / 2} (${f((Math.PI * b) / 4, 2)} cm).`,
    meaning: "Cada bloque se prueba con datos inventados: lecturas → paredes, paredes → acción, acción → velocidades.",
    pitfall: "Mezclar la lectura de sensores dentro de la función que decide: ya no se puede probar sin el robot.",
    variation: ["Con derecha 30 cm, ¿qué decide?", "Girar a la derecha."],
    value: t,
  });
}

function frontierOrder(): WorkedEntry {
  const start: [number, number] = [0, 0];
  const targets: [string, number, number][] = [
    ["A", 5, 4],
    ["B", 4, 0],
    ["C", 1, 3],
  ];
  const man = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const tour = (order: [string, number, number][]) => {
    let p = start;
    let tot = 0;
    for (const [, x, y] of order) {
      tot += man(p, [x, y]);
      p = [x, y];
    }
    return tot;
  };
  const left = [...targets];
  const greedy: [string, number, number][] = [];
  let p = start;
  while (left.length) {
    left.sort((a, b) => man(p, [a[1], a[2]]) - man(p, [b[1], b[2]]));
    const n = left.shift()!;
    greedy.push(n);
    p = [n[1], n[2]];
  }
  return ex({
    title: "En qué orden visitar las fronteras",
    problem: `En una sala abierta el robot está en (0, 0) y quedan tres fronteras: ${targets.map(([n, x, y]) => `${n} (${x}, ${y})`).join(", ")}. Compara visitarlas en el orden de la lista con ir siempre a la más cercana.`,
    context: "Elegir siempre la más cercana reduce los regresos largos.",
    given: targets.map(([n, x, y]) => `${n}: (${x}, ${y})`),
    unknown: "Movimientos de cada orden.",
    assumptions: ["Sala sin paredes: distancia = |Δx| + |Δy|.", ILUS],
    principle: "Movimientos = suma de distancias entre paradas consecutivas.",
    plan: "Sumar las distancias de ambos órdenes.",
    steps: [
      ["En orden de lista", `${targets.map(([n]) => n).join(" → ")}: ${tour(targets)} movimientos`],
      ["La más cercana", `${greedy.map(([n]) => n).join(" → ")}: ${tour(greedy)} movimientos`],
    ],
    result: `En orden de lista hace ${tour(targets)} movimientos; yendo a la más cercana, ${tour(greedy)}.`,
    check: `Ningún orden puede bajar de ${man(start, [5, 4])} movimientos: la frontera más lejana está a esa distancia del inicio.`,
    meaning: "La más cercana no siempre es la óptima, pero es simple y evita los peores recorridos.",
    pitfall: "Calcular la cercanía en línea recta cuando hay paredes: se mide con BFS sobre el mapa.",
    variation: ["¿Cuántos movimientos ahorra la más cercana?", `${tour(targets) - tour(greedy)}.`],
    value: tour(greedy),
  });
}

function wallBits(): WorkedEntry {
  const BIT = { N: 1, E: 2, S: 4, O: 8 } as const;
  const enc = (ws: (keyof typeof BIT)[]) => ws.reduce((a, w) => a | BIT[w], 0);
  const a = enc(["N", "O"]);
  const code = 13;
  const dec = (Object.keys(BIT) as (keyof typeof BIT)[]).filter((k) => code & BIT[k]);
  const cellsN = 8 * 8;
  return ex({
    title: "Guardar las paredes de cada baldosa en 4 bits",
    problem: `Cada baldosa guarda sus paredes en un número: N = 1, E = 2, S = 4, O = 8. ¿Qué número tiene una baldosa con paredes al norte y al oeste? ¿Qué paredes tiene la baldosa ${code}? ¿Cuánto ocupa un mapa de 8 × 8?`,
    context: "Guardar el mapa ordenado por coordenadas permite planificar y reanudar.",
    given: ["N = 1, E = 2, S = 4, O = 8", `Código a decodificar: ${code}`, "Mapa de 8 × 8"],
    unknown: "Código, paredes y tamaño.",
    assumptions: ["Un byte por baldosa (los 4 bits altos libres para «visitada», «víctima», etc.)."],
    principle: "Código = suma de los bits de las paredes; pared presente si código & bit ≠ 0.",
    plan: "Sumar bits, decodificar con AND y multiplicar baldosas.",
    steps: [
      ["N + O", `1 + 8 = ${a} (binario ${a.toString(2).padStart(4, "0")})`],
      [`Decodificar ${code}`, `${code.toString(2).padStart(4, "0")} → ${dec.join(", ")}`],
      ["Mapa", `${cellsN} baldosas × 1 byte = ${cellsN} bytes`],
    ],
    result: `N + O = ${a}; la baldosa ${code} tiene paredes ${dec.join(", ")} y solo está abierta al ${(Object.keys(BIT) as string[]).find((k) => !dec.includes(k as keyof typeof BIT))}: un callejón. El mapa ocupa ${cellsN} bytes.`,
    check: "Cada pared interior aparece en dos baldosas: si (x, y) tiene E, (x + 1, y) debe tener O. Comprobarlo detecta errores del mapa.",
    meaning: "Un mapa compacto se guarda y se envía por telemetría sin problemas.",
    pitfall: "Marcar la pared en una sola de las dos baldosas: el planificador cree que se puede pasar desde el otro lado.",
    variation: ["¿Qué código tiene una baldosa con todas las paredes?", "15."],
    value: a,
  });
}

function goalBudget(): WorkedEntry {
  const [left, tCell, margin] = [60, 2, 10];
  const back = 8;
  const options: [string, number, number][] = [
    ["Frontera cercana", 5, 11],
    ["Frontera lejana", 12, 18],
  ];
  const cost = (go: number, ret: number) => go * tCell + ret * tCell + margin;
  return ex({
    title: "Seguir explorando o regresar",
    problem: `Quedan ${left} s de ronda. Volver al inicio desde aquí cuesta ${back} baldosas; cada baldosa tarda ${tCell} s y quieres ${margin} s de margen. Hay dos fronteras pendientes: ${options.map(([n, g, r]) => `${n.toLowerCase()} a ${g} baldosas (desde ella, el inicio queda a ${r})`).join(" y ")}. ¿Cuál puedes visitar sin arriesgar el regreso?`,
    context: "Llevar la lista de objetivos pendientes y el costo de regresar decide cuándo volver.",
    given: [`Tiempo restante: ${left} s`, `Regreso directo: ${back} baldosas`, `${tCell} s por baldosa`, `Margen: ${margin} s`],
    unknown: "Tiempo de cada opción y decisión.",
    assumptions: ["Distancias calculadas con BFS sobre el mapa conocido.", "Si las reglas de tu competencia no premian el regreso, el criterio cambia.", ILUS],
    principle: "Una frontera es viable si ida + regreso desde ella + margen ≤ tiempo restante.",
    plan: "Calcular el tiempo de cada opción.",
    steps: [
      ["Regresar ya", `${back}·${tCell} + ${margin} = ${back * tCell + margin} s`],
      ...options.map(([n, g, r]) => [n, `${g}·${tCell} + ${r}·${tCell} + ${margin} = ${cost(g, r)} s ${cost(g, r) <= left ? "≤" : ">"} ${left} s`] as [string, string]),
    ],
    result: `La frontera cercana cabe (${cost(options[0]![1], options[0]![2])} s); la lejana (${cost(options[1]![1], options[1]![2])} s) no: después de la cercana, el robot regresa.`,
    check: `${left} − ${cost(options[0]![1], options[0]![2])} = ${left - cost(options[0]![1], options[0]![2])} s de sobra además del margen.`,
    meaning: "La exploración termina cuando no quedan objetivos alcanzables o cuando ya no alcanza el tiempo para volver.",
    pitfall: "Calcular solo el tiempo de ida a la frontera y olvidar el regreso desde ella.",
    variation: ["¿Con cuánto tiempo restante sería viable la frontera lejana?", `${cost(options[1]![1], options[1]![2])} s.`],
    value: cost(options[0]![1], options[0]![2]),
  });
}

function rampFilter(): WorkedEntry {
  const series = [0.5, 0.2, -0.3, 6.1, 0.4, 0.1, -0.2, 5.2, 0.3, 0.0, 0.6, -0.1, 3.5, 6.8, 9.9, 12.6, 14.8, 15.1, 15.0, 14.9];
  const T = 4;
  const N = 5;
  const dtMs = 10;
  const raw = series.map((v) => v > T);
  const avg = series.map((_, i) => (i < N - 1 ? NaN : series.slice(i - N + 1, i + 1).reduce((a, b) => a + b, 0) / N));
  const rampStart = 12;
  const rawFalse = raw.filter((v, i) => v && i < rampStart).length;
  const avgFirst = avg.findIndex((v) => v > T);
  const avgFalse = avg.filter((v, i) => v > T && i < rampStart).length;
  const rawFirst = raw.findIndex((v, i) => v && i >= rampStart);
  return ex({
    title: "Detectar la rampa sin confundirla con la vibración",
    problem: `La IMU entrega la inclinación cada ${dtMs} ms: [${series.join(", ")}]°. La rampa empieza en la muestra ${rampStart}. Con umbral de ${T}°, ¿cuántas falsas alarmas hay sin filtro y con una media móvil de ${N} muestras? ¿Cuánto retardo agrega la media?`,
    context: "Un umbral solo dispara con cada pico de vibración; la media exige que la inclinación se mantenga.",
    given: [`Serie (°): ${series.join(", ")}`, `Umbral: ${T}°`, `Media de ${N} muestras`, `Δt = ${dtMs} ms`],
    unknown: "Falsas alarmas y retardo.",
    assumptions: [ILUS],
    principle: "Media móvil: promedio de las últimas N muestras.",
    plan: "Aplicar el umbral a la serie cruda y a la filtrada.",
    steps: [
      ["Sin filtro", `supera ${T}° en las muestras ${raw.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).join(", ")} → ${rawFalse} falsas alarmas; detecta la rampa en ${rawFirst}`],
      ["Media móvil", `${avg.map((v) => (Number.isNaN(v) ? "–" : f(v, 1))).join(", ")}`],
      ["Con filtro", `primera muestra > ${T}°: ${avgFirst} → ${avgFalse} falsas alarmas`],
      ["Retardo", `${avgFirst} − ${rawFirst} = ${avgFirst - rawFirst} muestra${avgFirst - rawFirst === 1 ? "" : "s"} = ${(avgFirst - rawFirst) * dtMs} ms`],
    ],
    result: `Sin filtro hay ${rawFalse} falsas alarmas; con la media, ${avgFalse}, a cambio de ${(avgFirst - rawFirst) * dtMs} ms de retardo.`,
    check: `Un pico de 6.1° promediado con cuatro valores cercanos a 0 da ≈ ${f(series.slice(0, 5).reduce((a, b) => a + b, 0) / 5, 1)}°, por debajo del umbral.`,
    meaning: "Al detectar la rampa, el robot reduce la velocidad y necesita más par en las ruedas.",
    pitfall: "Una media muy larga: detecta la rampa cuando el robot ya va a la mitad.",
    variation: ["Con media de 3 muestras, ¿hay falsas alarmas?", `${(() => {
      const a3 = series.map((_, i) => (i < 2 ? 0 : (series[i]! + series[i - 1]! + series[i - 2]!) / 3));
      const n = a3.filter((v, i) => v > T && i < rampStart).length;
      return n ? `Sí, ${n}` : "No";
    })()}.`],
    value: (avgFirst - rawFirst) * dtMs,
  });
}

function headingHold(): WorkedEntry {
  const [v, b, mismatch, dist, kp] = [20, 14, 0.08, 100, 0.5];
  const dv = v * mismatch;
  const omega = dv / b;
  const T = dist / v;
  const theta = omega * T;
  const R = v / omega;
  const lateral = R * (1 - Math.cos(theta));
  const ess = dv / kp;
  return ex({
    title: "Un motor rinde 8 % menos: lazo abierto, P y PI",
    problem: `Ambas ruedas reciben la orden de ${v} cm/s, pero una entrega ${mismatch * 100} % menos. Vía ${b} cm. ¿Cuánto se desvía en ${dist} cm sin control? Con un control P de rumbo (Kp = ${kp} cm/s por grado), ¿qué error queda? ¿Y con PI?`,
    context: "El control de rumbo ajusta la diferencia de velocidad entre ruedas según el error angular.",
    given: [`v = ${v} cm/s`, `Diferencia: ${mismatch * 100} %`, `b = ${b} cm`, `Distancia: ${dist} cm`, `Kp = ${kp} (cm/s)/°`],
    unknown: "Desvío en lazo abierto y error estacionario.",
    assumptions: ["Se toma v como la velocidad media aproximada.", ILUS],
    principle: "ω = Δv/b; desvío = R(1 − cos θ) con R = v/ω. Con P, el error que equilibra la falla es Δv/Kp; el integral lo lleva a cero.",
    plan: "Calcular la curva en lazo abierto y el equilibrio del control P.",
    steps: [
      ["Diferencia", `${v}·${mismatch} = ${f(dv, 1)} cm/s → ω = ${f(dv, 1)}/${b} = ${f(omega, 4)} rad/s (${f(deg(omega), 2)} °/s)`],
      ["Lazo abierto", `en ${f(T, 0)} s gira ${f(deg(theta), 1)}°; desvío ${f(R, 1)}·(1 − cos ${f(deg(theta), 1)}°) = ${f(lateral, 1)} cm`],
      ["Con P", `error que compensa ${f(dv, 1)} cm/s: ${f(dv, 1)}/${kp} = ${f(ess, 1)}°`],
      ["Con PI", "el integral crece mientras haya error: en equilibrio el error es 0°"],
    ],
    result: `Sin control se desvía ${f(lateral, 1)} cm en un metro; con P queda inclinado ${f(ess, 1)}° de forma permanente; con PI, nada.`,
    check: `Duplicar Kp reduce el error del P a la mitad (${f(ess / 2, 1)}°) pero no lo elimina.`,
    meaning: "El término integral es el que corrige una falla constante, como un motor más débil.",
    pitfall: "Subir Kp hasta que el error parezca cero: el robot empieza a oscilar.",
    variation: ["Con 4 % de diferencia, ¿qué error deja el P?", `${f((v * 0.04) / kp, 1)}°.`],
    value: lateral,
  });
}

function returnHome(): WorkedEntry {
  const trail = ["S", "A", "B", "C", "B", "A", "S", "D", "E", "D", "F", "G", "F", "H"];
  const adj: Record<string, string[]> = { S: ["A", "D"], A: ["S", "B"], B: ["A", "C"], C: ["B"], D: ["S", "E", "F"], E: ["D"], F: ["D", "G", "H"], G: ["F"], H: ["F"] };
  const dist: Record<string, number> = { H: 0 };
  const q = ["H"];
  while (q.length) {
    const u = q.shift()!;
    for (const v of adj[u]!) if (!(v in dist)) {
      dist[v] = dist[u]! + 1;
      q.push(v);
    }
  }
  return ex({
    title: "Regresar por el mapa, no deshaciendo el recorrido",
    problem: `El robot exploró en profundidad y su registro de movimientos fue ${trail.join(" → ")}. Terminó en H. ¿Cuántos movimientos cuesta volver deshaciendo el registro y cuántos con BFS sobre el mapa?`,
    context: "El retorno se planifica sobre el mapa conocido: solo por baldosas visitadas, con el menor número de movimientos.",
    given: [`Registro: ${trail.join(" → ")}`, `Mapa: ${Object.entries(adj).map(([k, v]) => `${k}–${v.join("/")}`).join(", ")}`],
    unknown: "Movimientos de cada forma de regresar.",
    assumptions: ["Baldosas de igual costo."],
    principle: "BFS desde la posición actual da el mínimo de movimientos en un mapa de costos iguales.",
    plan: "Contar el registro y correr BFS.",
    steps: [
      ["Deshacer el registro", `${trail.length - 1} movimientos`],
      ["BFS desde H", `distancia a S = ${dist.S}: H → F → D → S`],
    ],
    result: `Deshaciendo el registro haría ${trail.length - 1} movimientos; con BFS, ${dist.S}.`,
    check: `${dist.S} es la profundidad de H en el árbol desde S: no hay camino más corto en un árbol.`,
    meaning: "El registro sirve para depurar; para moverse se usa el mapa.",
    pitfall: "Planificar el retorno por baldosas nunca visitadas para ahorrar: sus paredes no se conocen.",
    variation: ["Si terminara en C, ¿cuántos movimientos con BFS?", "3."],
    value: dist.S,
  });
}

function sensorTimeout(): WorkedEntry {
  const reads = [12, 11, 0, 10, 999, 999, 999, 999];
  const [lo, hi] = [2, 400];
  const period = 50;
  const limit = 3;
  const v = 20;
  let bad = 0;
  let failAt = -1;
  const marks = reads.map((r, i) => {
    const ok = r >= lo && r <= hi;
    bad = ok ? 0 : bad + 1;
    if (bad === limit && failAt < 0) failAt = i;
    return ok ? "válida" : "inválida";
  });
  const travel = (v * limit * period) / 1000;
  return ex({
    title: "Detectar que un sensor dejó de responder",
    problem: `El sensor frontal entrega lecturas cada ${period} ms: [${reads.join(", ")}] cm (999 = sin eco). Son válidas entre ${lo} y ${hi} cm. Se declara fallo tras ${limit} inválidas seguidas. ¿Cuándo se declara y cuánto avanza el robot a ${v} cm/s mientras tanto?`,
    context: "Un sensor que falla no avisa: hay que detectarlo con rangos plausibles y tiempos de espera.",
    given: [`Lecturas: ${reads.join(", ")}`, `Rango válido: ${lo}–${hi} cm`, `${limit} inválidas seguidas = fallo`, `Periodo: ${period} ms`],
    unknown: "Momento del fallo y distancia recorrida a ciegas.",
    assumptions: [ILUS],
    principle: "Contador de inválidas consecutivas; se reinicia con una válida.",
    plan: "Recorrer la serie con el contador.",
    steps: [
      ["Clasificar", reads.map((r, i) => `${r}: ${marks[i]}`).join("; ")],
      ["Fallo", `lectura ${failAt + 1} (contador = ${limit})`],
      ["A ciegas", `${v} cm/s × ${limit}·${period} ms = ${f(travel, 1)} cm`],
    ],
    result: `El 0 aislado no dispara el fallo (el contador vuelve a 0); se declara fallo en la lectura ${failAt + 1}, tras avanzar ${f(travel, 1)} cm sin dato frontal.`,
    check: `${f(travel, 1)} cm debe ser menor que la distancia de frenado que deja tu umbral de pared frontal.`,
    meaning: "Al declarar el fallo, el robot pasa a un comportamiento seguro: más lento y apoyado en los sensores laterales.",
    pitfall: "Seguir usando la última lectura válida para siempre: ya no corresponde al mundo.",
    variation: ["Con fallo tras 2 inválidas, ¿cuánto avanza a ciegas?", `${f((v * 2 * period) / 1000, 1)} cm.`],
    value: travel,
  });
}

function unitTests(): WorkedEntry {
  const [LO, HI] = [0, 255];
  const buggy = (x: number) => (x > HI ? HI : x < -255 ? LO : x);
  const good = (x: number) => Math.max(LO, Math.min(HI, x));
  const cases = [-300, -20, 0, 100, 255, 300];
  const results = cases.map((x) => [x, good(x), buggy(x)] as const);
  const fails = results.filter(([, e, g]) => e !== g);
  return ex({
    title: "Una tabla de pruebas encuentra el error del límite",
    problem: `limitar(x) debe dejar x entre ${LO} y ${HI}. La implementación compara con −255 en lugar de ${LO} para el límite inferior. Ejecuta los casos ${cases.join(", ")}: ¿cuáles fallan?`,
    context: "Una prueba compara la salida obtenida con la esperada; los casos en los bordes son los que encuentran errores.",
    given: [`Esperado: min(${HI}, max(${LO}, x))`, `Casos: ${cases.join(", ")}`],
    unknown: "Casos que fallan.",
    assumptions: ["La expectativa está bien escrita: el error está en el código."],
    principle: "Prueba = entrada + salida esperada; falla si la obtenida es distinta.",
    plan: "Ejecutar ambas funciones y comparar.",
    steps: results.map(([x, e, g]) => [`limitar(${x})`, `esperado ${e}, obtenido ${g} → ${e === g ? "pasa" : "falla"}`] as [string, string]),
    result: `${fails.length === 1 ? "Falla" : "Fallan"} ${fails.length} de ${cases.length}: ${fails.map(([x]) => x).join(" y ")}. Los valores entre −255 y −1 se cuelan sin recortar.`,
    check: "−300 pasa por casualidad: el código lo recorta a 0 aunque compara con el límite equivocado.",
    meaning: "Después de las pruebas unitarias vienen las de subsistema, integración y rondas completas, registrando cada fallo.",
    pitfall: "Probar solo valores «normales» como 100: el error no aparece.",
    variation: ["¿Qué caso añadirías para el borde superior?", "256 (debe dar 255)."],
    value: fails.length,
  });
}

export const WORKED_MAZE_NAV: Record<string, WorkedEntry> = {
  "3.5-001": wallThreshold(),
  "3.5-002": wallFollowP(),
  "3.5-003": rightHand(),
  "3.5-004": leftHand(),
  "3.5-005": cornerTable(),
  "3.5-006": degreeCount(),
  "3.5-007": deadEndFill(),
  "3.5-011": markovLocalization(),
  "3.5-012": mappingPose(),
  "3.5-013": topological(),
  "3.5-014": occupancyLogOdds(),
  "3.5-015": frontierSizes(),
  "3.5-016": nearestFrontier(),
  "3.5-017": planCost(),
  "3.5-018": dfsVsBfs(),
  "3.5-022": floodFill(),
  "3.5-023": replan(),
  "3.5-024": loopClosure(),
  "3.5-025": particleWeights(),
  "3.6-001": shadowSegment(),
  "3.6-002": whiteBalance(),
  "3.6-003": symbolRotation(),
  "3.6-004": shapeFeatures(),
  "3.6-006": templateNoise(),
  "3.6-007": knn(),
  "3.6-008": confusion(),
  "3.6-011": multiView(),
  "3.6-013": associate(),
  "3.7-001": oneCycle(),
  "3.7-002": frontierOrder(),
  "3.7-003": wallBits(),
  "3.7-004": goalBudget(),
  "3.7-007": rampFilter(),
  "3.7-008": headingHold(),
  "3.7-011": returnHome(),
  "3.7-012": sensorTimeout(),
  "3.7-013": unitTests(),
};
