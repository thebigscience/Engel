"use client";
/**
 * ConceptRenderer: un paso de Engineering compilado desde la matriz se compone según la
 * disciplina del concepto (layouts.ts): matemáticas va de la intuición a la derivación,
 * programación del problema al código y su ejecución, electrónica del componente a la medición
 * y el diagnóstico… Cada sección lleva número y título, como un capítulo de un libro, y el índice
 * del margen (EngineeringLessonPlayer) enlaza a cada una. Si el paso no sigue la anatomía
 * (lecciones escritas a mano), se dibuja tal cual con SceneRenderer.
 */
import { useRef } from "react";
import type { Block, LessonStep } from "@/lib/lessons/types";
import { BlockHeadingLevel, BlockView, RichText, StepTitleContext } from "../blocks";
import { SceneRenderer } from "../core/SceneRenderer";
import styles from "../engine.module.css";
import { layoutFor, type LayoutPart } from "./layouts";
import { useActiveSection } from "./useActiveSection";

export type StepPart = { part: LayoutPart; blocks: Block[] };

/** Agrupa los bloques por sección de su disciplina; null si algún bloque no pertenece a la anatomía. */
export function conceptParts(step: LessonStep): StepPart[] | null {
  if (!step.concept) return null;
  const prefix = `c${step.concept.replace(/[.]/g, "-")}-`;
  const groups = layoutFor(step.discipline).map((part) => ({ part, blocks: [] as Block[] }));
  for (const b of step.blocks) {
    if (!b.id.startsWith(prefix)) return null;
    const suffix = b.id.slice(prefix.length);
    const g = groups.find((x) => x.part.suffixes.includes(suffix));
    if (!g) return null;
    g.blocks.push(b);
  }
  const parts = groups.filter((g) => g.blocks.length > 0);
  return parts.length >= 3 ? parts : null;
}

export const partAnchor = (step: LessonStep, partId: string) => `${step.id}-${partId}`;

export function ConceptRenderer({ lessonId, step }: { lessonId: string; step: LessonStep }) {
  const parts = conceptParts(step);
  if (!parts) return <SceneRenderer lessonId={lessonId} step={step} />;
  return (
    <StepTitleContext.Provider value={step.title}>
      <div className={styles.conceptParts} data-discipline={step.discipline ?? "general"}>
        <PartIndex step={step} parts={parts} />
        {parts.map(({ part, blocks }, i) => (
          <section key={part.id} id={partAnchor(step, part.id)} className={styles.part} data-part={part.id} aria-labelledby={`${partAnchor(step, part.id)}-t`}>
            <h3 id={`${partAnchor(step, part.id)}-t`} className={styles.partTitle}>
              <span className={styles.partNum} aria-hidden="true">
                {i + 1}
              </span>
              {part.title}
            </h3>
            <BlockHeadingLevel.Provider value={4}>
              <div className={styles.blocks}>
                {blocks.map((b) =>
                  b.kind === "callout" && b.id.endsWith("-q") ? (
                    // La pregunta inicial abre el paso como pregunta de entrada, no como aviso.
                    <p key={`${lessonId}-${b.id}`} className={styles.leadQuestion}>
                      <span className={styles.leadQuestionLabel}>{b.title}</span>
                      <RichText text={b.body} />
                    </p>
                  ) : (
                    <BlockView key={`${lessonId}-${b.id}`} block={b} />
                  ),
                )}
              </div>
            </BlockHeadingLevel.Provider>
          </section>
        ))}
      </div>
    </StepTitleContext.Provider>
  );
}

/**
 * Índice de secciones para pantallas angostas (en escritorio lo reemplaza el índice del margen).
 * Va plegado y fijo bajo la barra superior: muestra en qué sección vas y se abre para saltar a otra.
 */
function PartIndex({ step, parts }: { step: LessonStep; parts: StepPart[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const anchors = parts.map(({ part }) => partAnchor(step, part.id));
  const active = useActiveSection(anchors);
  const at = Math.max(0, anchors.indexOf(active ?? ""));
  return (
    <details ref={ref} className={styles.partNav}>
      <summary>
        <span className={styles.partNavHere}>
          <span className={styles.partNavNum} aria-hidden="true">
            {at + 1}
          </span>
          {parts[at]?.part.title}
        </span>
        <span className={styles.partNavCount}>
          Sección {at + 1} de {parts.length}
        </span>
      </summary>
      <nav aria-label="Secciones de este paso">
        <ol>
          {parts.map(({ part }, i) => (
            <li key={part.id}>
              <a href={`#${anchors[i]}`} aria-current={i === at ? "location" : undefined} onClick={() => ref.current?.removeAttribute("open")}>
                {part.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}
