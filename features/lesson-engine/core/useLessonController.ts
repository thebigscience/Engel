"use client";
/**
 * LearningProgressController: la lógica común a los dos reproductores (Kids y Engineering).
 * Un solo sistema de progreso, compuertas, eventos y finalización; cada reproductor decide
 * solo cómo se ve y cómo se navega.
 */
import { useEffect, useState, type RefObject } from "react";
import { logEvent } from "@/lib/lessons/events";
import {
  canEnter,
  pendingInStep,
  stepSatisfied,
  updateLesson,
  useHydrated,
  useLessonSnapshot,
  withCompleted,
  withStarted,
  withStep,
} from "@/lib/lessons/progress";
import type { LessonDefinition } from "@/lib/lessons/types";

/** Movimiento reducido: preferencia del sistema o la elegida en Mi cuenta. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
}

/** Sube al inicio del paso; sin animación si el usuario pidió reducir movimiento. */
export function scrollToTop(): void {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/**
 * Estado y navegación de la lección. El reproductor es dueño de la referencia al encabezado
 * (para mover el foco al cambiar de pantalla); el controlador solo la usa en efectos.
 */
export function useLessonController(lesson: LessonDefinition, headingRef: RefObject<HTMLHeadingElement | null>) {
  const hydrated = useHydrated();
  const snap = useLessonSnapshot(lesson);
  const { progress } = snap;
  const [focusTick, setFocusTick] = useState(0);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!hydrated || progress.startedAt) return;
    updateLesson(lesson, (p) => withStarted(p, new Date().toISOString()));
    logEvent("lesson_started", { lessonId: lesson.id, contentVersion: lesson.version });
  }, [hydrated, progress.startedAt, lesson]);

  useEffect(() => {
    if (focusTick > 0) headingRef.current?.focus();
  }, [focusTick, headingRef]);

  function go(target: number) {
    if (!canEnter(lesson, progress, target)) return;
    if (target > progress.step && stepSatisfied(lesson, progress, progress.step)) {
      const from = lesson.steps[progress.step];
      logEvent("step_completed", { lessonId: lesson.id, contentVersion: lesson.version, ...(from?.concept ? { conceptId: from.concept } : {}) }, { step: from?.id ?? "" });
    }
    updateLesson(lesson, (p) => withStep(lesson, p, target, new Date().toISOString()));
    setFocusTick((n) => n + 1);
    scrollToTop();
  }

  function finish() {
    const before = progress.completedAt;
    const next = updateLesson(lesson, (p) => withCompleted(lesson, p, new Date().toISOString()));
    if (!before && next.completedAt) logEvent("lesson_completed", { lessonId: lesson.id, contentVersion: lesson.version });
    setCelebrate(true);
    setFocusTick((n) => n + 1);
    scrollToTop();
  }

  const stepIndex = Math.min(progress.step, lesson.steps.length - 1);
  const step = lesson.steps[stepIndex] ?? lesson.steps[0]!;
  return {
    hydrated,
    snap,
    progress,
    step,
    stepIndex,
    isLast: stepIndex === lesson.steps.length - 1,
    pending: pendingInStep(lesson, progress, stepIndex),
    showCompletion: celebrate && progress.completedAt !== null,
    review: () => setCelebrate(false),
    go,
    finish,
    canEnter: (i: number) => canEnter(lesson, progress, i),
    satisfied: (i: number) => stepSatisfied(lesson, progress, i),
  };
}

export type LessonController = ReturnType<typeof useLessonController>;
