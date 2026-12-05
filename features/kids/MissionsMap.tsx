"use client";

/**
 * Misiones Kids: el recorrido dibujado como una pista de seguidor de línea que pasa por nueve
 * estaciones, cada una con su edificio (fábrica de robots, laboratorio de electricidad, taller de
 * motores…). Tu robot espera en la estación
 * actual. Al elegir una estación se abren sus misiones; nunca se muestran los 98 conceptos.
 *
 * Accesibilidad: cada estación es un botón con nombre completo y estado; el dibujo de la pista
 * es decorativo. El panel del capítulo se anuncia con aria-live discreto.
 */
import Link from "next/link";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { useState, type CSSProperties } from "react";
import { CHAPTERS, PLACE_COLOR, STATIONS, type StationStatus } from "./missions";
import { prefersReducedMotion } from "@/features/lesson-engine/core/useLessonController";
import { PlaceBuilding, PlaceGlyph } from "./places";
import { useKidsProgress } from "./useKidsProgress";
import s from "./map.module.css";

const STATUS_TEXT: Record<StationStatus, string> = {
  completada: "¡Lograda!",
  "en-curso": "A medias",
  nueva: "Nueva",
};

/**
 * Posiciones de las estaciones en dos geometrías: horizontal (pantallas anchas, viewBox 1000×440)
 * y vertical (teléfono y tableta, viewBox 360×1100). La pista une los puntos con curvas suaves.
 */
const H = [
  [90, 96],
  [300, 70],
  [510, 112],
  [720, 74],
  [910, 136],
  [790, 300],
  [570, 332],
  [350, 298],
  [130, 330],
] as const;
const V = [
  [86, 70],
  [274, 180],
  [92, 300],
  [272, 420],
  [92, 540],
  [274, 660],
  [92, 780],
  [272, 900],
  [180, 1020],
] as const;

function trackPath(pts: readonly (readonly [number, number])[], horizontal: boolean): string {
  let d = `M${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    if (horizontal) {
      // En el giro de fila la pista baja en curva amplia; en la fila, ondula.
      const turn = Math.abs(y1 - y0) > 120;
      const k = turn ? 150 : (x1 - x0) * 0.5;
      d += turn ? ` C${x0 + 120} ${y0} ${x1 + 120} ${y1} ${x1} ${y1}` : ` C${x0 + k} ${y0} ${x1 - k} ${y1} ${x1} ${y1}`;
    } else {
      d += ` C${x0} ${y0 + 70} ${x1} ${y1 - 70} ${x1} ${y1}`;
    }
  }
  return d;
}

/** Parte de la pista ya recorrida: hasta la estación actual. */
function partialPath(pts: readonly (readonly [number, number])[], horizontal: boolean, upTo: number): string {
  return upTo <= 0 ? "" : trackPath(pts.slice(0, upTo + 1), horizontal);
}

function Track({ horizontal, reached }: { horizontal: boolean; reached: number }) {
  const pts = horizontal ? H : V;
  const vb = horizontal ? "0 0 1000 440" : "0 0 360 1100";
  const d = trackPath(pts, horizontal);
  const done = partialPath(pts, horizontal, reached);
  return (
    <svg className={horizontal ? s.trackH : s.trackV} viewBox={vb} aria-hidden="true" focusable="false">
      {/* Tapete y cinta: la pista es literalmente una pista de seguidor de línea. */}
      <path d={d} className={s.tape} />
      {done ? <path d={done} className={s.tapeDone} /> : null}
      <path d={d} className={s.line} />
    </svg>
  );
}

/** Tu robot visto desde arriba: espera en la estación actual. */
function RobotToken() {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" className={s.token}>
      <rect x="4" y="9" width="6" height="14" rx="2" fill="var(--k-ink)" />
      <rect x="30" y="9" width="6" height="14" rx="2" fill="var(--k-ink)" />
      <rect x="8" y="5" width="24" height="26" rx="8" fill="var(--action)" stroke="var(--k-ink)" strokeWidth="2.5" />
      <rect x="14" y="31" width="12" height="5" rx="2" fill="var(--k-ink)" />
      <circle cx="16" cy="15" r="2.4" fill="var(--k-paper)" />
      <circle cx="24" cy="15" r="2.4" fill="var(--k-paper)" />
    </svg>
  );
}

export function MissionsMap() {
  const { hydrated, statuses, next, chapter: current, done, total } = useKidsProgress();
  const statusOf = (id: string) => statuses[STATIONS.findIndex((st) => st.id === id)] ?? "nueva";
  const currentIdx = Math.max(0, CHAPTERS.findIndex((c) => c.code === current));
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked ?? currentIdx;
  const chapter = CHAPTERS[selected] ?? CHAPTERS[0]!;

  return (
    <div className={s.page} data-route="kids">
      <header className={s.head}>
        <h1 className={s.title}>Tus misiones</h1>
        <p className={s.lead}>
          {CHAPTERS.length} estaciones para construir y programar tu robot seguidor de línea.{" "}
          <strong>
            {done} de {total} misiones logradas.
          </strong>
        </p>
      </header>

      <div className={s.layout}>
        <div className={s.map}>
          <Track horizontal reached={hydrated ? currentIdx : 0} />
          <Track horizontal={false} reached={hydrated ? currentIdx : 0} />
          <ol className={s.stations} aria-label="Estaciones del recorrido">
            {CHAPTERS.map((c, i) => {
              const st = c.stations.map((x) => statusOf(x.id));
              const n = st.filter((x) => x === "completada").length;
              const complete = n === c.stations.length;
              const here = hydrated && i === currentIdx;
              const style = {
                "--xh": `${(H[i]![0] / 1000) * 100}%`,
                "--yh": `${(H[i]![1] / 440) * 100}%`,
                "--xv": `${(V[i]![0] / 360) * 100}%`,
                "--yv": `${(V[i]![1] / 1100) * 100}%`,
                "--place": PLACE_COLOR[c.kind],
              } as CSSProperties;
              return (
                <li key={c.code} className={s.station} style={style} data-state={complete ? "done" : here ? "here" : n > 0 ? "started" : "ahead"}>
                  <button
                    type="button"
                    className={s.stationBtn}
                    aria-pressed={i === selected}
                    aria-controls="capitulo"
                    onClick={() => {
                      setPicked(i);
                      // En teléfono el panel queda debajo del mapa: se lleva a la vista.
                      if (window.matchMedia("(max-width: 699.98px)").matches) {
                        document.getElementById("capitulo")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
                      }
                    }}
                  >
                    <span className={s.badge}>
                      <PlaceBuilding kind={c.kind} />
                      {complete ? (
                        <span className={s.tick} aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="16" height="16">
                            <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      ) : null}
                      {here ? <RobotToken /> : null}
                    </span>
                    <span className={s.placeName}>{c.place}</span>
                    <span className={s.placeCount}>
                      {n} de {c.stations.length}
                      <span className={s.srOnly}>
                        {" "}
                        misiones logradas. {c.title}.{here ? " Aquí está tu robot." : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <section id="capitulo" className={s.panel} aria-labelledby="capitulo-titulo" aria-live="polite" style={{ "--place": PLACE_COLOR[chapter.kind] } as CSSProperties}>
          <div className={s.panelHead}>
            <PlaceGlyph kind={chapter.kind} size={56} />
            <div>
              <p className={s.panelPlace}>
                {chapter.place}, estación {selected + 1} de {CHAPTERS.length}
              </p>
              <h2 id="capitulo-titulo" className={s.panelTitle}>
                {chapter.title}
              </h2>
            </div>
          </div>
          {/* Engel plantea la pregunta de la estación; el texto es el mismo que antes. */}
          <LearningMascot character="engel" state="curious" size={72} message={chapter.question} className={s.question} />
          <ol className={s.missions} aria-label={`Misiones de ${chapter.place}`}>
            {chapter.stations.map((m, i) => {
              const status = statusOf(m.id);
              const isNext = hydrated && STATIONS[next]?.id === m.id;
              return (
                <li key={m.id} data-status={status} data-next={isNext ? "true" : undefined}>
                  <Link href={m.href} className={s.mission} aria-current={isNext ? "step" : undefined}>
                    <span className={s.missionNum} aria-hidden="true">
                      {status === "completada" ? (
                        <svg viewBox="0 0 24 24" width="22" height="22">
                          <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className={s.missionBody}>
                      <span className={s.missionTitle}>{m.title}</span>
                      <span className={s.missionGoal}>{m.goal}</span>
                      <span className={s.missionMeta}>
                        <span className={s.status} data-status={status}>
                          {isNext ? "Tu siguiente misión" : STATUS_TEXT[status]}
                        </span>
                        {m.minutes ? <span>{m.minutes} min</span> : null}
                        {m.reward ? <span>Pieza nueva: {m.reward.label}</span> : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <p className={s.note}>Las misiones con actividades físicas se hacen con un adulto. Tu avance se guarda en este navegador.</p>
    </div>
  );
}
