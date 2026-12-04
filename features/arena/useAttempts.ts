"use client";
import { useSyncExternalStore } from "react";
import type { AttemptStore } from "./attempts";

const EMPTY: never[] = [];

/** Historial de intentos sin desajuste de hidratación: en el servidor siempre está vacío. */
export function useAttempts<T>(store: AttemptStore<T>): T[] {
  return useSyncExternalStore(store.subscribe, store.snapshot, () => EMPTY as T[]);
}
