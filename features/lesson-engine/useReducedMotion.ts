"use client";
/**
 * «Reducir movimiento»: preferencia del sistema o la elegida en Mi cuenta. Segura para SSR
 * (el servidor asume que no).
 */
import { useSyncExternalStore } from "react";
import { usePreferences } from "@/lib/preferences";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void): () => void {
  const m = window.matchMedia(REDUCED_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export function usePrefersReducedMotion(): boolean {
  const prefs = usePreferences();
  const system = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
  return system || prefs.motion === "reducido";
}
