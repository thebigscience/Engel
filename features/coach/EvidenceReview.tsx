"use client";
/**
 * Revisión de evidencias con rúbrica (F7-REVIEW). El coach ve las fotos y archivos de sus alumnos
 * con una URL temporal (10 min), califica cada criterio de 0 a 4 y deja un comentario que el
 * alumno lee en «Mis proyectos».
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/ui";
import type { CoachEvidenceItem } from "@/lib/coach/evidence-service";
import { levelLabel, overallScore, parseCriteria, RUBRIC_CRITERIA, RUBRIC_LEVELS, RUBRIC_VERSION, type CriteriaScores, type RubricScore } from "@/lib/coach/rubric";
import { KIND_LABEL } from "@/lib/evidence";
import { formatDate } from "./GroupAnalytics";
import { PrivateImage } from "./PrivateImage";
import { Dialog } from "./students/Dialog";
import { coachApi } from "./students/api";
import { lessonTitle } from "./useBlockPrompts";
import s from "./coach-insights.module.css";

type Filter = "pendientes" | "revisadas" | "todas";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "pendientes", label: "Sin revisar" },
  { id: "revisadas", label: "Revisadas" },
  { id: "todas", label: "Todas" },
];

export function EvidenceReview() {
  const [items, setItems] = useState<CoachEvidenceItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pendientes");
  const [open, setOpen] = useState<CoachEvidenceItem | null>(null);

  const load = useCallback(() => {
    coachApi
      .evidence()
      .then((list) => {
        setError(null);
        setItems(list);
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const shown = useMemo(
    () => (items ?? []).filter((e) => (filter === "todas" ? true : filter === "revisadas" ? e.review !== null : e.review === null)),
    [items, filter],
  );

  if (error)
    return (
      <p className={s.error} role="alert">
        {error}
      </p>
    );
  if (!items) return <p className={s.muted}>Cargando evidencias…</p>;

  return (
    <div className={s.panel}>
      <div className={s.filters} role="group" aria-label="Mostrar">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className={`btn ${filter === f.id ? "btn--primary" : "btn--secondary"}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label} ({(items ?? []).filter((e) => (f.id === "todas" ? true : f.id === "revisadas" ? e.review !== null : e.review === null)).length})
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className={s.muted}>Tus estudiantes todavía no suben evidencias. Las suben desde «Mis proyectos» con su cuenta.</p>
      ) : shown.length === 0 ? (
        <p className={s.muted}>{filter === "pendientes" ? "No hay evidencias pendientes de revisar." : "No hay evidencias en esta vista."}</p>
      ) : (
        <ul className={s.evidenceGrid}>
          {shown.map((e) => (
            <li key={e.id} className={s.evidence}>
              <div className={s.thumb}>
                <Media item={e} thumb />
              </div>
              <div className={s.evidenceBody}>
                <p className={s.evidenceTitle}>{e.student}</p>
                <p className={s.meta}>
                  {KIND_LABEL[e.kind]} · {formatDate(e.created_at)}
                  {e.lesson_id ? ` · ${lessonTitle(e.lesson_id)}` : ""}
                </p>
                {e.caption ? <p className={s.caption}>{e.caption}</p> : null}
                <div className={s.row}>
                  {e.review ? <StatusBadge tone="success">{levelLabel(e.review.score)}</StatusBadge> : <StatusBadge tone="warning">Sin revisar</StatusBadge>}
                  <button type="button" className="btn btn--secondary" onClick={() => setOpen(e)}>
                    {e.review ? "Ver o corregir" : "Revisar"}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {open ? (
        <Dialog title={`Evidencia de ${open.student}`} wide onClose={() => setOpen(null)}>
          <ReviewForm
            item={open}
            onSaved={() => {
              setOpen(null);
              load();
            }}
          />
        </Dialog>
      ) : null}
    </div>
  );
}

function Media({ item, thumb = false }: { item: CoachEvidenceItem; thumb?: boolean }) {
  if (!item.url) return <span>Archivo no disponible</span>;
  if (item.kind === "foto") return <PrivateImage src={item.url} alt={item.caption ?? `Foto de ${item.student}`} />;
  if (item.kind === "video") return <video src={item.url} controls={!thumb} muted preload="metadata" aria-label={item.caption ?? `Video de ${item.student}`} />;
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer">
      Abrir {KIND_LABEL[item.kind].toLowerCase()}
    </a>
  );
}

function ReviewForm({ item, onSaved }: { item: CoachEvidenceItem; onSaved: () => void }) {
  const [criteria, setCriteria] = useState<CriteriaScores>(() => parseCriteria(item.review?.criteria));
  const [feedback, setFeedback] = useState(item.review?.feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const overall = overallScore(criteria);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await coachApi.review(item.id, criteria, feedback);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.panel} onSubmit={submit}>
      <div className={s.preview}>
        <Media item={item} />
      </div>
      {item.caption ? <p className={s.caption}>{item.caption}</p> : null}
      <fieldset className={s.rubric}>
        <legend className="visually-hidden">Rúbrica {RUBRIC_VERSION}</legend>
        {RUBRIC_CRITERIA.map((c) => (
          <fieldset key={c.id} className={s.criterion}>
            <legend>{c.label}</legend>
            <p className={s.question}>{c.question}</p>
            <div className={s.levels}>
              {RUBRIC_LEVELS.map((l) => (
                <label key={l.value} className={s.level}>
                  <input
                    type="radio"
                    name={`c-${c.id}`}
                    value={l.value}
                    checked={criteria[c.id] === l.value}
                    onChange={() => setCriteria((prev) => ({ ...prev, [c.id]: l.value as RubricScore }))}
                  />
                  <span className={s.levelNum}>{l.value}</span>
                  <span>{l.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </fieldset>
      <div className={s.field}>
        <label htmlFor="r-comentario" className={s.label}>
          Comentario para el estudiante (opcional)
        </label>
        <textarea id="r-comentario" className={s.textarea} maxLength={2000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </div>
      {error ? (
        <p className={s.error} role="alert">
          {error}
        </p>
      ) : null}
      <div className={s.row}>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Guardando…" : "Guardar revisión"}
        </button>
        <span className={s.muted}>Nivel global: {overall === null ? "—" : `${overall} · ${levelLabel(overall)}`}</span>
      </div>
      <p className={s.muted}>Rúbrica {RUBRIC_VERSION}: propuesta inicial, pendiente de validar con los coaches.</p>
    </form>
  );
}
