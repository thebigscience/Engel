/**
 * Almacenamiento local con respaldo en memoria (fase 1.1, sin cuentas).
 * Si localStorage no existe, está bloqueado o se llena, se usa memoria de la pestaña
 * y `storageKind()` lo informa para que la interfaz avise al alumno.
 * Fase 2: los repositorios remotos autenticados sustituyen este adaptador.
 */

import { LEARNERS_KEY, logicalKey, ownerOf, parseRegistry, scopeKey } from "@/lib/learner-scope";

export type StorageKind = "local" | "memory";

interface Backend {
  kind: StorageKind;
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
}

const memory = new Map<string, string>();
const memoryBackend: Backend = {
  kind: "memory",
  get: (k) => memory.get(k) ?? null,
  set: (k, v) => void memory.set(k, v),
  remove: (k) => void memory.delete(k),
  keys: () => [...memory.keys()],
};

let backend: Backend | null = null;

function resolve(): Backend {
  if (backend) return backend;
  try {
    const s = window.localStorage;
    const probe = "robotics-academy:probe";
    s.setItem(probe, probe);
    s.removeItem(probe);
    backend = {
      kind: "local",
      get: (k) => s.getItem(k),
      set: (k, v) => s.setItem(k, v),
      remove: (k) => s.removeItem(k),
      keys: () => Array.from({ length: s.length }, (_, i) => s.key(i)).filter((k): k is string => k !== null),
    };
  } catch {
    backend = memoryBackend;
  }
  return backend;
}

export function storageKind(): StorageKind {
  return resolve().kind;
}

/**
 * Dueño actual de los datos del alumno (lib/learner-scope). Se lee en cada acceso: cambiar de
 * alumno no deja datos del anterior en una caché.
 */
export function currentOwner(): string {
  try {
    return ownerOf(parseRegistry(resolve().get(LEARNERS_KEY)));
  } catch {
    return ownerOf(parseRegistry(null));
  }
}

export function readKey(key: string): string | null {
  try {
    return resolve().get(scopeKey(key, currentOwner()));
  } catch {
    return null;
  }
}

export function writeKey(key: string, value: string): void {
  const physical = scopeKey(key, currentOwner());
  try {
    resolve().set(physical, value);
  } catch {
    backend = memoryBackend;
    memoryBackend.set(physical, value);
  }
}

export function removeKey(key: string): void {
  const physical = scopeKey(key, currentOwner());
  try {
    resolve().remove(physical);
  } catch {
    memoryBackend.remove(physical);
  }
}

/** Claves lógicas del alumno actual que empiezan por `prefix`. */
export function listKeys(prefix: string): string[] {
  try {
    const owner = currentOwner();
    return resolve()
      .keys()
      .map((k) => logicalKey(k, owner))
      .filter((k): k is string => k !== null && k.startsWith(prefix));
  } catch {
    return [];
  }
}

/** Claves físicas sin alcance (solo para administrar perfiles). */
export function rawKeys(): string[] {
  try {
    return resolve().keys();
  } catch {
    return [];
  }
}

export function rawRead(key: string): string | null {
  try {
    return resolve().get(key);
  } catch {
    return null;
  }
}

export function rawWrite(key: string, value: string): void {
  try {
    resolve().set(key, value);
  } catch {
    memoryBackend.set(key, value);
  }
}

export function rawRemove(key: string): void {
  try {
    resolve().remove(key);
  } catch {
    memoryBackend.remove(key);
  }
}

/** Almacenamiento con el alcance del alumno actual, con la forma de `localStorage`. */
export const learnerStorage = {
  getItem: (key: string) => readKey(key),
  setItem: (key: string, value: string) => {
    // Igual que localStorage, falla si no se puede guardar: quien llama decide cómo avisar.
    resolve().set(scopeKey(key, currentOwner()), value);
  },
  removeItem: (key: string) => removeKey(key),
};

const listeners = new Set<() => void>();

export function emitStorageChange(): void {
  for (const l of listeners) l();
}

/** Suscripción para useSyncExternalStore: cambios propios y de otras pestañas. */
export function subscribeStorage(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.startsWith("robotics-academy:")) listener();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/** Solo para pruebas. */
export function resetStorageForTests(): void {
  backend = null;
  memory.clear();
}
