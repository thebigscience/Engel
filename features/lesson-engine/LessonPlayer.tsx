"use client";
/**
 * Punto de entrada del reproductor. La página (servidor) entrega la lección ya resuelta, así el
 * cliente no descarga el catálogo completo de lecciones. Kids y Engineering comparten el núcleo
 * (core/) y difieren en presentación e interacción.
 */
import type { LessonDefinition } from "@/lib/lessons/types";
import { EngineeringLessonPlayer } from "./engineering/EngineeringLessonPlayer";
import { KidsLessonPlayer } from "./kids/KidsLessonPlayer";

export function LessonPlayer({ lesson }: { lesson: LessonDefinition }) {
  return lesson.track === "kids" ? <KidsLessonPlayer lesson={lesson} /> : <EngineeringLessonPlayer lesson={lesson} />;
}
