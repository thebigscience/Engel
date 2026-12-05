"use client";

/**
 * Contexto de ejecución de una lección: conecta bloques con progreso (autoguardado) y
 * eventos. Los bloques no conocen el almacenamiento: llaman a `respond`, `hint`, `param`.
 */
import { playFeedbackTone } from "@/lib/preferences";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { logEvent, type EventData } from "@/lib/lessons/events";
import type { BlockResponse, Verdict } from "@/lib/lessons/grading";
import { readLessonSnapshot, updateLesson, withHint, withResponse, type BlockState, type EngineProgress } from "@/lib/lessons/progress";
import type { Block, LessonDefinition, Track } from "@/lib/lessons/types";

export interface LessonRuntime {
  lesson: LessonDefinition;
  track: Track;
  progress: EngineProgress;
  stateOf: (blockId: string) => BlockState | undefined;
  respond: (block: Block, response: BlockResponse, verdict: Verdict) => void;
  hint: (block: Block, maxHints: number) => void;
  param: (block: Block, data?: EventData) => void;
  simEvent: (block: Block, type: "simulator_started" | "simulator_experiment_completed", data?: EventData) => void;
}

const Ctx = createContext<LessonRuntime | null>(null);

export function LessonRuntimeProvider({
  lesson,
  progress,
  children,
}: {
  lesson: LessonDefinition;
  progress: EngineProgress;
  children: ReactNode;
}) {
  // Concepto de cada bloque: el del paso que lo contiene (explícito en la lección compilada).
  const conceptOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const step of lesson.steps) if (step.concept) for (const b of step.blocks) map.set(b.id, step.concept);
    return map;
  }, [lesson]);
  const ctx = useCallback(
    (block: Block, attempt?: number) => {
      const conceptId = conceptOf.get(block.id);
      return {
        lessonId: lesson.id,
        contentVersion: lesson.version,
        blockId: block.id,
        ...(conceptId ? { conceptId } : {}),
        ...(attempt !== undefined ? { attemptId: `${lesson.id}:${block.id}:${attempt}` } : {}),
      };
    },
    [lesson, conceptOf],
  );

  const respond = useCallback(
    (block: Block, response: BlockResponse, verdict: Verdict) => {
      if (verdict.invalid) return;
      const before = readLessonSnapshot(lesson).progress.blocks[block.id];
      const next = updateLesson(lesson, (p) => withResponse(p, block.id, response, verdict, new Date().toISOString()));
      const state = next.blocks[block.id];
      const attempt = state?.attempts ?? 0;
      logEvent("exercise_attempted", ctx(block, attempt), { kind: block.kind, attempt, correct: verdict.correct });
      playFeedbackTone(verdict.correct);
      if (verdict.correct && !before?.correct) {
        logEvent("exercise_answered", ctx(block, attempt), { kind: block.kind, attempts: attempt });
        const comps = "competencies" in block ? (block.competencies ?? []) : [];
        for (const c of comps) logEvent("competency_updated", ctx(block), { competency: c });
      }
    },
    [lesson, ctx],
  );

  const hint = useCallback(
    (block: Block, maxHints: number) => {
      updateLesson(lesson, (p) => withHint(p, block.id, maxHints));
      logEvent("hint_requested", ctx(block));
    },
    [lesson, ctx],
  );

  const param = useCallback((block: Block, data?: EventData) => logEvent("simulator_parameter_changed", ctx(block), data), [ctx]);
  const simEvent = useCallback(
    (block: Block, type: "simulator_started" | "simulator_experiment_completed", data?: EventData) => logEvent(type, ctx(block), data),
    [ctx],
  );

  const value = useMemo<LessonRuntime>(
    () => ({
      lesson,
      track: lesson.track,
      progress,
      stateOf: (id) => progress.blocks[id],
      respond,
      hint,
      param,
      simEvent,
    }),
    [lesson, progress, respond, hint, param, simEvent],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRuntime(): LessonRuntime {
  const value = useContext(Ctx);
  if (!value) throw new Error("useRuntime fuera de LessonRuntimeProvider");
  return value;
}
