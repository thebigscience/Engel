"use client";
/** Avisos y controles comunes: progreso dañado, almacenamiento no disponible y reinicio. */
import { useState } from "react";
import { dismissLessonRecovery, resetLesson, type EngineProgress } from "@/lib/lessons/progress";
import type { LessonDefinition } from "@/lib/lessons/types";
import { FeedbackLine } from "../feedback";
import type { LessonController } from "./useLessonController";
import styles from "../engine.module.css";

export function LessonNotices({ lesson, c }: { lesson: LessonDefinition; c: LessonController }) {
  return (
    <>
      {c.hydrated && c.snap.recovered ? (
        <div className={styles.notice} role="status">
          <FeedbackLine tone="warning">Encontramos progreso dañado o de una versión anterior y lo descartamos. La lección empieza de nuevo.</FeedbackLine>
          <button type="button" className={styles.ghostBtn} onClick={() => dismissLessonRecovery(lesson)}>
            Entendido
          </button>
        </div>
      ) : null}
      {c.hydrated && c.snap.storage === "memory" ? (
        <div className={styles.notice} role="status">
          <FeedbackLine tone="info">Este navegador no permite guardar datos. Tu avance se perderá al recargar.</FeedbackLine>
        </div>
      ) : null}
    </>
  );
}

export function LessonLoading({ kids }: { kids: boolean }) {
  return (
    <p className={styles.loading} role="status">
      <span className={styles.spinner} aria-hidden="true" /> {kids ? "Preparando tu misión…" : "Cargando tu progreso…"}
    </p>
  );
}

export function ResetControl({ lesson, progress }: { lesson: LessonDefinition; progress: EngineProgress }) {
  const [confirming, setConfirming] = useState(false);
  if (!progress.startedAt) return null;
  return (
    <footer className={styles.resetBar}>
      <span className={styles.muted}>Tu avance se guarda en este navegador.</span>
      {confirming ? (
        <span role="group" aria-label="Confirmar reinicio" className={styles.confirm}>
          <span>¿Borrar el avance de esta lección?</span>
          <button
            type="button"
            className={styles.dangerBtn}
            onClick={() => {
              resetLesson(lesson);
              setConfirming(false);
            }}
          >
            Sí, borrar
          </button>
          <button type="button" className={styles.ghostBtn} onClick={() => setConfirming(false)}>
            Cancelar
          </button>
        </span>
      ) : (
        <button type="button" className={styles.ghostBtn} onClick={() => setConfirming(true)}>
          Reiniciar lección
        </button>
      )}
    </footer>
  );
}
