"use client";
/**
 * Clasificar en Kids: una tarjeta a la vez.
 *
 * El laboratorio genérico mostraba una fila de botones por elemento (siete filas de cuatro
 * botones) y una tabla de contadores. Aquí el niño ve UNA tarjeta grande con la pregunta
 * «¿Dónde va?» y un botón grande por grupo; lo que ya colocó aparece dentro de su grupo y se
 * puede tocar para cambiarlo. Mismo modelo, mismos parámetros y misma comprobación
 * (simulators/models/activity.ts): solo cambia la presentación.
 */
import { useState } from "react";
import type { ModelLabState } from "../model-lab-core";
import { LabActions } from "../model-lab-core";
import s from "./kids-sorter.module.css";

export function KidsSorter({ lab }: { lab: ModelLabState }) {
  const items = lab.config.model.params.filter((p) => lab.config.show.includes(p.id));
  const groups = items[0]?.choices ?? [];
  const [editing, setEditing] = useState<string | null>(null);
  const placedIn = (id: string) => {
    const v = lab.values[id];
    return v === undefined || v < 0 ? null : v;
  };
  const pending = items.filter((it) => placedIn(it.id) === null);
  const current = items.find((it) => it.id === editing) ?? pending[0];
  const done = items.length - pending.length;
  const review = lab.result.outputs.find((o) => o.id === "review");
  const why = typeof lab.result.draw?.why === "string" && lab.result.draw.why ? lab.result.draw.why.split("|") : [];

  function place(id: string, group: number) {
    lab.set({ [id]: group });
    setEditing(null);
  }

  return (
    <div className={s.sorter}>
      <p className={s.count} aria-live="polite">
        {done === items.length ? "Ya colocaste todos." : `Llevas ${done} de ${items.length}.`}
      </p>

      {current ? (
        <div className={s.card}>
          <p className={s.cardLabel} id={`${lab.uid}-card`}>
            {current.label}
          </p>
          <p className={s.ask}>{editing ? "¿A qué grupo lo cambias?" : "¿Dónde va?"}</p>
          <div className={s.groupButtons} role="group" aria-labelledby={`${lab.uid}-card`}>
            {groups.map((g) => (
              <button key={g.value} type="button" className={s.groupBtn} aria-pressed={placedIn(current.id) === g.value} onClick={() => place(current.id, g.value)}>
                {g.label}
              </button>
            ))}
          </div>
          {editing ? (
            <button type="button" className={s.cancel} onClick={() => setEditing(null)}>
              Dejarlo como estaba
            </button>
          ) : null}
        </div>
      ) : (
        <p className={s.allPlaced}>Revisa los grupos. Si algo no va ahí, tócalo para cambiarlo. Luego toca «¡Comprobar!».</p>
      )}

      <div className={s.groups} style={{ gridTemplateColumns: `repeat(${Math.min(groups.length, 2)}, minmax(0, 1fr))` }}>
        {groups.map((g) => {
          const inside = items.filter((it) => placedIn(it.id) === g.value);
          return (
            <section key={g.value} className={s.group} aria-label={`Grupo ${g.label}`}>
              <h4>{g.label}</h4>
              {inside.length ? (
                <ul>
                  {inside.map((it) => (
                    <li key={it.id}>
                      <button type="button" className={s.chip} data-editing={editing === it.id ? "true" : undefined} onClick={() => setEditing(it.id)}>
                        {it.label}
                        <span className={s.srOnly}> (tocar para cambiar de grupo)</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={s.empty}>Vacío</p>
              )}
            </section>
          );
        })}
      </div>

      {done === items.length ? <LabActions lab={lab} /> : null}
      {lab.checked === false && review?.text && review.value > 0 ? (
        <p className={s.review}>
          Revisa: <strong>{review.text}</strong>
        </p>
      ) : null}
      {lab.achieved && why.length ? (
        <details className={s.why}>
          <summary>Por qué va cada uno en su grupo</summary>
          <ul>
            {why.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
