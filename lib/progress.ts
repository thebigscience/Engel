/**
 * Progreso local demo de la lección "LED y resistencia" (Fase 1).
 *
 * - Persistencia: localStorage del navegador, una entrada por ruta
 *   (`robotics-academy:progress:v1:<ruta>`). Si localStorage no está disponible o
 *   falla al escribir, se usa memoria de la pestaña (se pierde al recargar) y se informa.
 * - Datos dañados o incoherentes se descartan completos: se parte del estado inicial y se
 *   expone `recovered: true` para avisar al alumno. No se intentan "reparar" a medias.
 * - Dominio: `completed` solo se vuelve verdadero al superar el reto
 *   (`recordChallengeAttempt` con `passed: true`). Leer, avanzar pasos o usar el
 *   simulador nunca marca la lección como completada.
 * - Sustitución futura (Fase 2): este adaptador se reemplaza por un repositorio remoto
 *   autenticado manteniendo el contrato de `useProgress`.
 */
import { LEARNERS_KEY, ownerOf, parseRegistry, scopeKey } from "@/lib/learner-scope";
import { useCallback, useSyncExternalStore } from "react";

export const PROGRESS_SCHEMA_VERSION = 1;
export const LESSON_ID = "led-resistencia";
export const LESSON_STEPS = [
  "objetivo",
  "prediccion",
  "simulador",
  "ejemplo",
  "reto",
  "resumen",
] as const;
export type LessonStepId = (typeof LESSON_STEPS)[number];
export const LAST_STEP = LESSON_STEPS.length - 1;
export const MAX_HINTS = 3;
export const STORAGE_PREFIX = "robotics-academy:progress:v1:";

const MAX_ATTEMPTS = 10_000;
const MAX_PREDICTION_LENGTH = 64;

export function stepIndex(id: LessonStepId): number {
  return LESSON_STEPS.indexOf(id);
}

export interface ChallengeProgress {
  /** Intentos válidos enviados. */
  attempts: number;
  /** Pistas reveladas (0–MAX_HINTS). Pedir ayuda no penaliza. */
  hintsUsed: number;
  passed: boolean;
  /** Última respuesta enviada, en Ω. */
  lastAnswer: number | null;
}

export interface LessonProgress {
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION;
  lessonId: typeof LESSON_ID;
  ruta: string;
  /** Paso actual (índice en LESSON_STEPS). */
  step: number;
  /** Paso más avanzado alcanzado. */
  maxStep: number;
  /** Evidencia de dominio: igual a challenge.passed. */
  completed: boolean;
  /** Id de la opción de predicción registrada. */
  prediction: string | null;
  challenge: ChallengeProgress;
  updatedAt: string | null;
}

export function normalizeRuta(ruta: string): string {
  const clean = String(ruta)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 32);
  return clean.length > 0 ? clean : "desconocida";
}

export function progressKey(ruta: string): string {
  return STORAGE_PREFIX + normalizeRuta(ruta);
}

export function createInitialProgress(ruta: string): LessonProgress {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    lessonId: LESSON_ID,
    ruta: normalizeRuta(ruta),
    step: 0,
    maxStep: 0,
    completed: false,
    prediction: null,
    challenge: { attempts: 0, hintsUsed: 0, passed: false, lastAnswer: null },
    updatedAt: null,
  };
}

// ---------------------------------------------------------------------------
// Validación de datos persistidos
// ---------------------------------------------------------------------------

export type ParseResult =
  | { status: "empty"; progress: LessonProgress }
  | { status: "valid"; progress: LessonProgress }
  | { status: "invalid"; progress: LessonProgress; reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function validateProgress(data: unknown, ruta: string): string | null {
  if (!isRecord(data)) return "no es un objeto";
  if (data.schemaVersion !== PROGRESS_SCHEMA_VERSION) return "versión de esquema desconocida";
  if (data.lessonId !== LESSON_ID) return "lección distinta";
  if (data.ruta !== normalizeRuta(ruta)) return "ruta distinta";

  const { step, maxStep, completed, prediction, updatedAt, challenge } = data;
  if (!isIntInRange(step, 0, LAST_STEP)) return "paso fuera de rango";
  if (!isIntInRange(maxStep, 0, LAST_STEP)) return "paso máximo fuera de rango";
  if (step > maxStep) return "paso actual mayor que el máximo";
  if (typeof completed !== "boolean") return "completed inválido";
  if (
    prediction !== null &&
    (typeof prediction !== "string" || prediction.length === 0 || prediction.length > MAX_PREDICTION_LENGTH)
  ) {
    return "predicción inválida";
  }
  if (updatedAt !== null && (typeof updatedAt !== "string" || Number.isNaN(Date.parse(updatedAt)))) {
    return "fecha inválida";
  }

  if (!isRecord(challenge)) return "reto inválido";
  const { attempts, hintsUsed, passed, lastAnswer } = challenge;
  if (!isIntInRange(attempts, 0, MAX_ATTEMPTS)) return "intentos inválidos";
  if (!isIntInRange(hintsUsed, 0, MAX_HINTS)) return "pistas inválidas";
  if (typeof passed !== "boolean") return "resultado de reto inválido";
  if (lastAnswer !== null && (typeof lastAnswer !== "number" || !Number.isFinite(lastAnswer))) {
    return "última respuesta inválida";
  }

  // Coherencia: el dominio solo proviene del reto.
  if (completed !== passed) return "completado sin reto superado";
  if (passed && (attempts < 1 || lastAnswer === null)) return "reto superado sin intento";
  if (maxStep > stepIndex("prediccion") && prediction === null) return "avance sin predicción";
  if (maxStep > stepIndex("reto") && !completed) return "resumen sin reto superado";
  return null;
}

export function parseProgress(raw: string | null, ruta: string): ParseResult {
  const initial = createInitialProgress(ruta);
  if (raw === null || raw === "") return { status: "empty", progress: initial };

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: "invalid", progress: initial, reason: "JSON inválido" };
  }

  const reason = validateProgress(data, ruta);
  if (reason !== null) return { status: "invalid", progress: initial, reason };

  const d = data as LessonProgress;
  // Copia explícita: descarta campos desconocidos.
  return {
    status: "valid",
    progress: {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      lessonId: LESSON_ID,
      ruta: d.ruta,
      step: d.step,
      maxStep: d.maxStep,
      completed: d.completed,
      prediction: d.prediction,
      challenge: {
        attempts: d.challenge.attempts,
        hintsUsed: d.challenge.hintsUsed,
        passed: d.challenge.passed,
        lastAnswer: d.challenge.lastAnswer,
      },
      updatedAt: d.updatedAt,
    },
  };
}

// ---------------------------------------------------------------------------
// Transiciones puras
// ---------------------------------------------------------------------------

/** Se puede volver a cualquier paso visitado y avanzar uno si se cumple el requisito del paso que se deja. */
export function canEnterStep(progress: LessonProgress, target: number): boolean {
  if (!Number.isInteger(target) || target < 0 || target > LAST_STEP) return false;
  if (target <= progress.maxStep) return true;
  if (target !== progress.maxStep + 1) return false;
  const leaving = LESSON_STEPS[progress.maxStep];
  if (leaving === "prediccion") return progress.prediction !== null;
  if (leaving === "reto") return progress.completed;
  return true;
}

export function withStep(progress: LessonProgress, target: number): LessonProgress {
  if (!canEnterStep(progress, target) || target === progress.step) return progress;
  return { ...progress, step: target, maxStep: Math.max(progress.maxStep, target) };
}

export function withPrediction(progress: LessonProgress, choiceId: string): LessonProgress {
  const id = String(choiceId);
  if (id.length === 0 || id.length > MAX_PREDICTION_LENGTH || id === progress.prediction) return progress;
  return { ...progress, prediction: id };
}

export function withChallengeAttempt(
  progress: LessonProgress,
  attempt: { answer: number; passed: boolean },
): LessonProgress {
  if (!Number.isFinite(attempt.answer)) return progress;
  const passed = progress.challenge.passed || attempt.passed;
  return {
    ...progress,
    completed: passed,
    challenge: {
      ...progress.challenge,
      attempts: Math.min(MAX_ATTEMPTS, progress.challenge.attempts + 1),
      passed,
      lastAnswer: attempt.answer,
    },
  };
}

export function withHintRevealed(progress: LessonProgress): LessonProgress {
  if (progress.challenge.hintsUsed >= MAX_HINTS) return progress;
  return {
    ...progress,
    challenge: { ...progress.challenge, hintsUsed: progress.challenge.hintsUsed + 1 },
  };
}

// ---------------------------------------------------------------------------
// Almacenamiento (localStorage con respaldo en memoria)
// ---------------------------------------------------------------------------

export type StorageKind = "local" | "memory";

interface Backend {
  kind: StorageKind;
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

const memoryData = new Map<string, string>();
const memoryBackend: Backend = {
  kind: "memory",
  get: (key) => memoryData.get(key) ?? null,
  set: (key, value) => {
    memoryData.set(key, value);
  },
  remove: (key) => {
    memoryData.delete(key);
  },
};

let backend: Backend | null = null;

function getBackend(): Backend {
  if (backend) return backend;
  try {
    const storage = window.localStorage;
    const probe = "robotics-academy:probe";
    storage.setItem(probe, probe);
    storage.removeItem(probe);
    // Cada alumno de este navegador tiene su propia copia (lib/learner-scope, SCA-14).
    const scoped = (key: string) => scopeKey(key, ownerOf(parseRegistry(storage.getItem(LEARNERS_KEY))));
    backend = {
      kind: "local",
      get: (key) => storage.getItem(scoped(key)),
      set: (key, value) => storage.setItem(scoped(key), value),
      remove: (key) => storage.removeItem(scoped(key)),
    };
  } catch {
    backend = memoryBackend;
  }
  return backend;
}

function safeGet(key: string): string | null {
  try {
    return getBackend().get(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    getBackend().set(key, value);
  } catch {
    // Cuota llena o almacenamiento bloqueado: continuar en memoria y avisar.
    backend = memoryBackend;
    memoryBackend.set(key, value);
  }
}

function safeRemove(key: string): void {
  try {
    getBackend().remove(key);
  } catch {
    memoryBackend.remove(key);
  }
}

export interface ProgressSnapshot {
  progress: LessonProgress;
  /** Se encontraron datos locales inválidos y se reinició el progreso. */
  recovered: boolean;
  storage: StorageKind;
}

const listeners = new Set<() => void>();
const recoveredKeys = new Set<string>();
const snapshotCache = new Map<
  string,
  { raw: string | null; recovered: boolean; storage: StorageKind; snapshot: ProgressSnapshot }
>();
const serverSnapshotCache = new Map<string, ProgressSnapshot>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(STORAGE_PREFIX)) listener();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

export function readProgressSnapshot(ruta: string): ProgressSnapshot {
  const key = progressKey(ruta);
  const raw = safeGet(key);
  const storage = getBackend().kind;
  const stickyRecovered = recoveredKeys.has(key);
  const cached = snapshotCache.get(key);
  if (cached && cached.raw === raw && cached.recovered === stickyRecovered && cached.storage === storage) {
    return cached.snapshot;
  }
  const parsed = parseProgress(raw, ruta);
  const snapshot: ProgressSnapshot = {
    progress: parsed.progress,
    recovered: stickyRecovered || parsed.status === "invalid",
    storage,
  };
  snapshotCache.set(key, { raw, recovered: stickyRecovered, storage, snapshot });
  return snapshot;
}

function readServerSnapshot(ruta: string): ProgressSnapshot {
  const key = progressKey(ruta);
  let snapshot = serverSnapshotCache.get(key);
  if (!snapshot) {
    snapshot = { progress: createInitialProgress(ruta), recovered: false, storage: "local" };
    serverSnapshotCache.set(key, snapshot);
  }
  return snapshot;
}

export function updateProgress(ruta: string, updater: (current: LessonProgress) => LessonProgress): void {
  const key = progressKey(ruta);
  const current = readProgressSnapshot(ruta);
  const next = updater(current.progress);
  if (next === current.progress) return;
  // Mantener el aviso de recuperación durante la sesión aunque se sobrescriban los datos dañados.
  if (current.recovered) recoveredKeys.add(key);
  safeSet(key, JSON.stringify({ ...next, updatedAt: new Date().toISOString() }));
  emit();
}

export function resetProgress(ruta: string): void {
  const key = progressKey(ruta);
  safeRemove(key);
  recoveredKeys.delete(key);
  emit();
}

export function dismissRecoveryNotice(ruta: string): void {
  const key = progressKey(ruta);
  recoveredKeys.delete(key);
  if (parseProgress(safeGet(key), ruta).status === "invalid") safeRemove(key);
  emit();
}

/** Solo para pruebas: reinicia el estado del módulo. */
export function resetProgressStoreForTests(): void {
  backend = null;
  memoryData.clear();
  recoveredKeys.clear();
  snapshotCache.clear();
  serverSnapshotCache.clear();
}

// ---------------------------------------------------------------------------
// Hook público
// ---------------------------------------------------------------------------

export interface UseProgressResult {
  completed: boolean;
  step: number;
  stepId: LessonStepId;
  maxStep: number;
  prediction: string | null;
  challenge: ChallengeProgress;
  progress: LessonProgress;
  /** false durante SSR e hidratación: aún no se ha leído el almacenamiento local. */
  hydrated: boolean;
  storage: StorageKind;
  recovered: boolean;
  canEnterStep: (target: number) => boolean;
  goToStep: (target: number) => void;
  recordPrediction: (choiceId: string) => void;
  recordChallengeAttempt: (attempt: { answer: number; passed: boolean }) => void;
  revealHint: () => void;
  reset: () => void;
  dismissRecovery: () => void;
}

const noopSubscribe = () => () => {};

export function useProgress(ruta: string): UseProgressResult {
  const getSnapshot = useCallback(() => readProgressSnapshot(ruta), [ruta]);
  const getServerSnapshot = useCallback(() => readServerSnapshot(ruta), [ruta]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const { progress } = snapshot;

  const canEnter = useCallback((target: number) => canEnterStep(progress, target), [progress]);
  const goToStep = useCallback((target: number) => updateProgress(ruta, (p) => withStep(p, target)), [ruta]);
  const recordPrediction = useCallback(
    (choiceId: string) => updateProgress(ruta, (p) => withPrediction(p, choiceId)),
    [ruta],
  );
  const recordChallengeAttempt = useCallback(
    (attempt: { answer: number; passed: boolean }) => updateProgress(ruta, (p) => withChallengeAttempt(p, attempt)),
    [ruta],
  );
  const revealHint = useCallback(() => updateProgress(ruta, withHintRevealed), [ruta]);
  const reset = useCallback(() => resetProgress(ruta), [ruta]);
  const dismissRecovery = useCallback(() => dismissRecoveryNotice(ruta), [ruta]);

  return {
    completed: progress.completed,
    step: progress.step,
    stepId: LESSON_STEPS[progress.step] ?? "objetivo",
    maxStep: progress.maxStep,
    prediction: progress.prediction,
    challenge: progress.challenge,
    progress,
    hydrated,
    storage: snapshot.storage,
    recovered: snapshot.recovered,
    canEnterStep: canEnter,
    goToStep,
    recordPrediction,
    recordChallengeAttempt,
    revealHint,
    reset,
    dismissRecovery,
  };
}
