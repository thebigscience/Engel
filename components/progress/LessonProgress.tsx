"use client";

/**
 * Vistas de progreso del inicio: el contador y la siguiente misión cuentan todo el
 * recorrido publicado (lección de fase 1 + lecciones del motor, content/lessons/route-path.ts);
 * la insignia y las competencias siguen ligadas a la lección de fase 1.
 * Contrato consumido (implementado en otra tarea): useProgress(ruta) → { completed, step, maxStep }.
 * `step` y `maxStep` son índices base cero; los rótulos muestran el paso en base uno.
 * Supuesto documentado: maxStep > 0 indica que la lección se empezó (volver al objetivo no
 * la reinicia); completed indica que se superó la lección. Nada aquí infiere dominio a
 * partir de clics o tiempo.
 */

import Link from "next/link";
import { ROUTE_PATHS, pathProgress, type PathStatus } from "@/content/lessons/route-path";
import type { RouteId } from "@/content/routes";
import { useManyProgress } from "@/lib/lessons/progress";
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

/** Estado de cada lección del recorrido publicado de la ruta (fase 1 + motor). */
export function useRoutePath(route: RouteId) {
  const path = ROUTE_PATHS[route];
  const legacy = useProgress(route);
  const engine = useManyProgress(path.engineLessons);
  const byId = new Map(engine.map((p) => [p.lessonId, p]));
  const statuses: PathStatus[] = path.items.map((item) => {
    if (item.kind === "legacy") return legacy.completed ? "completada" : legacy.maxStep > 0 ? "en-curso" : "nueva";
    const p = byId.get(item.id);
    return p?.completedAt ? "completada" : p?.startedAt ? "en-curso" : "nueva";
  });
  return { items: path.items, statuses, ...pathProgress(statuses) };
}

export function RouteProgressSummary({ route }: { route: RouteId }) {
  const { done, total, next, statuses } = useRoutePath(route);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="route-progress">
      <div className="route-progress__row">
        <span className="route-progress__label" id={`progreso-${route}`}>
          Lecciones completadas
        </span>
        <span className="route-progress__value">
          {done} <span className="muted">de {total} publicada{total === 1 ? "" : "s"}</span>
        </span>
      </div>
      <div
        className="meter"
        role="progressbar"
        aria-labelledby={`progreso-${route}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} de ${total}`}
      >
        <span className="meter__fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="route-progress__note">
        {next >= 0 && statuses[next] === "en-curso"
          ? "Tienes una lección a medias; el avance se cuenta al completarla."
          : "Se calcula solo con lecciones completadas en este navegador."}
      </p>
    </div>
  );
}

const STATUS_BADGE: Record<PathStatus, { tone: "success" | "info" | "neutral"; text: string }> = {
  completada: { tone: "success", text: "Completada" },
  "en-curso": { tone: "info", text: "En curso" },
  nueva: { tone: "neutral", text: "Sin empezar" },
};

export function NextMissionCard({ route }: { route: RouteId }) {
  const { items, statuses, next, total } = useRoutePath(route);

  if (next < 0) {
    return (
      <article className="mission card" aria-labelledby="mision-titulo">
        <div className="mission__top">
          <p className="eyebrow">Ruta al día</p>
          <StatusBadge tone="success">Completada</StatusBadge>
        </div>
        <h2 id="mision-titulo" className="mission__title">
          Completaste las {total} lecciones publicadas
        </h2>
        <p className="mission__objective">Las siguientes unidades se publicarán pronto. Mientras tanto, repasa en el mapa o practica en las arenas.</p>
        <div className="mission__actions">
          <Link href={`/academia/${route}`} className="btn btn--primary">
            Ver mapa de la ruta
            <Icon name="arrow-right" size={18} />
          </Link>
        </div>
      </article>
    );
  }

  const item = items[next]!;
  const state = statuses[next]!;
  const cta = state === "en-curso" ? "Continuar lección" : "Empezar misión";
  const kicker = state === "en-curso" ? "Continúa donde lo dejaste" : "Tu próxima misión";
  const badge = STATUS_BADGE[state];

  return (
    <article className="mission card" aria-labelledby="mision-titulo">
      <div className="mission__top">
        <p className="eyebrow">{kicker}</p>
        <StatusBadge tone={badge.tone} icon={state === "en-curso" ? "progress" : undefined}>
          {badge.text}
        </StatusBadge>
      </div>
      <h2 id="mision-titulo" className="mission__title">
        {item.title}
      </h2>
      <p className="mission__objective">{item.objective}</p>
      <dl className="mission__meta">
        <div>
          <dt>Unidad</dt>
          <dd>{item.unitLabel}</dd>
        </div>
        <div>
          <dt>Duración</dt>
          <dd>
            <Icon name="clock" size={15} /> {item.minutes}
          </dd>
        </div>
        <div>
          <dt>Práctica</dt>
          <dd>
            <Icon name="bolt" size={15} /> {item.practice}
          </dd>
        </div>
      </dl>
      <div className="mission__actions">
        <Link href={item.href} className="btn btn--primary">
          {cta}
          <Icon name="arrow-right" size={18} />
        </Link>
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
