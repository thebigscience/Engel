/**
 * Mapa de misiones Kids: capítulos (unidades de la ruta) con sus misiones (lecciones), en el
 * orden pedagógico del recorrido publicado. Nunca se muestran los 98 conceptos como lista:
 * el alumno ve capítulos y, dentro del capítulo actual, sus misiones.
 */
import { getLesson } from "@/content/lessons";
import { LEGACY_PATH_ID, ROUTE_PATHS } from "@/content/lessons/route-path";
import { ROUTES } from "@/content/routes";
import type { EngineProgress } from "@/lib/lessons/progress";
import type { RobotPart } from "@/lib/lessons/types";

export type StationKind = "engine" | "legacy";

export interface Station {
  id: string;
  kind: StationKind;
  /** Código de la unidad (capítulo) a la que pertenece. */
  chapter: string;
  unit: string;
  title: string;
  /** Lo que el alumno logra, en una frase corta. */
  goal: string;
  href: string;
  minutes?: number;
  /** Pieza nueva de Chispa que se anuncia en el mapa: solo en la primera misión que la entrega. */
  reward?: { part: RobotPart; label: string };
  /** Pieza que la misión entrega al completarla (puede repetir una ya anunciada). */
  grants?: RobotPart;
}

export interface Chapter {
  code: string;
  title: string;
  /** Pregunta que guía el capítulo. */
  question: string;
  stations: Station[];
}

export const LEGACY_LED_ID = LEGACY_PATH_ID;

/** Títulos de capítulo pensados para primaria; el nombre técnico de la unidad queda como subtítulo. */
const CHAPTER_COPY: Record<string, { title: string; question: string }> = {
  "0": { title: "Conoce a Chispa", question: "¿Qué hace que un robot sea robot?" },
  "1": { title: "La energía de Chispa", question: "¿Cómo llega la energía a cada pieza sin dañarla?" },
  "2": { title: "Piensa como robot", question: "¿Cómo se le dan órdenes claras a una máquina?" },
  "3": { title: "El cerebro de Chispa", question: "¿Cómo decide Arduino qué encender y cuándo?" },
  "4": { title: "Ruedas en marcha", question: "¿Cómo avanza y gira un robot sin volante?" },
  "5": { title: "Ojos para la línea", question: "¿Cómo ve Chispa una línea negra?" },
  "6": { title: "Sigue la línea", question: "¿Cómo corrige Chispa su camino solo?" },
  "7": { title: "Arma tu robot", question: "¿Cómo se construye un robot que no se desarme?" },
  "8": { title: "Día de pista", question: "¿Cómo se prueba, se mejora y se documenta un robot?" },
};

const LEGACY_REWARD = { part: "antenna" as RobotPart, label: "Antena con LED" };

function lessonReward(id: string): { part: RobotPart; label: string } | undefined {
  const block = getLesson(id)
    ?.steps.flatMap((s) => s.blocks)
    .find((b) => b.kind === "robot-link" && b.reward);
  return block && block.kind === "robot-link" ? block.reward : undefined;
}

function buildStations(): Station[] {
  const given = new Set<RobotPart>();
  return ROUTE_PATHS.kids.items.map((item) => {
    const legacy = item.id === LEGACY_PATH_ID;
    const lesson = legacy ? undefined : getLesson(item.id);
    const chapter = legacy ? "1" : (lesson?.unit.code ?? "");
    const reward = legacy ? LEGACY_REWARD : lessonReward(item.id);
    const first = reward && !given.has(reward.part) ? reward : undefined;
    if (first) given.add(first.part);
    return {
      id: item.id,
      kind: legacy ? "legacy" : "engine",
      chapter,
      unit: item.unitLabel.split(" · ")[0] ?? item.unitLabel,
      title: item.title,
      goal: item.objective,
      href: item.href,
      minutes: lesson?.minutes ?? (legacy ? 12 : undefined),
      reward: first,
      grants: reward?.part,
    };
  });
}

export const STATIONS: readonly Station[] = buildStations();

export const CHAPTERS: readonly Chapter[] = ROUTES.kids.units
  .map((unit) => ({
    code: unit.code,
    title: CHAPTER_COPY[unit.code]?.title ?? unit.title,
    question: CHAPTER_COPY[unit.code]?.question ?? unit.title,
    stations: STATIONS.filter((s) => s.chapter === unit.code),
  }))
  .filter((c) => c.stations.length > 0);

export type StationStatus = "completada" | "en-curso" | "nueva";

export function stationStatus(
  station: Station,
  engine: ReadonlyMap<string, EngineProgress>,
  legacy: { completed: boolean; started: boolean },
): StationStatus {
  if (station.kind === "legacy") return legacy.completed ? "completada" : legacy.started ? "en-curso" : "nueva";
  const p = engine.get(station.id);
  return p?.completedAt ? "completada" : p?.startedAt ? "en-curso" : "nueva";
}

/** Siguiente misión: la primera en curso o sin empezar, en el orden del recorrido. */
export function nextStation(statuses: readonly StationStatus[]): number {
  return statuses.findIndex((s) => s === "en-curso" || s === "nueva");
}

/** Capítulo actual: el de la siguiente misión; si todo está completo, el último. */
export function currentChapter(statuses: readonly StationStatus[]): string {
  const idx = nextStation(statuses);
  return (idx >= 0 ? STATIONS[idx]?.chapter : CHAPTERS.at(-1)?.code) ?? "0";
}

/** Piezas ganadas: cualquier misión completada que entrega una pieza la añade (una sola vez). */
export function earnedParts(engine: readonly EngineProgress[], legacyCompleted = false): RobotPart[] {
  const done = new Set(engine.filter((p) => p.completedAt).map((p) => p.lessonId));
  if (legacyCompleted) done.add(LEGACY_LED_ID);
  const parts: RobotPart[] = [];
  for (const s of STATIONS) if (s.grants && done.has(s.id) && !parts.includes(s.grants)) parts.push(s.grants);
  return parts;
}

/** Etiqueta de cada pieza (la de su primera misión) y las misiones que la entregan. */
export const PARTS: readonly { part: RobotPart; label: string; stations: Station[] }[] = STATIONS.filter((s) => s.reward).map((s) => ({
  part: s.reward!.part,
  label: s.reward!.label,
  stations: STATIONS.filter((t) => t.grants === s.reward!.part),
}));
