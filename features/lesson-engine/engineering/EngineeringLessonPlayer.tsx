"use client";
/**
 * Reproductor Engineering con formato de libro de ciencia interactivo (SCA-05): un solo índice
 * en el margen (pasos y, dentro del paso actual, sus secciones según la disciplina, con la que
 * se está leyendo resaltada), una cabeza de página con la disciplina y la sección de la matriz,
 * y una columna de lectura donde el contenido domina. Comparte progreso, compuertas y eventos
 * con Kids (core/useLessonController).
 */
import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";
import { DISCIPLINE_NAME } from "@/content/curriculum/disciplines";
import { COMPETENCY_LABELS } from "@/content/lessons/competencies";
import { ROUTES } from "@/content/routes";
import { competencyEvidence, MASTERY_LABEL } from "@/lib/lessons/mastery";
import { readManyProgress } from "@/lib/lessons/progress";
import { allBlocks, type LessonDefinition } from "@/lib/lessons/types";
import { CheckGlyph } from "../feedback";
import { LessonLoading, LessonNotices, ResetControl } from "../core/LessonNotices";
import { useLessonController, type LessonController } from "../core/useLessonController";
import { LessonRuntimeProvider } from "../runtime";
import styles from "../engine.module.css";
import { ConceptRenderer, conceptParts, partAnchor } from "./ConceptRenderer";

export function EngineeringLessonPlayer({ lesson }: { lesson: LessonDefinition }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const c = useLessonController(lesson, headingRef);
  const routeName = ROUTES[lesson.unit.route].name;
  const exercises = allBlocks(lesson).filter((b) => b.kind === "numeric" || b.kind === "multiple-choice" || b.kind === "interactive").length;

  return (
    <div className={`${styles.player} ${styles.eng}`} data-track="engineering" data-route={lesson.unit.route}>
      <header className={styles.playerHead}>
        <nav aria-label="Ruta de navegación" className={styles.crumbs}>
          <ol>
            <li>
              <Link href="/academia">Aprender</Link>
            </li>
            <li>
              <Link href={`/academia/${lesson.unit.route}?unidad=${lesson.unit.code}`}>{routeName}</Link>
            </li>
            <li aria-current="page">{lesson.title}</li>
          </ol>
        </nav>
        <h1 className={styles.lessonTitle}>{lesson.title}</h1>
        <p className={styles.lessonSub}>{lesson.subtitle}</p>
        <ul className={styles.metaRow} aria-label="Datos de la lección">
          <li>{lesson.minutes} min</li>
          <li>{lesson.practice === "virtual-y-fisica" ? "Práctica virtual y física" : "Práctica virtual"}</li>
          <li>Contenido v{lesson.version}</li>
          <li>{exercises} actividades evaluadas</li>
        </ul>
      </header>

      <LessonNotices lesson={lesson} c={c} />

      {!c.hydrated ? (
        <LessonLoading kids={false} />
      ) : (
        <LessonRuntimeProvider lesson={lesson} progress={c.progress}>
          <div className={styles.layout}>
            <StepNav lesson={lesson} c={c} />
            <section className={styles.stage} aria-labelledby="step-heading" data-scene={c.step.scene}>
              {c.showCompletion ? (
                <Completion lesson={lesson} c={c} headingRef={headingRef} />
              ) : (
                <>
                  <p className={styles.runningHead}>
                    {c.step.discipline ? (
                      <span>
                        {DISCIPLINE_NAME[c.step.discipline]}
                        {c.step.concept ? `, sección ${c.step.concept.split("-")[0]}` : ""}
                      </span>
                    ) : null}
                    <span className={styles.stepCount}>
                      Paso {c.stepIndex + 1} de {lesson.steps.length}
                    </span>
                  </p>
                  <h2 id="step-heading" ref={headingRef} tabIndex={-1} className={styles.stepHeading}>
                    {c.step.title}
                  </h2>
                  <ConceptRenderer lessonId={lesson.id} step={c.step} />
                  <BottomNav lesson={lesson} c={c} />
                </>
              )}
            </section>
          </div>
        </LessonRuntimeProvider>
      )}
      {c.hydrated ? <ResetControl lesson={lesson} progress={c.progress} /> : null}
    </div>
  );
}

function BottomNav({ lesson, c }: { lesson: LessonDefinition; c: LessonController }) {
  const locked = c.pending.length > 0;
  const next = lesson.steps[c.stepIndex + 1];
  return (
    <div className={styles.bottomNav}>
      {c.stepIndex > 0 ? (
        <button type="button" className={styles.secondaryBtn} onClick={() => c.go(c.stepIndex - 1)}>
          Anterior
        </button>
      ) : (
        <span />
      )}
      <div className={styles.nextWrap}>
        {locked ? (
          <span className={styles.muted} id="next-reason">
            Resuelve los ejercicios de este paso para continuar.
          </span>
        ) : null}
        <button
          type="button"
          className={styles.primaryBtnLarge}
          disabled={locked}
          aria-describedby={locked ? "next-reason" : undefined}
          onClick={() => (c.isLast ? c.finish() : c.go(c.stepIndex + 1))}
        >
          {c.isLast ? (c.progress.completedAt ? "Ver resumen" : "Terminar lección") : `Siguiente: ${next?.title ?? ""}`}
        </button>
      </div>
    </div>
  );
}

/** Sección visible ahora: la última cuyo título ya pasó la parte alta de la ventana. */
function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join("|");
  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (!list.length || typeof window === "undefined") return;
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = list[0] ?? null;
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.3) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [key]);
  // Al cambiar de paso, mientras no se mide, vale la primera sección.
  return active !== null && ids.includes(active) ? active : (ids[0] ?? null);
}

function StepNav({ lesson, c }: { lesson: LessonDefinition; c: LessonController }) {
  const parts = c.showCompletion ? null : conceptParts(c.step);
  const anchors = parts?.map(({ part }) => partAnchor(c.step, part.id)) ?? [];
  const active = useActiveSection(anchors);
  return (
    <nav className={styles.stepNav} aria-label="Índice de la lección">
      <ol>
        {lesson.steps.map((st, i) => {
          const current = i === c.stepIndex;
          const ok = i <= c.progress.maxStep && c.satisfied(i) && i < c.progress.maxStep;
          const enabled = c.canEnter(i);
          return (
            <li key={st.id}>
              <button type="button" className={styles.stepLink} aria-current={current ? "step" : undefined} disabled={!enabled} onClick={() => c.go(i)} data-ok={ok ? "true" : undefined}>
                <span className={styles.stepNum} aria-hidden="true">
                  {ok ? <CheckGlyph /> : i + 1}
                </span>
                <span>{st.title}</span>
                {!enabled ? <span className={styles.srOnly}> (bloqueado)</span> : null}
              </button>
              {current && parts ? (
                <ol className={styles.tocParts} aria-label={`Secciones de ${st.title}`}>
                  {parts.map(({ part }) => {
                    const id = partAnchor(st, part.id);
                    return (
                      <li key={part.id}>
                        <a href={`#${id}`} aria-current={active === id ? "location" : undefined}>
                          {part.title}
                        </a>
                      </li>
                    );
                  })}
                </ol>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Completion({ lesson, c, headingRef }: { lesson: LessonDefinition; c: LessonController; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const progress = new Map(readManyProgress([lesson]).map((p) => [p.lessonId, p]));
  return (
    <div className={styles.completionEng}>
      <h2 ref={headingRef} tabIndex={-1} id="step-heading" className={styles.stepHeading}>
        Lección completada
      </h2>
      <p>Cada competencia se calcula solo con las actividades de esta lección. Leer no cuenta como dominio.</p>
      {lesson.competencies.length ? (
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
            {lesson.competencies.map((comp) => {
              const ev = competencyEvidence(comp, [lesson], progress);
              return (
                <tr key={comp}>
                  <th scope="row">{COMPETENCY_LABELS[comp] ?? comp}</th>
                  <td>{MASTERY_LABEL[ev.state]}</td>
                  <td>{ev.reason}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}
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
        <button type="button" className={styles.secondaryBtn} onClick={c.review}>
          Repasar pasos
        </button>
      </div>
    </div>
  );
}
