"use client";
/**
 * Preferencias de la experiencia: movimiento reducido y sonido de respuesta.
 * - Movimiento: «sistema» respeta prefers-reduced-motion; «reducido» lo fuerza aunque el
 *   sistema no lo pida. Se aplica con data-motion="reduce" en <html> (ver globals.css).
 * - Sonido: apagado por defecto. Si se activa, solo suena un tono breve al revisar una
 *   respuesta (acción del alumno); nunca hay sonidos automáticos.
 */
import { useSyncExternalStore } from "react";
import { PREFS_KEY } from "@/lib/preferences-init";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";

export { PREFS_KEY };

export interface Preferences {
  motion: "sistema" | "reducido";
  sound: boolean;
}

export const DEFAULT_PREFS: Preferences = { motion: "sistema", sound: false };

export function parsePrefs(raw: string | null): Preferences {
  if (!raw) return DEFAULT_PREFS;
  try {
    const data = JSON.parse(raw) as Partial<Preferences>;
    return {
      motion: data.motion === "reducido" ? "reducido" : "sistema",
      sound: data.sound === true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

let cache: { raw: string | null; value: Preferences } = { raw: null, value: DEFAULT_PREFS };

export function readPrefs(): Preferences {
  const raw = readKey(PREFS_KEY);
  if (raw !== cache.raw) cache = { raw, value: parsePrefs(raw) };
  return cache.value;
}

export function setPrefs(patch: Partial<Preferences>): void {
  const next = { ...readPrefs(), ...patch };
  writeKey(PREFS_KEY, JSON.stringify(next));
  applyMotion(next);
  emitStorageChange();
}

export function applyMotion(prefs: Preferences): void {
  if (typeof document === "undefined") return;
  if (prefs.motion === "reducido") document.documentElement.dataset.motion = "reduce";
  else delete document.documentElement.dataset.motion;
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribeStorage, readPrefs, () => DEFAULT_PREFS);
}

let audio: AudioContext | null = null;

/** Tono breve de respuesta (solo si el alumno activó el sonido). */
export function playFeedbackTone(correct: boolean): void {
  if (!readPrefs().sound || typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio ??= new Ctx();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = correct ? 660 : 330;
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.25);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.26);
  } catch {
    // Sin audio disponible: la respuesta ya se muestra en pantalla.
  }
}
