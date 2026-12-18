"use client";
/**
 * Historial académico de un estudiante (F2-HISTORY): cada intento queda registrado y nunca se
 * sobrescribe. Sale de los eventos que el alumno sincroniza.
 */
import { useMemo, useState } from "react";
import { HISTORY_LABEL, studentHistory, type EventRow } from "@/lib/coach/insights";
import { formatDate } from "./GroupAnalytics";
import { lessonTitle, useBlockPrompts } from "./useBlockPrompts";
import s from "./coach-insights.module.css";

const STEP = 50;

export function StudentHistory({ events, studentId }: { events: readonly EventRow[]; studentId: string }) {
  const all = useMemo(() => studentHistory(events, studentId).filter((i) => i.kind !== "paso"), [events, studentId]);
  const [count, setCount] = useState(STEP);
  const shown = all.slice(0, count);
  const prompts = useBlockPrompts(shown.filter((i) => i.blockId && (i.kind === "intento" || i.kind === "resuelto")));
  if (!all.length) return <p className={s.muted}>Todavía no hay actividad sincronizada de este estudiante.</p>;
  return (
    <section className={s.section} aria-labelledby="historial-titulo">
      <h3 id="historial-titulo" className={s.h2}>
        Historial
      </h3>
      <ol className={s.history}>
        {shown.map((i, n) => (
          <li key={`${i.at}-${n}`}>
            <span className={s.when}>{formatDate(i.at)}</span>
            <span>
              {HISTORY_LABEL[i.kind]}
              {i.kind === "intento" ? <span className={i.correct ? s.ok : s.bad}> · {i.correct ? "correcto" : "incorrecto"}</span> : null}
              {i.kind === "resuelto" && i.attempts ? ` en ${i.attempts} ${i.attempts === 1 ? "intento" : "intentos"}` : null}
              {" — "}
              {lessonTitle(i.lessonId)}
              {i.blockId && prompts.get(`${i.lessonId}|${i.blockId}`) ? <span className={s.prompt}> · «{prompts.get(`${i.lessonId}|${i.blockId}`)}»</span> : null}
            </span>
          </li>
        ))}
      </ol>
      {count < all.length ? (
        <button type="button" className="btn btn--secondary" onClick={() => setCount((c) => c + STEP)}>
          Ver {Math.min(STEP, all.length - count)} más
        </button>
      ) : null}
    </section>
  );
}
