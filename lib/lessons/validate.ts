/**
 * Validación de contenido (sección 20 del plan): detecta referencias rotas, prerrequisitos
 * inexistentes, ejercicios sin respuesta válida y lecciones incompletas ANTES de publicar.
 * Se ejecuta en las pruebas sobre todo el registro; un error rompe el build de pruebas.
 */
import { ANATOMY_IDS } from "@/content/curriculum/kids-experiences";
import { hbridgeReference, readHBridgeGoal } from "./interactive-goals-hbridge";
import { GLOSSARY, termRefs } from "@/content/glossary";
import { isIllustrationId } from "@/content/illustrations";
import { ROUTES } from "@/content/routes";
import { withinRel } from "./grading";
import { workedMissingParts } from "./types";
import {
  diffSolutions,
  dividerSolutions,
  gearSolutions,
  isKidsLevel,
  kidsThresholdSolutions,
  kidsWheelsSolutions,
  readKidsSensorGoal,
  readKidsWheelsGoal,
  pwmSolutions,
  readDiffGoal,
  readDividerGoal,
  readGearGoal,
  readPwmGoal,
  readUltrasonicGoal,
  ultrasonicSolutions,
} from "./interactive-goals";
import { lineTunerReferenceWorks, mazeExplorerSolutions, readLineTunerGoal, readMazeExplorerGoal } from "./interactive-goals-arena";
import { readTrafficGoal, trafficCheck, trafficReference } from "./interactive-goals-traffic";
import { findSolution, goalMet, readModelLab } from "./model-goals";
import { resolveVisualExample } from "./visual-example";
import { allBlocks, gateOf, type Block, type InteractiveId, type LessonDefinition } from "./types";

export interface ContentIssue {
  lessonId: string;
  where: string;
  severity: "error" | "warning";
  message: string;
}

export const INTERACTIVE_IDS: readonly InteractiveId[] = ["kids-circuit", "sense-think-act", "ohm-explorer", "led-resistor", "kids-blocks", "divider-designer", "pwm-designer", "ultrasonic-calibrator", "gear-designer", "diff-drive-designer", "kids-wheels", "kids-line-sensor", "line-tuner", "maze-explorer", "kids-traffic-light", "hbridge-designer", "model-lab"];
const KIDS_CIRCUIT_GOALS = new Set(["lit", "toggle", "short"]);
/** Longitud máxima recomendada de un párrafo Kids (una idea por pantalla). */
export const KIDS_MAX_PARAGRAPH = 220;

function illustrationsOf(block: Block): string[] {
  switch (block.kind) {
    case "mission":
    case "illustration":
      return [block.illustration];
    case "visual-example":
      return block.frames.flatMap((f) => (f.illustration ? [f.illustration] : []));
    case "component-cards":
      return block.cards.map((c) => c.illustration);
    case "robot-link":
      return block.illustration ? [block.illustration] : [];
    case "multiple-choice":
      return block.options.flatMap((o) => (o.illustration ? [o.illustration] : []));
    case "matching":
      return block.pairs.flatMap((p) => (p.illustration ? [p.illustration] : []));
    default:
      return [];
  }
}

function textsOf(block: Block): string[] {
  switch (block.kind) {
    case "text":
      return block.body;
    case "callout":
      return [block.body];
    case "more":
      return block.title.trim() ? block.body : ["(lectura sin título)"];
    case "visual-example":
      return block.frames.map((f) => f.caption);
    default:
      return [];
  }
}

function dupes(ids: string[]): string[] {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const id of ids) (seen.has(id) ? out : seen).add(id);
  return [...out];
}

export function validateLesson(lesson: LessonDefinition, knownLessonIds: ReadonlySet<string>): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const err = (where: string, message: string) => issues.push({ lessonId: lesson.id, where, severity: "error", message });
  const warn = (where: string, message: string) => issues.push({ lessonId: lesson.id, where, severity: "warning", message });

  if (!/^\d+\.\d+\.\d+$/.test(lesson.version)) err("version", `versión no semántica: ${lesson.version}`);
  if (lesson.steps.length === 0) err("steps", "la lección no tiene pasos");
  if (!(lesson.minutes > 0)) err("minutes", "duración inválida");
  if (lesson.routes.length === 0) err("routes", "sin rutas");

  const unit = ROUTES[lesson.unit.route]?.units.find((u) => u.code === lesson.unit.code);
  if (!unit) err("unit", `unidad inexistente ${lesson.unit.route}/${lesson.unit.code}`);
  for (const extra of lesson.alsoIn ?? []) {
    if (!ROUTES[extra.route]?.units.some((u) => u.code === extra.code)) err("alsoIn", `unidad inexistente ${extra.route}/${extra.code}`);
    if (!lesson.routes.includes(extra.route)) err("alsoIn", `ruta no declarada: ${extra.route}`);
  }

  for (const p of lesson.prerequisites) {
    if (p === lesson.id) err("prerequisites", "la lección es prerrequisito de sí misma");
    else if (!knownLessonIds.has(p)) err("prerequisites", `prerrequisito inexistente: ${p}`);
  }
  for (const g of lesson.glossary) if (!GLOSSARY[g]) err("glossary", `término inexistente: ${g}`);

  for (const d of dupes(lesson.steps.map((s) => s.id))) err("steps", `id de paso duplicado: ${d}`);
  const blocks = allBlocks(lesson);
  for (const d of dupes(blocks.map((b) => b.id))) err("blocks", `id de bloque duplicado: ${d}`);

  const usedCompetencies = new Set<string>();

  lesson.steps.forEach((step, si) => {
    if (step.blocks.length === 0) err(`steps.${step.id}`, "paso vacío");
    for (const block of step.blocks) {
      const where = `${step.id}/${block.id}`;
      for (const ill of illustrationsOf(block)) if (!isIllustrationId(ill)) err(where, `ilustración inexistente: ${ill}`);
      for (const text of textsOf(block)) {
        for (const ref of termRefs(text)) if (!GLOSSARY[ref]) err(where, `término de glosario inexistente: ${ref}`);
        if (lesson.track === "kids" && text.length > KIDS_MAX_PARAGRAPH) {
          warn(where, `párrafo Kids de ${text.length} caracteres (máx. recomendado ${KIDS_MAX_PARAGRAPH})`);
        }
      }
      if ("competencies" in block && block.competencies) {
        for (const c of block.competencies) {
          usedCompetencies.add(c);
          if (!lesson.competencies.includes(c)) err(where, `competencia no declarada en la lección: ${c}`);
        }
      }

      switch (block.kind) {
        case "multiple-choice": {
          if (block.options.length < 2) err(where, "menos de dos opciones");
          for (const d of dupes(block.options.map((o) => o.id))) err(where, `opción duplicada: ${d}`);
          if (block.correct.length === 0) err(where, "sin respuesta correcta");
          for (const c of block.correct) if (!block.options.some((o) => o.id === c)) err(where, `respuesta correcta inexistente: ${c}`);
          if (block.correct.length === block.options.length) err(where, "todas las opciones son correctas");
          for (const o of block.options) if (!o.explain.trim()) err(where, `opción sin explicación: ${o.id}`);
          if (block.variant === "visual") for (const o of block.options) if (!o.illustration) err(where, `variante visual sin ilustración en la opción: ${o.id}`);
          break;
        }
        case "prediction":
          if (!block.options.some((o) => o.id === block.expected)) err(where, "la predicción esperada no es una opción");
          break;
        case "ordering":
          if (block.items.length < 2) err(where, "ordenamiento con menos de dos elementos");
          for (const d of dupes(block.items.map((i) => i.id))) err(where, `elemento duplicado: ${d}`);
          break;
        case "matching":
          if (block.pairs.length < 2) err(where, "asociación con menos de dos parejas");
          for (const d of dupes(block.pairs.map((p) => p.id))) err(where, `pareja duplicada: ${d}`);
          for (const d of dupes(block.pairs.map((p) => p.right))) err(where, `lado derecho ambiguo: ${d}`);
          break;
        case "sort": {
          if (block.bins.length < 2) err(where, "clasificación con menos de dos categorías");
          if (block.items.length < 3) err(where, "clasificación con menos de tres elementos");
          for (const d of dupes(block.items.map((i) => i.id))) err(where, `elemento duplicado: ${d}`);
          for (const d of dupes(block.bins.map((b) => b.id))) err(where, `categoría duplicada: ${d}`);
          for (const i of block.items) if (!block.bins.some((b) => b.id === i.bin)) err(where, `categoría inexistente en ${i.id}: ${i.bin}`);
          const used = new Set(block.items.map((i) => i.bin));
          if (used.size < 2) err(where, "todos los elementos van en la misma categoría");
          break;
        }
        case "anatomy":
          if (!(ANATOMY_IDS as readonly string[]).includes(block.component)) err(where, `anatomía sin dibujo: ${block.component}`);
          if (block.parts.length < 2) err(where, "anatomía con menos de dos partes");
          for (const d of dupes(block.parts.map((p) => p.id))) err(where, `parte duplicada: ${d}`);
          for (const p of block.parts) if (p.does.trim().length < 10) err(where, `parte sin explicación: ${p.id}`);
          break;
        case "numeric":
          if (!Number.isFinite(block.answer)) err(where, "respuesta numérica inválida");
          if (!(block.relTolerance > 0 && block.relTolerance < 0.5)) err(where, "tolerancia fuera de (0, 0.5)");
          for (const m of block.misconceptions ?? []) {
            if (withinRel(m.value, block.answer, block.relTolerance)) err(where, `error frecuente ${m.value} coincide con la respuesta correcta`);
          }
          if (!block.solution.trim()) err(where, "sin solución explicada");
          break;
        case "visual-example": {
          const r = resolveVisualExample(block);
          if (!r.ok) err(where, `ejemplo con dibujos: ${r.error}`);
          else if (new Set(r.frames.filter((f) => f.params).map((f) => JSON.stringify(f.params))).size < r.frames.filter((f) => f.params).length)
            err(where, "ejemplo con dibujos: dos cuadros usan los mismos valores del modelo");
          break;
        }
        case "interactive": {
          if (!INTERACTIVE_IDS.includes(block.interactive)) err(where, `interactivo no registrado: ${block.interactive}`);
          if (!block.modelNote.trim()) err(where, "interactivo sin hipótesis del modelo");
          if (block.interactive === "kids-circuit") {
            const goal = block.config.goal;
            if (typeof goal !== "string" || !KIDS_CIRCUIT_GOALS.has(goal)) err(where, "kids-circuit sin objetivo válido");
          }
          if (block.interactive === "kids-blocks" && !isKidsLevel(block.config.level)) err(where, "kids-blocks con nivel inexistente");
          if (block.interactive === "model-lab") {
            const r = readModelLab(block.config);
            if (!r.ok) err(where, r.error);
            else if (r.config.goal.length) {
              if (!block.goal) err(where, "model-lab con condiciones de objetivo pero sin texto de objetivo");
              if (goalMet(r.config.model.compute(r.config.initial), r.config.goal)) err(where, `model-lab (${r.config.model.id}): el objetivo ya se cumple con los valores iniciales`);
              else if (!findSolution(r.config)) err(where, `model-lab (${r.config.model.id}): ninguna combinación de los controles visibles cumple el objetivo`);
            } else if (block.goal) err(where, "model-lab con texto de objetivo pero sin condiciones");
          }
          if (block.interactive === "divider-designer") {
            const g = readDividerGoal(block.config);
            if (!(g.target > 0 && g.target < g.vin)) err(where, "divider-designer: el objetivo debe estar entre 0 y Vin");
            else if (dividerSolutions(g).length === 0) err(where, "divider-designer: ningún par E12 alcanza el objetivo");
          }
          if (block.interactive === "pwm-designer") {
            const g = readPwmGoal(block.config);
            if (!(g.target > 0 && g.target < g.vHigh)) err(where, "pwm-designer: el objetivo debe estar entre 0 y VH");
            else if (pwmSolutions(g).length === 0) err(where, "pwm-designer: ningún valor de analogWrite alcanza el objetivo");
          }
          if (block.interactive === "ultrasonic-calibrator" && ultrasonicSolutions(readUltrasonicGoal(block.config)).length === 0) {
            err(where, "ultrasonic-calibrator: ninguna K del deslizador cumple la tolerancia");
          }
          if (block.interactive === "gear-designer" && gearSolutions(readGearGoal(block.config)).length === 0) {
            err(where, "gear-designer: ningún tren con los engranes disponibles cumple el objetivo");
          }
          if (block.interactive === "diff-drive-designer" && diffSolutions(readDiffGoal(block.config)).length === 0) {
            err(where, "diff-drive-designer: ninguna combinación de velocidades alcanza la pose");
          }
          if (block.interactive === "kids-wheels") {
            const g = readKidsWheelsGoal(block.config);
            if (!g) err(where, "kids-wheels sin movimiento objetivo válido");
            else if (kidsWheelsSolutions(g).length === 0) err(where, "kids-wheels: ninguna combinación de ruedas da ese movimiento");
          }
          if (block.interactive === "kids-line-sensor" && kidsThresholdSolutions(readKidsSensorGoal(block.config)).length === 0) {
            err(where, "kids-line-sensor: ningún umbral separa la línea del piso");
          }
          if (block.interactive === "line-tuner") {
            const g = readLineTunerGoal(block.config);
            if (!g) err(where, "line-tuner sin pista, velocidad o controladores válidos");
            else if (!lineTunerReferenceWorks(g)) err(where, "line-tuner: la configuración de referencia no cumple la meta con los controles disponibles");
          }
          if (block.interactive === "maze-explorer") {
            const g = readMazeExplorerGoal(block.config);
            if (!g) err(where, "maze-explorer sin laberinto, algoritmos o meta válidos");
            else if (mazeExplorerSolutions(g).length === 0) err(where, "maze-explorer: ningún algoritmo disponible cumple la meta");
          }
          if (block.interactive === "kids-traffic-light") {
            const g = readTrafficGoal(block.config);
            if (!g) err(where, "kids-traffic-light sin modo válido (ciclo o peaton)");
            else if (!trafficCheck(g, trafficReference(g)).ok) err(where, "kids-traffic-light: el programa de referencia no cumple la meta");
          }
          if (block.interactive === "hbridge-designer") {
            const g = readHBridgeGoal(block.config);
            if (!g) err(where, "hbridge-designer sin fuente (interruptores o tb6612) u objetivo válido");
            else if (!hbridgeReference(g)) err(where, "hbridge-designer: ninguna combinación disponible cumple la meta");
          }
          if (gateOf(block) === "correct" && !block.goal) err(where, "exige acierto pero no define objetivo");
          break;
        }
        case "formula":
          if (block.variables.length === 0) err(where, "fórmula sin variables definidas");
          if (block.validity.length === 0) err(where, "fórmula sin condiciones de validez");
          break;
        case "connections":
          for (const c of block.items) {
            if (!knownLessonIds.has(c.lesson)) err(where, `conexión hacia una lección inexistente: ${c.lesson}`);
            if (c.sameLesson && c.lesson !== lesson.id) err(where, `conexión marcada como de esta lección pero apunta a ${c.lesson}`);
          }
          break;
        case "worked-example": {
          // Engineering exige las 13 partes; Kids no usa ejemplos resueltos formales.
          const missing = workedMissingParts(block);
          if (lesson.track === "engineering" && missing.length) err(where, `ejemplo resuelto incompleto, falta: ${missing.join(", ")}`);
          if (block.steps.length < 2) err(where, "ejemplo resuelto con menos de dos pasos de desarrollo");
          break;
        }
        case "code": {
          const lineCount = block.source.split("\n").length;
          for (const l of block.lines) if (l.line < 1 || l.line > lineCount) err(where, `explicación de línea inexistente: ${l.line}`);
          if (!block.executionNote.trim()) err(where, "código sin nota de ejecución");
          break;
        }
        case "open-response":
          if (!(block.minLength > 0)) err(where, "longitud mínima inválida");
          break;
        default:
          break;
      }

      if (lesson.track === "kids" && si === 0 && block.kind !== "mission") {
        err(where, "una lección Kids empieza con una misión");
      }
    }
  });

  for (const c of lesson.competencies) {
    if (!usedCompetencies.has(c)) warn("competencies", `competencia sin evidencia vinculada: ${c}`);
  }

  if (lesson.track === "kids") {
    const last = lesson.steps[lesson.steps.length - 1];
    if (!last?.blocks.some((b) => b.kind === "robot-link")) err("steps", "una lección Kids termina con la aplicación en un robot real");
    if (!blocks.some((b) => b.kind === "interactive")) err("steps", "una lección Kids necesita una experiencia manipulable");
  }
  if (!blocks.some((b) => gateOf(b) === "correct")) err("steps", "la lección no tiene comprobación de aprendizaje");

  return issues;
}

export function validateRegistry(lessons: readonly LessonDefinition[], legacy: readonly string[] = []): ContentIssue[] {
  const ids = lessons.map((l) => l.id);
  const known = new Set([...ids, ...legacy]);
  const issues: ContentIssue[] = dupes(ids).map((d) => ({ lessonId: d, where: "registry", severity: "error" as const, message: "id de lección duplicado" }));
  for (const lesson of lessons) issues.push(...validateLesson(lesson, known));
  // Ciclos de prerrequisitos.
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (id: string, path: string[]): void => {
    if (done.has(id)) return;
    if (visiting.has(id)) {
      issues.push({ lessonId: id, where: "prerequisites", severity: "error", message: `ciclo: ${[...path, id].join(" → ")}` });
      return;
    }
    visiting.add(id);
    for (const p of byId.get(id)?.prerequisites ?? []) visit(p, [...path, id]);
    visiting.delete(id);
    done.add(id);
  };
  for (const id of ids) visit(id, []);
  return issues;
}
