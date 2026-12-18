"use client";
/**
 * «Para saber más»: un solo desplegable al final de cada paso Kids con las lecturas que antes
 * eran tres o cinco desplegables sueltos («¿Por qué pasa?», «Si algo sale mal», «De dónde viene
 * y a dónde va», «¿Cómo funciona este simulador?», «¿Qué cuenta hace el simulador?»). No se
 * quita contenido: se junta en un lugar y se lee como secciones con título.
 */
import { readModelLab } from "@/lib/lessons/model-goals";
import type { InteractiveBlock, MoreBlock } from "@/lib/lessons/types";
import { RichText } from "../blocks";
import s from "./kids-player.module.css";

function simSection(block: InteractiveBlock): { title: string; body: string[]; formula: string[] } | null {
  const formula: string[] = [];
  if (block.interactive === "model-lab") {
    const read = readModelLab(block.config);
    // En los ordenadores de tarjetas la «fórmula» es la instrucción: no aporta nada aquí.
    if (read.ok && read.config.model.visual !== "sorter" && read.config.model.visual !== "diagram") formula.push(...read.config.model.formula);
  }
  const body = block.modelNote ? [block.modelNote] : [];
  if (!body.length && !formula.length) return null;
  return { title: "Cómo funciona el simulador", body, formula };
}

export function KidsExtras({ extras, sims }: { extras: readonly MoreBlock[]; sims: readonly InteractiveBlock[] }) {
  const simInfo = sims.map(simSection).filter((x): x is NonNullable<ReturnType<typeof simSection>> => x !== null);
  if (!extras.length && !simInfo.length) return null;
  return (
    <details className={s.extras}>
      <summary>
        <span className={s.extrasIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3ZM9.5 19h5M10.5 21.5h3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        Para saber más
      </summary>
      <div className={s.extrasBody}>
        {extras.map((m) => (
          <section key={m.id} className={s.extrasSection}>
            <h3>{m.title}</h3>
            {m.body.map((p, i) => (
              <p key={i}>
                <RichText text={p} />
              </p>
            ))}
          </section>
        ))}
        {simInfo.map((info, i) => (
          <section key={`sim-${i}`} className={s.extrasSection}>
            <h3>{info.title}</h3>
            {info.body.map((p, j) => (
              <p key={j}>
                <RichText text={p} />
              </p>
            ))}
            {info.formula.length ? (
              <>
                <p>La cuenta que hace:</p>
                <ul>
                  {info.formula.map((f) => (
                    <li key={f}>
                      <code>{f}</code>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>
        ))}
      </div>
    </details>
  );
}
