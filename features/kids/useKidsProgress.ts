"use client";
/** Estado del recorrido Kids a partir del progreso guardado en este navegador. */
import { useSyncExternalStore } from "react";
import { KIDS_LESSONS } from "@/content/lessons";
import { useHydrated, useManyProgress } from "@/lib/lessons/progress";
import { useProgress } from "@/lib/progress";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";
import { currentChapter, earnedParts, nextStation, STATIONS, stationStatus, type StationStatus } from "./missions";

export function useKidsProgress() {
  const hydrated = useHydrated();
  const engine = useManyProgress(KIDS_LESSONS);
  const legacy = useProgress("kids");
  const engineMap = new Map(engine.map((p) => [p.lessonId, p]));
  const legacyState = { completed: legacy.completed, started: legacy.maxStep > 0 || legacy.prediction !== null };
  const statuses: StationStatus[] = STATIONS.map((s) => stationStatus(s, engineMap, legacyState));
  const next = nextStation(statuses);
  return {
    hydrated,
    statuses,
    next,
    chapter: currentChapter(statuses),
    parts: hydrated ? earnedParts(engine, legacy.completed) : [],
    done: statuses.filter((s) => s === "completada").length,
    total: STATIONS.length,
  };
}

const AVATAR_KEY = "robotics-academy:kids:avatar-color:v1";

export const AVATAR_COLORS = [
  { id: "coral", label: "Coral", value: "var(--kids)" },
  { id: "azul", label: "Azul", value: "#60a5fa" },
  { id: "verde", label: "Verde", value: "#4ade80" },
  { id: "morado", label: "Morado", value: "#c4b5fd" },
] as const;

export function useAvatarColor(): { id: string; value: string; set: (id: string) => void } {
  const stored = useSyncExternalStore(
    subscribeStorage,
    () => readKey(AVATAR_KEY) ?? "coral",
    () => "coral",
  );
  const color = AVATAR_COLORS.find((c) => c.id === stored) ?? AVATAR_COLORS[0];
  return {
    id: color.id,
    value: color.value,
    set: (id) => {
      writeKey(AVATAR_KEY, id);
      emitStorageChange();
    },
  };
}
