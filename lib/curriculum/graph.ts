/**
 * Grafo tipado de prerrequisitos entre conceptos.
 *
 * Tipos de arista (siempre del concepto base al concepto que lo usa):
 * - «requiere»: prerrequisito duro, escrito por el autor (content/curriculum/prerequisites.ts).
 * - «recomienda»: repaso útil que no bloquea.
 * - «relaciona»: relación sin orden; no cuenta para ciclos ni para el orden de la ruta.
 * - «secuencia»: concepto anterior dentro de la misma lección (se agrega solo).
 *
 * La validación revisa referencias a conceptos inexistentes, lazos, duplicados, ciclos (sobre
 * las aristas con orden), el orden dentro de una ruta y las reglas entre rutas:
 * - Kids no puede «requerir» conceptos de Engineering, ni Engineering conceptos de Kids
 *   (solo recomendarlos: un estudiante de secundaria puede no haber hecho Kids).
 * - Rescue Line no puede requerir conceptos de Maze ni de especializaciones (van después).
 * - Maze y las especializaciones sí pueden requerir fundamentos de Line: la ruta Maze los
 *   comparte (content/routes.ts). Esos cruces se informan aparte para enlazarlos en la UI.
 */
import type { Pathway } from "./catalog";

export type EdgeKind = "requiere" | "recomienda" | "relaciona" | "secuencia";

export interface GraphEdge {
  from: string;
  to: string;
  kind: EdgeKind;
}

export interface GraphSpecLike {
  id: string;
  title: string;
  pathway: Pathway;
  units: readonly { id: string }[];
}

export interface ConceptPlace {
  id: string;
  pathway: Pathway;
  lesson: string;
  lessonTitle: string;
  /** Posición del concepto en el orden de su ruta formativa. */
  order: number;
}

export interface Relations {
  requiere: Readonly<Record<string, string>>;
  recomienda: Readonly<Record<string, string>>;
  relaciona: readonly (readonly [string, string])[];
}

const ORDERED: ReadonlySet<EdgeKind> = new Set(["requiere", "recomienda", "secuencia"]);

/** Lugar de cada concepto: lección y posición en su ruta (el orden de `specs` es el de la ruta). */
export function conceptPlaces(specs: readonly GraphSpecLike[]): Map<string, ConceptPlace> {
  const places = new Map<string, ConceptPlace>();
  const counters = new Map<Pathway, number>();
  for (const s of specs) {
    for (const u of s.units) {
      const n = counters.get(s.pathway) ?? 0;
      counters.set(s.pathway, n + 1);
      places.set(u.id, { id: u.id, pathway: s.pathway, lesson: s.id, lessonTitle: s.title, order: n });
    }
  }
  return places;
}

const split = (ids: string) => ids.split(/\s+/).filter(Boolean);

/** Aristas explícitas más la secuencia dentro de cada lección. Una explícita reemplaza a la secuencia. */
export function buildGraphEdges(specs: readonly GraphSpecLike[], rel: Relations): GraphEdge[] {
  const out: GraphEdge[] = [];
  const explicit = new Set<string>();
  for (const [to, from] of Object.entries(rel.requiere)) for (const f of split(from)) out.push({ from: f, to, kind: "requiere" });
  for (const [to, from] of Object.entries(rel.recomienda)) for (const f of split(from)) out.push({ from: f, to, kind: "recomienda" });
  for (const [a, b] of rel.relaciona) out.push({ from: a, to: b, kind: "relaciona" });
  for (const e of out) explicit.add(`${e.from}>${e.to}`);
  for (const s of specs) {
    for (let i = 1; i < s.units.length; i++) {
      const from = s.units[i - 1]!.id;
      const to = s.units[i]!.id;
      if (!explicit.has(`${from}>${to}`)) out.push({ from, to, kind: "secuencia" });
    }
  }
  return out.sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to) || a.kind.localeCompare(b.kind));
}

export interface OrderIssue {
  edge: GraphEdge;
  reason: string;
}

export interface GraphValidation {
  /** Aristas con un extremo que no es un concepto publicado. */
  dangling: GraphEdge[];
  /** Aristas de un concepto a sí mismo. */
  selfLoops: GraphEdge[];
  /** Pares escritos más de una vez entre las relaciones explícitas. */
  duplicates: string[];
  /** Ciclos sobre las aristas con orden (requiere, recomienda, secuencia). */
  cycles: string[][];
  /** Prerrequisitos que aparecen después del concepto o en una ruta que no los ofrece. */
  order: OrderIssue[];
  /** Requisitos de Maze o especialización que viven en Rescue Line (permitidos, se enlazan). */
  crossRoute: GraphEdge[];
}

function ruleBetween(from: ConceptPlace, to: ConceptPlace, kind: EdgeKind): string | null {
  if (from.pathway === to.pathway) {
    if (from.order >= to.order) return `aparece después en la ruta (${from.lesson} → ${to.lesson})`;
    return null;
  }
  const kidsInvolved = from.pathway === "kids" || to.pathway === "kids";
  if (kidsInvolved) {
    if (kind === "requiere") return "Kids y Engineering no se requieren entre sí (usa «recomienda»)";
    if (to.pathway === "kids") return "un concepto Kids no puede apoyarse en Engineering";
    return null;
  }
  if (to.pathway === "line") return `Rescue Line no puede apoyarse en ${from.pathway === "maze" ? "Rescue Maze" : "especializaciones"}`;
  if (to.pathway === "maze" && from.pathway === "spec") return "Rescue Maze no puede apoyarse en especializaciones";
  return null;
}

export function validateGraph(edges: readonly GraphEdge[], places: ReadonlyMap<string, ConceptPlace>): GraphValidation {
  const dangling = edges.filter((e) => !places.has(e.from) || !places.has(e.to));
  const selfLoops = edges.filter((e) => e.from === e.to);

  const seen = new Map<string, number>();
  for (const e of edges) {
    if (e.kind === "secuencia") continue;
    const key = [e.from, e.to].sort().join("~");
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const duplicates = [...seen].filter(([, n]) => n > 1).map(([k]) => k);

  const order: OrderIssue[] = [];
  const crossRoute: GraphEdge[] = [];
  for (const e of edges) {
    if (!ORDERED.has(e.kind)) continue;
    const from = places.get(e.from);
    const to = places.get(e.to);
    if (!from || !to || e.from === e.to) continue;
    const reason = ruleBetween(from, to, e.kind);
    if (reason) order.push({ edge: e, reason });
    else if (from.pathway !== to.pathway && from.pathway !== "kids") crossRoute.push(e);
  }

  const adj = new Map<string, string[]>();
  for (const e of edges) if (ORDERED.has(e.kind) && places.has(e.from) && places.has(e.to)) adj.set(e.from, [...(adj.get(e.from) ?? []), e.to]);
  const cycles: string[][] = [];
  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const visit = (n: string) => {
    state.set(n, 1);
    stack.push(n);
    for (const m of adj.get(n) ?? []) {
      if (state.get(m) === 1) cycles.push([...stack.slice(stack.indexOf(m)), m]);
      else if (!state.has(m)) visit(m);
    }
    stack.pop();
    state.set(n, 2);
  };
  for (const id of places.keys()) if (!state.has(id)) visit(id);

  return { dangling, selfLoops, duplicates, cycles, order, crossRoute };
}

export type ConnectionKind = "requiere" | "recomienda" | "relaciona" | "habilita";

export interface Connection {
  kind: ConnectionKind;
  concept: string;
  lesson: string;
  lessonTitle: string;
  pathway: Pathway;
  /** El concepto vive en otra ruta formativa (p. ej., un fundamento de Line usado en Maze). */
  otherRoute: boolean;
}

/**
 * Conexiones de un concepto para mostrarlas en su paso: lo que requiere, lo que conviene
 * repasar, lo relacionado y lo que más adelante lo requiere («habilita»). La secuencia
 * dentro de la lección no se repite aquí: el reproductor ya la muestra.
 */
export function connectionsOf(concept: string, edges: readonly GraphEdge[], places: ReadonlyMap<string, ConceptPlace>): Connection[] {
  const me = places.get(concept);
  if (!me) return [];
  const out: Connection[] = [];
  const push = (kind: ConnectionKind, other: string) => {
    const p = places.get(other);
    if (!p || out.some((c) => c.kind === kind && c.concept === other)) return;
    out.push({ kind, concept: other, lesson: p.lesson, lessonTitle: p.lessonTitle, pathway: p.pathway, otherRoute: p.pathway !== me.pathway });
  };
  for (const e of edges) {
    if (e.kind === "secuencia") continue;
    if (e.to === concept && e.kind === "requiere") push("requiere", e.from);
    else if (e.to === concept && e.kind === "recomienda") push("recomienda", e.from);
    else if (e.kind === "relaciona" && (e.to === concept || e.from === concept)) push("relaciona", e.to === concept ? e.from : e.to);
    else if (e.from === concept && e.kind === "requiere") push("habilita", e.to);
  }
  return out;
}
