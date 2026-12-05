/**
 * Matriz de calidad curricular (sección 22 de la reingeniería).
 *
 * Cada concepto de la matriz se evalúa en 14 estados independientes, cada uno con su estado y
 * la evidencia que lo sostiene. Las cinco métricas se calculan por separado y no se mezclan:
 * tener los 399 conceptos registrados no es tener 399 conceptos verificados.
 *
 * Este módulo es puro: la evidencia externa al contenido (qué pruebas validan cada modelo,
 * qué lecciones pasaron la revisión automática de accesibilidad, revisiones humanas) entra
 * como argumento. `lib/curriculum/quality-evidence.ts` la reúne leyendo el repositorio, y
 * `scripts/quality-matrix.mjs` escribe docs/CURRICULUM_QUALITY_MATRIX.json.
 */
import { CONCEPT_STEPS, CURRICULUM_LESSONS, CURRICULUM_SPECS } from "@/content/curriculum";
import { REQUIERE, RECOMIENDA, RELACIONA } from "@/content/curriculum/prerequisites";
import { CONCEPTS } from "./catalog";
import { conceptCoverage, type ConceptCoverage } from "./coverage";
import { buildGraphEdges, conceptPlaces, validateGraph } from "./graph";
import { assessmentIssues, isNA, recordsLearning, unitElements, type ConceptUnit, type CurriculumLessonSpec } from "./units";
import { LESSONS } from "@/content/lessons";
import { ACTIVITY_MODELS } from "@/content/activities";
import { WRITTEN_EXPERIMENT_WITHOUT_EVIDENCE } from "@/content/curriculum/experiments/evidence";
import { validateLesson } from "@/lib/lessons/validate";
import { workedMissingParts } from "@/lib/lessons/types";
import { resolveVisualExample } from "@/lib/lessons/visual-example";

export type QualityStatus = "cumple" | "parcial" | "no-cumple" | "no-aplica" | "pendiente" | "bloqueado" | "sin-bloqueo";

export interface StateResult {
  status: QualityStatus;
  evidence: string;
}

export const QUALITY_STATES = [
  { key: "registrado", label: "Concepto registrado" },
  { key: "contenido", label: "Contenido desarrollado" },
  { key: "cientifico", label: "Fundamento científico verificado" },
  { key: "visual", label: "Recursos visuales verificados" },
  { key: "ejemplo", label: "Ejemplo desarrollado" },
  { key: "experimento", label: "Experimento verificado" },
  { key: "evaluacion", label: "Evaluación significativa" },
  { key: "prerrequisitos", label: "Prerrequisitos verificados" },
  { key: "integracion", label: "Integración práctica" },
  { key: "persistencia", label: "Persistencia verificada" },
  { key: "accesibilidad", label: "Revisión de accesibilidad" },
  { key: "validacionHumana", label: "Validación pedagógica humana" },
  { key: "aprobacionCoach", label: "Aprobación del coach" },
  { key: "bloqueoExterno", label: "Bloqueo externo" },
] as const;

export type QualityStateKey = (typeof QUALITY_STATES)[number]["key"];

/** Revisión hecha por una persona (docente, especialista). No se registra ninguna sin evidencia. */
export interface HumanReview {
  concept: string;
  role: "docente" | "especialista" | "coach";
  date: string;
  verdict: "aprobado" | "cambios";
  notes: string;
}

export interface QualityEvidence {
  /** Modelo o motor interactivo → pruebas automáticas que lo validan contra un valor de referencia. */
  scienceTests: ReadonlyMap<string, readonly string[]>;
  /** Lecciones cuyas pantallas pasaron una revisión automática de accesibilidad (axe) sin violaciones. */
  accessibilityChecked: ReadonlySet<string>;
  humanReviews: readonly HumanReview[];
  /** true solo si una compilación real con arduino-cli se ejecutó en este entorno. */
  compilerVerified: boolean;
}

export interface ConceptQuality {
  id: string;
  lesson: string;
  pathway: ConceptCoverage["pathway"];
  states: Record<QualityStateKey, StateResult>;
}

const ok = (evidence: string): StateResult => ({ status: "cumple", evidence });
const st = (status: QualityStatus, evidence: string): StateResult => ({ status, evidence });

/** Imports de Python que solo existen en el hardware del robot (Raspberry Pi, cámara, ROS 2). */
const HARDWARE_PY = /\b(?:import|from)\s+(?:cv2|picamera2|RPi|gpiozero|rclpy|smbus2?|serial)\b/;

const ELEMENT_IDS_CONTENT = ["7-001", "7-002", "7-004", "7-005", "7-010"] as const;

const ACTIVITY_IDS = new Set(ACTIVITY_MODELS.map((m) => m.id));

function scientific(row: ConceptCoverage, ev: QualityEvidence): StateResult {
  if (!row.interactives.length) return st("pendiente", "Sin modelo calculable que contrastar: requiere revisión de un especialista.");
  const tested = row.interactives.filter((i) => ev.scienceTests.has(i));
  const files = [...new Set(tested.flatMap((i) => ev.scienceTests.get(i) ?? []))];
  if (tested.length === row.interactives.length) return ok(`${tested.join(", ")} contrastado con valores de referencia en ${files.join(", ")}.`);
  const missing = row.interactives.filter((i) => !ev.scienceTests.has(i));
  if (tested.length) return st("parcial", `Con prueba de referencia: ${tested.join(", ")}. Sin prueba: ${missing.join(", ")}.`);
  if (missing.every((i) => ACTIVITY_IDS.has(i)))
    return st("pendiente", `${missing.join(", ")} es una actividad conceptual sin cantidades ni datos técnicos que contrastar: requiere revisión de un especialista.`);
  return st("pendiente", `Ninguna prueba contrasta ${missing.join(", ")} con un valor de referencia.`);
}

function visual(unit: ConceptUnit, row: ConceptCoverage, lessonErrors: number): StateResult {
  const what = [unit.visual ? `ilustración ${unit.visual.illustration}` : "", row.interactives.length ? `interactivo ${row.interactives.join(", ")}` : ""].filter(Boolean).join(" e ");
  if (!what) return st("no-cumple", "Sin ilustración ni interactivo.");
  if (lessonErrors) return st("no-cumple", `${what}, pero la lección tiene ${lessonErrors} errores del validador.`);
  return ok(`${what}; el validador de lecciones confirma que existen y su configuración es válida.`);
}

function example(unit: ConceptUnit): StateResult {
  if (unit.worked) {
    const missing = workedMissingParts(unit.worked);
    return missing.length ? st("parcial", `Ejemplo resuelto incompleto: falta ${missing.join(", ")}.`) : ok("Ejemplo resuelto completo (13 partes).");
  }
  if (unit.visualExample) {
    const r = resolveVisualExample(unit.visualExample);
    if (!r.ok) return st("no-cumple", `Ejemplo con dibujos inválido: ${r.error}.`);
    const drawn = r.frames.filter((f) => f.result).length;
    const source = drawn ? `${drawn} ${drawn === 1 ? "dibujado" : "dibujados"} por el modelo ${unit.visualExample.model} con los números que calcula` : "con ilustraciones del catálogo";
    return ok(`Ejemplo con dibujos de ${r.frames.length} cuadros, ${source} (tests/unit/kids-visual-examples.test.ts).`);
  }
  return unit.example.trim() ? st("parcial", "Solo ejemplo breve en el robot; sin ejemplo resuelto paso a paso.") : st("no-cumple", "Sin ejemplo.");
}

function experiment(unit: ConceptUnit): StateResult {
  if (isNA(unit.experiment)) return st("no-aplica", unit.experiment.na);
  if (unit.experiment.origin === "borrador") return st("parcial", "Predicción en borrador generada desde el modelo del simulador; falta que la reescriba un autor.");
  if (unit.experiment.evidence) return ok("Predicción diseñada por un autor; su resultado se recalcula con el simulador de la unidad (tests/unit/experiment-evidence.test.ts).");
  const why = WRITTEN_EXPERIMENT_WITHOUT_EVIDENCE[unit.id];
  return st("parcial", `Predicción diseñada por un autor, sin comprobación en el simulador${why ? `: ${why}` : "."}`);
}

function integration(unit: ConceptUnit): StateResult {
  const all = [
    ["implementación física", !isNA(unit.physical)],
    ["reto en el simulador", !isNA(unit.challenge)],
    ["código", !isNA(unit.code)],
  ] as const;
  const parts = all.filter(([, has]) => has).map(([name]) => name);
  const absent = all.filter(([, has]) => !has).map(([name]) => name);
  if (parts.length >= 2) return ok(`Se aplica con ${parts.join(" y ")}.`);
  if (parts.length === 1) return st("parcial", `Solo ${parts[0]}; no tiene ${absent.join(" ni ")}.`);
  return st("no-aplica", "Física, reto y código justificados como no pertinentes.");
}

function blocker(unit: ConceptUnit, ev: QualityEvidence): StateResult {
  if (isNA(unit.code)) return st("sin-bloqueo", "Sin código que dependa de herramientas externas.");
  const lang = unit.code.language;
  if ((lang === "arduino" || lang === "cpp") && !ev.compilerVerified) {
    return st("bloqueado", "El código C++ no se ha compilado: arduino-cli no está instalado en este entorno (ver docs/PRODUCTION_READINESS.md).");
  }
  if (lang === "python" && HARDWARE_PY.test(unit.code.source)) {
    return st("bloqueado", "El código usa bibliotecas del hardware del robot (Raspberry Pi, cámara o puerto serie): no se ejecuta en la plataforma.");
  }
  return st("sin-bloqueo", "El código no depende de hardware ni de herramientas ausentes.");
}

export function qualityMatrix(ev: QualityEvidence): ConceptQuality[] {
  const rows = new Map(conceptCoverage().map((r) => [r.id, r]));
  const lessons = new Map(CURRICULUM_LESSONS.map((l) => [l.id, l]));
  // Los prerrequisitos pueden ser lecciones publicadas fuera de la matriz (p. ej. eng-motores).
  const known = new Set(LESSONS.map((l) => l.id));
  const lessonErrors = new Map(CURRICULUM_LESSONS.map((l) => [l.id, validateLesson(l, known).filter((i) => i.severity === "error").length]));
  const places = conceptPlaces(CURRICULUM_SPECS);
  const edges = buildGraphEdges(CURRICULUM_SPECS, { requiere: REQUIERE, recomienda: RECOMIENDA, relaciona: RELACIONA });
  const typed = edges.filter((e) => e.kind !== "secuencia");
  const g = validateGraph(edges, places);
  const flagged = new Set([...g.dangling, ...g.selfLoops, ...g.order.map((o) => o.edge)].flatMap((e) => [e.from, e.to]).concat(g.cycles.flat()));
  const reviews = new Map<string, HumanReview[]>();
  for (const r of ev.humanReviews) reviews.set(r.concept, [...(reviews.get(r.concept) ?? []), r]);

  const units = new Map<string, { unit: ConceptUnit; spec: CurriculumLessonSpec }>();
  for (const spec of CURRICULUM_SPECS) for (const unit of spec.units) units.set(unit.id, { unit, spec });

  return CONCEPTS.flatMap((c) => {
    const row = rows.get(c.id);
    const found = units.get(c.id);
    if (!row || !found) return [];
    const { unit, spec } = found;
    const steps = CONCEPT_STEPS.get(c.id) ?? [];
    const elements = unitElements(unit, steps);
    const missingContent = ELEMENT_IDS_CONTENT.filter((k) => elements[k] !== true);
    const issues = assessmentIssues(unit, steps);
    const mine = typed.filter((e) => e.from === c.id || e.to === c.id);
    const lesson = lessons.get(spec.id);
    const human = (reviews.get(c.id) ?? []).filter((r) => r.role !== "coach");
    const coach = (reviews.get(c.id) ?? []).filter((r) => r.role === "coach" && r.verdict === "aprobado");
    const graded = steps.flatMap((s) => s.blocks).filter((b) => ["multiple-choice", "numeric", "ordering", "matching", "sort", "interactive"].includes(b.kind)).length;

    const states: Record<QualityStateKey, StateResult> = {
      registrado: ok(`Sección ${row.section} de la matriz curricular.`),
      contenido: missingContent.length ? st("no-cumple", `Faltan elementos ${missingContent.join(", ")}.`) : ok("Pregunta, explicación, fundamento, ejemplo y errores frecuentes presentes."),
      cientifico: scientific(row, ev),
      visual: visual(unit, row, lessonErrors.get(spec.id) ?? 0),
      ejemplo: example(unit),
      experimento: experiment(unit),
      evaluacion: issues.length ? st("no-cumple", issues.join("; ") + ".") : ok(`Comprobación de tipo ${unit.check.kind} con retroalimentación diagnóstica.`),
      prerrequisitos: flagged.has(c.id)
        ? st("no-cumple", "El validador del grafo marca una relación de este concepto (orden, ciclo o referencia inexistente).")
        : mine.length
          ? ok(`${mine.length} relaciones tipadas (requiere, recomienda o relaciona) sin conflictos de orden ni ciclos.`)
          : st("parcial", "Solo la secuencia dentro de la lección y las misiones previas; sin relaciones tipadas en el grafo."),
      integracion: integration(unit),
      persistencia: recordsLearning(c.id, steps)
        ? ok(`${graded} bloques calificables; respuestas, intentos y eventos se guardan con el id del concepto.`)
        : st("no-cumple", "Las pantallas no registran respuestas con el id del concepto."),
      accesibilidad: ev.accessibilityChecked.has(spec.id)
        ? st("parcial", "axe sin violaciones WCAG A/AA en la pantalla inicial de la lección; faltan sus demás pantallas y la revisión manual con lector de pantalla.")
        : st("pendiente", "La lección no tiene revisión de accesibilidad registrada."),
      validacionHumana: human.length ? ok(human.map((r) => `${r.role} ${r.date}: ${r.verdict}`).join("; ")) : st("pendiente", "Ninguna persona ha validado este concepto con estudiantes."),
      aprobacionCoach:
        coach.length || lesson?.review.status === "aprobado-coach"
          ? ok("Aprobado por el coach.")
          : st("pendiente", `Estado de la lección: ${lesson?.review.status ?? "sin estado"}.`),
      bloqueoExterno: blocker(unit, ev),
    };
    return [{ id: c.id, lesson: spec.id, pathway: row.pathway, states }];
  });
}

/* ------------------------------------------------------------------ Métricas separadas */

export interface Metric {
  label: string;
  definition: string;
  numerator: number;
  denominator: number;
  /** Porcentaje con un decimal. */
  percent: number;
}

const metric = (label: string, definition: string, numerator: number, denominator: number): Metric => ({
  label,
  definition,
  numerator,
  denominator,
  percent: denominator ? Math.round((numerator / denominator) * 1000) / 10 : 0,
});

export function qualityMetrics(rows: readonly ConceptQuality[]) {
  const total = CONCEPTS.length;
  const is = (r: ConceptQuality, k: QualityStateKey, ...s: QualityStatus[]) => s.includes(r.states[k].status);
  const coverage = conceptCoverage();
  return {
    estructural: metric(
      "Cobertura estructural",
      "Conceptos de la matriz con unidad publicada y los 14 elementos de la sección 7 presentes o justificados como no pertinentes. Mide estructura, no calidad.",
      coverage.filter((c) => c.present + c.notApplicable.length === 14).length,
      total,
    ),
    funcional: metric(
      "Desarrollo funcional",
      "Conceptos que el alumno puede completar de verdad: contenido desarrollado, recurso visual válido, evaluación significativa y registro de respuestas.",
      rows.filter((r) => is(r, "contenido", "cumple") && is(r, "visual", "cumple") && is(r, "evaluacion", "cumple") && is(r, "persistencia", "cumple")).length,
      total,
    ),
    cientifica: metric(
      "Verificación científica",
      "Conceptos cuyos modelos o simuladores están contrastados con valores de referencia en pruebas automáticas. No sustituye la revisión de un especialista.",
      rows.filter((r) => is(r, "cientifico", "cumple")).length,
      total,
    ),
    pedagogica: metric(
      "Calidad pedagógica revisada",
      "Conceptos que cumplen los criterios de autoría verificados por pruebas: ejemplo resuelto completo, experimento diseñado por un autor (o no pertinente con razón) y evaluación significativa. Revisión automática, no humana.",
      rows.filter((r) => is(r, "ejemplo", "cumple") && is(r, "experimento", "cumple", "no-aplica") && is(r, "evaluacion", "cumple")).length,
      total,
    ),
    humana: metric(
      "Validación humana",
      "Conceptos validados por una persona (docente o especialista) con evidencia registrada en content/curriculum/reviews.ts.",
      rows.filter((r) => is(r, "validacionHumana", "cumple")).length,
      total,
    ),
  };
}

export function stateCounts(rows: readonly ConceptQuality[]) {
  return QUALITY_STATES.map(({ key, label }) => {
    const counts: Partial<Record<QualityStatus, number>> = {};
    for (const r of rows) counts[r.states[key].status] = (counts[r.states[key].status] ?? 0) + 1;
    return { key, label, counts };
  });
}

export function qualityReport(ev: QualityEvidence) {
  const rows = qualityMatrix(ev);
  return {
    source: "Generado con node scripts/quality-matrix.mjs desde el contenido publicado y la evidencia del repositorio. No editar a mano.",
    note: "Las cinco métricas son independientes y no se combinan en una sola cifra de calidad.",
    evidence: {
      scienceTests: Object.fromEntries([...ev.scienceTests].sort(([a], [b]) => a.localeCompare(b))),
      accessibilityChecked: [...ev.accessibilityChecked].sort(),
      humanReviews: ev.humanReviews.length,
      compilerVerified: ev.compilerVerified,
    },
    metrics: qualityMetrics(rows),
    states: stateCounts(rows),
    concepts: rows,
  };
}

export type QualityReport = ReturnType<typeof qualityReport>;
