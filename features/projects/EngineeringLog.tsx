"use client";

/**
 * Bitácora de ingeniería: registro de pruebas con hipótesis, procedimiento, datos y mejora.
 * Se guarda solo en este navegador (no se sincroniza). No pide datos personales.
 */
import { useId, useState, useSyncExternalStore } from "react";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";
import styles from "./projects.module.css";

export const ENG_LOG_KEY = "robotics-academy:engineering-log:v1";
const MAX = 600;

const FIELDS = [
  { key: "goal", label: "Objetivo", help: "Qué querías lograr o medir." },
  { key: "hypothesis", label: "Hipótesis", help: "Qué esperabas que pasara y por qué." },
  { key: "procedure", label: "Prueba realizada", help: "Qué cambiaste y cómo lo mediste." },
  { key: "result", label: "Resultado", help: "Datos obtenidos, con unidades." },
  { key: "next", label: "Mejora siguiente", help: "Qué cambiarás después y por qué." },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

export interface LogEntry extends Record<FieldKey, string> {
  id: string;
  at: string;
  project: string;
}

export function parseLog(raw: string | null): LogEntry[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((e): e is LogEntry => typeof e === "object" && e !== null && ["id", "at", "project", ...FIELDS.map((f) => f.key)].every((k) => typeof e[k] === "string"));
  } catch {
    return [];
  }
}

let cache: { raw: string | null; value: LogEntry[] } = { raw: null, value: [] };
function read(): LogEntry[] {
  const raw = readKey(ENG_LOG_KEY);
  if (raw !== cache.raw) cache = { raw, value: parseLog(raw) };
  return cache.value;
}
const EMPTY: LogEntry[] = [];
const BLANK = { project: "", goal: "", hypothesis: "", procedure: "", result: "", next: "" };

export function EngineeringLog() {
  const entries = useSyncExternalStore(subscribeStorage, read, () => EMPTY);
  const [draft, setDraft] = useState(BLANK);
  const [status, setStatus] = useState("");
  const id = useId();
  const canSave = draft.project.trim().length > 0 && FIELDS.some((f) => draft[f.key].trim().length > 0);

  function save() {
    if (!canSave) return;
    const entry: LogEntry = { id: `${Date.now()}`, at: new Date().toISOString(), ...draft };
    writeKey(ENG_LOG_KEY, JSON.stringify([entry, ...entries].slice(0, 100)));
    emitStorageChange();
    setDraft({ ...BLANK, project: draft.project });
    setStatus("Entrada guardada.");
  }

  function remove(entryId: string) {
    writeKey(ENG_LOG_KEY, JSON.stringify(entries.filter((e) => e.id !== entryId)));
    emitStorageChange();
    setStatus("Entrada borrada.");
  }

  return (
    <section aria-labelledby={`${id}-t`} className={styles.section}>
      <h2 id={`${id}-t`} className="section-heading">
        Bitácora de ingeniería
      </h2>
      <p className="muted">Registra cada prueba como un experimento: hipótesis, procedimiento, datos y mejora. Se guarda solo en este navegador.</p>

      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className={styles.field}>
          <span className={styles.label}>Proyecto</span>
          <input type="text" maxLength={80} value={draft.project} onChange={(e) => setDraft({ ...draft, project: e.target.value })} placeholder="Por ejemplo: sintonía del PD" />
        </label>
        {FIELDS.map((f) => (
          <label key={f.key} className={styles.field}>
            <span className={styles.label}>{f.label}</span>
            <span className={styles.help}>{f.help}</span>
            <textarea rows={2} maxLength={MAX} value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
          </label>
        ))}
        <div className={styles.actions}>
          <button type="submit" className="btn btn--primary" disabled={!canSave}>
            Guardar entrada
          </button>
          <span role="status" className="muted small">
            {status}
          </span>
        </div>
      </form>

      {entries.length === 0 ? (
        <p className={styles.empty}>Sin entradas todavía. Después de una prueba en la arena o con tu robot, anota qué cambiaste y qué mediste.</p>
      ) : (
        <ol className={styles.list} aria-label="Entradas de la bitácora de ingeniería">
          {entries.map((e) => (
            <li key={e.id} className={styles.entry}>
              <p className={styles.entryHead}>
                <strong>{e.project}</strong>
                <span className="muted small">{new Date(e.at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}</span>
              </p>
              <dl className={styles.answers}>
                {FIELDS.filter((f) => e[f.key]).map((f) => (
                  <div key={f.key}>
                    <dt>{f.label}</dt>
                    <dd>{e[f.key]}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className="btn btn--ghost" onClick={() => remove(e.id)}>
                Borrar entrada
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
