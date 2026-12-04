"use client";

/**
 * Inicio Kids: mapa de misiones dibujado como una pista de seguidor de línea.
 * El alumno ve de inmediato qué hacer (la siguiente misión), cómo empezar (un botón) y
 * cómo saber si lo logró (estaciones con palomita y piezas nuevas para Chispa).
 * Sin métricas decorativas: todo sale del progreso guardado en este navegador.
 */
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { KIDS_LESSONS } from "@/content/lessons";
import { useHydrated, useManyProgress } from "@/lib/lessons/progress";
import { useProgress } from "@/lib/progress";
import { readKey, subscribeStorage, writeKey, emitStorageChange } from "@/lib/storage";
import { Chispa } from "./Chispa";
import { earnedParts, nextStation, STATIONS, stationStatus, type StationStatus } from "./missions";
import styles from "./kids.module.css";

const AVATAR_KEY = "robotics-academy:kids:avatar-color:v1";
const COLORS = [
  { id: "coral", label: "Coral", value: "var(--kids)" },
  { id: "azul", label: "Azul", value: "#60a5fa" },
  { id: "verde", label: "Verde", value: "#4ade80" },
  { id: "morado", label: "Morado", value: "#c4b5fd" },
] as const;

function useAvatarColor(): [string, (id: string) => void] {
  const id = useSyncExternalStore(
    subscribeStorage,
    () => readKey(AVATAR_KEY) ?? "coral",
    () => "coral",
  );
  const set = (next: string) => {
    writeKey(AVATAR_KEY, next);
    emitStorageChange();
  };
  return [COLORS.some((c) => c.id === id) ? id : "coral", set];
}

const STATUS_TEXT: Record<StationStatus, string> = {
  completada: "¡Lograda!",
  "en-curso": "A medias",
  nueva: "Nueva",
  proximamente: "Próximamente",
};

export function KidsHome() {
  const hydrated = useHydrated();
  const engine = useManyProgress(KIDS_LESSONS);
  const legacy = useProgress("kids");
  const [colorId, setColor] = useAvatarColor();
  const color = COLORS.find((c) => c.id === colorId)?.value ?? "var(--kids)";

  const engineMap = new Map(engine.map((p) => [p.lessonId, p]));
  const legacyState = { completed: legacy.completed, started: legacy.maxStep > 0 || legacy.prediction !== null };
  const statuses = STATIONS.map((s) => stationStatus(s, engineMap, legacyState));
  const nextIdx = nextStation(statuses);
  const next = nextIdx >= 0 ? STATIONS[nextIdx] : undefined;
  const parts = earnedParts(engine, legacy.completed);
  const available = STATIONS.filter((s) => s.kind !== "future").length;
  const done = statuses.filter((s) => s === "completada").length;

  return (
    <div className={styles.home} data-route="kids">
      <section className={styles.hero} aria-labelledby="kids-title">
        <div className={styles.robot}>
          <Chispa parts={hydrated ? parts : []} size={210} wave color={color} title="Chispa, tu robot" />
          <div role="radiogroup" aria-label="Color de Chispa" className={styles.colors}>
            {COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={colorId === c.id}
                aria-label={c.label}
                className={styles.swatch}
                style={{ background: c.value }}
                onClick={() => setColor(c.id)}
              />
            ))}
          </div>
        </div>
        <div className={styles.heroText}>
          <h1 id="kids-title" className={styles.title}>
            Tu mapa de misiones
          </h1>
          <p className={styles.bubble}>
            {!hydrated
              ? "Cargando tu mapa…"
              : next
                ? statuses[nextIdx] === "en-curso"
                  ? `¡Vamos a terminar “${next.title}”!`
                  : done === 0
                    ? "¡Hola! Soy Chispa. Cada misión me da una pieza nueva. ¿Empezamos?"
                    : `¡Bien hecho! Sigue con “${next.title}”.`
                : "¡Terminaste todas las misiones publicadas! Pronto habrá más."}
          </p>
          {next?.href ? (
            <Link href={next.href} className={styles.cta}>
              {statuses[nextIdx] === "en-curso" ? "Continuar misión" : "Empezar misión"}
              <span className={styles.ctaSub}>{next.title}</span>
            </Link>
          ) : null}
          <p className={styles.count}>
            {done} de {available} misiones logradas
          </p>
        </div>
      </section>

      <section aria-labelledby="mapa" className={styles.mapSection}>
        <h2 id="mapa" className={styles.srOnly}>
          Estaciones del mapa
        </h2>
        <ol className={styles.track}>
          {STATIONS.map((s, i) => {
            const status = statuses[i]!;
            const isNext = i === nextIdx;
            const content = (
              <>
                <span className={styles.node} aria-hidden="true">
                  {status === "completada" ? (
                    <svg viewBox="0 0 24 24" width="26" height="26">
                      <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : status === "proximamente" ? (
                    <svg viewBox="0 0 24 24" width="22" height="22">
                      <rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className={styles.stationBody}>
                  <span className={styles.stationUnit}>{s.unit}</span>
                  <span className={styles.stationTitle}>{s.title}</span>
                  <span className={styles.stationGoal}>{s.goal}</span>
                  <span className={styles.stationMeta}>
                    <span className={styles.status} data-status={status}>
                      {STATUS_TEXT[status]}
                    </span>
                    {s.minutes ? <span>{s.minutes} min</span> : null}
                    {s.reward ? <span>Pieza: {s.reward.label}</span> : null}
                  </span>
                </span>
              </>
            );
            return (
              <li key={s.id} className={styles.station} data-status={status} data-next={isNext ? "true" : undefined} data-side={i % 2 ? "right" : "left"}>
                {s.href ? (
                  <Link href={s.href} className={styles.stationCard} aria-current={isNext ? "step" : undefined}>
                    {content}
                  </Link>
                ) : (
                  <div className={styles.stationCard} aria-disabled="true">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <p className={styles.note}>
        Tu avance se guarda solo en este navegador. Las misiones con candado se publicarán después de revisarlas con tu coach.
      </p>
    </div>
  );
}
