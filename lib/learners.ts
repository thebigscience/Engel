"use client";
/**
 * Perfiles de alumno de este navegador (lib/learner-scope). Cambiar de alumno recarga la página:
 * cada pantalla vuelve a leer su estado desde el espacio del nuevo alumno y no queda nada del
 * anterior en memoria.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_LEARNER, LEARNERS_KEY, newLearner, ownerOf, parseRegistry, physicalKeysOf, type LearnerRegistry } from "@/lib/learner-scope";
import { emitStorageChange, rawKeys, rawRead, rawRemove, rawWrite, subscribeStorage } from "@/lib/storage";

export function readRegistry(): LearnerRegistry {
  return parseRegistry(rawRead(LEARNERS_KEY));
}

function write(next: LearnerRegistry) {
  rawWrite(LEARNERS_KEY, JSON.stringify(next));
  emitStorageChange();
}

let cachedRaw: string | null | undefined;
let cached: LearnerRegistry = parseRegistry(null);
function snapshot(): LearnerRegistry {
  const raw = rawRead(LEARNERS_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseRegistry(raw);
  }
  return cached;
}
const serverSnapshot = parseRegistry(null);

export function useLearners(): LearnerRegistry {
  return useSyncExternalStore(subscribeStorage, snapshot, () => serverSnapshot);
}

export function addLearner(): LearnerRegistry {
  const reg = readRegistry();
  const learner = newLearner(reg);
  const next = { ...reg, learners: [...reg.learners, learner], active: learner.id };
  write(next);
  return next;
}

export function switchLearner(id: string): boolean {
  const reg = readRegistry();
  if (!reg.learners.some((l) => l.id === id) || reg.active === id) return false;
  write({ ...reg, active: id });
  return true;
}

/** Borra el perfil y todos sus datos de este navegador. El principal no se borra. */
export function removeLearner(id: string): number {
  if (id === DEFAULT_LEARNER) return 0;
  const reg = readRegistry();
  if (!reg.learners.some((l) => l.id === id)) return 0;
  const keys = physicalKeysOf(rawKeys(), id);
  keys.forEach(rawRemove);
  write({ ...reg, learners: reg.learners.filter((l) => l.id !== id), active: reg.active === id ? DEFAULT_LEARNER : reg.active });
  return keys.length;
}

/**
 * Con sesión, los datos se guardan en el espacio de la cuenta; al cerrarla se vuelve al perfil
 * local. Devuelve true si el dueño cambió (la página debe recargar).
 */
export function setAccount(userId: string | null): boolean {
  const reg = readRegistry();
  const account = userId ? userId.toLowerCase() : null;
  if (reg.account === account) return false;
  const before = ownerOf(reg);
  const next = { ...reg, account };
  write(next);
  return ownerOf(next) !== before;
}
