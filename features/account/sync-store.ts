"use client";
/** Último resultado de sincronización, compartido entre AutoSync y la página de cuenta. */
import { useSyncExternalStore } from "react";
import type { SyncReport } from "@/lib/sync/sync";

let last: SyncReport | null = null;
let running = false;
const listeners = new Set<() => void>();
let cached: { last: SyncReport | null; running: boolean } = { last, running };

export function setSyncState(next: { last?: SyncReport | null; running?: boolean }) {
  if (next.last !== undefined) last = next.last;
  if (next.running !== undefined) running = next.running;
  cached = { last, running };
  for (const l of listeners) l();
}

export function useSyncState() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => cached,
    () => cached,
  );
}
