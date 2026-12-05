"use client";

/**
 * Inicio Kids: la siguiente misión domina la pantalla, con la escena de su estación (o la
 * ilustración propia de la misión), una frase de objetivo y un solo botón. Engel es la anfitriona:
 * saluda una vez (animación corta, se detiene sola y respeta el movimiento reducido) y dice qué
 * toca. Debajo, de forma discreta, el avance en el mapa y las piezas de tu robot. El robot que se
 * construye es «tu robot» (Chispa), no Engel.
 */
import Link from "next/link";
import type { CSSProperties } from "react";
import { Illustration } from "@/features/lesson-engine/illustrations";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { CHAPTERS, PARTS, PLACE_COLOR, STATIONS } from "./missions";
import { Chispa } from "./Chispa";
import { PlaceGlyph, PlaceScene } from "./places";
import { useAvatarColor, useKidsProgress } from "./useKidsProgress";
import s from "./home.module.css";

export function KidsHome() {
  const { hydrated, statuses, next, parts, done, total } = useKidsProgress();
  const color = useAvatarColor();
  const station = next >= 0 ? STATIONS[next] : undefined;
  const chapterIdx = station ? CHAPTERS.findIndex((c) => c.code === station.chapter) : CHAPTERS.length - 1;
  const chapter = CHAPTERS[chapterIdx] ?? CHAPTERS[0]!;
  const inProgress = next >= 0 && statuses[next] === "en-curso";
  const ownArt = station?.illustration && station.illustration !== "chispa-hello" ? station.illustration : undefined;
  const missionInChapter = station ? chapter.stations.findIndex((x) => x.id === station.id) + 1 : 0;

  const line = !hydrated
    ? "Un momento…"
    : !station
      ? "¡Terminaste todas las misiones! Puedes repasar cualquiera o probar tu robot."
      : inProgress
        ? "¡Vamos a terminarla! Sigue donde te quedaste."
        : done === 0
          ? "¡Hola! Soy Engel. Te acompaño mientras construyes tu robot. ¿Empezamos?"
          : "¡Bien hecho! Esta es tu siguiente misión.";

  return (
    <div className={s.page} data-route="kids" style={{ "--place": PLACE_COLOR[chapter.kind] } as CSSProperties}>
      <section className={s.hero} aria-labelledby="kids-title">
        <div className={s.host}>
          <LearningMascot
            character="engel"
            state={!station ? "celebration" : inProgress ? "explaining" : done === 0 ? "greeting" : "success"}
            size="hero"
            animated={hydrated}
            cycles={1}
            priority
            layout="auto"
            message={line}
            className={s.engel}
          />
        </div>
        <div className={s.art}>
          {ownArt ? (
            <div className={s.ownArt}>
              <Illustration id={ownArt} />
            </div>
          ) : (
            <PlaceScene kind={chapter.kind} />
          )}
        </div>
        <div className={s.text}>
          <p className={s.place}>
            <PlaceGlyph kind={chapter.kind} size={30} />
            <span>
              {chapter.place}
              {station ? <span className={s.placeStep}>, misión {missionInChapter} de {chapter.stations.length}</span> : null}
            </span>
          </p>
          <h1 id="kids-title" className={s.title}>
            {!hydrated ? "Preparando tu misión…" : station ? station.title : "¡Recorrido completo!"}
          </h1>
          {station ? <p className={s.goal}>{station.goal}</p> : null}
          {station ? (
            <Link href={station.href} className={s.cta}>
              <span>{inProgress ? "Continuar misión" : "Empezar misión"}</span>
              <span className={s.ctaSub}>{station.minutes ? `Unos ${station.minutes} minutos` : station.unit}</span>
            </Link>
          ) : (
            <Link href="/misiones" className={s.cta}>
              <span>Ver mis misiones</span>
            </Link>
          )}
        </div>
      </section>

      <div className={s.secondary}>
        <section className={s.card} aria-labelledby="kids-mapa">
          <h2 id="kids-mapa" className={s.cardTitle}>
            Tu recorrido
          </h2>
          <ol className={s.stops} aria-label="Estaciones del recorrido">
            {CHAPTERS.map((c, i) => {
              const n = c.stations.filter((x) => statuses[STATIONS.indexOf(x)] === "completada").length;
              const state = n === c.stations.length ? "done" : i === chapterIdx ? "here" : "ahead";
              return (
                <li key={c.code} data-state={state} style={{ "--place": PLACE_COLOR[c.kind] } as CSSProperties} title={c.place}>
                  <span className={s.srOnly}>
                    {c.place}: {n} de {c.stations.length}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className={s.count}>
            {done} de {total} misiones logradas
          </p>
          <Link href="/misiones" className={s.cardLink}>
            Ver el mapa
          </Link>
        </section>

        <section className={s.card} aria-labelledby="kids-robot">
          <div className={s.robotRow}>
            <Chispa parts={parts} size={84} color={color.value} />
            <div>
              <h2 id="kids-robot" className={s.cardTitle}>
                Tu robot
              </h2>
              <p className={s.count}>
                {parts.length} de {PARTS.length} piezas ganadas
              </p>
            </div>
          </div>
          <Link href="/mi-robot" className={s.cardLink}>
            Ver mi robot
          </Link>
        </section>
      </div>
    </div>
  );
}
