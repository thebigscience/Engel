/**
 * Progreso de lecciones del motor (esquema v2), guardado automáticamente.
 *
 * - Clave por lección: robotics-academy:lesson:v2:<lessonId>. Se invalida si cambia la
 *   versión mayor del contenido (los ids de bloque pueden haber cambiado).
 * - Datos dañados o incoherentes se descartan completos y se avisa (`recovered`).
 * - Completar exige haber satisfecho todos los requisitos (gates): leer o pulsar
 *   "siguiente" nunca basta para marcar dominio.
 * - Transiciones puras exportadas para pruebas; el hook solo las conecta al almacenamiento.
 */
import { useCallback, useSyncExternalStore } from "react";
import { emitStorageChange, listKeys, readKey, removeKey, storageKind, subscribeStorage, writeKey, type StorageKind } from "@/lib/storage";
import type { BlockResponse, Verdict } from "./grading";
import type { GateBlock } from "./outline";
import { gateOf, majorVersion, type Block, type Gate } from "./types";

/**
 * Lo mínimo para guardar, validar y resumir el progreso: la lección completa o su esquema
 * ligero (lib/lessons/outline.ts). Las reglas de avance solo miran los bloques con requisito.
 */
export interface ProgressLesson {
  id: string;
  version: string;
  steps: readonly { blocks: readonly (Block | GateBlock)[] }[];
}

function gateFor(b: Block | GateBlock): Gate {
  return b.kind === "gate" ? b.gate : gateOf(b);
}

export const ENGINE_SCHEMA = 2;
export const LESSON_KEY_PREFIX = "robotics-academy:lesson:v2:";
const MAX_ATTEMPTS = 10_000;

export interface BlockState {
  attempts: number;
  correct: boolean;
  /** Acierto en el primer intento válido (dato para el coach; no penaliza). */
  firstTryCorrect: boolean;
  hintsUsed: number;
  last: BlockResponse | null;
}

export interface EngineProgress {
  schema: typeof ENGINE_SCHEMA;
  lessonId: string;
  contentMajor: number;
  step: number;
  maxStep: number;
  blocks: Record<string, BlockState>;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string | null;
}

export function lessonKey(lessonId: string): string {
  return LESSON_KEY_PREFIX + lessonId;
}

export function initialProgress(lesson: ProgressLesson): EngineProgress {
  return {
    schema: ENGINE_SCHEMA,
    lessonId: lesson.id,
    contentMajor: majorVersion(lesson.version),
    step: 0,
    maxStep: 0,
    blocks: {},
    startedAt: null,
    completedAt: null,
    updatedAt: null,
  };
}

export function emptyBlockState(): BlockState {
  return { attempts: 0, correct: false, firstTryCorrect: false, hintsUsed: 0, last: null };
}

// ---------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function isInt(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}
function isDateOrNull(v: unknown): boolean {
  return v === null || (typeof v === "string" && !Number.isNaN(Date.parse(v)));
}

const RESPONSE_KINDS = new Set(["choice", "ordering", "matching", "sort", "numeric", "prediction", "open", "interactive"]);

function validResponse(v: unknown): boolean {
  if (v === null) return true;
  if (!isRecord(v) || typeof v.kind !== "string" || !RESPONSE_KINDS.has(v.kind)) return false;
  switch (v.kind) {
    case "choice":
    case "ordering":
      return Array.isArray(v.value) && v.value.length <= 50 && v.value.every((x) => typeof x === "string");
    case "matching":
    case "sort":
      return isRecord(v.value) && Object.values(v.value).every((x) => typeof x === "string");
    case "numeric":
      return typeof v.value === "number" && Number.isFinite(v.value);
    case "prediction":
      return typeof v.value === "string" && v.value.length <= 64;
    case "open":
      return typeof v.value === "string" && v.value.length <= 4000;
    case "interactive":
      return isRecord(v.value) && typeof v.value.achieved === "boolean" && typeof v.value.summary === "string";
    default:
      return false;
  }
}

export function validateProgress(data: unknown, lesson: ProgressLesson): string | null {
  if (!isRecord(data)) return "no es un objeto";
  if (data.schema !== ENGINE_SCHEMA) return "esquema desconocido";
  if (data.lessonId !== lesson.id) return "lección distinta";
  if (data.contentMajor !== majorVersion(lesson.version)) return "versión de contenido incompatible";
  const last = lesson.steps.length - 1;
  if (!isInt(data.step, 0, last) || !isInt(data.maxStep, 0, last)) return "paso fuera de rango";
  if (data.step > data.maxStep) return "paso mayor que el máximo";
  if (!isDateOrNull(data.startedAt) || !isDateOrNull(data.completedAt) || !isDateOrNull(data.updatedAt)) {
    return "fecha inválida";
  }
  if (!isRecord(data.blocks)) return "bloques inválidos";
  for (const [, b] of Object.entries(data.blocks)) {
    if (!isRecord(b)) return "estado de bloque inválido";
    if (!isInt(b.attempts, 0, MAX_ATTEMPTS) || !isInt(b.hintsUsed, 0, 10)) return "contadores inválidos";
    if (typeof b.correct !== "boolean" || typeof b.firstTryCorrect !== "boolean") return "banderas inválidas";
    if (!validResponse(b.last)) return "respuesta inválida";
    if (b.correct && b.attempts < 1) return "acierto sin intento";
  }
  const candidate = data as unknown as EngineProgress;
  // Coherencia: no puede haber avanzado más allá de un requisito sin satisfacerlo.
  for (let s = 0; s < candidate.maxStep; s++) {
    if (!stepSatisfied(lesson, candidate, s)) return "avance sin cumplir requisitos";
  }
  if (candidate.completedAt !== null && !allGatesSatisfied(lesson, candidate)) return "completada sin evidencia";
  return null;
}

export type LoadResult = { progress: EngineProgress; status: "empty" | "valid" | "invalid" };

export function parseLessonProgress(raw: string | null, lesson: ProgressLesson): LoadResult {
  const initial = initialProgress(lesson);
  if (raw === null || raw === "") return { progress: initial, status: "empty" };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { progress: initial, status: "invalid" };
  }
  if (validateProgress(data, lesson) !== null) return { progress: initial, status: "invalid" };
  return { progress: data as EngineProgress, status: "valid" };
}

// ---------------------------------------------------------------------------
// Reglas de avance
// ---------------------------------------------------------------------------

export function blockSatisfied(lesson: ProgressLesson, progress: EngineProgress, blockId: string): boolean {
  const block = lesson.steps.flatMap((s) => s.blocks).find((b) => b.id === blockId);
  if (!block) return true;
  const gate = gateFor(block);
  const state = progress.blocks[blockId];
  if (gate === "none") return true;
  if (gate === "attempt") return (state?.attempts ?? 0) > 0;
  return state?.correct === true;
}

export function stepSatisfied(lesson: ProgressLesson, progress: EngineProgress, stepIndex: number): boolean {
  const step = lesson.steps[stepIndex];
  if (!step) return false;
  return step.blocks.every((b) => blockSatisfied(lesson, progress, b.id));
}

export function pendingInStep(lesson: ProgressLesson, progress: EngineProgress, stepIndex: number): string[] {
  const step = lesson.steps[stepIndex];
  if (!step) return [];
  return step.blocks.filter((b) => !blockSatisfied(lesson, progress, b.id)).map((b) => b.id);
}

export function allGatesSatisfied(lesson: ProgressLesson, progress: EngineProgress): boolean {
  return lesson.steps.every((_, i) => stepSatisfied(lesson, progress, i));
}

export function canEnter(lesson: ProgressLesson, progress: EngineProgress, target: number): boolean {
  if (!Number.isInteger(target) || target < 0 || target >= lesson.steps.length) return false;
  if (target <= progress.maxStep) return true;
  return target === progress.maxStep + 1 && stepSatisfied(lesson, progress, progress.maxStep);
}

// ---------------------------------------------------------------------------
// Transiciones puras
// ---------------------------------------------------------------------------

export function withStep(lesson: ProgressLesson, p: EngineProgress, target: number, now: string): EngineProgress {
  if (!canEnter(lesson, p, target) || target === p.step) return p;
  return { ...p, step: target, maxStep: Math.max(p.maxStep, target), startedAt: p.startedAt ?? now };
}

export function withStarted(p: EngineProgress, now: string): EngineProgress {
  return p.startedAt ? p : { ...p, startedAt: now };
}

export function withResponse(
  p: EngineProgress,
  blockId: string,
  response: BlockResponse,
  verdict: Verdict,
  now: string,
): EngineProgress {
  if (verdict.invalid) return p;
  const prev = p.blocks[blockId] ?? emptyBlockState();
  const attempts = Math.min(MAX_ATTEMPTS, prev.attempts + 1);
  const correct = prev.correct || verdict.correct;
  return {
    ...p,
    startedAt: p.startedAt ?? now,
    blocks: {
      ...p.blocks,
      [blockId]: {
        attempts,
        correct,
        firstTryCorrect: prev.attempts === 0 ? verdict.correct : prev.firstTryCorrect,
        hintsUsed: prev.hintsUsed,
        last: response,
      },
    },
  };
}

export function withHint(p: EngineProgress, blockId: string, maxHints: number): EngineProgress {
  const prev = p.blocks[blockId] ?? emptyBlockState();
  if (prev.hintsUsed >= maxHints) return p;
  return { ...p, blocks: { ...p.blocks, [blockId]: { ...prev, hintsUsed: prev.hintsUsed + 1 } } };
}

export function withCompleted(lesson: ProgressLesson, p: EngineProgress, now: string): EngineProgress {
  if (p.completedAt || !allGatesSatisfied(lesson, p)) return p;
  return { ...p, completedAt: now };
}

// ---------------------------------------------------------------------------
// Resumen (mapa de misiones, academia, coach)
// ---------------------------------------------------------------------------

export type LessonStatus = "nueva" | "en-curso" | "completada";

export interface LessonSummary {
  lessonId: string;
  status: LessonStatus;
  step: number;
  totalSteps: number;
  graded: number;
  gradedCorrect: number;
}

export function summarize(lesson: ProgressLesson, p: EngineProgress): LessonSummary {
  const gradedIds = lesson.steps
    .flatMap((s) => s.blocks)
    .filter((b) => gateFor(b) === "correct")
    .map((b) => b.id);
  return {
    lessonId: lesson.id,
    status: p.completedAt ? "completada" : p.startedAt ? "en-curso" : "nueva",
    step: p.step,
    totalSteps: lesson.steps.length,
    graded: gradedIds.length,
    gradedCorrect: gradedIds.filter((id) => p.blocks[id]?.correct).length,
  };
}

// ---------------------------------------------------------------------------
// Almacenamiento
// ---------------------------------------------------------------------------

export interface LessonSnapshot {
  progress: EngineProgress;
  recovered: boolean;
  storage: StorageKind;
}

const cache = new Map<string, { raw: string | null; recovered: boolean; snap: LessonSnapshot }>();
const serverCache = new Map<string, LessonSnapshot>();
const stickyRecovered = new Set<string>();

export function readLessonSnapshot(lesson: ProgressLesson): LessonSnapshot {
  const key = lessonKey(lesson.id);
  const raw = readKey(key);
  const sticky = stickyRecovered.has(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw && hit.recovered === sticky && hit.snap.storage === storageKind()) return hit.snap;
  const parsed = parseLessonProgress(raw, lesson);
  const snap: LessonSnapshot = {
    progress: parsed.progress,
    recovered: sticky || parsed.status === "invalid",
    storage: storageKind(),
  };
  cache.set(key, { raw, recovered: sticky, snap });
  return snap;
}

function serverSnapshot(lesson: ProgressLesson): LessonSnapshot {
  let s = serverCache.get(lesson.id);
  if (!s) {
    s = { progress: initialProgress(lesson), recovered: false, storage: "local" };
    serverCache.set(lesson.id, s);
  }
  return s;
}

export function updateLesson(lesson: ProgressLesson, fn: (p: EngineProgress) => EngineProgress): EngineProgress {
  const key = lessonKey(lesson.id);
  const current = readLessonSnapshot(lesson);
  const next = fn(current.progress);
  if (next === current.progress) return next;
  if (current.recovered) stickyRecovered.add(key);
  const saved = { ...next, updatedAt: new Date().toISOString() };
  writeKey(key, JSON.stringify(saved));
  emitStorageChange();
  return saved;
}

/**
 * Guarda progreso traído del servidor conservando su `updatedAt` (no es un cambio nuevo
 * del alumno). Debe venir validado con parseLessonProgress.
 */
export function importLessonProgress(lesson: ProgressLesson, progress: EngineProgress): void {
  writeKey(lessonKey(lesson.id), JSON.stringify(progress));
  emitStorageChange();
}

export function resetLesson(lesson: ProgressLesson): void {
  const key = lessonKey(lesson.id);
  removeKey(key);
  stickyRecovered.delete(key);
  emitStorageChange();
}

export function dismissLessonRecovery(lesson: ProgressLesson): void {
  const key = lessonKey(lesson.id);
  stickyRecovered.delete(key);
  if (parseLessonProgress(readKey(key), lesson).status === "invalid") removeKey(key);
  emitStorageChange();
}

/** Ids de lecciones con progreso guardado (para exportación o depuración). */
export function storedLessonIds(): string[] {
  return listKeys(LESSON_KEY_PREFIX).map((k) => k.slice(LESSON_KEY_PREFIX.length));
}

export function resetLessonStoreForTests(): void {
  cache.clear();
  serverCache.clear();
  stickyRecovered.clear();
}

const noop = () => () => {};

export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export function useLessonSnapshot(lesson: ProgressLesson): LessonSnapshot {
  const get = useCallback(() => readLessonSnapshot(lesson), [lesson]);
  const getServer = useCallback(() => serverSnapshot(lesson), [lesson]);
  return useSyncExternalStore(subscribeStorage, get, getServer);
}

// useSyncExternalStore exige que el snapshot conserve su identidad mientras no cambie:
// se reutiliza el arreglo si cada progreso individual (ya cacheado) es el mismo objeto.
const manyCache = new WeakMap<readonly ProgressLesson[], EngineProgress[]>();
const manyServerCache = new WeakMap<readonly ProgressLesson[], EngineProgress[]>();

function stable(
  store: WeakMap<readonly ProgressLesson[], EngineProgress[]>,
  lessons: readonly ProgressLesson[],
  parts: EngineProgress[],
): EngineProgress[] {
  const hit = store.get(lessons);
  if (hit && hit.length === parts.length && hit.every((p, i) => p === parts[i])) return hit;
  store.set(lessons, parts);
  return parts;
}

export function readManyProgress(lessons: readonly ProgressLesson[]): EngineProgress[] {
  return stable(manyCache, lessons, lessons.map((l) => readLessonSnapshot(l).progress));
}

/**
 * Resúmenes de varias lecciones con una sola suscripción (mapa de misiones).
 * `lessons` debe ser un arreglo con identidad estable (constante de módulo).
 */
export function useManyProgress(lessons: readonly ProgressLesson[]): EngineProgress[] {
  const get = useCallback(() => readManyProgress(lessons), [lessons]);
  const getServer = useCallback(
    () => stable(manyServerCache, lessons, lessons.map((l) => serverSnapshot(l).progress)),
    [lessons],
  );
  return useSyncExternalStore(subscribeStorage, get, getServer);
}

export function useLessonSummaries(lessons: readonly ProgressLesson[]): Record<string, LessonSummary> {
  const list = useManyProgress(lessons);
  const out: Record<string, LessonSummary> = {};
  lessons.forEach((l, i) => {
    out[l.id] = summarize(l, list[i] ?? initialProgress(l));
  });
  return out;
}
