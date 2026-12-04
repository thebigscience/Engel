/**
 * Mapa de misiones Kids: orden pedagógico de estaciones (unidades de CURRICULUM_KIDS.md).
 * Una estación es una lección del motor, la lección LED de fase 1 o una unidad futura
 * marcada como "próximamente" (nunca se presenta como disponible).
 */
import { KIDS_LESSONS, lessonPath } from "@/content/lessons";
import type { EngineProgress } from "@/lib/lessons/progress";
import type { RobotPart } from "@/lib/lessons/types";

export type StationKind = "engine" | "legacy" | "future";

export interface Station {
  id: string;
  kind: StationKind;
  unit: string;
  title: string;
  /** Lo que el alumno logra, en una frase corta. */
  goal: string;
  href?: string;
  minutes?: number;
  reward?: { part: RobotPart; label: string };
}

export const LEGACY_LED_ID = "legacy:led-resistencia";

function engineStation(id: string, goal: string): Station {
  const lesson = KIDS_LESSONS.find((l) => l.id === id);
  if (!lesson) throw new Error(`Misión Kids inexistente: ${id}`);
  const reward = lesson.steps
    .flatMap((s) => s.blocks)
    .find((b) => b.kind === "robot-link" && b.reward);
  return {
    id,
    kind: "engine",
    unit: `Unidad ${lesson.unit.code}`,
    title: lesson.title,
    goal,
    href: lessonPath(id),
    minutes: lesson.minutes,
    reward: reward && reward.kind === "robot-link" ? reward.reward : undefined,
  };
}

export const STATIONS: readonly Station[] = [
  engineStation("kids-que-es-un-robot", "Descubre qué hace que un robot sea robot."),
  engineStation("kids-circuito-cerrado", "Cierra un circuito y enciende un LED."),
  {
    id: LEGACY_LED_ID,
    kind: "legacy",
    unit: "Unidad 1",
    title: "Enciende un LED sin quemarlo",
    goal: "Elige la resistencia que protege al LED.",
    href: "/academia/kids/led-resistencia",
    minutes: 12,
    reward: { part: "antenna", label: "Antena con LED" },
  },
  { id: "u2", kind: "future", unit: "Unidad 2", title: "Programa un recorrido", goal: "Secuencias y bucles con bloques." },
  { id: "u3", kind: "future", unit: "Unidad 3", title: "Tu primer Arduino", goal: "Un semáforo con LED y botón." },
  { id: "u4", kind: "future", unit: "Unidad 4", title: "Ruedas en movimiento", goal: "Motores, ruedas y giros.", reward: { part: "wheels", label: "Ruedas" } },
  { id: "u5", kind: "future", unit: "Unidad 5", title: "Ojos para la línea", goal: "Sensores que ven la línea negra.", reward: { part: "sensors", label: "Sensores de línea" } },
  { id: "u6", kind: "future", unit: "Unidad 6", title: "Sigue la línea", goal: "Un seguidor de línea con bloques." },
  { id: "u7", kind: "future", unit: "Unidad 7", title: "Arma tu robot", goal: "Chasis, controlador y cables." },
  { id: "u8", kind: "future", unit: "Unidad 8", title: "Día de pista", goal: "Misiones de competencia." },
];

export type StationStatus = "completada" | "en-curso" | "nueva" | "proximamente";

export function stationStatus(
  station: Station,
  engine: ReadonlyMap<string, EngineProgress>,
  legacy: { completed: boolean; started: boolean },
): StationStatus {
  if (station.kind === "future") return "proximamente";
  if (station.kind === "legacy") return legacy.completed ? "completada" : legacy.started ? "en-curso" : "nueva";
  const p = engine.get(station.id);
  return p?.completedAt ? "completada" : p?.startedAt ? "en-curso" : "nueva";
}

/** Siguiente misión: la primera disponible que no esté completada (en curso primero en orden). */
export function nextStation(statuses: readonly StationStatus[]): number {
  const idx = statuses.findIndex((s) => s === "en-curso" || s === "nueva");
  return idx;
}

/** Piezas ganadas: cuerpo base siempre visible como plano; cada misión completada añade la suya. */
export function earnedParts(engine: readonly EngineProgress[], legacyCompleted = false): RobotPart[] {
  const done = new Set(engine.filter((p) => p.completedAt).map((p) => p.lessonId));
  if (legacyCompleted) done.add(LEGACY_LED_ID);
  const parts: RobotPart[] = [];
  for (const s of STATIONS) if (s.reward && done.has(s.id)) parts.push(s.reward.part);
  return parts;
}
