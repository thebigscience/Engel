/**
 * Protoboard con multímetro (simulador `protoboard`, v1).
 *
 * Geometría de una protoboard de media medida: 30 columnas; en cada columna las filas a–e
 * forman una tira conectada y las filas f–j otra. Arriba y abajo hay dos rieles (+ y −)
 * continuos a lo largo de las 30 columnas. La fuente se conecta solo a los rieles de arriba:
 * los de abajo quedan sin alimentar hasta que un cable los une (error clásico).
 *
 * Solución: análisis nodal (KCL) en corriente continua. Cada tira o riel es un nodo; los
 * componentes son conductancias (resistor, cable, botón cerrado, potenciómetro) o modelos
 * por tramos (LED). El LED encendido es una caída Vf en serie con Rd; apagado, casi abierto.
 * Se itera el estado de cada LED hasta que sea coherente con los voltajes resultantes.
 *
 * Supuestos (documentados en la ficha del laboratorio):
 * - Fuente con resistencia interna de 0.05 Ω y sin límite de corriente: un corto se detecta
 *   por la corriente enorme, no se modela la protección de una fuente real.
 * - Vf del LED es un valor típico supuesto por color; la real está en la hoja de datos.
 * - Cables y botón cerrado: 0.01 Ω. Sin capacitancias ni inductancias: solo régimen estable.
 * - Óhmetro: inyecta una corriente de prueba con la fuente desconectada; los LED cuentan como
 *   abiertos (la prueba de diodo de un multímetro real es un modo aparte).
 *
 * Motor puro: sin dependencias de UI, determinista y testeable.
 */

export const BREADBOARD_SIMULATOR_ID = "protoboard";
export const BREADBOARD_SIMULATOR_VERSION = 1;

export const COLUMNS = 30;
export const TOP_ROWS = ["a", "b", "c", "d", "e"] as const;
export const BOTTOM_ROWS = ["f", "g", "h", "i", "j"] as const;
export const ROWS = [...TOP_ROWS, ...BOTTOM_ROWS] as const;
export type Row = (typeof ROWS)[number];
/** Rieles: TP/TN arriba (+/−), BP/BN abajo. */
export const RAILS = ["TP", "TN", "BP", "BN"] as const;
export type Rail = (typeof RAILS)[number];

export const SUPPLY_INTERNAL_OHMS = 0.05;
export const WIRE_OHMS = 0.01;
export const LED_RD_OHMS = 0.5;
export const LED_OFF_SIEMENS = 1e-9;
const GMIN = 1e-9;
/** Corriente de la fuente a partir de la cual se declara cortocircuito, en A. */
export const SHORT_CIRCUIT_A = 1;
/** Límite supuesto para el aviso de sobrecorriente en un LED de 5 mm, en A. */
export const LED_MAX_A = 0.02;
export const RESISTOR_MAX_W = 0.25;

export const LED_COLORS = {
  rojo: { label: "Rojo", vf: 2.0 },
  amarillo: { label: "Amarillo", vf: 2.1 },
  azul: { label: "Azul", vf: 3.1 },
} as const;
export type LedColor = keyof typeof LED_COLORS;

/** Valores comerciales de la serie E12 que se ofrecen en la paleta, en Ω. */
export const RESISTOR_VALUES = [100, 220, 330, 470, 1000, 2200, 4700, 10_000, 47_000, 100_000] as const;

export type Part =
  | { id: string; kind: "resistor"; ohms: number; a: string; b: string }
  | { id: string; kind: "led"; color: LedColor; anode: string; cathode: string }
  | { id: string; kind: "wire"; a: string; b: string }
  | { id: string; kind: "button"; pressed: boolean; a: string; b: string }
  | { id: string; kind: "pot"; ohms: number; wiper: number; a: string; w: string; b: string };

export type PartKind = Part["kind"];

export interface Circuit {
  supplyVolts: number;
  supplyOn: boolean;
  parts: Part[];
}

// ---------- Agujeros y nodos ----------

/** Agujero de tira: «c12». Agujero de riel: «TP12». */
export function holeId(row: Row | Rail, col: number): string {
  return `${row}${col}`;
}

export interface Hole {
  id: string;
  kind: "strip" | "rail";
  row: Row | Rail;
  col: number;
}

export function parseHole(id: string): Hole | null {
  const rail = /^(TP|TN|BP|BN)(\d{1,2})$/.exec(id);
  if (rail) {
    const col = Number(rail[2]);
    return col >= 1 && col <= COLUMNS ? { id, kind: "rail", row: rail[1] as Rail, col } : null;
  }
  const strip = /^([a-j])(\d{1,2})$/.exec(id);
  if (strip) {
    const col = Number(strip[2]);
    return col >= 1 && col <= COLUMNS ? { id, kind: "strip", row: strip[1] as Row, col } : null;
  }
  return null;
}

/** Nodo eléctrico de un agujero: la tira de 5 agujeros o el riel completo. */
export function nodeOf(id: string): string {
  const h = parseHole(id);
  if (!h) throw new Error(`Agujero inválido: ${id}`);
  if (h.kind === "rail") return h.row as Rail;
  return (TOP_ROWS as readonly string[]).includes(h.row) ? `T${h.col}` : `B${h.col}`;
}

export function nodeLabel(node: string): string {
  switch (node) {
    case "TP":
      return "riel + de arriba";
    case "TN":
      return "riel − de arriba";
    case "BP":
      return "riel + de abajo";
    case "BN":
      return "riel − de abajo";
  }
  const half = node[0] === "T" ? "a–e" : "f–j";
  return `tira ${half} de la columna ${node.slice(1)}`;
}

export function leadsOf(p: Part): { name: string; hole: string }[] {
  switch (p.kind) {
    case "led":
      return [
        { name: "ánodo (+)", hole: p.anode },
        { name: "cátodo (−)", hole: p.cathode },
      ];
    case "pot":
      return [
        { name: "extremo 1", hole: p.a },
        { name: "cursor", hole: p.w },
        { name: "extremo 2", hole: p.b },
      ];
    default:
      return [
        { name: "pata 1", hole: p.a },
        { name: "pata 2", hole: p.b },
      ];
  }
}

export const LEAD_COUNT: Record<PartKind, number> = { resistor: 2, led: 2, wire: 2, button: 2, pot: 3 };

/** Comprueba que cada agujero exista y tenga como máximo una pata. */
export function validateCircuit(c: Circuit): string[] {
  const errors: string[] = [];
  const used = new Map<string, string>();
  if (!(c.supplyVolts > 0 && c.supplyVolts <= 12)) errors.push("La fuente debe estar entre 0 y 12 V.");
  for (const p of c.parts) {
    for (const lead of leadsOf(p)) {
      if (!parseHole(lead.hole)) errors.push(`${p.id}: el agujero «${lead.hole}» no existe.`);
      const prev = used.get(lead.hole);
      if (prev) errors.push(`El agujero ${lead.hole} ya tiene una pata de ${prev}.`);
      used.set(lead.hole, p.id);
    }
    if ((p.kind === "resistor" || p.kind === "pot") && !(p.ohms > 0)) errors.push(`${p.id}: la resistencia debe ser positiva.`);
    if (p.kind === "pot" && !(p.wiper >= 0 && p.wiper <= 1)) errors.push(`${p.id}: el cursor va de 0 a 1.`);
  }
  return errors;
}

// ---------- Elementos lineales equivalentes ----------

interface Branch {
  part: string;
  /** Nombre del tramo dentro del componente (el potenciómetro tiene dos). */
  sub?: string;
  a: string;
  b: string;
  g: number;
  /** Fuente de corriente equivalente de a hacia b (Norton): I = g·(Va − Vb) − j. */
  j: number;
}

function potHalves(p: Extract<Part, { kind: "pot" }>): [number, number] {
  return [Math.max(1, p.ohms * p.wiper), Math.max(1, p.ohms * (1 - p.wiper))];
}

function branchesFor(c: Circuit, ledOn: Map<string, boolean>, mode: "operate" | "ohm"): Branch[] {
  const out: Branch[] = [];
  for (const p of c.parts) {
    switch (p.kind) {
      case "resistor":
        out.push({ part: p.id, a: nodeOf(p.a), b: nodeOf(p.b), g: 1 / p.ohms, j: 0 });
        break;
      case "wire":
        out.push({ part: p.id, a: nodeOf(p.a), b: nodeOf(p.b), g: 1 / WIRE_OHMS, j: 0 });
        break;
      case "button":
        if (p.pressed) out.push({ part: p.id, a: nodeOf(p.a), b: nodeOf(p.b), g: 1 / WIRE_OHMS, j: 0 });
        break;
      case "pot": {
        const [r1, r2] = potHalves(p);
        out.push({ part: p.id, sub: "1-cursor", a: nodeOf(p.a), b: nodeOf(p.w), g: 1 / r1, j: 0 });
        out.push({ part: p.id, sub: "cursor-2", a: nodeOf(p.w), b: nodeOf(p.b), g: 1 / r2, j: 0 });
        break;
      }
      case "led": {
        const on = mode === "operate" && ledOn.get(p.id) === true;
        const g = on ? 1 / LED_RD_OHMS : LED_OFF_SIEMENS;
        out.push({ part: p.id, a: nodeOf(p.anode), b: nodeOf(p.cathode), g, j: on ? g * LED_COLORS[p.color].vf : 0 });
        break;
      }
    }
  }
  return out;
}

/** Resuelve A·x = b con eliminación gaussiana y pivoteo parcial. */
export function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r]![col]!) > Math.abs(M[piv]![col]!)) piv = r;
    [M[col], M[piv]] = [M[piv]!, M[col]!];
    const d = M[col]![col]!;
    if (Math.abs(d) < 1e-300) throw new Error("Sistema singular");
    for (let r = col + 1; r < n; r++) {
      const f = M[r]![col]! / d;
      if (f === 0) continue;
      for (let k = col; k <= n; k++) M[r]![k]! -= f * M[col]![k]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r]![n]!;
    for (let k = r + 1; k < n; k++) s -= M[r]![k]! * x[k]!;
    x[r] = s / M[r]![r]!;
  }
  return x;
}

interface Source {
  node: string;
  /** Corriente inyectada al nodo (A) y conductancia a tierra que la acompaña (Norton). */
  inject: number;
  g: number;
}

/** Análisis nodal con tierra en TN. Devuelve el voltaje de cada nodo usado. */
function nodal(nodes: string[], branches: Branch[], sources: Source[]): Map<string, number> {
  const idx = new Map<string, number>();
  for (const n of nodes) if (n !== "TN") idx.set(n, idx.size);
  const N = idx.size;
  const A = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const rhs = new Array<number>(N).fill(0);
  for (let i = 0; i < N; i++) A[i]![i]! += GMIN;
  const stamp = (n: string, m: string, g: number) => {
    const i = idx.get(n);
    const k = idx.get(m);
    if (i !== undefined) A[i]![i]! += g;
    if (k !== undefined) A[k]![k]! += g;
    if (i !== undefined && k !== undefined) {
      A[i]![k]! -= g;
      A[k]![i]! -= g;
    }
  };
  for (const br of branches) {
    stamp(br.a, br.b, br.g);
    const i = idx.get(br.a);
    const k = idx.get(br.b);
    if (i !== undefined) rhs[i]! += br.j;
    if (k !== undefined) rhs[k]! -= br.j;
  }
  for (const s of sources) {
    stamp(s.node, "TN", s.g);
    const i = idx.get(s.node);
    if (i !== undefined) rhs[i]! += s.inject;
  }
  const x = N ? solveLinear(A, rhs) : [];
  const v = new Map<string, number>([["TN", 0]]);
  for (const [n, i] of idx) v.set(n, x[i]!);
  return v;
}

function usedNodes(c: Circuit): string[] {
  const set = new Set<string>(["TP", "TN"]);
  for (const p of c.parts) for (const l of leadsOf(p)) set.add(nodeOf(l.hole));
  return [...set];
}

/** Nodos conectados (por elementos que conducen) a la fuente o a tierra. */
function drivenNodes(branches: Branch[], roots: string[]): Set<string> {
  const adj = new Map<string, string[]>();
  for (const br of branches) {
    if (br.g < 1e-6) continue;
    (adj.get(br.a) ?? adj.set(br.a, []).get(br.a)!).push(br.b);
    (adj.get(br.b) ?? adj.set(br.b, []).get(br.b)!).push(br.a);
  }
  const seen = new Set(roots);
  const stack = [...roots];
  while (stack.length) {
    const n = stack.pop()!;
    for (const m of adj.get(n) ?? []) {
      if (seen.has(m)) continue;
      seen.add(m);
      stack.push(m);
    }
  }
  return seen;
}

// ---------- Resultado ----------

export interface PartReading {
  id: string;
  kind: PartKind;
  /** Corriente que entra por la primera pata (ánodo en el LED), en A. */
  current: number;
  /** Voltaje entre la primera y la última pata, en V. */
  voltage: number;
  power: number;
  ledOn?: boolean;
  /** Brillo relativo 0–1 (I / 20 mA, saturado). No es fotometría. */
  brightness?: number;
}

export type WarningCode = "corto" | "led-sobrecorriente" | "resistor-potencia" | "led-invertido" | "misma-tira" | "riel-sin-fuente" | "sin-convergencia";

export interface CircuitWarning {
  code: WarningCode;
  part?: string;
  message: string;
}

export interface CircuitSolution {
  ok: boolean;
  errors: string[];
  voltages: Map<string, number>;
  floating: Set<string>;
  parts: Map<string, PartReading>;
  supplyCurrent: number;
  warnings: CircuitWarning[];
  iterations: number;
}

function partVoltage(p: Part, v: Map<string, number>): number {
  const leads = leadsOf(p);
  return (v.get(nodeOf(leads[0]!.hole)) ?? 0) - (v.get(nodeOf(leads[leads.length - 1]!.hole)) ?? 0);
}

export function solveCircuit(c: Circuit): CircuitSolution {
  const errors = validateCircuit(c);
  const empty: CircuitSolution = { ok: false, errors, voltages: new Map(), floating: new Set(), parts: new Map(), supplyCurrent: 0, warnings: [], iterations: 0 };
  if (errors.length) return empty;

  const nodes = usedNodes(c);
  const sources: Source[] = c.supplyOn ? [{ node: "TP", inject: c.supplyVolts / SUPPLY_INTERNAL_OHMS, g: 1 / SUPPLY_INTERNAL_OHMS }] : [];
  const leds = c.parts.filter((p): p is Extract<Part, { kind: "led" }> => p.kind === "led");
  const ledOn = new Map<string, boolean>(leds.map((l) => [l.id, false]));

  let v = new Map<string, number>();
  let branches: Branch[] = [];
  let iterations = 0;
  let converged = false;
  // Iteración de estados del LED: encender los que tienen V ≥ Vf apagados y apagar los que
  // conducirían corriente negativa estando encendidos. Termina porque los estados son finitos;
  // se limita por seguridad.
  for (; iterations < 2 * leds.length + 4; iterations++) {
    branches = branchesFor(c, ledOn, "operate");
    v = nodal(nodes, branches, sources);
    let changed = false;
    for (const l of leds) {
      const vd = (v.get(nodeOf(l.anode)) ?? 0) - (v.get(nodeOf(l.cathode)) ?? 0);
      const vf = LED_COLORS[l.color].vf;
      const on = ledOn.get(l.id)!;
      const next = on ? vd >= vf - 1e-9 : vd > vf + 1e-9;
      if (next !== on) {
        ledOn.set(l.id, next);
        changed = true;
      }
    }
    if (!changed) {
      converged = true;
      break;
    }
  }

  const roots = c.supplyOn ? ["TP", "TN"] : ["TN"];
  const driven = drivenNodes(branches, roots);
  const floating = new Set(nodes.filter((n) => !driven.has(n)));
  // Sin fuente encendida no hay nada que defina un voltaje: todo vale 0 salvo lo flotante.
  const parts = new Map<string, PartReading>();
  for (const p of c.parts) {
    const own = branches.filter((b) => b.part === p.id);
    let current = 0;
    if (p.kind === "pot") {
      const first = own.find((b) => b.sub === "1-cursor")!;
      current = first.g * ((v.get(first.a) ?? 0) - (v.get(first.b) ?? 0)) - first.j;
    } else if (own.length) {
      const b = own[0]!;
      current = b.g * ((v.get(b.a) ?? 0) - (v.get(b.b) ?? 0)) - b.j;
    }
    const voltage = partVoltage(p, v);
    const reading: PartReading = { id: p.id, kind: p.kind, current, voltage, power: Math.abs(current * voltage) };
    if (p.kind === "pot") {
      reading.power = own.reduce((s, b) => s + b.g * ((v.get(b.a) ?? 0) - (v.get(b.b) ?? 0)) ** 2, 0);
    }
    if (p.kind === "led") {
      reading.ledOn = ledOn.get(p.id) === true && current > 1e-6;
      reading.brightness = reading.ledOn ? Math.min(1, current / LED_MAX_A) : 0;
    }
    parts.set(p.id, reading);
  }
  const supplyCurrent = c.supplyOn ? (c.supplyVolts - (v.get("TP") ?? 0)) / SUPPLY_INTERNAL_OHMS : 0;

  const warnings: CircuitWarning[] = [];
  if (!converged) warnings.push({ code: "sin-convergencia", message: "El estado de los LED no se estabilizó; revisa el circuito." });
  if (supplyCurrent > SHORT_CIRCUIT_A) {
    warnings.push({
      code: "corto",
      message: `Cortocircuito: la fuente entrega ${supplyCurrent.toFixed(1)} A porque hay un camino casi sin resistencia entre + y −. Una fuente real se protege, se calienta o se daña.`,
    });
  }
  for (const p of c.parts) {
    const r = parts.get(p.id)!;
    const leads = leadsOf(p).map((l) => nodeOf(l.hole));
    if (p.kind !== "wire" && new Set(leads).size === 1) {
      warnings.push({ code: "misma-tira", part: p.id, message: `${p.id}: todas sus patas están en la misma ${nodeLabel(leads[0]!)}, así que la tira lo puentea y no hace nada.` });
    }
    if (p.kind === "led" && r.current > LED_MAX_A) {
      warnings.push({ code: "led-sobrecorriente", part: p.id, message: `${p.id}: ${(r.current * 1000).toFixed(0)} mA supera los 20 mA supuestos para un LED de 5 mm. Falta una resistencia limitadora o es muy pequeña.` });
    }
    if (p.kind === "led" && !r.ledOn && -r.voltage > 0.5) {
      warnings.push({ code: "led-invertido", part: p.id, message: `${p.id}: el cátodo está ${(-r.voltage).toFixed(2)} V por encima del ánodo. Está al revés: la pata larga (ánodo) va hacia +.` });
    }
    if ((p.kind === "resistor" || p.kind === "pot") && r.power > RESISTOR_MAX_W) {
      warnings.push({ code: "resistor-potencia", part: p.id, message: `${p.id}: disipa ${(r.power * 1000).toFixed(0)} mW; un resistor de 1/4 W (250 mW) se sobrecalentaría.` });
    }
  }
  const bottomUsed = nodes.some((n) => n === "BP" || n === "BN");
  if (bottomUsed && c.supplyOn && (floating.has("BP") || floating.has("BN"))) {
    warnings.push({ code: "riel-sin-fuente", message: "Usas los rieles de abajo, pero la fuente solo alimenta los de arriba. Une los rieles con dos cables (+ con + y − con −)." });
  }

  return { ok: true, errors: [], voltages: v, floating, parts, supplyCurrent, warnings, iterations: iterations + 1 };
}

// ---------- Multímetro ----------

export type MeterReading = { ok: true; value: number; unit: "V" | "A" | "Ω"; note?: string } | { ok: false; message: string };

/** Voltímetro: V(roja) − V(negra). */
export function measureVoltage(c: Circuit, sol: CircuitSolution, red: string, black: string): MeterReading {
  if (!sol.ok) return { ok: false, message: "El circuito tiene errores de montaje." };
  const a = nodeOf(red);
  const b = nodeOf(black);
  if (!c.supplyOn) return { ok: true, value: 0, unit: "V", note: "La fuente está apagada." };
  const fl = [a, b].filter((n) => sol.floating.has(n) || !sol.voltages.has(n));
  if (fl.length) return { ok: false, message: `Lectura indefinida: la ${nodeLabel(fl[0]!)} no está conectada a la fuente (nodo flotante). Un multímetro real mostraría un valor que cambia al acercar la mano.` };
  return { ok: true, value: (sol.voltages.get(a) ?? 0) - (sol.voltages.get(b) ?? 0), unit: "V" };
}

/** Amperímetro en serie con un componente: la corriente que entra por su primera pata. */
export function measureCurrent(sol: CircuitSolution, partId: string): MeterReading {
  if (!sol.ok) return { ok: false, message: "El circuito tiene errores de montaje." };
  const r = sol.parts.get(partId);
  if (!r) return { ok: false, message: "Elige un componente para poner el amperímetro en serie." };
  return { ok: true, value: r.current, unit: "A" };
}

/** Óhmetro entre dos agujeros, con la fuente desconectada y los LED como abiertos. */
export function measureResistance(c: Circuit, red: string, black: string): MeterReading {
  if (c.supplyOn) return { ok: false, message: "Apaga la fuente antes de medir resistencia: el óhmetro usa su propia batería y con el circuito alimentado la lectura no significa nada." };
  const errors = validateCircuit(c);
  if (errors.length) return { ok: false, message: "El circuito tiene errores de montaje." };
  const a = nodeOf(red);
  const b = nodeOf(black);
  if (a === b) return { ok: true, value: 0, unit: "Ω", note: "Las dos puntas están en el mismo nodo." };
  const branches = branchesFor(c, new Map(), "ohm");
  const reach = drivenNodes(branches, [a]);
  if (!reach.has(b)) return { ok: true, value: Infinity, unit: "Ω", note: "Circuito abierto: no hay camino entre las puntas (OL en la pantalla)." };
  const nodes = [...new Set([...usedNodes(c), a, b])];
  // Tierra en la punta negra: se renombra para reutilizar el análisis nodal con TN como referencia.
  const rename = (n: string) => (n === b ? "TN" : n === "TN" ? "__TN" : n);
  const renamed = branches.map((br) => ({ ...br, a: rename(br.a), b: rename(br.b) }));
  const v = nodal(nodes.map(rename), renamed, [{ node: rename(a), inject: 1e-3, g: 0 }]);
  return { ok: true, value: (v.get(rename(a)) ?? 0) / 1e-3, unit: "Ω" };
}

// ---------- Circuitos de ejemplo ----------

export interface Preset {
  id: string;
  label: string;
  description: string;
  circuit: Circuit;
}

export const PRESETS: Preset[] = [
  {
    id: "led-220",
    label: "LED con 220 Ω",
    description: "Riel + → resistor → LED → riel −. El circuito de partida de casi cualquier proyecto.",
    circuit: {
      supplyVolts: 5,
      supplyOn: true,
      parts: [
        { id: "R1", kind: "resistor", ohms: 220, a: "TP5", b: "a5" },
        { id: "W1", kind: "wire", a: "e5", b: "f5" },
        { id: "LED1", kind: "led", color: "rojo", anode: "j5", cathode: "j8" },
        { id: "W2", kind: "wire", a: "i8", b: "BN8" },
        { id: "W3", kind: "wire", a: "TN30", b: "BN30" },
      ],
    },
  },
  {
    id: "led-sin-r",
    label: "LED sin resistencia",
    description: "El LED va directo entre los rieles. Mide la corriente.",
    circuit: {
      supplyVolts: 5,
      supplyOn: true,
      parts: [
        { id: "W1", kind: "wire", a: "TP4", b: "a4" },
        { id: "LED1", kind: "led", color: "rojo", anode: "b4", cathode: "b7" },
        { id: "W2", kind: "wire", a: "a7", b: "TN7" },
      ],
    },
  },
  {
    id: "divisor",
    label: "Divisor 10 k / 10 k",
    description: "Dos resistores en serie entre + y −. Mide el punto medio con el voltímetro.",
    circuit: {
      supplyVolts: 5,
      supplyOn: true,
      parts: [
        { id: "R1", kind: "resistor", ohms: 10_000, a: "TP10", b: "a10" },
        { id: "R2", kind: "resistor", ohms: 10_000, a: "b10", b: "TN12" },
      ],
    },
  },
  {
    id: "boton",
    label: "Botón y LED",
    description: "El botón cruza el canal central. Púlsalo en la lista de componentes.",
    circuit: {
      supplyVolts: 5,
      supplyOn: true,
      parts: [
        { id: "R1", kind: "resistor", ohms: 330, a: "TP14", b: "a14" },
        { id: "SW1", kind: "button", pressed: false, a: "e14", b: "f14" },
        { id: "LED1", kind: "led", color: "amarillo", anode: "j14", cathode: "j17" },
        { id: "W1", kind: "wire", a: "f17", b: "e17" },
        { id: "W2", kind: "wire", a: "a17", b: "TN17" },
      ],
    },
  },
  {
    id: "rieles",
    label: "Rieles de abajo sin unir",
    description: "El circuito usa los rieles de abajo, pero nadie los conectó a la fuente.",
    circuit: {
      supplyVolts: 5,
      supplyOn: true,
      parts: [
        { id: "R1", kind: "resistor", ohms: 220, a: "BP20", b: "j20" },
        { id: "LED1", kind: "led", color: "azul", anode: "i20", cathode: "i23" },
        { id: "W1", kind: "wire", a: "j23", b: "BN23" },
      ],
    },
  },
  {
    id: "pot",
    label: "Potenciómetro como divisor",
    description: "Los extremos van a + y −; el cursor da un voltaje ajustable, como la entrada de un ADC.",
    circuit: {
      supplyVolts: 5,
      supplyOn: true,
      parts: [
        { id: "P1", kind: "pot", ohms: 10_000, wiper: 0.3, a: "a24", w: "a25", b: "a26" },
        { id: "W1", kind: "wire", a: "TP24", b: "b24" },
        { id: "W2", kind: "wire", a: "b26", b: "TN26" },
      ],
    },
  },
];
