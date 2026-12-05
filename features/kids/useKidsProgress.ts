"use client";
/** Estado del recorrido Kids a partir del progreso guardado en este navegador. */
import { KIDS_OUTLINES } from "@/content/lessons/outlines";
import { useHydrated, useManyProgress } from "@/lib/lessons/progress";
import { useProgress } from "@/lib/progress";
import { currentChapter, earnedParts, nextStation, STATIONS, stationStatus, type StationStatus } from "./missions";

export function useKidsProgress() {
  const hydrated = useHydrated();
  const engine = useManyProgress(KIDS_OUTLINES);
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

export { AVATAR_COLORS, useAvatarColor } from "./avatar";
