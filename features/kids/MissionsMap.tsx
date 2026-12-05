"use client";

/**
 * Misiones Kids: recorrido visual por capítulos. Solo el capítulo actual se muestra abierto,
 * dibujado como pista de seguidor de línea; los demás quedan plegados con su avance.
 * Así el alumno nunca enfrenta una lista larga de conceptos.
 */
import Link from "next/link";
import { CHAPTERS, STATIONS, type StationStatus } from "./missions";
import { useKidsProgress } from "./useKidsProgress";
import styles from "./kids.module.css";

const STATUS_TEXT: Record<StationStatus, string> = {
  completada: "¡Lograda!",
  "en-curso": "A medias",
  nueva: "Nueva",
};

export function MissionsMap() {
  const { hydrated, statuses, next, chapter: current, done, total } = useKidsProgress();
  const statusOf = (id: string) => statuses[STATIONS.findIndex((s) => s.id === id)] ?? "nueva";

  return (
    <div className={styles.home} data-route="kids">
      <header className={styles.pageHead}>
        <h1 className={styles.title}>Tus misiones</h1>
        <p className={styles.lead}>
          {CHAPTERS.length} capítulos para construir a Chispa, un robot seguidor de línea. {done} de {total} misiones logradas.
        </p>
      </header>

      <ol className={styles.chapters}>
        {CHAPTERS.map((chapter, ci) => {
          const chapterStatuses = chapter.stations.map((s) => statusOf(s.id));
          const chapterDone = chapterStatuses.filter((s) => s === "completada").length;
          const complete = chapterDone === chapter.stations.length;
          const isCurrent = hydrated && chapter.code === current;
          return (
            <li key={chapter.code} className={styles.chapter} data-current={isCurrent ? "true" : undefined} data-complete={complete ? "true" : undefined}>
              <details open={isCurrent} className={styles.chapterDetails}>
                <summary className={styles.chapterSummary}>
                  <span className={styles.chapterNumber} aria-hidden="true">
                    {complete ? (
                      <svg viewBox="0 0 24 24" width="24" height="24">
                        <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      ci + 1
                    )}
                  </span>
                  <span className={styles.chapterText}>
                    <span className={styles.chapterTitle}>
                      Capítulo {ci + 1}: {chapter.title}
                    </span>
                    <span className={styles.chapterQuestion}>{chapter.question}</span>
                  </span>
                  <span className={styles.chapterCount}>
                    {chapterDone} de {chapter.stations.length}
                    <span className={styles.srOnly}> misiones logradas</span>
                  </span>
                </summary>

                <ol className={styles.track} aria-label={`Misiones del capítulo ${ci + 1}`}>
                  {chapter.stations.map((s, i) => {
                    const status = statusOf(s.id);
                    const isNext = hydrated && STATIONS[next]?.id === s.id;
                    return (
                      <li key={s.id} className={styles.station} data-status={status} data-next={isNext ? "true" : undefined} data-side={i % 2 ? "right" : "left"}>
                        <Link href={s.href} className={styles.stationCard} aria-current={isNext ? "step" : undefined}>
                          <span className={styles.node} aria-hidden="true">
                            {status === "completada" ? (
                              <svg viewBox="0 0 24 24" width="26" height="26">
                                <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            ) : (
                              i + 1
                            )}
                          </span>
                          <span className={styles.stationBody}>
                            <span className={styles.stationTitle}>{s.title}</span>
                            <span className={styles.stationGoal}>{s.goal}</span>
                            <span className={styles.stationMeta}>
                              <span className={styles.status} data-status={status}>
                                {STATUS_TEXT[status]}
                              </span>
                              {s.minutes ? <span>{s.minutes} min</span> : null}
                              {s.reward ? <span>Pieza nueva: {s.reward.label}</span> : null}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </details>
            </li>
          );
        })}
      </ol>

      <p className={styles.note}>Las misiones con actividades físicas se hacen con un adulto. Tu avance se guarda solo en este navegador.</p>
    </div>
  );
}
