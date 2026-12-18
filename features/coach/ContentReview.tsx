"use client";
/**
 * Revisión de contenido: un docente, especialista o coach abre cada lección, revisa la lista de
 * comprobación y deja su veredicto. Va directo a Supabase con su sesión (RLS: solo coaches y
 * administradores; cada quien edita la suya). «Descargar revisiones» genera el JSON que se
 * registra en content/curriculum/reviews.ts.
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/ui";
import { OUTLINES } from "@/content/lessons/outlines";
import { ROUTES, type RouteId } from "@/content/routes";
import type { LessonOutline } from "@/lib/lessons/outline";
import {
  exportReviews,
  lessonReviewState,
  parseChecks,
  REVIEW_CHECKS,
  REVIEW_NOTES_MAX,
  REVIEWER_ROLES,
  validateReviewDraft,
  VERDICT_LABEL,
  type ContentReviewRow,
  type ReviewDraft,
} from "@/lib/content-review";
import { getSupabase, useSession } from "@/lib/supabase/client";
import { Dialog } from "./students/Dialog";
import s from "./coach-insights.module.css";

type Filter = "todas" | "sin-revisar" | "cambios" | "aprobada";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "sin-revisar", label: "Sin revisar" },
  { id: "cambios", label: "Con cambios pedidos" },
  { id: "aprobada", label: "Aprobadas" },
  { id: "todas", label: "Todas" },
];
const STATE_BADGE = {
  "sin-revisar": { tone: "neutral", label: "Sin revisar" },
  cambios: { tone: "warning", label: "Necesita cambios" },
  aprobada: { tone: "success", label: "Aprobada" },
} as const;

const SELECT = "id, lesson_id, lesson_version, reviewer_id, reviewer_role, verdict, checks, notes, created_at, updated_at";

export function ContentReview() {
  const { configured, ready, session } = useSession();
  if (!ready) return <p className={s.muted}>Comprobando tu sesión…</p>;
  if (!configured || !session) return <p className={s.muted}>La revisión de contenido necesita una cuenta de coach en línea.</p>;
  return <ReviewBoard userId={session.user.id} />;
}

function ReviewBoard({ userId }: { userId: string }) {
  const [rows, setRows] = useState<ContentReviewRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [route, setRoute] = useState<RouteId>("line");
  const [filter, setFilter] = useState<Filter>("sin-revisar");
  const [open, setOpen] = useState<LessonOutline | null>(null);

  useEffect(() => {
    let alive = true;
    const db = getSupabase();
    if (!db) return;
    void db
      .from("content_reviews")
      .select(SELECT)
      .then(({ data, error: e }) => {
        if (!alive) return;
        if (e) setError("No se pudieron cargar las revisiones. Si la tabla no existe, falta aplicar la migración 20261218000300_content_reviews.");
        else {
          setError(null);
          setRows((data ?? []) as ContentReviewRow[]);
        }
      });
    return () => {
      alive = false;
    };
  }, [version]);

  const byLesson = useMemo(() => {
    const m = new Map<string, ContentReviewRow[]>();
    for (const r of rows ?? []) m.set(r.lesson_id, [...(m.get(r.lesson_id) ?? []), r]);
    return m;
  }, [rows]);

  const lessons = useMemo(() => OUTLINES.filter((l) => l.routes.includes(route)), [route]);
  const stateOf = (l: LessonOutline) => lessonReviewState(byLesson.get(l.id) ?? [], l.version);
  const shown = lessons.filter((l) => filter === "todas" || stateOf(l) === filter);
  const unitTitle = (l: LessonOutline) => ROUTES[l.unit.route]?.units.find((u) => u.code === l.unit.code)?.title ?? l.unit.code;
  const done = lessons.filter((l) => stateOf(l) !== "sin-revisar").length;

  if (error)
    return (
      <p className={s.error} role="alert">
        {error}
      </p>
    );
  if (!rows) return <p className={s.muted}>Cargando revisiones…</p>;

  return (
    <div className={s.panel}>
      <div className={s.controls}>
        <div className={s.field}>
          <label htmlFor="rv-ruta" className={s.label}>
            Ruta
          </label>
          <select id="rv-ruta" className="select" value={route} onChange={(e) => setRoute(e.target.value as RouteId)}>
            {(["kids", "line", "maze"] as const).map((r) => (
              <option key={r} value={r}>
                {ROUTES[r].name}
              </option>
            ))}
          </select>
        </div>
        <div className={s.filters} role="group" aria-label="Mostrar">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className={`btn ${filter === f.id ? "btn--primary" : "btn--secondary"}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--secondary" disabled={!rows.length} onClick={() => downloadJson(exportReviews(rows), "revisiones-de-contenido.json")}>
          Descargar revisiones
        </button>
      </div>
      <p className={s.muted}>
        {done} de {lessons.length} lecciones de esta ruta tienen al menos una revisión. Cada revisión es la opinión de una persona: la plataforma no aprueba nada por su cuenta.
      </p>
      {shown.length === 0 ? (
        <p className={s.muted}>No hay lecciones en esta vista.</p>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Lección</th>
                <th scope="col">Unidad</th>
                <th scope="col" className={s.num}>
                  Min
                </th>
                <th scope="col">Estado</th>
                <th scope="col">
                  <span className="visually-hidden">Acción</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => {
                const st = STATE_BADGE[stateOf(l)];
                const mine = (byLesson.get(l.id) ?? []).some((r) => r.reviewer_id === userId);
                return (
                  <tr key={l.id}>
                    <td>{l.title}</td>
                    <td>{unitTitle(l)}</td>
                    <td className={s.num}>{l.minutes}</td>
                    <td>
                      <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                      {byLesson.get(l.id)?.length ? <span className={s.meta}> · {byLesson.get(l.id)!.length} rev.</span> : null}
                    </td>
                    <td>
                      <button type="button" className="btn btn--secondary" onClick={() => setOpen(l)}>
                        {mine ? "Ver o corregir" : "Revisar"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {open ? (
        <Dialog title={open.title} wide onClose={() => setOpen(null)}>
          <ReviewForm
            lesson={open}
            others={(byLesson.get(open.id) ?? []).filter((r) => r.reviewer_id !== userId)}
            mine={(byLesson.get(open.id) ?? []).find((r) => r.reviewer_id === userId) ?? null}
            userId={userId}
            onSaved={() => {
              setOpen(null);
              setVersion((v) => v + 1);
            }}
          />
        </Dialog>
      ) : null}
    </div>
  );
}

function ReviewForm({
  lesson,
  mine,
  others,
  userId,
  onSaved,
}: {
  lesson: LessonOutline;
  mine: ContentReviewRow | null;
  others: ContentReviewRow[];
  userId: string;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<ReviewDraft>(() => ({
    role: mine?.reviewer_role ?? "",
    verdict: mine?.verdict ?? "",
    checks: parseChecks(mine?.checks),
    notes: mine?.notes ?? "",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const outdated = mine && mine.lesson_version !== lesson.version;

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const v = validateReviewDraft(draft);
    if (!v.ok) return setError(v.error);
    const db = getSupabase();
    if (!db) return;
    setBusy(true);
    setError(null);
    const { error: e } = await db.from("content_reviews").upsert(
      {
        lesson_id: lesson.id,
        lesson_version: lesson.version,
        reviewer_id: userId,
        reviewer_role: v.role,
        verdict: v.verdict,
        checks: draft.checks,
        notes: v.notes,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "lesson_id,reviewer_id" },
    );
    setBusy(false);
    if (e) return setError("No se pudo guardar la revisión. Revisa tu conexión e inténtalo de nuevo.");
    onSaved();
  }

  return (
    <form className={s.panel} onSubmit={(e) => void submit(e)}>
      <p className={s.caption}>{lesson.subtitle}</p>
      <p className={s.meta}>
        Versión {lesson.version} · {lesson.minutes} min ·{" "}
        <Link href={`/lecciones/${lesson.id}`} target="_blank" rel="noopener">
          Abrir la lección en otra pestaña
        </Link>
      </p>
      {outdated ? <p className={s.error}>Tu revisión anterior es de la versión {mine.lesson_version}. Revisa la versión actual antes de guardar.</p> : null}
      <div className={s.field}>
        <label htmlFor="rv-rol" className={s.label}>
          Revisas como
        </label>
        <select id="rv-rol" className="select" value={draft.role} onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value as ReviewDraft["role"] }))}>
          <option value="">Elige un rol</option>
          {REVIEWER_ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      <fieldset className={s.criterion}>
        <legend>Lista de comprobación</legend>
        {REVIEW_CHECKS.map((c) => (
          <label key={c.id} className={s.row}>
            <input type="checkbox" checked={draft.checks[c.id] === true} onChange={(e) => setDraft((d) => ({ ...d, checks: { ...d.checks, [c.id]: e.target.checked } }))} />
            <span>
              <strong>{c.label}.</strong> <span className={s.question}>{c.question}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className={s.criterion}>
        <legend>Veredicto</legend>
        <div className={s.row}>
          {(["aprobado", "cambios"] as const).map((v) => (
            <label key={v} className={s.row}>
              <input type="radio" name="rv-veredicto" value={v} checked={draft.verdict === v} onChange={() => setDraft((d) => ({ ...d, verdict: v }))} />
              {VERDICT_LABEL[v]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className={s.field}>
        <label htmlFor="rv-notas" className={s.label}>
          Notas (qué cambiar y dónde: paso, ejercicio, dato)
        </label>
        <textarea id="rv-notas" className={s.textarea} maxLength={REVIEW_NOTES_MAX} value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} />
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
      </div>
      {others.length ? (
        <section className={s.section} aria-labelledby="rv-otras">
          <h3 id="rv-otras" className={s.h2}>
            Otras revisiones
          </h3>
          <ul className={s.history}>
            {others.map((o) => (
              <li key={o.id}>
                <span className={s.when}>{o.updated_at.slice(0, 10)}</span>
                <span>
                  {REVIEWER_ROLES.find((r) => r.id === o.reviewer_role)?.label} · {VERDICT_LABEL[o.verdict]} (v{o.lesson_version}){o.notes ? ` — ${o.notes}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </form>
  );
}

function downloadJson(data: unknown, name: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
