"use client";

/**
 * Ejemplo dibujado, «Mira un ejemplo» (Kids): una tira de dos o tres cuadros numerados. Cada cuadro lo dibuja
 * el mismo modelo del simulador con sus valores (o una ilustración del catálogo) y debajo va
 * una frase con los números que calculó ese modelo. Solo se mira: no tiene controles.
 */
import { useMemo } from "react";
import type { VisualExampleBlock } from "@/lib/lessons/types";
import { resolveVisualExample } from "@/lib/lessons/visual-example";
import { Illustration } from "./illustrations";
import { ModelVisual } from "./model-visuals";
import s from "./visual-example.module.css";

export function VisualExampleView({ block }: { block: VisualExampleBlock }) {
  const resolved = useMemo(() => resolveVisualExample(block), [block]);
  if (!resolved.ok) return null;
  const { model, frames } = resolved;
  return (
    <section className={s.strip} aria-labelledby={`${block.id}-title`}>
      <h3 id={`${block.id}-title`} className={s.title}>
        {block.title}
      </h3>
      <ol className={s.frames} data-count={frames.length}>
        {frames.map((f, i) => (
          <li key={i} className={s.frame}>
            {/* inert: el dibujo solo se mira; queda fuera del teclado y del lector de pantalla (el texto lo cuenta). */}
            <div className={s.art} inert>
              {f.illustration ? <Illustration id={f.illustration} /> : model && f.params && f.result ? <ModelVisual model={model} params={f.params} result={f.result} kids /> : null}
            </div>
            <p className={s.caption}>
              <span className={s.num} aria-hidden="true">
                {i + 1}
              </span>
              <span>{f.caption}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
