/**
 * Modelo de conectividad para circuitos Kids (simulador `kids-circuit`, v1).
 *
 * Qué modela: si existe un camino cerrado de corriente desde el borne + de la pila hasta
 * el borne −, qué elementos recorre y si el LED conduce. Es un modelo LÓGICO, no
 * eléctrico: no calcula corrientes ni voltajes (eso lo hacen `simulators/led.ts` y
 * `simulators/ohm.ts`).
 *
 * Hipótesis:
 * - Cables e interruptores cerrados conducen en ambos sentidos con resistencia nula.
 * - La resistencia conduce en ambos sentidos.
 * - El LED es un diodo ideal: solo conduce de ánodo (+, pata larga) a cátodo (−).
 * - Si existe un camino de + a − formado solo por cables/interruptores (sin LED ni
 *   resistencia), hay CORTOCIRCUITO: en el mundo real la corriente se va por ese atajo,
 *   la pila se calienta y el LED queda apagado.
 * - La corriente se representa en sentido convencional (de + a −).
 */

export type ElementKind = "wire" | "switch" | "resistor" | "led";

export interface CircuitElement {
  id: string;
  kind: ElementKind;
  /** Para LED: a = ánodo, b = cátodo. Para los demás, extremos indistintos. */
  a: string;
  b: string;
  /** Solo interruptores. */
  closed?: boolean;
}

export interface Circuit {
  plus: string;
  minus: string;
  elements: CircuitElement[];
}

export type CircuitState = "open" | "lit" | "reversed" | "short";

export interface CircuitAnalysis {
  state: CircuitState;
  /** Elementos por los que circula corriente (para animar el flujo). */
  carrying: string[];
  litLeds: string[];
  /** LED encendido sin resistencia en el camino: en un circuito real podría dañarse. */
  unprotected: boolean;
}

interface Edge {
  to: string;
  element: CircuitElement;
}

function conducts(e: CircuitElement): boolean {
  return e.kind !== "switch" || e.closed === true;
}

function buildGraph(elements: CircuitElement[], opts: { ledBothWays: boolean; onlyWires: boolean }) {
  const graph = new Map<string, Edge[]>();
  const add = (from: string, to: string, element: CircuitElement) => {
    const list = graph.get(from) ?? [];
    list.push({ to, element });
    graph.set(from, list);
  };
  for (const e of elements) {
    if (!conducts(e)) continue;
    if (opts.onlyWires && (e.kind === "led" || e.kind === "resistor")) continue;
    if (e.kind === "led" && !opts.ledBothWays) {
      add(e.a, e.b, e);
    } else {
      add(e.a, e.b, e);
      add(e.b, e.a, e);
    }
  }
  return graph;
}

/** Todos los caminos simples de `from` a `to` (circuitos pequeños: búsqueda exhaustiva acotada). */
function simplePaths(graph: Map<string, Edge[]>, from: string, to: string, limit = 64): CircuitElement[][] {
  const paths: CircuitElement[][] = [];
  const visited = new Set<string>([from]);
  const trail: CircuitElement[] = [];
  const walk = (node: string) => {
    if (paths.length >= limit) return;
    if (node === to) {
      paths.push([...trail]);
      return;
    }
    for (const edge of graph.get(node) ?? []) {
      if (visited.has(edge.to) || trail.includes(edge.element)) continue;
      visited.add(edge.to);
      trail.push(edge.element);
      walk(edge.to);
      trail.pop();
      visited.delete(edge.to);
    }
  };
  walk(from);
  return paths;
}

export function analyzeCircuit(circuit: Circuit): CircuitAnalysis {
  const { plus, minus, elements } = circuit;

  const shortPaths = simplePaths(buildGraph(elements, { ledBothWays: false, onlyWires: true }), plus, minus);
  if (shortPaths.length > 0) {
    const carrying = [...new Set(shortPaths.flat().map((e) => e.id))];
    return { state: "short", carrying, litLeds: [], unprotected: false };
  }

  const paths = simplePaths(buildGraph(elements, { ledBothWays: false, onlyWires: false }), plus, minus);
  if (paths.length > 0) {
    const carrying = [...new Set(paths.flat().map((e) => e.id))];
    const litLeds = [...new Set(paths.flat().filter((e) => e.kind === "led").map((e) => e.id))];
    const unprotected = paths.some((p) => p.some((e) => e.kind === "led") && !p.some((e) => e.kind === "resistor"));
    return { state: litLeds.length > 0 ? "lit" : "open", carrying, litLeds, unprotected };
  }

  const reversed = simplePaths(buildGraph(elements, { ledBothWays: true, onlyWires: false }), plus, minus).length > 0;
  return { state: reversed ? "reversed" : "open", carrying: [], litLeds: [], unprotected: false };
}

// ---------------------------------------------------------------------------
// Circuito de la misión Kids: pila, interruptor, resistencia protectora, LED y dos huecos.
// ---------------------------------------------------------------------------

export type GapId = "gap-top" | "gap-bottom" | "shortcut";

export interface MissionCircuitState {
  /** Huecos donde el alumno ya colocó un cable. */
  wires: GapId[];
  switchClosed: boolean;
  ledReversed: boolean;
}

/**
 * Lazo en serie: + → interruptor → hueco superior → LED → resistencia → hueco inferior → −.
 * El hueco "shortcut" une directamente + con − (solo para el experimento de cortocircuito).
 */
export function missionCircuit(state: MissionCircuitState): Circuit {
  const has = (g: GapId) => state.wires.includes(g);
  const elements: CircuitElement[] = [
    { id: "w1", kind: "wire", a: "bat+", b: "sw1" },
    { id: "switch", kind: "switch", a: "sw1", b: "sw2", closed: state.switchClosed },
    { id: "w2", kind: "wire", a: "sw2", b: "gt1" },
    { id: "w3", kind: "wire", a: "gt2", b: "led-top" },
    {
      id: "led",
      kind: "led",
      a: state.ledReversed ? "led-bot" : "led-top",
      b: state.ledReversed ? "led-top" : "led-bot",
    },
    { id: "w4", kind: "wire", a: "led-bot", b: "r1" },
    { id: "resistor", kind: "resistor", a: "r1", b: "r2" },
    { id: "w5", kind: "wire", a: "r2", b: "gb1" },
    { id: "w6", kind: "wire", a: "gb2", b: "bat-" },
  ];
  if (has("gap-top")) elements.push({ id: "gap-top", kind: "wire", a: "gt1", b: "gt2" });
  if (has("gap-bottom")) elements.push({ id: "gap-bottom", kind: "wire", a: "gb1", b: "gb2" });
  if (has("shortcut")) elements.push({ id: "shortcut", kind: "wire", a: "bat+", b: "bat-" });
  return { plus: "bat+", minus: "bat-", elements };
}

export type MissionGoal = "lit" | "toggle" | "short";

/**
 * ¿Se cumplió el objetivo? `history` son los estados analizados en orden (el actual al final).
 * - lit: el LED está encendido ahora.
 * - toggle: el LED estuvo encendido y ahora está apagado SOLO por el interruptor abierto.
 * - short: se observó un cortocircuito.
 */
export function goalReached(goal: MissionGoal, history: { analysis: CircuitAnalysis; state: MissionCircuitState }[]): boolean {
  const current = history[history.length - 1];
  if (!current) return false;
  switch (goal) {
    case "lit":
      return current.analysis.state === "lit";
    case "short":
      return history.some((h) => h.analysis.state === "short");
    case "toggle": {
      const wasLit = history.some((h) => h.analysis.state === "lit");
      if (!wasLit || current.state.switchClosed || current.analysis.state !== "open") return false;
      const withSwitch = analyzeCircuit(missionCircuit({ ...current.state, switchClosed: true }));
      return withSwitch.state === "lit";
    }
  }
}
