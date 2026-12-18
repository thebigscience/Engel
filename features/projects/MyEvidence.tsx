"use client";
/**
 * Evidencias del estudiante (F2-EVIDENCE): sube fotos, videos o archivos de su robot a su carpeta
 * privada y ve la revisión de su coach. Va directo a Supabase con su sesión: RLS solo le deja
 * escribir en su carpeta y leer lo suyo. Sin cuenta en línea, la sección lo explica y no hace nada.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { OUTLINES } from "@/content/lessons/outlines";
import { levelLabel, parseCriteria, RUBRIC_CRITERIA } from "@/lib/coach/rubric";
import { useStoredRoute } from "@/lib/experience";
import {
  checkEvidenceFile,
  cleanCaption,
  EVIDENCE_ACCEPT,
  EVIDENCE_BUCKET,
  evidencePath,
  KIND_LABEL,
  type EvidenceRow,
  type ReviewRow,
} from "@/lib/evidence";
import { getSupabase, useSession } from "@/lib/supabase/client";
import { PrivateImage } from "@/features/coach/PrivateImage";
import s from "@/features/coach/coach-insights.module.css";

interface Item extends EvidenceRow {
  url: string | null;
  review: ReviewRow | null;
}

export function MyEvidence() {
  const { configured, ready, session } = useSession();
  return (
    <section className={s.section} aria-labelledby="evidencias-titulo">
      <h2 id="evidencias-titulo" className={s.h2}>
        Mis evidencias
      </h2>
      {!ready ? (
        <p className={s.muted}>Comprobando tu sesión…</p>
      ) : !configured || !session ? (
        <p className={s.muted}>Para subir evidencias y recibir la revisión de tu coach necesitas entrar con tu cuenta.</p>
      ) : (
        <EvidenceList userId={session.user.id} />
      )}
    </section>
  );
}

/** Lee las evidencias del alumno con su revisión y una URL temporal (10 min) para verlas. */
async function fetchMyEvidence(userId: string): Promise<Item[]> {
  const db = getSupabase();
  if (!db) return [];
  const { data, error } = await db
    .from("evidence")
    .select("id, owner_id, kind, storage_path, caption, lesson_id, created_at")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron cargar tus evidencias.");
  const rows = (data ?? []) as EvidenceRow[];
  if (!rows.length) return [];
  const [{ data: reviews }, { data: signed }] = await Promise.all([
    db
      .from("reviews")
      .select("id, evidence_id, coach_id, rubric_version, score, criteria, feedback, created_at, updated_at")
      .in(
        "evidence_id",
        rows.map((r) => r.id),
      ),
    db.storage.from(EVIDENCE_BUCKET).createSignedUrls(
      rows.map((r) => r.storage_path),
      600,
    ),
  ]);
  const rev = new Map(((reviews ?? []) as ReviewRow[]).map((r) => [r.evidence_id, r]));
  const urls = new Map((signed ?? []).map((x) => [x.path ?? "", x.signedUrl]));
  return rows.map((r) => ({ ...r, url: urls.get(r.storage_path) ?? null, review: rev.get(r.id) ?? null }));
}

function EvidenceList({ userId }: { userId: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    fetchMyEvidence(userId)
      .then((list) => {
        if (!alive) return;
        setError(null);
        setItems(list);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [userId, version]);

  async function remove(item: Item) {
    const db = getSupabase();
    if (!db || !window.confirm("¿Borrar esta evidencia? Tu coach ya no podrá verla.")) return;
    const { error: e } = await db.from("evidence").delete().eq("id", item.id);
    if (e) return setError("No se pudo borrar la evidencia.");
    await db.storage.from(EVIDENCE_BUCKET).remove([item.storage_path]);
    reload();
  }

  return (
    <>
      <UploadForm userId={userId} onUploaded={reload} />
      {error ? (
        <p className={s.error} role="alert">
          {error}
        </p>
      ) : null}
      {!items ? (
        <p className={s.muted}>Cargando tus evidencias…</p>
      ) : items.length === 0 ? (
        <p className={s.muted}>Todavía no subes evidencias. Una captura de tu simulación, tu circuito en la protoboard virtual o tu código es un buen comienzo; si tienes un robot real, también puedes subir una foto.</p>
      ) : (
        <ul className={s.evidenceGrid}>
          {items.map((e) => (
            <li key={e.id} className={s.evidence}>
              <div className={s.thumb}>
                {!e.url ? (
                  <span>Archivo no disponible</span>
                ) : e.kind === "foto" ? (
                  <PrivateImage src={e.url} alt={e.caption ?? "Mi evidencia"} />
                ) : e.kind === "video" ? (
                  <video src={e.url} controls preload="metadata" aria-label={e.caption ?? "Mi video"} />
                ) : (
                  <a href={e.url} target="_blank" rel="noopener noreferrer">
                    Abrir {KIND_LABEL[e.kind].toLowerCase()}
                  </a>
                )}
              </div>
              <div className={s.evidenceBody}>
                <p className={s.meta}>
                  {KIND_LABEL[e.kind]} · {new Date(e.created_at).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}
                  {e.lesson_id ? ` · ${OUTLINES.find((l) => l.id === e.lesson_id)?.title ?? ""}` : ""}
                </p>
                {e.caption ? <p className={s.caption}>{e.caption}</p> : null}
                {e.review ? <ReviewView review={e.review} /> : <p className={s.muted}>Tu coach aún no la revisa.</p>}
                <button type="button" className="btn btn--ghost" onClick={() => void remove(e)}>
                  Borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ReviewView({ review }: { review: ReviewRow }) {
  const criteria = parseCriteria(review.criteria);
  return (
    <div className={s.section}>
      <p className={s.evidenceTitle}>Revisión de tu coach: {levelLabel(review.score)}</p>
      <ul className={s.reasons}>
        {RUBRIC_CRITERIA.filter((c) => criteria[c.id] !== undefined).map((c) => (
          <li key={c.id} className={s.reason}>
            {c.label}: {levelLabel(criteria[c.id])}
          </li>
        ))}
      </ul>
      {review.feedback ? <p className={s.caption}>«{review.feedback}»</p> : null}
    </div>
  );
}

function UploadForm({ userId, onUploaded }: { userId: string; onUploaded: () => void }) {
  const route = useStoredRoute();
  const lessons = useMemo(() => OUTLINES.filter((l) => !route || l.routes.includes(route)), [route]);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [lesson, setLesson] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const db = getSupabase();
    if (!db || !file) return;
    const check = checkEvidenceFile(file);
    if (!check.ok) return setMessage({ ok: false, text: check.error });
    setBusy(true);
    setMessage(null);
    const path = evidencePath(userId, check.ext, crypto.randomUUID());
    const up = await db.storage.from(EVIDENCE_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setBusy(false);
      return setMessage({ ok: false, text: "No se pudo subir el archivo. Revisa tu conexión e inténtalo de nuevo." });
    }
    const { error } = await db.from("evidence").insert({ owner_id: userId, kind: check.kind, storage_path: path, caption: cleanCaption(caption), lesson_id: lesson || null });
    if (error) {
      await db.storage.from(EVIDENCE_BUCKET).remove([path]);
      setBusy(false);
      return setMessage({ ok: false, text: "No se pudo guardar la evidencia." });
    }
    setBusy(false);
    setFile(null);
    setCaption("");
    setLesson("");
    ev.currentTarget.reset();
    setMessage({ ok: true, text: "Evidencia enviada. Tu coach la verá en su panel." });
    onUploaded();
  }

  return (
    <form className={s.upload} onSubmit={(e) => void submit(e)}>
      <p className={s.muted}>Sube capturas de tus simulaciones, tu código o tus datos (o fotos de tu robot, si tienes uno). No subas fotos donde se vean caras ni datos personales.</p>
      <div className={s.field}>
        <label htmlFor="ev-archivo" className={s.label}>
          Archivo (foto, video MP4, PDF, texto o CSV; hasta 10 MB)
        </label>
        <input id="ev-archivo" type="file" className={s.input} accept={EVIDENCE_ACCEPT} required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </div>
      <div className={s.field}>
        <label htmlFor="ev-leccion" className={s.label}>
          Lección (opcional)
        </label>
        <select id="ev-leccion" className="select" value={lesson} onChange={(e) => setLesson(e.target.value)}>
          <option value="">Sin lección</option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </div>
      <div className={s.field}>
        <label htmlFor="ev-texto" className={s.label}>
          ¿Qué muestra? (opcional)
        </label>
        <textarea id="ev-texto" className={s.textarea} maxLength={280} value={caption} onChange={(e) => setCaption(e.target.value)} />
      </div>
      {message ? (
        <p className={message.ok ? s.muted : s.error} role={message.ok ? "status" : "alert"}>
          {message.text}
        </p>
      ) : null}
      <div className={s.row}>
        <button type="submit" className="btn btn--primary" disabled={busy || !file}>
          {busy ? "Subiendo…" : "Enviar a mi coach"}
        </button>
      </div>
    </form>
  );
}
