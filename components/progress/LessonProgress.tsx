"use client";

/**
 * Vistas de progreso de la lección publicada en fase 1.
 * Contrato consumido (implementado en otra tarea): useProgress(ruta) → { completed, step, maxStep }.
 * `step` y `maxStep` son índices base cero; los rótulos muestran el paso en base uno.
 * Supuesto documentado: maxStep > 0 indica que la lección se empezó (volver al objetivo no
 * la reinicia); completed indica que se superó la lección. Nada aquí infiere dominio a
 * partir de clics o tiempo.
 */

import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/ui";

type LessonState = "nueva" | "en-curso" | "completada";

/** `step` se devuelve en base uno, listo para mostrarse al alumno. */
function useLessonState(route: string): { state: LessonState; step: number } {
  const { completed, step, maxStep } = useProgress(route);
  const state: LessonState = completed ? "completada" : maxStep > 0 ? "en-curso" : "nueva";
  return { state, step: step + 1 };
}

export function LessonStatusBadge({ route }: { route: string }) {
  const { state, step } = useLessonState(route);
  if (state === "completada") return <StatusBadge tone="success">Completada</StatusBadge>;
  if (state === "en-curso") {
    return (
      <StatusBadge tone="info" icon="progress">
        En curso · paso {step}
      </StatusBadge>
    );
  }
  return <StatusBadge tone="neutral">Sin empezar</StatusBadge>;
}

export function RouteProgressSummary({ route, publishedLessons }: { route: string; publishedLessons: number }) {
  const { state } = useLessonState(route);
  const done = state === "completada" ? 1 : 0;
  const pct = publishedLessons > 0 ? Math.round((done / publishedLessons) * 100) : 0;

  return (
    <div className="route-progress">
      <div className="route-progress__row">
        <span className="route-progress__label" id={`progreso-${route}`}>
          Lecciones completadas
        </span>
        <span className="route-progress__value">
          {done} <span className="muted">de {publishedLessons} publicada{publishedLessons === 1 ? "" : "s"}</span>
        </span>
      </div>
      <div
        className="meter"
        role="progressbar"
        aria-labelledby={`progreso-${route}`}
        aria-valuemin={0}
        aria-valuemax={publishedLessons}
        aria-valuenow={done}
        aria-valuetext={`${done} de ${publishedLessons}`}
      >
        <span className="meter__fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="route-progress__note">
        {state === "en-curso"
          ? "Tienes una lección a medias; el avance se cuenta al completarla."
          : "Se calcula solo con lecciones completadas en este navegador."}
      </p>
    </div>
  );
}

export function NextMissionCard({
  route,
  href,
  unitLabel,
  title,
  objective,
  minutes,
}: {
  route: string;
  href: string;
  unitLabel: string;
  title: string;
  objective: string;
  minutes: string;
}) {
  const { state, step } = useLessonState(route);
  const cta = state === "completada" ? "Repasar lección" : state === "en-curso" ? "Continuar lección" : "Empezar misión";
  const kicker =
    state === "completada"
      ? "Misión completada"
      : state === "en-curso"
        ? `Continúa donde lo dejaste · paso ${step}`
        : "Tu próxima misión";

  return (
    <article className="mission card" aria-labelledby="mision-titulo">
      <div className="mission__top">
        <p className="eyebrow">{kicker}</p>
        <LessonStatusBadge route={route} />
      </div>
      <h2 id="mision-titulo" className="mission__title">
        {title}
      </h2>
      <p className="mission__objective">{objective}</p>
      <dl className="mission__meta">
        <div>
          <dt>Unidad</dt>
          <dd>{unitLabel}</dd>
        </div>
        <div>
          <dt>Duración</dt>
          <dd>
            <Icon name="clock" size={15} /> {minutes}
          </dd>
        </div>
        <div>
          <dt>Práctica</dt>
          <dd>
            <Icon name="bolt" size={15} /> Simulador LED virtual
          </dd>
        </div>
      </dl>
      <div className="mission__actions">
        <Link href={href} className="btn btn--primary">
          {cta}
          <Icon name="arrow-right" size={18} />
        </Link>
        {state === "completada" ? (
          <p className="mission__note">Las siguientes lecciones de esta ruta se publicarán en la fase 3.</p>
        ) : null}
      </div>
    </article>
  );
}

export function CompetencyList({
  route,
  competencies,
}: {
  route: string;
  competencies: { id: string; label: string; evidence: string }[];
}) {
  const { state } = useLessonState(route);
  const hasEvidence = state === "completada";

  return (
    <ul className="competencies">
      {competencies.map((c) => (
        <li key={c.id} className="competency">
          <span className={`competency__mark ${hasEvidence ? "is-done" : ""}`} aria-hidden="true">
            <Icon name={hasEvidence ? "check" : "circle-dashed"} size={16} />
          </span>
          <div className="competency__text">
            <p className="competency__label">{c.label}</p>
            <p className="competency__evidence">{c.evidence}</p>
          </div>
          <span className="competency__state">
            {hasEvidence ? "Evidencia: lección completada" : "Sin evidencia"}
          </span>
        </li>
      ))}
    </ul>
  );
}
