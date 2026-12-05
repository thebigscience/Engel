"use client";
/**
 * «Reducir movimiento»: preferencia del sistema o la elegida en Mi cuenta. Segura para SSR
 * (el servidor asume que no).
 */
import { useSyncExternalStore } from "react";
import { usePreferences } from "@/lib/preferences";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** Navegadores o vistas incrustadas sin matchMedia: se asume que no se pidió reducir. */
const hasMatchMedia = () => typeof window.matchMedia === "function";

function subscribeReduced(cb: () => void): () => void {
  if (!hasMatchMedia()) return () => {};
  const m = window.matchMedia(REDUCED_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export function usePrefersReducedMotion(): boolean {
  const prefs = usePreferences();
  const system = useSyncExternalStore(
    subscribeReduced,
    () => hasMatchMedia() && window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
  return system || prefs.motion === "reducido";
}
