/**
 * Esquema ligero de una lección: lo que necesitan las páginas de inicio, misiones, academia y
 * coach para mostrar títulos y progreso, sin el contenido de cada pantalla.
 *
 * El progreso solo depende de qué bloques exigen algo para avanzar (gateOf): un bloque sin
 * requisito nunca detiene al alumno. Por eso cada pantalla guarda solo sus bloques con requisito,
 * y validar o resumir el progreso con el esquema da lo mismo que con la lección completa
 * (tests/unit/lesson-outline.test.ts lo comprueba en todas las lecciones).
 */
import { gateOf, type Gate, type LessonDefinition, type RobotPart, type RouteId, type Track } from "./types";

/** Bloque con requisito de avance, sin contenido. */
export interface GateBlock {
  id: string;
  kind: "gate";
  gate: Exclude<Gate, "none">;
}

export interface LessonOutline {
  id: string;
  version: string;
  track: Track;
  title: string;
  subtitle: string;
  minutes: number;
  practice: LessonDefinition["practice"];
  routes: RouteId[];
  unit: { route: RouteId; code: string };
  alsoIn?: { route: RouteId; code: string }[];
  /** Ilustración de la pantalla de misión (Kids). */
  illustration?: string;
  /** Pieza del robot que gana el alumno al terminar (Kids). */
  reward?: { part: RobotPart; label: string };
  steps: { blocks: GateBlock[] }[];
}

export function outlineOf(lesson: LessonDefinition): LessonOutline {
  const blocks = lesson.steps.flatMap((s) => s.blocks);
  const mission = lesson.steps[0]?.blocks.find((b) => b.kind === "mission");
  const reward = blocks.find((b) => b.kind === "robot-link" && b.reward);
  return {
    id: lesson.id,
    version: lesson.version,
    track: lesson.track,
    title: lesson.title,
    subtitle: lesson.subtitle,
    minutes: lesson.minutes,
    practice: lesson.practice,
    routes: [...lesson.routes],
    unit: { ...lesson.unit },
    ...(lesson.alsoIn ? { alsoIn: lesson.alsoIn.map((u) => ({ ...u })) } : {}),
    ...(mission && mission.kind === "mission" ? { illustration: mission.illustration } : {}),
    ...(reward && reward.kind === "robot-link" && reward.reward ? { reward: { ...reward.reward } } : {}),
    steps: lesson.steps.map((s) => ({
      blocks: s.blocks.flatMap((b): GateBlock[] => {
        const gate = gateOf(b);
        return gate === "none" ? [] : [{ id: b.id, kind: "gate", gate }];
      }),
    })),
  };
}
