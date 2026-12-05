/**
 * Historial de intentos de las arenas, guardado en este navegador (localStorage).
 * Lógica pura + un adaptador de almacenamiento inyectable para poder probarlo.
 * Cada arena tiene su propia clave y un máximo de intentos para no crecer sin límite.
 */
import { learnerStorage } from "@/lib/storage";

export const MAX_ATTEMPTS = 30;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface AttemptStore<T> {
  load(): T[];
  add(attempt: T): T[];
  clear(): void;
  /** Para useSyncExternalStore: instantánea estable mientras no cambie el historial. */
  snapshot(): T[];
  subscribe(listener: () => void): () => void;
}

export function createAttemptStore<T extends { id: string }>(
  key: string,
  isValid: (x: unknown) => x is T,
  storage: () => StorageLike | null = () => (typeof window === "undefined" ? null : learnerStorage),
): AttemptStore<T> {
  function load(): T[] {
    const s = storage();
    if (!s) return [];
    try {
      const raw = s.getItem(key);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      // Datos corruptos o de otra versión: se descartan los inválidos, no se rompe la página.
      return Array.isArray(parsed) ? parsed.filter(isValid).slice(0, MAX_ATTEMPTS) : [];
    } catch {
      return [];
    }
  }
  let cache: T[] | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    load,
    add(attempt) {
      const next = [attempt, ...load().filter((a) => a.id !== attempt.id)].slice(0, MAX_ATTEMPTS);
      try {
        storage()?.setItem(key, JSON.stringify(next));
      } catch {
        // Cuota llena o almacenamiento bloqueado: el intento sigue visible en esta sesión.
      }
      cache = next;
      emit();
      return next;
    },
    clear() {
      try {
        storage()?.removeItem(key);
      } catch {
        /* sin almacenamiento */
      }
      cache = [];
      emit();
    },
    snapshot() {
      cache ??= load();
      return cache;
    },
    subscribe(listener) {
      listeners.add(listener);
      // Otra pestaña modificó el historial.
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key.startsWith(key)) {
          cache = null;
          listener();
        }
      };
      if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
      };
    },
  };
}

export function newAttemptId(now = Date.now()): string {
  return `${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;
const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export interface LineAttempt {
  id: string;
  at: string;
  track: string;
  controller: { kind: "binario" | "P" | "PD" | "PID"; kp: number; ki: number; kd: number; bangSpeed: number };
  baseSpeed: number;
  noise: number;
  outcome: "completado" | "fuera-de-pista" | "linea-perdida" | "tiempo-agotado";
  metrics: { time: number; meanAbsDeviationCm: number; maxAbsDeviationCm: number; lostTime: number; slipTime: number; progress: number };
}

export function isLineAttempt(x: unknown): x is LineAttempt {
  if (!isObj(x) || typeof x.id !== "string" || typeof x.at !== "string" || typeof x.track !== "string") return false;
  const c = x.controller;
  const m = x.metrics;
  return (
    isObj(c) &&
    ["binario", "P", "PD", "PID"].includes(c.kind as string) &&
    [c.kp, c.ki, c.kd, c.bangSpeed].every(isNum) &&
    isNum(x.baseSpeed) &&
    isNum(x.noise) &&
    ["completado", "fuera-de-pista", "linea-perdida", "tiempo-agotado"].includes(x.outcome as string) &&
    isObj(m) &&
    [m.time, m.meanAbsDeviationCm, m.maxAbsDeviationCm, m.lostTime, m.slipTime, m.progress].every(isNum)
  );
}

export interface MazeAttempt {
  id: string;
  at: string;
  maze: string;
  algorithm: "mano-izquierda" | "mano-derecha" | "dfs" | "dfs-luego-bfs";
  sensorError: number;
  samples: number;
  outcome: "meta" | "sin-salida" | "limite-de-pasos" | "choque";
  metrics: { steps: number; uniqueCells: number; moves: number; optimal: number | null; finalRunMoves: number | null };
}

const isNumOrNull = (x: unknown) => x === null || isNum(x);

export function isMazeAttempt(x: unknown): x is MazeAttempt {
  if (!isObj(x) || typeof x.id !== "string" || typeof x.at !== "string" || typeof x.maze !== "string") return false;
  const m = x.metrics;
  return (
    ["mano-izquierda", "mano-derecha", "dfs", "dfs-luego-bfs"].includes(x.algorithm as string) &&
    isNum(x.sensorError) &&
    isNum(x.samples) &&
    ["meta", "sin-salida", "limite-de-pasos", "choque"].includes(x.outcome as string) &&
    isObj(m) &&
    [m.steps, m.uniqueCells, m.moves].every(isNum) &&
    isNumOrNull(m.optimal) &&
    isNumOrNull(m.finalRunMoves)
  );
}
