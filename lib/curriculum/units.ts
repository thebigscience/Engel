/**
 * Unidades de concepto: el formato de autoría de la matriz curricular.
 *
 * Cada registro de la matriz se escribe UNA vez como `ConceptUnit`, con los 14 elementos de
 * la sección 7 de la matriz (pregunta inicial, explicación, representación visual, fundamento,
 * ejemplo aplicado, simulación, experimento, ejercicios, reto, errores frecuentes,
 * implementación física, código, conexiones y registro). Un elemento que no aplica se marca
 * `{ na: "razón" }`: la justificación queda en el catálogo de cobertura.
 *
 * `compileLesson` convierte un grupo de unidades en una lección del motor existente
 * (lib/lessons/types.ts). Kids recibe pantallas cortas compuestas según el tipo de experiencia
 * del concepto (lib/curriculum/kids-compose.ts) con la lectura técnica plegada; Engineering recibe un paso por concepto con todos los elementos visibles.
 * El registro de aprendizaje (elemento 14) lo hace el reproductor: cada respuesta, intento,
 * pista y parámetro del simulador genera un evento ligado a la lección y al bloque, y el
 * bloque lleva el id del concepto.
 */
import type {
  Block,
  CodeBlock,
  ConnectionsBlock,
  FormulaBlock,
  InteractiveBlock,
  InteractiveId,
  LessonDefinition,
  LessonStep,
  RobotPart,
  RouteId,
  Track,
  VisualExampleBlock,
  WorkedExampleBlock,
} from "@/lib/lessons/types";
import { isGraded } from "@/lib/lessons/types";
import { getConcept, sectionOf, type Pathway } from "./catalog";
import { composeKidsSteps } from "./kids-compose";
import { KIDS_EXPERIENCE_OF } from "@/content/curriculum/kids-experiences";
import { disciplineOf } from "@/content/curriculum/disciplines";
import { OFFSCREEN_PREFIX } from "./offscreen";

/** Elemento que no aplica a un concepto, con su justificación. */
export interface NA {
  na: string;
}

/**
 * Todo se aprende y se evalúa en la plataforma, sin componentes reales. Lo que la matriz describe
 * para hacer con un kit se muestra como extensión opcional y nunca cuenta para terminar la lección.
 */
export const PHYSICAL_TITLE = "Si tienes un kit (opcional)";
export const PHYSICAL_NOTE = "No lo necesitas para terminar la lección.";
/**
 * Kids: la actividad fuera de la pantalla, dentro de «En tu robot». Muchas no usan kit (jugar a
 * ser robot, una linterna, una caja con libros): «Si tienes un kit» hacía que se las saltaran.
 */
export function optionalPhysical(text: string): string {
  return `${OFFSCREEN_PREFIX} ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

export function isNA(value: unknown): value is NA {
  return typeof value === "object" && value !== null && "na" in value && typeof (value as NA).na === "string";
}

export interface SimSpec {
  engine: InteractiveId;
  config: Record<string, unknown>;
  instructions: string;
  /** Objetivo que el MODELO debe cumplir; sin objetivo el interactivo es exploración libre. */
  goal?: string;
  modelNote: string;
  hints?: string[];
}

export type ChoiceTuple = [id: string, label: string, explain: string];

export type CheckSpec =
  | {
      kind: "mc";
      prompt: string;
      options: ChoiceTuple[];
      correct: string[];
      hints?: string[];
      /** Ilustración por opción (id de opción → ilustración registrada). Con todas, la pregunta es visual. */
      art?: Record<string, string>;
    }
  | {
      kind: "num";
      prompt: string;
      unit: string;
      answer: number;
      tol: number;
      solution: string;
      correct: string;
      incorrect: string;
      miscon?: [value: number, message: string][];
      hints?: string[];
    }
  | { kind: "order"; prompt: string; items: string[]; correct: string; incorrect: string; hints?: string[] }
  | { kind: "match"; prompt: string; pairs: [left: string, right: string][]; correct: string; incorrect: string; hints?: string[] }
  | { kind: "sim"; sim: SimSpec & { goal: string } };

export interface ExperimentSpec {
  /** Predicción antes de manipular el simulador. */
  prompt: string;
  options: [id: string, label: string][];
  expected: string;
  /** Lo que el experimento muestra y por qué. */
  reveal: string;
  /**
   * «borrador»: predicción generada desde el modelo del simulador con scripts/draft-experiments.mjs
   * (content/curriculum/experiment-drafts.ts) que aún no reescribe un autor. Sin origen: diseñada.
   */
  origin?: "borrador";
  /**
   * Cómo se comprueba en el simulador de la unidad: con los controles visibles en `from` (si
   * falta, los valores iniciales del laboratorio) se cambia a `to`, y cada salida pasa de
   * `before` a `after`. tests/unit/experiment-evidence.test.ts lo recalcula con el modelo.
   */
  evidence?: ExperimentEvidence;
}

export interface ExperimentEvidence {
  from?: Record<string, number>;
  to: Record<string, number>;
  outputs: Record<string, [before: number | string, after: number | string]>;
}

export interface ConceptUnit {
  /** Identificador de la matriz, p. ej. «1.4-005». */
  id: string;
  /** Título corto del paso (si falta, se usa el nombre de la matriz). */
  short?: string;
  /** 1. Pregunta inicial. */
  q: string;
  /** 2. Explicación conceptual (Kids: 1 a 3 frases breves). */
  explain: string[];
  /** 3. Representación visual estática; si falta, la representa el simulador. */
  visual?: { illustration: string; caption: string; alt: string };
  /** 4. Fundamento científico. */
  science: string;
  /** Fórmula con variables, unidades y validez (parte del fundamento, Engineering). */
  formula?: Omit<FormulaBlock, "kind" | "id">;
  /** Ejemplo resuelto paso a paso. */
  worked?: Omit<WorkedExampleBlock, "kind" | "id">;
  /** 5. Ejemplo aplicado a un robot real. */
  example: string;
  /** Kids: el mismo ejemplo en cuadros dibujados por el modelo (content/curriculum/kids-examples.ts). */
  visualExample?: Omit<VisualExampleBlock, "kind" | "id">;
  /** 6. Simulación interactiva. */
  sim: SimSpec | NA;
  /** 7. Experimento guiado (predicción que la simulación confirma). */
  experiment: ExperimentSpec | NA;
  /** 8. Ejercicio de comprensión. */
  check: CheckSpec;
  /** 9. Reto práctico (situación distinta). */
  challenge: (SimSpec & { goal: string }) | NA;
  /** 10. Errores frecuentes: síntoma, causa y solución. */
  mistakes: [symptom: string, cause: string, fix: string][];
  /** 11. Implementación física. */
  physical: string | NA;
  /** 12. Implementación mediante código. */
  code: Omit<CodeBlock, "kind" | "id"> | NA;
  /* 13. Conexiones: se escriben en content/curriculum/prerequisites.ts (grafo tipado). */
  /** Aviso de seguridad cuando la práctica física tiene riesgo. */
  safety?: string;
}

export interface CurriculumLessonSpec {
  id: string;
  title: string;
  subtitle: string;
  track: Track;
  pathway: Pathway;
  unit: { route: RouteId; code: string };
  /** Otras unidades donde también se publica (p. ej. especializaciones compartidas por Line y Maze). */
  alsoIn?: { route: RouteId; code: string }[];
  minutes: number;
  prerequisites: string[];
  /** Kids: misión inicial de la lección. */
  mission?: { question: string; illustration: string; companionLine?: string };
  units: ConceptUnit[];
  /** Kids: pieza que se agrega al robot digital al terminar. */
  reward?: { part: RobotPart; label: string };
  references: { label: string; url?: string }[];
  practice: "virtual" | "virtual-y-fisica";
  competencies?: string[];
  glossary?: string[];
}

export const slug = (conceptId: string) => `c${conceptId.replace(/[.]/g, "-")}`;

function simBlock(id: string, sim: SimSpec, conceptId: string, gate?: "attempt" | "none"): InteractiveBlock {
  return {
    kind: "interactive",
    id,
    interactive: sim.engine,
    config: { ...sim.config, concept: conceptId },
    instructions: sim.instructions,
    ...(sim.goal ? { goal: sim.goal } : {}),
    modelNote: sim.modelNote,
    ...(sim.hints ? { hints: sim.hints } : {}),
    ...(gate ? { gate } : {}),
  };
}

function checkBlocks(s: string, unit: ConceptUnit, kids: boolean): Block[] {
  const c = unit.check;
  const id = `${s}-check`;
  switch (c.kind) {
    case "mc":
      return [
        {
          kind: "multiple-choice",
          id,
          prompt: c.prompt,
          // Solo es «visual» si cada opción tiene su ilustración; en Kids, si no, tarjetas grandes de texto.
          variant: c.art && c.options.every(([oid]) => c.art?.[oid]) ? "visual" : kids ? "cards" : "list",
          options: c.options.map(([oid, label, explain]) => ({ id: oid, label, explain, ...(c.art?.[oid] ? { illustration: c.art[oid] } : {}) })),
          correct: c.correct,
          ...(c.hints ? { hints: c.hints } : {}),
        },
      ];
    case "num":
      return [
        {
          kind: "numeric",
          id,
          prompt: c.prompt,
          unit: c.unit,
          answer: c.answer,
          relTolerance: c.tol,
          feedback: { correct: c.correct, incorrect: c.incorrect },
          solution: c.solution,
          ...(c.miscon ? { misconceptions: c.miscon.map(([value, message]) => ({ value, relTolerance: c.tol, message })) } : {}),
          ...(c.hints ? { hints: c.hints } : {}),
        },
      ];
    case "order":
      return [
        {
          kind: "ordering",
          id,
          prompt: c.prompt,
          items: c.items.map((label, i) => ({ id: `${s}-o${i + 1}`, label })),
          feedback: { correct: c.correct, incorrect: c.incorrect },
          ...(c.hints ? { hints: c.hints } : {}),
        },
      ];
    case "match":
      return [
        {
          kind: "matching",
          id,
          prompt: c.prompt,
          pairs: c.pairs.map(([left, right], i) => ({ id: `${s}-p${i + 1}`, left, right })),
          feedback: { correct: c.correct, incorrect: c.incorrect },
          ...(c.hints ? { hints: c.hints } : {}),
        },
      ];
    case "sim":
      return [simBlock(id, c.sim, unit.id)];
  }
}

function mistakesText(unit: ConceptUnit): string[] {
  return unit.mistakes.map(([symptom, cause, fix]) => `${symptom} Causa: ${cause} Solución: ${fix}`);
}

function conceptName(unit: ConceptUnit): string {
  return unit.short ?? getConcept(unit.id)?.concepto ?? unit.id;
}

function linkNames(ids: readonly string[]): string {
  return ids.map((i) => getConcept(i)?.concepto ?? i).join(", ");
}

/** Secuencia dentro de la lección: el concepto anterior y el siguiente. */
export function effectiveLinks(spec: CurriculumLessonSpec, index: number): { before: string[]; after: string[] } {
  const prev = spec.units[index - 1];
  const next = spec.units[index + 1];
  return { before: prev ? [prev.id] : [], after: next ? [next.id] : [] };
}

/** Conexiones tipadas de un concepto (las resuelve content/curriculum con el grafo). */
export type ConnectionResolver = (conceptId: string) => ConnectionsBlock["items"];

function kidsSteps(spec: CurriculumLessonSpec, unit: ConceptUnit, index: number, isLast: boolean, neighbours?: LessonNeighbours): LessonStep[] {
  const s = slug(unit.id);
  const name = conceptName(unit);
  const experience = KIDS_EXPERIENCE_OF[unit.id];
  if (!experience) throw new Error(`El concepto Kids ${unit.id} no tiene tipo de experiencia (content/curriculum/kids-experiences.ts).`);
  const question: Block = unit.visual
    ? { kind: "mission", id: `${s}-q`, question: unit.q, illustration: unit.visual.illustration }
    : { kind: "callout", id: `${s}-q`, tone: "idea", title: "Pregunta", body: unit.q };
  const predict: Block | undefined = isNA(unit.experiment)
    ? undefined
    : {
        kind: "prediction",
        id: `${s}-predict`,
        prompt: unit.experiment.prompt,
        options: unit.experiment.options.map(([id, label]) => ({ id, label })),
        expected: unit.experiment.expected,
        reveal: unit.experiment.reveal,
      };
  const links = effectiveLinks(spec, index);
  const robotBody = [unit.example, isNA(unit.physical) ? "" : optionalPhysical(unit.physical)].filter(Boolean).join(" ");
  // Solo errores: la frase «Así se escribe en código…» se leía como un error más; el bloque de
  // código ya dice para qué sirve.
  const more: string[] = [...mistakesText(unit)];
  // De dónde viene y a dónde va: el concepto anterior o la misión previa, y el siguiente o la misión que lo usa.
  const relations: string[] = [];
  if (links.before.length) relations.push(`Antes viste: ${linkNames(links.before)}.`);
  else if (neighbours?.previous.length) relations.push(`Viene de la misión: ${neighbours.previous.join(", ")}.`);
  if (links.after.length) relations.push(`Esto te servirá para: ${linkNames(links.after)}.`);
  else if (neighbours?.next.length) relations.push(`Lo usarás en la misión: ${neighbours.next.join(", ")}.`);
  return composeKidsSteps(unit.id, s, name, experience, {
    question,
    explain: { kind: "text", id: `${s}-explain`, body: unit.explain },
    science: { kind: "more", id: `${s}-science`, title: "¿Por qué pasa?", body: [unit.science] },
    ...(predict ? { predict } : {}),
    ...(isNA(unit.sim) ? {} : { sim: simBlock(`${s}-sim`, unit.sim, unit.id) }),
    checks: checkBlocks(s, unit, true),
    ...(isNA(unit.challenge) ? {} : { challenge: simBlock(`${s}-challenge`, unit.challenge, unit.id) }),
    ...(unit.safety ? { safety: { kind: "callout", id: `${s}-safety`, tone: "safety", title: "Con un adulto", body: unit.safety } as Block } : {}),
    ...(unit.visualExample ? { example: { kind: "visual-example", id: `${s}-example`, ...unit.visualExample } as Block } : {}),
    robot: { kind: "robot-link", id: `${s}-robot`, title: "En tu robot", body: robotBody, ...(isLast && spec.reward ? { reward: spec.reward } : {}) },
    mistakes: { kind: "more", id: `${s}-mistakes`, title: "Si algo sale mal", body: more },
    ...(isNA(unit.code) ? {} : { code: { kind: "code", id: `${s}-code`, ...unit.code } as Block }),
    ...(relations.length ? { relations: { kind: "more", id: `${s}-links`, title: "De dónde viene y a dónde va", body: relations } as Block } : {}),
  });
}

function engineeringStep(spec: CurriculumLessonSpec, unit: ConceptUnit, index: number, connect?: ConnectionResolver): LessonStep {
  const s = slug(unit.id);
  const matrix = getConcept(unit.id);
  const links = effectiveLinks(spec, index);
  const blocks: Block[] = [
    { kind: "callout", id: `${s}-q`, tone: "idea", title: "Pregunta inicial", body: unit.q },
    {
      kind: "concept",
      id: `${s}-concept`,
      term: matrix?.concepto ?? conceptName(unit),
      definition: unit.explain[0] ?? matrix?.descripcion ?? "",
      why: matrix?.importancia ?? "",
      how: unit.science,
      where: unit.example,
      example: unit.explain.slice(1).join(" ") || unit.example,
      ...(links.before.length ? { connects: `En esta lección viene después de: ${linkNames(links.before)}.` } : {}),
    },
  ];
  if (unit.visual) {
    blocks.push({ kind: "illustration", id: `${s}-visual`, illustration: unit.visual.illustration, caption: unit.visual.caption, alt: unit.visual.alt });
  }
  if (unit.formula) blocks.push({ kind: "formula", id: `${s}-formula`, ...unit.formula });
  if (unit.worked) blocks.push({ kind: "worked-example", id: `${s}-worked`, ...unit.worked });
  if (!isNA(unit.experiment)) {
    blocks.push({
      kind: "prediction",
      id: `${s}-predict`,
      prompt: unit.experiment.prompt,
      options: unit.experiment.options.map(([id, label]) => ({ id, label })),
      expected: unit.experiment.expected,
      reveal: unit.experiment.reveal,
    });
  }
  if (!isNA(unit.sim)) blocks.push(simBlock(`${s}-sim`, unit.sim, unit.id));
  blocks.push(...checkBlocks(s, unit, false));
  if (!isNA(unit.challenge)) blocks.push(simBlock(`${s}-challenge`, unit.challenge, unit.id));
  blocks.push({ kind: "more", id: `${s}-mistakes`, title: "Errores frecuentes", body: mistakesText(unit) });
  if (unit.safety) blocks.push({ kind: "callout", id: `${s}-safety`, tone: "safety", title: "Seguridad", body: unit.safety });
  if (!isNA(unit.physical)) blocks.push({ kind: "callout", id: `${s}-physical`, tone: "idea", title: PHYSICAL_TITLE, body: `${PHYSICAL_NOTE} ${unit.physical}` });
  if (!isNA(unit.code)) blocks.push({ kind: "code", id: `${s}-code`, ...unit.code });
  const items = connect?.(unit.id) ?? [];
  if (items.length) blocks.push({ kind: "connections", id: `${s}-links`, items });
  else if (links.after.length) blocks.push({ kind: "text", id: `${s}-links`, body: [`Después usarás esto en: ${linkNames(links.after)}.`] });
  const discipline = disciplineOf(unit.id);
  return { id: `${s}-paso`, title: matrix?.concepto ?? conceptName(unit), label: conceptName(unit), concept: unit.id, ...(discipline ? { discipline } : {}), blocks };
}

/** Títulos de las lecciones que preceden a esta (sus prerrequisitos) y de las que la usan como prerrequisito. */
export interface LessonNeighbours {
  previous: string[];
  next: string[];
}

export function compileLesson(spec: CurriculumLessonSpec, connect?: ConnectionResolver, neighbours?: LessonNeighbours): LessonDefinition {
  const kids = spec.track === "kids";
  const steps: LessonStep[] = [];
  if (kids) {
    const m = spec.mission ?? { question: spec.subtitle, illustration: "chispa-hello" };
    steps.push({
      id: "mision",
      title: spec.title,
      label: "Misión",
      scene: "mision",
      blocks: [{ kind: "mission", id: "mision", question: m.question, illustration: m.illustration, ...(m.companionLine ? { companionLine: m.companionLine } : {}) }],
    });
    spec.units.forEach((u, i) => steps.push(...kidsSteps(spec, u, i, i === spec.units.length - 1, neighbours)));
  } else {
    spec.units.forEach((u, i) => steps.push(engineeringStep(spec, u, i, connect)));
  }
  const section = sectionOf(spec.units[0]?.id ?? "")?.code ?? "";
  return {
    id: spec.id,
    // Kids 2.0.0: las pantallas se componen por tipo de experiencia (SCA-04); el progreso 1.x no se aplica.
    version: kids ? "2.0.0" : "1.0.0",
    track: spec.track,
    routes: [spec.unit.route, ...(spec.alsoIn ?? []).map((u) => u.route).filter((r) => r !== spec.unit.route)],
    unit: spec.unit,
    ...(spec.alsoIn ? { alsoIn: spec.alsoIn } : {}),
    title: spec.title,
    subtitle: spec.subtitle,
    minutes: spec.minutes,
    prerequisites: spec.prerequisites,
    competencies: spec.competencies ?? [],
    glossary: spec.glossary ?? [],
    steps,
    references: spec.references,
    practice: spec.practice,
    curriculum: { pathway: spec.pathway, section, concepts: spec.units.map((u) => u.id) },
    review: { status: "revision-tecnica", notes: "Compilada desde la matriz curricular; pendiente revisión del coach." },
  };
}

/** Longitud mínima de una retroalimentación que explica por qué una opción es incorrecta. */
const DIAGNOSTIC_MIN = 10;

/**
 * Motivos por los que la comprobación de un concepto no es un ejercicio de comprensión
 * significativo (7-008). Vacío: lo es. Se pide una respuesta verificable y retroalimentación
 * que diagnostique el error: en opción múltiple, cada opción incorrecta explica por qué lo es,
 * y una pregunta de dos opciones (50 % al azar) solo cuenta si el concepto también se evalúa
 * con un objetivo en el simulador.
 */
export function assessmentIssues(unit: ConceptUnit, steps: readonly LessonStep[]): string[] {
  const c = unit.check;
  const issues: string[] = [];
  const blocks = steps.flatMap((st) => st.blocks);
  const hasGoal = blocks.some((b) => b.kind === "interactive" && typeof b.goal === "string" && b.goal.trim().length >= 10);
  switch (c.kind) {
    case "mc": {
      const ids = new Set(c.options.map(([id]) => id));
      if (c.options.length < 2) issues.push("menos de dos opciones");
      if (!c.correct.length || !c.correct.every((id) => ids.has(id))) issues.push("respuesta correcta inexistente");
      if (c.correct.length >= c.options.length) issues.push("todas las opciones son correctas");
      const weak = c.options.filter(([id, , explain]) => !c.correct.includes(id) && explain.trim().length < DIAGNOSTIC_MIN);
      if (weak.length) issues.push(`opción incorrecta sin explicación: ${weak.map(([id]) => id).join(", ")}`);
      if (c.options.length < 3 && !hasGoal) issues.push("dos opciones (50 % al azar) y ningún objetivo en el simulador");
      break;
    }
    case "num":
      if (!Number.isFinite(c.answer)) issues.push("respuesta no numérica");
      if (!(c.tol > 0 && c.tol <= 0.2)) issues.push(`tolerancia fuera de (0, 20 %]: ${c.tol}`);
      if (!c.solution.trim()) issues.push("sin solución explicada");
      if (!c.incorrect.trim()) issues.push("sin retroalimentación para el error");
      break;
    case "order":
      if (c.items.length < 3) issues.push("menos de tres elementos que ordenar");
      break;
    case "match":
      if (c.pairs.length < 3) issues.push("menos de tres parejas");
      if (new Set(c.pairs.map(([, r]) => r)).size !== c.pairs.length) issues.push("parejas con la misma respuesta");
      break;
    case "sim":
      if (c.sim.goal.trim().length < 10) issues.push("objetivo del simulador sin describir");
      break;
  }
  return issues;
}

/** 7-013: la lección muestra con qué otros conceptos se conecta (anteriores, posteriores o del grafo tipado). */
export function shownConnections(steps: readonly LessonStep[]): number {
  let n = 0;
  for (const b of steps.flatMap((st) => st.blocks)) {
    if (b.kind === "connections") n += b.items.length;
    else if (b.kind === "concept" && b.connects) n += 1;
    else if ((b.kind === "text" || b.kind === "more") && b.id.endsWith("-links")) n += b.body.length;
  }
  return n;
}

/**
 * 7-014: el concepto guarda interacciones, respuestas, intentos y resultados. Se cumple si sus
 * pantallas llevan el id del concepto (los eventos de lib/lessons/events.ts lo registran) y al
 * menos un bloque calificable, cuya respuesta e intentos se guardan en el progreso.
 */
export function recordsLearning(unitId: string, steps: readonly LessonStep[]): boolean {
  return steps.length > 0 && steps.every((st) => st.concept === unitId) && steps.some((st) => st.blocks.some(isGraded));
}

/**
 * Elementos de la sección 7 presentes (true), justificados como no pertinentes (texto) o ausentes
 * (false). `steps` son las pantallas compiladas del concepto: 7-008, 7-013 y 7-014 se comprueban
 * sobre lo que de verdad ve y guarda el alumno, no se suponen.
 */
export function unitElements(unit: ConceptUnit, steps: readonly LessonStep[]): Record<string, true | string | false> {
  const opt = (v: unknown): true | string | false => (isNA(v) ? (v.na.trim().length >= 15 ? v.na : false) : v ? true : false);
  return {
    "7-001": unit.q.trim().length > 0,
    "7-002": unit.explain.some((p) => p.trim().length > 0),
    "7-003": Boolean(unit.visual) || !isNA(unit.sim) || unit.check.kind === "sim",
    "7-004": unit.science.trim().length > 0,
    "7-005": unit.example.trim().length > 0,
    "7-006": opt(unit.sim),
    "7-007": opt(unit.experiment),
    "7-008": assessmentIssues(unit, steps).length === 0,
    "7-009": opt(unit.challenge),
    "7-010": unit.mistakes.length > 0,
    "7-011": opt(unit.physical),
    "7-012": opt(unit.code),
    "7-013": shownConnections(steps) > 0,
    "7-014": recordsLearning(unit.id, steps),
  };
}
