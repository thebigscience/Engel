/**
 * Registro local de eventos educativos (bandeja de salida para fase 2).
 *
 * Cada evento lleva identificadores, timestamp, versión de contenido y metadatos mínimos.
 * Nunca texto libre del alumno ni datos personales: para respuestas abiertas solo se
 * registra la longitud. Se guardan como máximo MAX_EVENTS; los más antiguos se descartan.
 * Los cambios de parámetro se limitan por bloque (PARAMETER_THROTTLE_MS) y los duplicados se
 * descartan (isDuplicate): un evento único por clave o uno idéntico dentro de DUPLICATE_WINDOW_MS.
 * En fase 2 un sincronizador enviará la bandeja al servidor (event_log, DATABASE.md) con
 * claves idempotentes (`id`) y la vaciará al confirmar.
 */
import { readKey, writeKey } from "@/lib/storage";

export const EVENT_TYPES = [
  "lesson_started",
  "lesson_completed",
  "step_completed",
  "exercise_attempted",
  "exercise_answered",
  "hint_requested",
  "simulator_started",
  "simulator_parameter_changed",
  "simulator_experiment_completed",
  "competency_updated",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export type EventData = Record<string, string | number | boolean | null>;

export interface LearningEvent {
  id: string;
  type: EventType;
  at: string;
  lessonId: string;
  contentVersion: string;
  blockId?: string;
  /** Concepto de la matriz curricular («2.6-020»), explícito: no se deduce del id del bloque. */
  conceptId?: string;
  /** Intento al que pertenece (uno por bloque y por respuesta enviada). */
  attemptId?: string;
  /** Experimento diseñado al que pertenece el evento, si lo hay. */
  experimentId?: string;
  data?: EventData;
}

export interface EventContext {
  lessonId: string;
  contentVersion: string;
  blockId?: string;
  conceptId?: string;
  attemptId?: string;
  experimentId?: string;
}

/** Formato de los identificadores de la matriz curricular. */
export const CONCEPT_ID = /^[1-4]\.[1-7]-\d{3}$/;

export const EVENTS_KEY = "robotics-academy:events:v1";
export const MAX_EVENTS = 500;
/** Intervalo mínimo entre eventos de cambio de parámetro del mismo bloque. */
export const PARAMETER_THROTTLE_MS = 2000;

/** Ventana en la que un evento idéntico (mismo tipo, bloque, intento y datos) se considera repetido. */
export const DUPLICATE_WINDOW_MS = 1000;

/**
 * Eventos que ocurren una sola vez por clave: si ya están en la bandeja, no se vuelven a
 * registrar (un efecto que se ejecuta dos veces, una pestaña recargada, un doble clic).
 */
const ONCE: Partial<Record<EventType, (c: EventContext) => string>> = {
  lesson_started: (c) => c.lessonId,
  lesson_completed: (c) => c.lessonId,
  exercise_answered: (c) => `${c.lessonId}|${c.blockId ?? ""}`,
  simulator_experiment_completed: (c) => `${c.lessonId}|${c.blockId ?? ""}|${c.experimentId ?? ""}`,
};

const lastParameterEvent = new Map<string, number>();

function sameKey(type: EventType, a: Pick<LearningEvent, "lessonId" | "blockId" | "experimentId">, c: EventContext): boolean {
  const key = ONCE[type];
  return key ? key({ ...a, contentVersion: "" }) === key(c) : false;
}

type Signed = Pick<LearningEvent, "type" | "lessonId" | "blockId" | "attemptId" | "experimentId" | "data">;

function signature(e: Signed): string {
  return JSON.stringify([e.type, e.lessonId, e.blockId ?? "", e.attemptId ?? "", e.experimentId ?? "", e.data ?? null]);
}

/** true si el evento repite uno que ya está en la bandeja (por clave única o dentro de la ventana). */
export function isDuplicate(events: readonly LearningEvent[], type: EventType, context: EventContext, data: EventData | undefined, at: number): boolean {
  if (ONCE[type] && events.some((e) => e.type === type && sameKey(type, e, context))) return true;
  const sig = signature({
    type,
    lessonId: context.lessonId,
    ...(context.blockId ? { blockId: context.blockId } : {}),
    ...(context.attemptId ? { attemptId: context.attemptId.slice(0, 64) } : {}),
    ...(context.experimentId ? { experimentId: context.experimentId.slice(0, 64) } : {}),
    ...(data ? { data } : {}),
  });
  return events.some((e) => at - Date.parse(e.at) < DUPLICATE_WINDOW_MS && signature(e) === sig);
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function readEvents(): LearningEvent[] {
  const raw = readKey(EVENTS_KEY);
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (e): e is LearningEvent =>
        typeof e === "object" &&
        e !== null &&
        typeof (e as LearningEvent).id === "string" &&
        (EVENT_TYPES as readonly string[]).includes((e as LearningEvent).type) &&
        typeof (e as LearningEvent).lessonId === "string",
    );
  } catch {
    return [];
  }
}

function sanitize(data: EventData | undefined): EventData | undefined {
  if (!data) return undefined;
  const out: EventData = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === "string") out[k] = v.slice(0, 64);
    else if (typeof v === "number") out[k] = Number.isFinite(v) ? v : null;
    else out[k] = v;
  }
  return out;
}

export function logEvent(
  type: EventType,
  context: EventContext,
  data?: EventData,
  now: () => number = Date.now,
): LearningEvent | null {
  if (type === "simulator_parameter_changed") {
    const key = `${context.lessonId}:${context.blockId ?? ""}`;
    const last = lastParameterEvent.get(key) ?? -Infinity;
    if (now() - last < PARAMETER_THROTTLE_MS) return null;
    lastParameterEvent.set(key, now());
  }
  const clean = sanitize(data);
  const events = readEvents();
  if (isDuplicate(events, type, context, clean, now())) return null;
  const event: LearningEvent = {
    id: newId(),
    type,
    at: new Date(now()).toISOString(),
    lessonId: context.lessonId,
    contentVersion: context.contentVersion,
    ...(context.blockId ? { blockId: context.blockId } : {}),
    ...(context.conceptId && CONCEPT_ID.test(context.conceptId) ? { conceptId: context.conceptId } : {}),
    ...(context.attemptId ? { attemptId: context.attemptId.slice(0, 64) } : {}),
    ...(context.experimentId ? { experimentId: context.experimentId.slice(0, 64) } : {}),
    ...(clean ? { data: clean } : {}),
  };
  events.push(event);
  writeKey(EVENTS_KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
  return event;
}

/** Quita de la bandeja los eventos ya confirmados por el servidor. */
export function removeEvents(ids: readonly string[]): void {
  if (ids.length === 0) return;
  const drop = new Set(ids);
  writeKey(EVENTS_KEY, JSON.stringify(readEvents().filter((e) => !drop.has(e.id))));
}

/** Solo para pruebas. */
export function resetEventThrottleForTests(): void {
  lastParameterEvent.clear();
}
