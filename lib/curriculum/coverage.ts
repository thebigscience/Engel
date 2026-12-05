/**
 * Auditoría de cobertura curricular y grafo de conocimiento.
 *
 * Todo se calcula a partir de las especificaciones publicadas (content/curriculum) y del
 * catálogo de la matriz: no hay cifras escritas a mano. `scripts/curriculum-coverage.mjs`
 * escribe el resultado en docs/CURRICULUM_COVERAGE.json y .md, y una prueba comprueba que
 * esos archivos coinciden con el contenido actual.
 */
import { CONCEPT_STEPS, CURRICULUM_SPECS } from "@/content/curriculum";
import { LESSONS } from "@/content/lessons";
import { DIFFERENTIATION_EVIDENCE } from "@/content/curriculum/differentiation";
import { PLATFORM_RESOURCES, type ResourceStatus } from "@/content/resources";
import { RECOMIENDA, RELACIONA, REQUIERE } from "@/content/curriculum/prerequisites";
import { CONCEPT_SECTIONS, CONCEPTS, DIFFERENTIATION, RESOURCES, STRUCTURE_ELEMENTS, type Pathway } from "./catalog";
import { buildGraphEdges, conceptPlaces, validateGraph, type GraphEdge, type GraphValidation } from "./graph";
import { isNA, unitElements, type ConceptUnit, type CurriculumLessonSpec, type SimSpec } from "./units";

export interface ConceptCoverage {
  id: string;
  section: string;
  pathway: Pathway;
  concept: string;
  lesson: string;
  lessonTitle: string;
  /** Rutas donde se publica la lección («line», «maze», «kids»). */
  routes: string[];
  /** Unidad principal, p. ej. «maze 3». */
  unit: string;
  /** Elementos de la sección 7: presentes, justificados como no pertinentes y ausentes. */
  present: number;
  notApplicable: string[];
  missing: string[];
  /** Modelos o interactivos que usa el concepto (simulación, comprobación o reto). */
  interactives: string[];
  codeLanguage: string | null;
}

function simIds(sim: SimSpec | { na: string } | undefined): string[] {
  if (!sim || isNA(sim)) return [];
  const model = (sim.config as { model?: unknown }).model;
  return [sim.engine === "model-lab" && typeof model === "string" ? model : sim.engine];
}

function unitInteractives(u: ConceptUnit): string[] {
  const ids = [...simIds(u.sim), ...simIds(u.challenge), ...(u.check.kind === "sim" ? simIds(u.check.sim) : [])];
  return [...new Set(ids)];
}

function lessonRoutes(spec: CurriculumLessonSpec): string[] {
  return [...new Set([spec.unit.route, ...(spec.alsoIn ?? []).map((a) => a.route)])];
}

const SECTION_BY_CONCEPT = new Map(CONCEPT_SECTIONS.flatMap((s) => s.concepts.map((c) => [c.id, s] as const)));

export function conceptCoverage(): ConceptCoverage[] {
  const rows = new Map<string, ConceptCoverage>();
  for (const spec of CURRICULUM_SPECS) {
    for (const u of spec.units) {
      const section = SECTION_BY_CONCEPT.get(u.id);
      const concept = section?.concepts.find((c) => c.id === u.id);
      if (!section || !concept) continue;
      const elements = unitElements(u, CONCEPT_STEPS.get(u.id) ?? []);
      const code = isNA(u.code) ? null : u.code.language;
      rows.set(u.id, {
        id: u.id,
        section: section.code,
        pathway: section.pathway,
        concept: concept.concepto,
        lesson: spec.id,
        lessonTitle: spec.title,
        routes: lessonRoutes(spec),
        unit: `${spec.unit.route} ${spec.unit.code}`,
        present: Object.values(elements).filter((v) => v === true).length,
        notApplicable: Object.entries(elements)
          .filter(([, v]) => typeof v === "string")
          .map(([k]) => k),
        missing: Object.entries(elements)
          .filter(([, v]) => v === false)
          .map(([k]) => k),
        interactives: unitInteractives(u),
        codeLanguage: code,
      });
    }
  }
  return CONCEPTS.flatMap((c) => {
    const row = rows.get(c.id);
    return row ? [row] : [];
  });
}

export interface SectionCoverage {
  code: string;
  title: string;
  pathway: Pathway;
  total: number;
  covered: number;
  missing: string[];
  lessons: number;
}

export function sectionCoverage(rows = conceptCoverage()): SectionCoverage[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  return CONCEPT_SECTIONS.map((s) => {
    const covered = s.concepts.filter((c) => byId.has(c.id));
    return {
      code: s.code,
      title: s.title,
      pathway: s.pathway,
      total: s.concepts.length,
      covered: covered.length,
      missing: s.concepts.filter((c) => !byId.has(c.id)).map((c) => c.id),
      lessons: new Set(covered.map((c) => byId.get(c.id)!.lesson)).size,
    };
  });
}

export interface ElementCoverage {
  id: string;
  element: string;
  present: number;
  notApplicable: number;
  missing: number;
}

export function elementCoverage(): ElementCoverage[] {
  const units = CURRICULUM_SPECS.flatMap((s) => s.units);
  return STRUCTURE_ELEMENTS.map((e) => {
    const values = units.map((u) => unitElements(u, CONCEPT_STEPS.get(u.id) ?? [])[e.id]);
    return {
      id: e.id,
      element: e.elemento,
      present: values.filter((v) => v === true).length,
      notApplicable: values.filter((v) => typeof v === "string").length,
      missing: values.filter((v) => v === false || v === undefined).length,
    };
  });
}

export interface ResourceCoverage {
  id: string;
  resource: string;
  priority: string;
  status: ResourceStatus;
  summary: string;
  where: { label: string; href: string }[];
  /** Lecciones que usan alguno de sus modelos o interactivos. */
  lessons: number;
  concepts: number;
  gaps: string[];
}

export function resourceCoverage(rows = conceptCoverage()): ResourceCoverage[] {
  return RESOURCES.map((r) => {
    const p = PLATFORM_RESOURCES.find((x) => x.id === r.id);
    const uses = new Set(p?.uses ?? []);
    const hits = rows.filter((row) => row.interactives.some((i) => uses.has(i)));
    return {
      id: r.id,
      resource: r.recurso,
      priority: r.prioridad,
      status: p?.status ?? "no-implementado",
      summary: p?.summary ?? "",
      where: p?.where ?? [],
      lessons: new Set(hits.map((h) => h.lesson)).size,
      concepts: hits.length,
      gaps: p?.gaps ?? ["Sin registro en content/resources.ts."],
    };
  });
}

/** Métricas medidas por experiencia (Kids frente a Engineering) para la sección 6. */
export interface ExperienceMetrics {
  units: number;
  /** Porcentaje de conceptos con simulación, interactivo o comprobación en simulador. */
  interactivePct: number;
  /** Caracteres promedio de la explicación conceptual. */
  explainChars: number;
  /** Porcentaje de conceptos con fórmula explícita. */
  formulaPct: number;
  /** Porcentaje de conceptos con ejemplo resuelto. */
  workedPct: number;
  /** Controles promedio que muestra un simulador de modelo. */
  controlsPerSim: number;
  /** Comprobaciones numéricas con retroalimentación para errores frecuentes. */
  numericWithMisconceptions: number;
  /** Lenguajes del código mostrado. */
  codeLanguages: Record<string, number>;
}

function metricsOf(units: ConceptUnit[]): ExperienceMetrics {
  const sims = units.flatMap((u) => [u.sim, u.challenge, u.check.kind === "sim" ? u.check.sim : undefined]).filter((s): s is SimSpec => Boolean(s) && !isNA(s));
  const modelSims = sims.filter((s) => s.engine === "model-lab");
  const controls = modelSims.map((s) => ((s.config as { show?: unknown[] }).show ?? []).length);
  const langs: Record<string, number> = {};
  for (const u of units) if (!isNA(u.code)) langs[u.code.language] = (langs[u.code.language] ?? 0) + 1;
  const pct = (n: number) => Math.round((n / Math.max(1, units.length)) * 100);
  return {
    units: units.length,
    interactivePct: pct(units.filter((u) => unitInteractives(u).length > 0).length),
    explainChars: Math.round(units.reduce((a, u) => a + u.explain.join(" ").length, 0) / Math.max(1, units.length)),
    formulaPct: pct(units.filter((u) => u.formula).length),
    workedPct: pct(units.filter((u) => u.worked).length),
    controlsPerSim: Math.round((controls.reduce((a, b) => a + b, 0) / Math.max(1, controls.length)) * 10) / 10,
    numericWithMisconceptions: units.filter((u) => u.check.kind === "num" && (u.check.miscon?.length ?? 0) > 0).length,
    codeLanguages: langs,
  };
}

export function experienceMetrics(): { kids: ExperienceMetrics; engineering: ExperienceMetrics } {
  const kids = CURRICULUM_SPECS.filter((s) => s.track === "kids").flatMap((s) => s.units);
  const eng = CURRICULUM_SPECS.filter((s) => s.track !== "kids").flatMap((s) => s.units);
  return { kids: metricsOf(kids), engineering: metricsOf(eng) };
}

export interface DifferentiationCoverage {
  id: string;
  characteristic: string;
  primaria: string;
  secundaria: string;
  kidsEvidence: string;
  engineeringEvidence: string;
  status: ResourceStatus;
  gaps: string[];
}

export function differentiationCoverage(): DifferentiationCoverage[] {
  return DIFFERENTIATION.map((d) => {
    const e = DIFFERENTIATION_EVIDENCE.find((x) => x.id === d.id);
    return {
      id: d.id,
      characteristic: d.caracteristica,
      primaria: d.primaria,
      secundaria: d.secundaria,
      kidsEvidence: e?.kids ?? "",
      engineeringEvidence: e?.engineering ?? "",
      status: e?.status ?? "no-implementado",
      gaps: e?.gaps ?? ["Sin registro en content/curriculum/differentiation.ts."],
    };
  });
}

/* ---------------------------------------------------------------- Grafo de conocimiento */

export type { EdgeKind, GraphEdge } from "./graph";

export interface KnowledgeGraph {
  nodes: { id: string; label: string; section: string; pathway: Pathway; lesson: string }[];
  edges: GraphEdge[];
  lessons: { id: string; title: string; pathway: Pathway; concepts: string[]; prerequisites: string[] }[];
}

/** Grafo tipado: relaciones escritas en content/curriculum/prerequisites.ts más la secuencia de cada lección. */
export function knowledgeGraph(rows = conceptCoverage()): KnowledgeGraph {
  return {
    nodes: rows.map((r) => ({ id: r.id, label: r.concept, section: r.section, pathway: r.pathway, lesson: r.lesson })),
    edges: buildGraphEdges(CURRICULUM_SPECS, { requiere: REQUIERE, recomienda: RECOMIENDA, relaciona: RELACIONA }),
    lessons: CURRICULUM_SPECS.map((s) => ({ id: s.id, title: s.title, pathway: s.pathway, concepts: s.units.map((u) => u.id), prerequisites: [...s.prerequisites] })),
  };
}

export interface GraphIssues extends GraphValidation {
  /** Conceptos sin ninguna conexión. */
  isolated: string[];
  /** Prerrequisitos de lección que no existen como lección publicada. */
  unknownLessonPrerequisites: { lesson: string; prerequisite: string }[];
}

export function graphIssues(graph: KnowledgeGraph, knownLessonIds: ReadonlySet<string>): GraphIssues {
  const linked = new Set(graph.edges.flatMap((e) => [e.from, e.to]));
  return {
    ...validateGraph(graph.edges, conceptPlaces(CURRICULUM_SPECS)),
    isolated: graph.nodes.filter((n) => !linked.has(n.id)).map((n) => n.id),
    unknownLessonPrerequisites: graph.lessons.flatMap((l) => l.prerequisites.filter((p) => !knownLessonIds.has(p)).map((p) => ({ lesson: l.id, prerequisite: p }))),
  };
}

/** Informe completo que se guarda en docs/CURRICULUM_COVERAGE.json. */
export function coverageReport(knownLessonIds: ReadonlySet<string>) {
  const rows = conceptCoverage();
  const graph = knowledgeGraph(rows);
  return {
    source: "content/curriculum/matriz.json (transcripción de The_Big_Science_Matriz_Curricular_Robotica.pdf; ante discrepancia prevalece el PDF)",
    totals: {
      concepts: CONCEPTS.length,
      covered: rows.length,
      lessons: CURRICULUM_SPECS.length,
      resources: RESOURCES.length,
      differentiation: DIFFERENTIATION.length,
      structureElements: STRUCTURE_ELEMENTS.length,
      edges: graph.edges.length,
    },
    sections: sectionCoverage(rows),
    elements: elementCoverage(),
    resources: resourceCoverage(rows),
    differentiation: differentiationCoverage(),
    metrics: experienceMetrics(),
    graphIssues: graphIssues(graph, knownLessonIds),
    concepts: rows,
    graph,
  };
}

export type CoverageReport = ReturnType<typeof coverageReport>;

/** Informe con las lecciones publicadas como referencia de prerrequisitos. */
export function publishedCoverageReport(): CoverageReport {
  return coverageReport(new Set(LESSONS.map((l) => l.id)));
}
