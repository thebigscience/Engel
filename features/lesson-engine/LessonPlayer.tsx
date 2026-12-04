"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { COMPETENCY_LABELS, KIDS_LESSONS, getLesson } from "@/content/lessons";
import { ROUTES } from "@/content/routes";
import { logEvent } from "@/lib/lessons/events";
import { competencyEvidence, MASTERY_LABEL } from "@/lib/lessons/mastery";
import {
  canEnter,
  dismissLessonRecovery,
  pendingInStep,
  readManyProgress,
  resetLesson,
  stepSatisfied,
  updateLesson,
  useHydrated,
  useLessonSnapshot,
  withCompleted,
  withStarted,
  withStep,
  type EngineProgress,
} from "@/lib/lessons/progress";
import { allBlocks, type LessonDefinition, type RobotPart } from "@/lib/lessons/types";
import { Chispa } from "@/features/kids/Chispa";
import { earnedParts } from "@/features/kids/missions";
import { readProgressSnapshot } from "@/lib/progress";
import { BlockView } from "./blocks";
import { CheckGlyph, FeedbackLine } from "./feedback";
import { LessonRuntimeProvider } from "./runtime";
import styles from "./engine.module.css";

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const lesson = getLesson(lessonId);
  if (!lesson) return null;
  return <Player lesson={lesson} />;
}

function Player({ lesson }: { lesson: LessonDefinition }) {
  const hydrated = useHydrated();
  const snap = useLessonSnapshot(lesson);
  const { progress } = snap;
  const kids = lesson.track === "kids";
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!hydrated || progress.startedAt) return;
    updateLesson(lesson, (p) => withStarted(p, new Date().toISOString()));
    logEvent("lesson_started", { lessonId: lesson.id, contentVersion: lesson.version });
  }, [hydrated, progress.startedAt, lesson]);

  useEffect(() => {
    if (focusTick > 0) headingRef.current?.focus();
  }, [focusTick]);

  function go(target: number) {
    if (!canEnter(lesson, progress, target)) return;
    if (target > progress.step && stepSatisfied(lesson, progress, progress.step)) {
      logEvent("step_completed", { lessonId: lesson.id, contentVersion: lesson.version }, { step: lesson.steps[progress.step]?.id ?? "" });
    }
    updateLesson(lesson, (p) => withStep(lesson, p, target, new Date().toISOString()));
    setFocusTick((n) => n + 1);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function finish() {
    const before = progress.completedAt;
    const next = updateLesson(lesson, (p) => withCompleted(lesson, p, new Date().toISOString()));
    if (!before && next.completedAt) logEvent("lesson_completed", { lessonId: lesson.id, contentVersion: lesson.version });
    setCelebrate(true);
    setFocusTick((n) => n + 1);
  }

  const step = lesson.steps[progress.step] ?? lesson.steps[0]!;
  const isLast = progress.step === lesson.steps.length - 1;
  const pending = pendingInStep(lesson, progress, progress.step);
  const routeName = ROUTES[lesson.unit.route].name;
  const showCompletion = celebrate && progress.completedAt !== null;

  return (
    <div className={`${styles.player} ${kids ? styles.kids : styles.eng}`} data-track={lesson.track} data-route={lesson.unit.route}>
      <header className={styles.playerHead}>
        <nav aria-label="Ruta de navegación" className={styles.crumbs}>
          {kids ? (
            <Link href="/?ruta=kids" className={styles.backLink}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Mapa de misiones
            </Link>
          ) : (
            <ol>
              <li>
                <Link href="/academia">Academia</Link>
              </li>
              <li>
                <Link href={`/academia/${lesson.unit.route}?unidad=${lesson.unit.code}`}>{routeName}</Link>
              </li>
              <li aria-current="page">{lesson.title}</li>
            </ol>
          )}
        </nav>
        <h1 className={styles.lessonTitle}>{lesson.title}</h1>
        {!kids ? <p className={styles.lessonSub}>{lesson.subtitle}</p> : null}
        {!kids ? (
          <ul className={styles.metaRow} aria-label="Datos de la lección">
            <li>{lesson.minutes} min</li>
            <li>Práctica virtual</li>
            <li>Contenido v{lesson.version}</li>
            <li>{allBlocks(lesson).filter((b) => b.kind === "numeric" || b.kind === "multiple-choice").length} ejercicios</li>
          </ul>
        ) : null}
      </header>

      {hydrated && snap.recovered ? (
        <div className={styles.notice} role="status">
          <FeedbackLine tone="warning">Encontramos progreso dañado o de una versión anterior y lo descartamos. La lección empieza de nuevo.</FeedbackLine>
          <button type="button" className={styles.ghostBtn} onClick={() => dismissLessonRecovery(lesson)}>
            Entendido
          </button>
        </div>
      ) : null}
      {hydrated && snap.storage === "memory" ? (
        <div className={styles.notice} role="status">
          <FeedbackLine tone="info">Este navegador no permite guardar datos. Tu avance se perderá al recargar.</FeedbackLine>
        </div>
      ) : null}

      {!hydrated ? (
        <p className={styles.loading} role="status">
          <span className={styles.spinner} aria-hidden="true" /> Cargando tu progreso…
        </p>
      ) : (
        <LessonRuntimeProvider lesson={lesson} progress={progress}>
          <div className={styles.layout}>
            {kids ? <KidsTrack lesson={lesson} progress={progress} onGo={go} /> : <StepNav lesson={lesson} progress={progress} onGo={go} />}

            <section className={styles.stage} aria-labelledby="step-heading">
              {showCompletion ? (
                <Completion lesson={lesson} headingRef={headingRef} onReview={() => setCelebrate(false)} />
              ) : (
                <>
                  <p className={styles.stepCount}>
                    {kids ? step.label : `Paso ${progress.step + 1} de ${lesson.steps.length}`}
                  </p>
                  <h2 id="step-heading" ref={headingRef} tabIndex={-1} className={styles.stepHeading}>
                    {step.title}
                  </h2>
                  <div className={styles.blocks}>
                    {step.blocks.map((b) => (
                      <BlockView key={`${lesson.id}-${b.id}`} block={b} />
                    ))}
                  </div>
                  <BottomNav lesson={lesson} progress={progress} pending={pending} isLast={isLast} onGo={go} onFinish={finish} />
                </>
              )}
            </section>
          </div>
        </LessonRuntimeProvider>
      )}

      {hydrated ? <ResetControl lesson={lesson} progress={progress} /> : null}
    </div>
  );
}

function pendingReason(kids: boolean): string {
  return kids ? "Completa la meta de esta pantalla para seguir." : "Resuelve los ejercicios de este paso para continuar.";
}

function BottomNav({
  lesson,
  progress,
  pending,
  isLast,
  onGo,
  onFinish,
}: {
  lesson: LessonDefinition;
  progress: EngineProgress;
  pending: string[];
  isLast: boolean;
  onGo: (s: number) => void;
  onFinish: () => void;
}) {
  const kids = lesson.track === "kids";
  const locked = pending.length > 0;
  const next = lesson.steps[progress.step + 1];
  return (
    <div className={styles.bottomNav}>
      {progress.step > 0 ? (
        <button type="button" className={styles.secondaryBtn} onClick={() => onGo(progress.step - 1)}>
          Anterior
        </button>
      ) : (
        <span />
      )}
      <div className={styles.nextWrap}>
        {locked ? (
          <span className={styles.muted} id="next-reason">
            {pendingReason(kids)}
          </span>
        ) : null}
        {isLast ? (
          <button type="button" className={styles.primaryBtnLarge} disabled={locked} aria-describedby={locked ? "next-reason" : undefined} onClick={onFinish}>
            {progress.completedAt ? (kids ? "Ver mi recompensa" : "Ver resumen") : kids ? "Terminar misión" : "Terminar lección"}
          </button>
        ) : (
          <button
            type="button"
            className={styles.primaryBtnLarge}
            disabled={locked}
            aria-describedby={locked ? "next-reason" : undefined}
            onClick={() => onGo(progress.step + 1)}
          >
            {kids ? "Siguiente" : `Siguiente: ${next?.title ?? ""}`}
          </button>
        )}
      </div>
    </div>
  );
}

/** Kids: el progreso de la misión es una pista de seguidor de línea con estaciones. */
function KidsTrack({ lesson, progress, onGo }: { lesson: LessonDefinition; progress: EngineProgress; onGo: (s: number) => void }) {
  return (
    <nav className={styles.kidsTrack} aria-label="Pantallas de la misión">
      <ol>
        {lesson.steps.map((s, i) => {
          const current = i === progress.step;
          const done = i < progress.maxStep || (progress.completedAt !== null && i <= progress.maxStep);
          const enabled = canEnter(lesson, progress, i);
          return (
            <li key={s.id} data-current={current ? "true" : undefined} data-done={done ? "true" : undefined}>
              <button type="button" disabled={!enabled} aria-current={current ? "step" : undefined} onClick={() => onGo(i)} className={styles.station}>
                <span className={styles.stationDot} aria-hidden="true">
                  {done ? <CheckGlyph /> : i + 1}
                </span>
                <span className={styles.stationLabel}>{s.label}</span>
                {done ? <span className={styles.srOnly}> (hecho)</span> : null}
                {!enabled ? <span className={styles.srOnly}> (bloqueado)</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepNav({ lesson, progress, onGo }: { lesson: LessonDefinition; progress: EngineProgress; onGo: (s: number) => void }) {
  return (
    <nav className={styles.stepNav} aria-label="Pasos de la lección">
      <ol>
        {lesson.steps.map((s, i) => {
          const current = i === progress.step;
          const visited = i <= progress.maxStep;
          const ok = visited && stepSatisfied(lesson, progress, i);
          const enabled = canEnter(lesson, progress, i);
          return (
            <li key={s.id}>
              <button
                type="button"
                className={styles.stepLink}
                aria-current={current ? "step" : undefined}
                disabled={!enabled}
                onClick={() => onGo(i)}
                data-ok={ok && i < progress.maxStep ? "true" : undefined}
              >
                <span className={styles.stepNum} aria-hidden="true">
                  {ok && i < progress.maxStep ? <CheckGlyph /> : i + 1}
                </span>
                <span>{s.title}</span>
                {!enabled ? <span className={styles.srOnly}> (bloqueado)</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Completion({
  lesson,
  headingRef,
  onReview,
}: {
  lesson: LessonDefinition;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onReview: () => void;
}) {
  const kids = lesson.track === "kids";
  if (kids) {
    const parts: RobotPart[] = earnedParts(readManyProgress(KIDS_LESSONS), readProgressSnapshot("kids").progress.completed);
    const reward = allBlocks(lesson).find((b) => b.kind === "robot-link" && b.reward);
    return (
      <div className={styles.completion}>
        <Chispa parts={parts} wave size={200} title="Chispa con sus piezas nuevas" />
        <h2 ref={headingRef} tabIndex={-1} id="step-heading" className={styles.stepHeading}>
          ¡Misión cumplida!
        </h2>
        {reward && reward.kind === "robot-link" && reward.reward ? <p className={styles.rewardBig}>Chispa ganó: {reward.reward.label}</p> : null}
        <div className={styles.actionsCenter}>
          <Link href="/?ruta=kids" className={styles.primaryBtnLarge}>
            Volver al mapa
          </Link>
          <button type="button" className={styles.secondaryBtn} onClick={onReview}>
            Repasar la misión
          </button>
        </div>
      </div>
    );
  }
  const progress = new Map(readManyProgress([lesson]).map((p) => [p.lessonId, p]));
  return (
    <div className={styles.completionEng}>
      <h2 ref={headingRef} tabIndex={-1} id="step-heading" className={styles.stepHeading}>
        Lección completada
      </h2>
      <p>Cada competencia se calcula solo con los ejercicios de esta lección. Leer no cuenta como dominio.</p>
      <table className={styles.dataTable}>
        <caption className={styles.srOnly}>Evidencia por competencia</caption>
        <thead>
          <tr>
            <th scope="col">Competencia</th>
            <th scope="col">Estado</th>
            <th scope="col">Evidencia</th>
          </tr>
        </thead>
        <tbody>
          {lesson.competencies.map((c) => {
            const ev = competencyEvidence(c, [lesson], progress);
            return (
              <tr key={c}>
                <th scope="row">{COMPETENCY_LABELS[c] ?? c}</th>
                <td>{MASTERY_LABEL[ev.state]}</td>
                <td>{ev.reason}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {lesson.references.length ? (
        <div>
          <h3 className={styles.h4}>Referencias</h3>
          <ul className={styles.plainList}>
            {lesson.references.map((r) => (
              <li key={r.label}>
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer noopener">
                    {r.label}
                  </a>
                ) : (
                  r.label
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className={styles.actions}>
        <Link href={`/academia/${lesson.unit.route}?unidad=${lesson.unit.code}`} className={styles.primaryBtnLarge}>
          Volver a la ruta
        </Link>
        <button type="button" className={styles.secondaryBtn} onClick={onReview}>
          Repasar pasos
        </button>
      </div>
    </div>
  );
}

function ResetControl({ lesson, progress }: { lesson: LessonDefinition; progress: EngineProgress }) {
  const [confirming, setConfirming] = useState(false);
  if (!progress.startedAt) return null;
  return (
    <footer className={styles.resetBar}>
      <span className={styles.muted}>Tu avance se guarda solo en este navegador.</span>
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
