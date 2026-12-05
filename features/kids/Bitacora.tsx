"use client";

/**
 * Bitácora ilustrada Kids: qué construí, qué probé, qué salió mal y cómo lo mejoré.
 * Se guarda solo en este navegador y no se sincroniza: no pide nombre ni datos personales.
 */
import { useId, useState, useSyncExternalStore } from "react";
import { Illustration } from "@/features/lesson-engine/illustrations";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";
import { STATIONS } from "./missions";
import styles from "./kids.module.css";

export const BITACORA_KEY = "robotics-academy:kids:bitacora:v1";
const MAX = 280;

export interface BitacoraEntry {
  id: string;
  at: string;
  mission: string;
  drawing: string;
  built: string;
  tested: string;
  wrong: string;
  improved: string;
}

const DRAWINGS = [
  { id: "card-led", label: "LED" },
  { id: "card-motor", label: "Motor" },
  { id: "card-sensor", label: "Sensor" },
  { id: "card-controller", label: "Controlador" },
  { id: "card-battery", label: "Batería" },
  { id: "line-follow", label: "Pista" },
] as const;

const QUESTIONS = [
  { key: "built", label: "¿Qué construí?" },
  { key: "tested", label: "¿Qué probé?" },
  { key: "wrong", label: "¿Qué salió mal?" },
  { key: "improved", label: "¿Cómo lo mejoré?" },
] as const;

export function parseBitacora(raw: string | null): BitacoraEntry[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (e): e is BitacoraEntry =>
        typeof e === "object" && e !== null && typeof e.id === "string" && typeof e.at === "string" && ["built", "tested", "wrong", "improved", "mission", "drawing"].every((k) => typeof e[k] === "string"),
    );
  } catch {
    return [];
  }
}

let cache: { raw: string | null; value: BitacoraEntry[] } = { raw: null, value: [] };
function read(): BitacoraEntry[] {
  const raw = readKey(BITACORA_KEY);
  if (raw !== cache.raw) cache = { raw, value: parseBitacora(raw) };
  return cache.value;
}
const EMPTY: BitacoraEntry[] = [];

export function Bitacora() {
  const entries = useSyncExternalStore(subscribeStorage, read, () => EMPTY);
  const [draft, setDraft] = useState({ mission: "", drawing: "card-led", built: "", tested: "", wrong: "", improved: "" });
  const [saved, setSaved] = useState(false);
  const formId = useId();
  const canSave = QUESTIONS.some((q) => draft[q.key].trim().length > 0);

  function save() {
    if (!canSave) return;
    const entry: BitacoraEntry = { id: `${Date.now()}`, at: new Date().toISOString(), ...draft };
    writeKey(BITACORA_KEY, JSON.stringify([entry, ...entries].slice(0, 50)));
    emitStorageChange();
    setDraft({ mission: draft.mission, drawing: draft.drawing, built: "", tested: "", wrong: "", improved: "" });
    setSaved(true);
  }

  function remove(id: string) {
    writeKey(BITACORA_KEY, JSON.stringify(entries.filter((e) => e.id !== id)));
    emitStorageChange();
  }

  return (
    <section aria-labelledby="bitacora" className={styles.panel}>
      <h2 id="bitacora" className={styles.panelTitle}>
        Mi bitácora
      </h2>
      <p className={styles.panelLead}>Anota lo que hiciste con tu robot. No escribas tu nombre ni datos personales.</p>

      <form
        className={styles.logForm}
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        aria-describedby={`${formId}-ayuda`}
      >
        <label className={styles.field}>
          <span>Misión</span>
          <select value={draft.mission} onChange={(e) => setDraft({ ...draft, mission: e.target.value })}>
            <option value="">Sin misión</option>
            {STATIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>

        <fieldset className={styles.drawings}>
          <legend>Dibujo</legend>
          {DRAWINGS.map((d) => (
            <label key={d.id} className={styles.drawing} data-selected={draft.drawing === d.id ? "true" : undefined}>
              <input type="radio" name={`${formId}-dibujo`} value={d.id} checked={draft.drawing === d.id} onChange={() => setDraft({ ...draft, drawing: d.id })} className={styles.srOnly} />
              <Illustration id={d.id} className={styles.drawingArt} />
              <span>{d.label}</span>
            </label>
          ))}
        </fieldset>

        {QUESTIONS.map((q) => (
          <label key={q.key} className={styles.field}>
            <span>{q.label}</span>
            <textarea rows={2} maxLength={MAX} value={draft[q.key]} onChange={(e) => setDraft({ ...draft, [q.key]: e.target.value })} />
          </label>
        ))}
        <p id={`${formId}-ayuda`} className={styles.hint}>
          Escribe al menos una respuesta. Se guarda en este navegador.
        </p>
        <button type="submit" className={styles.secondaryCta} disabled={!canSave}>
          Guardar en la bitácora
        </button>
        <p role="status" className={styles.hint}>
          {saved ? "Guardado en tu bitácora." : ""}
        </p>
      </form>

      {entries.length === 0 ? (
        <p className={styles.empty}>Tu bitácora está vacía. Después de una misión, cuenta qué construiste y qué mejoraste.</p>
      ) : (
        <ol className={styles.logList} aria-label="Entradas de la bitácora">
          {entries.map((e) => (
            <li key={e.id} className={styles.logEntry}>
              <Illustration id={e.drawing} className={styles.logArt} />
              <div>
                <p className={styles.logMeta}>
                  {new Date(e.at).toLocaleDateString("es-MX", { day: "numeric", month: "long" })}
                  {e.mission ? ` · ${STATIONS.find((s) => s.id === e.mission)?.title ?? ""}` : ""}
                </p>
                <dl className={styles.logAnswers}>
                  {QUESTIONS.filter((q) => e[q.key]).map((q) => (
                    <div key={q.key}>
                      <dt>{q.label}</dt>
                      <dd>{e[q.key]}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" className={styles.textButton} onClick={() => remove(e.id)}>
                  Borrar esta entrada
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
