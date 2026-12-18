"use client";
/**
 * Enunciados de los ejercicios para mostrarlos en la analítica y el historial. El catálogo
 * completo es grande: se carga aparte (import dinámico) solo en las pantallas que lo necesitan.
 */
import { useEffect, useState } from "react";
import { getOutline } from "@/content/lessons/outlines";

export function lessonTitle(id: string): string {
  return getOutline(id)?.title ?? id;
}

export function useBlockPrompts(keys: readonly { lessonId: string; blockId: string | null }[]): Map<string, string> {
  const [prompts, setPrompts] = useState<Map<string, string>>(new Map());
  const signature = keys.map((k) => `${k.lessonId}|${k.blockId ?? ""}`).join(",");
  useEffect(() => {
    if (!signature) return;
    let alive = true;
    void import("@/content/lessons").then(({ getLesson }) => {
      const out = new Map<string, string>();
      for (const key of signature.split(",")) {
        const [lessonId, blockId] = key.split("|");
        if (!lessonId || !blockId) continue;
        const lesson = getLesson(lessonId);
        for (const step of lesson?.steps ?? []) {
          const block = step.blocks.find((b) => b.id === blockId);
          if (block && "prompt" in block && typeof block.prompt === "string") out.set(key, block.prompt);
        }
      }
      if (alive) setPrompts(out);
    });
    return () => {
      alive = false;
    };
  }, [signature]);
  return prompts;
}
