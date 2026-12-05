"use client";

/**
 * Inicio Kids: solo lo necesario para empezar. La siguiente misión con su ilustración (Chispa),
 * el objetivo en una frase, un botón principal y el progreso de forma discreta.
 * El recorrido completo vive en Misiones; el robot y la bitácora, en Mi robot.
 */
import Link from "next/link";
import { CHAPTERS, STATIONS } from "./missions";
import { Chispa } from "./Chispa";
import { useAvatarColor, useKidsProgress } from "./useKidsProgress";
import styles from "./kids.module.css";

export function KidsHome() {
  const { hydrated, statuses, next, parts, done, total } = useKidsProgress();
  const color = useAvatarColor();
  const station = next >= 0 ? STATIONS[next] : undefined;
  const chapterIdx = station ? CHAPTERS.findIndex((c) => c.code === station.chapter) : -1;
  const chapter = chapterIdx >= 0 ? CHAPTERS[chapterIdx] : undefined;
  const inProgress = next >= 0 && statuses[next] === "en-curso";

  return (
    <div className={styles.home} data-route="kids">
      <section className={styles.hero} aria-labelledby="kids-title">
        <div className={styles.robot}>
          <Chispa parts={parts} size={210} wave color={color.value} title="Chispa, tu robot" />
        </div>
        <div className={styles.heroText}>
          <p className={styles.kicker}>{chapter ? `Capítulo ${chapterIdx + 1}: ${chapter.title}` : "Todas las misiones"}</p>
          <h1 id="kids-title" className={styles.title}>
            {!hydrated ? "Cargando tu misión…" : station ? station.title : "¡Terminaste todas las misiones!"}
          </h1>
          {station ? <p className={styles.goal}>{station.goal}</p> : null}
          <p className={styles.bubble}>
            {!hydrated
              ? "Un momento…"
              : station
                ? inProgress
                  ? "¡Vamos a terminarla! Sigue donde te quedaste."
                  : done === 0
                    ? "¡Hola! Soy Chispa. Cada misión me enseña algo nuevo. ¿Empezamos?"
                    : "¡Bien hecho! Esta es tu siguiente misión."
                : "Ya puedes repasar cualquier misión o mejorar tu robot en Mi robot."}
          </p>
          {station ? (
            <Link href={station.href} className={styles.cta}>
              {inProgress ? "Continuar misión" : "Empezar misión"}
              <span className={styles.ctaSub}>{station.minutes ? `Unos ${station.minutes} minutos` : station.unit}</span>
            </Link>
          ) : (
            <Link href="/misiones" className={styles.cta}>
              Ver mis misiones
            </Link>
          )}
          <p className={styles.count}>
            {done} de {total} misiones logradas ·{" "}
            <Link href="/misiones" className={styles.quietLink}>
              Ver el mapa
            </Link>
          </p>
        </div>
      </section>
      <p className={styles.note}>Tu avance se guarda solo en este navegador.</p>
    </div>
  );
}
