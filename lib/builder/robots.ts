/**
 * «Mis robots»: diseños guardados en este navegador (localStorage), sin cuenta.
 * Lógica pura con almacenamiento inyectable para probarla; los datos dañados se descartan
 * sin romper la página y se avisa con `damaged`.
 */
import { learnerStorage } from "@/lib/storage";
import { DEFAULT_DESIGN, readDesign, type RobotDesign, type StageId } from "./design";

export const ROBOTS_KEY = "robotics-academy:robots:v1";
export const MAX_ROBOTS = 12;
export const MAX_NAME = 60;
const STAGES: readonly StageId[] = ["energia", "motores", "linea", "color", "ultrasonico", "pista"];

export interface SavedRobot {
  id: string;
  name: string;
  updatedAt: string;
  design: RobotDesign;
  /** Etapas que el alumno marcó como probadas en el robot físico. */
  testsDone: StageId[];
}

export interface RobotsState {
  robots: SavedRobot[];
  activeId: string;
  /** Había datos guardados que no se pudieron leer. */
  damaged: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function initialRobot(now = new Date(0)): SavedRobot {
  return { id: "inicial", name: "Mi primer robot", updatedAt: now.toISOString(), design: DEFAULT_DESIGN, testsDone: [] };
}

export const INITIAL_STATE: RobotsState = { robots: [initialRobot()], activeId: "inicial", damaged: false };

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
}

function readRobot(x: unknown): SavedRobot | null {
  if (typeof x !== "object" || x === null) return null;
  const r = x as Record<string, unknown>;
  const design = readDesign(r.design);
  if (typeof r.id !== "string" || typeof r.name !== "string" || typeof r.updatedAt !== "string" || !design) return null;
  const done = Array.isArray(r.testsDone) ? r.testsDone.filter((s): s is StageId => STAGES.includes(s as StageId)) : [];
  return { id: r.id, name: cleanName(r.name) || "Robot sin nombre", updatedAt: r.updatedAt, design, testsDone: [...new Set(done)] };
}

export function parseState(raw: string | null): RobotsState {
  if (!raw) return INITIAL_STATE;
  try {
    const parsed: unknown = JSON.parse(raw);
    const obj = typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
    const list = Array.isArray(obj.robots) ? obj.robots : [];
    const robots = list.map(readRobot).filter((r): r is SavedRobot => r !== null).slice(0, MAX_ROBOTS);
    const damaged = robots.length !== list.length || !Array.isArray(obj.robots);
    if (robots.length === 0) return { ...INITIAL_STATE, damaged };
    const activeId = robots.some((r) => r.id === obj.activeId) ? (obj.activeId as string) : robots[0]!.id;
    return { robots, activeId, damaged };
  } catch {
    return { ...INITIAL_STATE, damaged: true };
  }
}

export function newRobotId(now = Date.now()): string {
  return `r-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/* Transformaciones puras del estado. */

export function activeRobot(state: RobotsState): SavedRobot {
  return state.robots.find((r) => r.id === state.activeId) ?? state.robots[0]!;
}

export function updateActive(state: RobotsState, change: Partial<Pick<SavedRobot, "name" | "design" | "testsDone">>, now = new Date()): RobotsState {
  return {
    ...state,
    damaged: false,
    robots: state.robots.map((r) => (r.id === state.activeId ? { ...r, ...change, updatedAt: now.toISOString() } : r)),
  };
}

export function addRobot(state: RobotsState, name: string, id = newRobotId(), now = new Date()): RobotsState {
  if (state.robots.length >= MAX_ROBOTS) return state;
  const robot: SavedRobot = { id, name: cleanName(name) || "Robot sin nombre", updatedAt: now.toISOString(), design: DEFAULT_DESIGN, testsDone: [] };
  return { robots: [...state.robots, robot], activeId: id, damaged: false };
}

export function removeActive(state: RobotsState): RobotsState {
  const rest = state.robots.filter((r) => r.id !== state.activeId);
  if (rest.length === 0) return { ...INITIAL_STATE, robots: [initialRobot(new Date())] };
  return { robots: rest, activeId: rest[0]!.id, damaged: false };
}

export function selectRobot(state: RobotsState, id: string): RobotsState {
  return state.robots.some((r) => r.id === id) ? { ...state, activeId: id } : state;
}

/** Nombre libre: «Robot 2», «Robot 3»… */
export function nextName(state: RobotsState): string {
  for (let n = state.robots.length + 1; ; n++) {
    const name = `Robot ${n}`;
    if (!state.robots.some((r) => r.name === name)) return name;
  }
}

/* Almacén para useSyncExternalStore. */

export interface RobotStore {
  snapshot(): RobotsState;
  set(next: RobotsState): void;
  subscribe(listener: () => void): () => void;
  /** false si no se pudo guardar (almacenamiento bloqueado o lleno). */
  persisted(): boolean;
}

export function createRobotStore(storage: () => StorageLike | null = () => (typeof window === "undefined" ? null : learnerStorage)): RobotStore {
  let cache: RobotsState | null = null;
  let saved = true;
  const listeners = new Set<() => void>();
  const read = () => {
    try {
      return parseState(storage()?.getItem(ROBOTS_KEY) ?? null);
    } catch {
      return INITIAL_STATE;
    }
  };
  return {
    snapshot() {
      cache ??= read();
      return cache;
    },
    set(next) {
      const { damaged: _ignored, ...data } = next;
      void _ignored;
      try {
        storage()?.setItem(ROBOTS_KEY, JSON.stringify(data));
        saved = true;
      } catch {
        saved = false;
      }
      cache = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key.startsWith(ROBOTS_KEY)) {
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
    persisted: () => saved,
  };
}
