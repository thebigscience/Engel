"use client";
/**
 * Lecciones de una unidad en una lista compacta con su estado. Solo la siguiente lección
 * pendiente lleva el botón principal; las demás son enlaces.
 */
import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/ui";
import { getOutline, lessonPath } from "@/content/lessons/outlines";
import { useHydrated, useLessonSummaries } from "@/lib/lessons/progress";
import type { LessonOutline } from "@/lib/lessons/outline";

const BADGE = {
  completada: { tone: "success", text: "Completada" },
  "en-curso": { tone: "info", text: "En curso" },
  nueva: { tone: "neutral", text: "Sin empezar" },
} as const;

export function UnitLessons({ ids }: { ids: string[] }) {
  const key = ids.join("|");
  // useManyProgress necesita un arreglo con identidad estable.
  const lessons = useMemo(() => key.split("|").map((id) => getOutline(id)).filter((l): l is LessonOutline => Boolean(l)), [key]);
  const summaries = useLessonSummaries(lessons);
  const hydrated = useHydrated();
  const nextId = hydrated ? lessons.find((l) => summaries[l.id]?.status !== "completada")?.id : undefined;

  return (
    <ol className="unit-lessons">
      {lessons.map((l) => {
        const status = hydrated ? (summaries[l.id]?.status ?? "nueva") : "nueva";
        const badge = BADGE[status];
        const isNext = l.id === nextId;
        return (
          <li key={l.id} className="unit-lessons__item" data-next={isNext ? "true" : undefined}>
            <div className="unit-lessons__text">
              <Link href={lessonPath(l.id)} className="unit-lessons__title">
                {l.title}
              </Link>
              <span className="unit-lessons__meta">
                {l.subtitle} · {l.minutes} min
              </span>
            </div>
            <StatusBadge tone={badge.tone}>{badge.text}</StatusBadge>
            {isNext ? (
              <Link href={lessonPath(l.id)} className="btn btn--primary unit-lessons__cta" aria-label={`${status === "en-curso" ? "Continuar" : "Empezar"}: ${l.title}`}>
                {status === "en-curso" ? "Continuar" : "Empezar"}
                <Icon name="arrow-right" size={18} />
              </Link>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
