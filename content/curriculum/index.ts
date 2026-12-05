/**
 * Lecciones compiladas desde las unidades de concepto de la matriz curricular.
 * Cada archivo agrupa las lecciones de una o varias secciones; aquí solo se compilan.
 */
import { applyExperiment } from "@/lib/curriculum/experiments";
import { getConcept } from "@/lib/curriculum/catalog";
import { buildGraphEdges, conceptPlaces, connectionsOf } from "@/lib/curriculum/graph";
import { compileLesson, isNA, type ConnectionResolver, type CurriculumLessonSpec, type ExperimentSpec, type LessonNeighbours } from "@/lib/curriculum/units";
import type { LessonDefinition, LessonStep } from "@/lib/lessons/types";
import { KIDS_1 } from "./kids-1";
import { KIDS_2 } from "./kids-2";
import { KIDS_3 } from "./kids-3";
import { KIDS_4 } from "./kids-4";
import { LINE_1 } from "./line-1";
import { LINE_2 } from "./line-2";
import { LINE_3 } from "./line-3";
import { LINE_4 } from "./line-4";
import { LINE_5 } from "./line-5";
import { LINE_6 } from "./line-6";
import { LINE_7 } from "./line-7";
import { MAZE_1 } from "./maze-1";
import { MAZE_2 } from "./maze-2";
import { MAZE_3 } from "./maze-3";
import { MAZE_4 } from "./maze-4";
import { MAZE_5 } from "./maze-5";
import { MAZE_6 } from "./maze-6";
import { MAZE_7 } from "./maze-7";
import { NA_EXPERIMENT_DEF } from "./author";
import { SPEC_1 } from "./spec-1";
import { RECOMIENDA, RELACIONA, REQUIERE } from "./prerequisites";
import { WORKED } from "./worked";
import { KIDS_EXAMPLES } from "./kids-examples";
import { EXPERIMENT_DRAFTS } from "./experiment-drafts";
import { EXPERIMENTS_KIDS } from "./experiments/kids";
import { EXPERIMENTS_LINE } from "./experiments/line";
import { EXPERIMENTS_MAZE } from "./experiments/maze";
import { EXPERIMENTS_SPEC } from "./experiments/spec";
import { WRITTEN_EXPERIMENT_EVIDENCE, WRITTEN_EXPERIMENT_WITHOUT_EVIDENCE } from "./experiments/evidence";

/**
 * Experimentos diseñados que viven en registros (content/curriculum/experiments/) en lugar de en
 * la unidad: cada uno declara su evidencia, que tests/unit/experiment-evidence.test.ts recalcula.
 */
export const DESIGNED_EXPERIMENTS: Readonly<Record<string, ExperimentSpec>> = { ...EXPERIMENTS_KIDS, ...EXPERIMENTS_LINE, ...EXPERIMENTS_MAZE, ...EXPERIMENTS_SPEC };

const WRITTEN: readonly CurriculumLessonSpec[] = [...KIDS_1, ...KIDS_2, ...KIDS_3, ...KIDS_4, ...LINE_1, ...LINE_2, ...LINE_3, ...LINE_4, ...LINE_5, ...LINE_6, ...LINE_7, ...MAZE_1, ...MAZE_2, ...MAZE_3, ...MAZE_4, ...MAZE_5, ...MAZE_6, ...MAZE_7, ...SPEC_1];

/**
 * Especificaciones tal como las escriben los autores, con los experimentos diseñados de los
 * registros (antes de ejemplos resueltos registrados y borradores). Un experimento de registro
 * solo reemplaza el «no pertinente» por defecto; si la unidad ya tiene otro, es un duplicado.
 */
export const AUTHORED: readonly CurriculumLessonSpec[] = (() => {
  const used = new Set<string>();
  const specs = WRITTEN.map((spec) => ({
    ...spec,
    units: spec.units.map((u) => {
      const designed = DESIGNED_EXPERIMENTS[u.id];
      const evidence = WRITTEN_EXPERIMENT_EVIDENCE[u.id];
      if (evidence) {
        if (designed || u.experiment === NA_EXPERIMENT_DEF || isNA(u.experiment) || u.experiment.evidence) throw new Error(`${u.id}: evidencia registrada para un experimento que no está escrito en la unidad`);
        used.add(u.id);
        return { ...u, experiment: { ...u.experiment, evidence } };
      }
      if (!designed) return u;
      if (u.experiment !== NA_EXPERIMENT_DEF) throw new Error(`${u.id}: experimento duplicado (unidad y registro)`);
      used.add(u.id);
      return { ...u, experiment: designed };
    }),
  }));
  const orphan = [...Object.keys(DESIGNED_EXPERIMENTS), ...Object.keys(WRITTEN_EXPERIMENT_EVIDENCE)].filter((id) => !used.has(id));
  if (orphan.length) throw new Error(`Experimentos de registro sin unidad: ${orphan.join(", ")}`);
  const both = Object.keys(WRITTEN_EXPERIMENT_WITHOUT_EVIDENCE).filter((id) => WRITTEN_EXPERIMENT_EVIDENCE[id]);
  if (both.length) throw new Error(`Experimentos con evidencia y razón para no tenerla: ${both.join(", ")}`);
  return specs;
})();

/**
 * Especificaciones publicadas: con el ejemplo resuelto del registro y, donde la unidad no
 * tiene experimento diseñado, su borrador registrado (content/curriculum/experiment-drafts.ts)
 * o la razón concreta por la que no aplica.
 */
export const CURRICULUM_SPECS: readonly CurriculumLessonSpec[] = (() => {
  const used = new Set<string>();
  const specs = AUTHORED.map((spec) => ({
    ...spec,
    units: spec.units.map((u) => {
      const worked = WORKED[u.id];
      if (worked && u.worked) throw new Error(`${u.id}: ejemplo resuelto duplicado (unidad y registro)`);
      const visual = KIDS_EXAMPLES[u.id];
      if (visual) {
        if (spec.track !== "kids") throw new Error(`${u.id}: ejemplo con dibujos en una unidad que no es Kids`);
        if (u.visualExample) throw new Error(`${u.id}: ejemplo con dibujos duplicado (unidad y registro)`);
        used.add(u.id);
      }
      const withExamples = { ...u, ...(worked ? { worked: worked.block } : {}), ...(visual ? { visualExample: visual } : {}) };
      return applyExperiment(withExamples, NA_EXPERIMENT_DEF, EXPERIMENT_DRAFTS);
    }),
  }));
  const orphan = Object.keys(KIDS_EXAMPLES).filter((id) => !used.has(id));
  if (orphan.length) throw new Error(`Ejemplos con dibujos sin unidad: ${orphan.join(", ")}`);
  return specs;
})();

const PLACES = conceptPlaces(CURRICULUM_SPECS);
const EDGES = buildGraphEdges(CURRICULUM_SPECS, { requiere: REQUIERE, recomienda: RECOMIENDA, relaciona: RELACIONA });

function resolverFor(spec: CurriculumLessonSpec): ConnectionResolver {
  return (id) =>
    connectionsOf(id, EDGES, PLACES).map((c) => ({
      kind: c.kind,
      concept: c.concept,
      label: getConcept(c.concept)?.concepto ?? c.concept,
      lesson: c.lesson,
      lessonTitle: c.lessonTitle,
      sameLesson: c.lesson === spec.id,
      otherRoute: c.otherRoute,
      pathway: c.pathway,
    }));
}

const TITLES = new Map(CURRICULUM_SPECS.map((s) => [s.id, s.title]));

/** Misiones previas (prerrequisitos) y las que la usan, en la misma ruta, para conectar los conceptos de Kids. */
function neighboursOf(spec: CurriculumLessonSpec): LessonNeighbours {
  return {
    previous: spec.prerequisites.flatMap((id) => (TITLES.has(id) ? [TITLES.get(id)!] : [])),
    next: CURRICULUM_SPECS.filter((s) => s.track === spec.track && s.prerequisites.includes(spec.id)).map((s) => s.title),
  };
}

export const CURRICULUM_LESSONS: readonly LessonDefinition[] = CURRICULUM_SPECS.map((spec) => compileLesson(spec, resolverFor(spec), neighboursOf(spec)));

/** Pantallas compiladas de cada concepto: lo que ve y guarda el alumno (auditoría de la sección 7). */
export const CONCEPT_STEPS: ReadonlyMap<string, readonly LessonStep[]> = (() => {
  const m = new Map<string, LessonStep[]>();
  for (const l of CURRICULUM_LESSONS) for (const st of l.steps) if (st.concept) m.set(st.concept, [...(m.get(st.concept) ?? []), st]);
  return m;
})();
