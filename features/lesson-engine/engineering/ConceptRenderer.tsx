"use client";
/**
 * ConceptRenderer: un paso de Engineering compilado desde la matriz tiene siempre la misma
 * anatomía (idea → modelo y cálculo → experimento → práctica → en el robot → conexiones).
 * Este componente agrupa los bloques en esas partes, con un índice del paso, para que un paso
 * largo tenga jerarquía y se pueda recorrer sin perder el hilo. Si el paso no sigue la
 * anatomía (lecciones escritas a mano), se dibuja tal cual con SceneRenderer.
 */
import type { Block, LessonStep } from "@/lib/lessons/types";
import { BlockHeadingLevel, BlockView } from "../blocks";
import { SceneRenderer } from "../core/SceneRenderer";
import styles from "../engine.module.css";

interface Part {
  id: string;
  title: string;
  suffixes: readonly string[];
}

export const CONCEPT_PARTS: readonly Part[] = [
  { id: "idea", title: "Idea", suffixes: ["q", "concept", "visual"] },
  { id: "modelo", title: "Modelo y cálculo", suffixes: ["formula", "worked"] },
  { id: "experimenta", title: "Experimenta", suffixes: ["predict", "sim"] },
  { id: "practica", title: "Practica", suffixes: ["check", "challenge"] },
  { id: "robot", title: "En el robot", suffixes: ["mistakes", "safety", "physical", "code"] },
  { id: "conexiones", title: "Conexiones", suffixes: ["links"] },
];

/** Agrupa los bloques por parte; devuelve null si algún bloque no pertenece a la anatomía. */
export function conceptParts(step: LessonStep): { part: Part; blocks: Block[] }[] | null {
  if (!step.concept) return null;
  const prefix = `c${step.concept.replace(/[.]/g, "-")}-`;
  const groups = CONCEPT_PARTS.map((part) => ({ part, blocks: [] as Block[] }));
  for (const b of step.blocks) {
    if (!b.id.startsWith(prefix)) return null;
    const suffix = b.id.slice(prefix.length);
    const g = groups.find((x) => x.part.suffixes.includes(suffix));
    if (!g) return null;
    g.blocks.push(b);
  }
  return groups.filter((g) => g.blocks.length > 0);
}

export function ConceptRenderer({ lessonId, step }: { lessonId: string; step: LessonStep }) {
  const parts = conceptParts(step);
  if (!parts || parts.length < 3) return <SceneRenderer lessonId={lessonId} step={step} />;
  const anchor = (id: string) => `${step.id}-${id}`;
  return (
    <div className={styles.conceptParts}>
      <nav aria-label="Partes de este paso" className={styles.partNav}>
        <ol>
          {parts.map(({ part }) => (
            <li key={part.id}>
              <a href={`#${anchor(part.id)}`}>{part.title}</a>
            </li>
          ))}
        </ol>
      </nav>
      {parts.map(({ part, blocks }) => (
        <section key={part.id} id={anchor(part.id)} className={styles.part} data-part={part.id} aria-labelledby={`${anchor(part.id)}-t`}>
          <h3 id={`${anchor(part.id)}-t`} className={styles.partTitle}>
            {part.title}
          </h3>
          <BlockHeadingLevel.Provider value={4}>
            <div className={styles.blocks}>
              {blocks.map((b) => (
                <BlockView key={`${lessonId}-${b.id}`} block={b} />
              ))}
            </div>
          </BlockHeadingLevel.Provider>
        </section>
      ))}
    </div>
  );
}
