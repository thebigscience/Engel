"use client";
/**
 * SceneRenderer: dibuja los bloques de un paso. Es el mismo para ambas experiencias; la
 * composición (qué bloques forman cada pantalla) la decide el compilador de la lección según el
 * tipo de experiencia o la disciplina, y el aspecto lo decide el reproductor.
 */
import type { LessonStep } from "@/lib/lessons/types";
import { BlockView } from "../blocks";
import styles from "../engine.module.css";

export function SceneRenderer({ lessonId, step }: { lessonId: string; step: LessonStep }) {
  return (
    <div className={styles.blocks} data-scene={step.scene ?? undefined}>
      {step.blocks.map((b) => (
        <BlockView key={`${lessonId}-${b.id}`} block={b} />
      ))}
    </div>
  );
}
