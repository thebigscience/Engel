"use client";

import Link from "next/link";
import { createContext, useContext, useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { GLOSSARY, parseRich } from "@/content/glossary";
import { mathParts } from "@/lib/lessons/math-text";
import {
  gradeChoice,
  gradeMatching,
  gradeNumeric,
  gradeOpen,
  gradeOrdering,
  gradePrediction,
  gradeSort,
  seededShuffle,
  type Verdict,
} from "@/lib/lessons/grading";
import type {
  AnatomyBlock,
  Block,
  CalloutBlock,
  CodeBlock,
  ConnectionsBlock,
  ComponentCardsBlock,
  ConceptBlock,
  FormulaBlock,
  IllustrationBlock,
  InteractiveBlock,
  MoreBlock,
  MatchingBlock,
  MissionBlock,
  MultipleChoiceBlock,
  NumericBlock,
  OpenResponseBlock,
  OrderingBlock,
  PredictionBlock,
  RobotLinkBlock,
  SortBlock,
  TextBlock,
  WorkedExampleBlock,
} from "@/lib/lessons/types";
import { Chispa } from "@/features/kids/Chispa";
import { OFFSCREEN_PREFIX } from "@/lib/curriculum/offscreen";
import { Anatomy } from "@/features/kids/anatomy";
import type { AnatomyId } from "@/content/curriculum/kids-experiences";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { parseDecimal } from "@/features/lesson/format";
import { Illustration } from "./illustrations";
import { VisualExampleView } from "./VisualExample";
import { InteractiveHost } from "./interactives";
import { CheckGlyph, AlertGlyph, InfoGlyph, FeedbackLine, type Tone } from "./feedback";
import { useRuntime } from "./runtime";
import styles from "./engine.module.css";

/**
 * Nivel de los títulos de bloque. En un paso simple los bloques cuelgan del título del paso
 * (h2) y usan h3; dentro del ConceptRenderer cuelgan de una parte (h3) y bajan a h4.
 */
export const BlockHeadingLevel = createContext<3 | 4>(3);
/** Título del paso que contiene los bloques: si el concepto se llama igual, su título no se repite a la vista. */
export const StepTitleContext = createContext<string | null>(null);

function BlockTitle({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const level = useContext(BlockHeadingLevel);
  const Tag = level === 4 ? "h4" : "h3";
  return (
    <Tag id={id} className={className}>
      {children}
    </Tag>
  );
}

function SubTitle({ className, children }: { className?: string; children: ReactNode }) {
  const level = useContext(BlockHeadingLevel);
  const Tag = level === 4 ? "h5" : "h4";
  return <Tag className={className}>{children}</Tag>;
}

// ---------------------------------------------------------------------------
// Piezas comunes
// ---------------------------------------------------------------------------

export function RichText({ text }: { text: string }) {
  return (
    <>
      {parseRich(text).map((seg, i) =>
        seg.kind === "text" ? <span key={i}>{seg.text}</span> : <GlossaryTerm key={i} id={seg.id} text={seg.text} />,
      )}
    </>
  );
}

function GlossaryTerm({ id, text }: { id: string; text: string }) {
  const { track } = useRuntime();
  const [open, setOpen] = useState(false);
  const defId = useId();
  const term = GLOSSARY[id];
  if (!term) return <>{text}</>;
  return (
    <>
      <button
        type="button"
        className={styles.term}
        aria-expanded={open}
        aria-controls={defId}
        onClick={() => setOpen((v) => !v)}
      >
        {text}
      </button>
      {open ? (
        <span id={defId} className={styles.termDef} role="note">
          <strong>{term.term}{term.unit ? ` (${term.unit})` : ""}:</strong> {track === "kids" ? term.kids : term.technical}
        </span>
      ) : null}
    </>
  );
}

function VerdictView({ verdict }: { verdict: Verdict | null }) {
  const { track } = useRuntime();
  // En primaria Engel acompaña el resultado; el texto y el icono siguen diciendo lo importante.
  const engel = track === "kids" && verdict && !verdict.invalid;
  return (
    <div role="status" aria-live="polite" className={`${styles.verdictSlot} ${engel ? styles.verdictWithMascot : ""}`}>
      {engel ? <LearningMascot character="engel" state={verdict.correct ? "success" : "retry"} size={56} animated={verdict.correct} cycles={1} /> : null}
      {verdict ? <FeedbackLine tone={verdict.invalid ? "info" : verdict.correct ? "success" : "warning"}>{verdict.message}</FeedbackLine> : null}
    </div>
  );
}

export function Hints({ block, hints }: { block: Block; hints: string[] | undefined }) {
  const { stateOf, hint, track } = useRuntime();
  if (!hints || hints.length === 0) return null;
  const used = stateOf(block.id)?.hintsUsed ?? 0;
  const character = track === "kids" ? "engel" : "axel";
  return (
    <div className={styles.hints}>
      {used > 0 ? (
        <div className={styles.hintBox} data-character={character}>
          <LearningMascot character={character} state="hint" size={track === "kids" ? 64 : 44} />
          <ol className={styles.hintList} aria-label={track === "kids" ? "Pistas de Engel" : "Pistas de Axel"}>
            {hints.slice(0, used).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
        </div>
      ) : null}
      {used < hints.length ? (
        <button type="button" className={styles.ghostBtn} onClick={() => hint(block, hints.length)}>
          {track === "kids" ? `Pedir pista (${used + 1} de ${hints.length})` : `Ver pista ${used + 1} de ${hints.length}`}
        </button>
      ) : null}
    </div>
  );
}


function SolvedBadge({ blockId }: { blockId: string }) {
  const { stateOf, track } = useRuntime();
  const st = stateOf(blockId);
  if (!st?.correct) return null;
  return (
    <span className={styles.solved}>
      <CheckGlyph /> {track === "kids" ? "¡Logrado!" : `Resuelto · ${st.attempts} ${st.attempts === 1 ? "intento" : "intentos"}`}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Exposición
// ---------------------------------------------------------------------------

function TextView({ block }: { block: TextBlock }) {
  return (
    <div className={styles.prose}>
      {block.body.map((p, i) => (
        <p key={i}>
          <RichText text={p} />
        </p>
      ))}
    </div>
  );
}

const CALLOUT_TITLE_ICON: Record<CalloutBlock["tone"], Tone> = {
  idea: "info",
  fact: "info",
  safety: "error",
  warning: "warning",
  limit: "warning",
};

function CalloutView({ block }: { block: CalloutBlock }) {
  const tone = CALLOUT_TITLE_ICON[block.tone];
  return (
    <aside className={`${styles.callout} ${styles[`callout_${block.tone}`]}`} aria-label={block.title}>
      <p className={styles.calloutTitle}>
        <span aria-hidden="true">{tone === "info" ? <InfoGlyph /> : <AlertGlyph />}</span>
        {block.title}
      </p>
      <p>
        <RichText text={block.body} />
      </p>
    </aside>
  );
}

function MoreView({ block }: { block: MoreBlock }) {
  return (
    <details className={styles.more}>
      <summary>{block.title}</summary>
      <div className={styles.prose}>
        {block.body.map((p, i) => (
          <p key={i}>
            <RichText text={p} />
          </p>
        ))}
      </div>
    </details>
  );
}

function MissionView({ block }: { block: MissionBlock }) {
  // Si la ilustración de la misión ya es Engel saludando, la frase sale de esa misma figura:
  // nunca dos Engel a la vez en pantalla.
  if (block.illustration === "chispa-hello") {
    return (
      <div className={styles.mission}>
        <div className={styles.missionHost}>
          <LearningMascot character="engel" state="greeting" size="hero" animated cycles={1} priority layout="stack" message={block.companionLine} />
        </div>
        <div className={styles.missionText}>
          <p className={styles.missionQuestion}>{block.question}</p>
        </div>
      </div>
    );
  }
  return (
    <div className={styles.mission}>
      <div className={styles.missionArt}>
        <Illustration id={block.illustration} />
      </div>
      <div className={styles.missionText}>
        <p className={styles.missionQuestion}>{block.question}</p>
        {block.companionLine ? (
          <LearningMascot character="engel" state="greeting" size={88} animated cycles={1} message={block.companionLine} className={styles.missionCompanion} />
        ) : null}
      </div>
    </div>
  );
}

function IllustrationView({ block }: { block: IllustrationBlock }) {
  return (
    <figure className={styles.figure}>
      <div role="img" aria-label={block.alt} className={styles.figureArt}>
        <Illustration id={block.illustration} />
      </div>
      <figcaption>{block.caption}</figcaption>
    </figure>
  );
}

/**
 * Ficha de concepto con formato de libro: el término y su definición como párrafo de entrada;
 * símbolo y unidad en una nota al margen; el resto como apartados cortos de lectura.
 */
function ConceptView({ block }: { block: ConceptBlock }) {
  const stepTitle = useContext(StepTitleContext);
  const repeatsStep = stepTitle !== null && stepTitle.trim().toLowerCase() === block.term.trim().toLowerCase();
  const rows: [string, string | undefined][] = [
    ["Por qué existe", block.why],
    ["Cómo funciona o se mide", block.how],
    ["Dónde aparece en tu robot", block.where],
    ["Ejemplo", block.example],
    ["Límites", block.limitation],
    ["Conecta con", block.connects],
  ];
  return (
    <section className={styles.concept} aria-labelledby={`${block.id}-t`}>
      <header className={styles.conceptHead}>
        <BlockTitle id={`${block.id}-t`} className={repeatsStep ? styles.srOnly : undefined}>
          {block.term}
        </BlockTitle>
        {block.symbol || block.unit ? (
          <dl className={styles.conceptMeta} aria-label="Símbolo y unidad">
            {block.symbol ? (
              <div>
                <dt>Símbolo</dt>
                <dd className={styles.math}>{block.symbol}</dd>
              </div>
            ) : null}
            {block.unit ? (
              <div>
                <dt>Unidad</dt>
                <dd>
                  {block.unit.name} (<span className={styles.math}>{block.unit.symbol}</span>)
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </header>
      <p className={styles.conceptLead}>
        <RichText text={block.definition} />
      </p>
      <dl className={styles.conceptRows}>
        {rows
          .filter((r): r is [string, string] => Boolean(r[1]))
          .map(([k, v]) => (
            <div key={k} className={styles.conceptRow}>
              <dt>{k}</dt>
              <dd>
                <RichText text={v} />
              </dd>
            </div>
          ))}
      </dl>
    </section>
  );
}

/** Expresión con subíndices y superíndices reales (lib/lessons/math-text.ts). */
function MathText({ text }: { text: string }) {
  return (
    <>
      {mathParts(text).map((p, i) => (p.kind === "sub" ? <sub key={i}>{p.text}</sub> : p.kind === "sup" ? <sup key={i}>{p.text}</sup> : <span key={i}>{p.text}</span>))}
    </>
  );
}

/** Separa las ecuaciones de una expresión; «F = τ / r  ≤  μ · N» (dos espacios) sigue siendo una. */
export function formulaLines(expression: string): string[] {
  return expression
    .split(/\s*;\s+|\s{3,}/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function FormulaView({ block }: { block: FormulaBlock }) {
  return (
    <section className={styles.formula} aria-labelledby={`${block.id}-t`}>
      <BlockTitle id={`${block.id}-t`} className={styles.blockTitle}>
        {block.name}
      </BlockTitle>
      <p className={styles.formulaMain}>
        {/* Varias ecuaciones («a = …;  b = …» o separadas por 3+ espacios): una por línea. */}
        {formulaLines(block.expression).map((eq, i) => (
          <span key={i} className={styles.math}>
            <MathText text={eq} />
          </span>
        ))}
      </p>
      {block.rearranged?.length ? (
        <p className={styles.formulaAlt}>
          Despejes:{" "}
          {block.rearranged.map((r) => (
            <span key={r} className={styles.math}>
              <MathText text={r} />
            </span>
          ))}
        </p>
      ) : null}
      <table className={styles.varTable}>
        <caption className={styles.srOnly}>Variables de {block.name}</caption>
        <thead>
          <tr>
            <th scope="col">Símbolo</th>
            <th scope="col">Significado</th>
            <th scope="col">Unidad</th>
          </tr>
        </thead>
        <tbody>
          {block.variables.map((v) => (
            <tr key={v.symbol}>
              <th scope="row" className={styles.math}>
                <MathText text={v.symbol} />
              </th>
              <td>{v.meaning}</td>
              <td>{v.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.formulaNotes}>
        <div>
          <SubTitle>De dónde surge</SubTitle>
          <p>{block.origin}</p>
        </div>
        <div>
          <SubTitle>Interpretación física</SubTitle>
          <p>{block.interpretation}</p>
        </div>
        <div>
          <SubTitle>Cuándo es válida</SubTitle>
          <ul>
            {block.validity.map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function WorkedExampleView({ block }: { block: WorkedExampleBlock }) {
  const after: [string, string | undefined][] = [
    ["Verificación", block.check],
    ["Qué significa para el robot", block.meaning],
    ["Error común", block.pitfall],
  ];
  return (
    <section className={styles.example} aria-labelledby={`${block.id}-t`}>
      <BlockTitle id={`${block.id}-t`} className={styles.blockTitle}>
        Ejemplo resuelto: {block.title}
      </BlockTitle>
      {block.problem ? <p className={styles.exProblem}>{block.problem}</p> : null}
      <p className={styles.exContext}>{block.context}</p>
      <div className={styles.exFrame}>
        <div>
          <SubTitle>Datos</SubTitle>
          <ul>
            {block.given.map((g) => (
              <li key={g} className={styles.math}>
                {g}
              </li>
            ))}
          </ul>
        </div>
        {block.unknown ? (
          <div>
            <SubTitle>Se busca</SubTitle>
            <p>{block.unknown}</p>
          </div>
        ) : null}
        {block.assumptions?.length ? (
          <div>
            <SubTitle>Supuestos</SubTitle>
            <ul>
              {block.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {block.principle || block.plan ? (
        <div className={styles.exPlan}>
          {block.principle ? (
            <p>
              <strong>Modelo.</strong> {block.principle}
            </p>
          ) : null}
          {block.plan ? (
            <p>
              <strong>Estrategia.</strong> {block.plan}
            </p>
          ) : null}
        </div>
      ) : null}
      <ol className={styles.exampleSteps} aria-label="Desarrollo">
        {block.steps.map((s) => (
          <li key={s.label}>
            <span className={styles.stepLabel}>{s.label}</span>
            <span className={styles.math}>{s.work}</span>
            {s.why ? <span className={styles.stepWhy}>{s.why}</span> : null}
          </li>
        ))}
      </ol>
      <p className={styles.result}>
        <strong>Resultado:</strong> {block.result}
      </p>
      {after.some(([, v]) => v) ? (
        <dl className={styles.exAfter}>
          {after
            .filter((r): r is [string, string] => Boolean(r[1]))
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
      ) : null}
      {block.variation ? (
        <details className={styles.exVariation}>
          <summary>
            <span className={styles.exVariationLabel}>Ahora tú:</span> {block.variation.prompt}
          </summary>
          <p>{block.variation.answer}</p>
        </details>
      ) : null}
    </section>
  );
}

const CONNECTION_GROUPS: { kind: ConnectionsBlock["items"][number]["kind"]; title: string }[] = [
  { kind: "requiere", title: "Antes necesitas" },
  { kind: "recomienda", title: "Conviene repasar" },
  { kind: "habilita", title: "Lo usarás en" },
  { kind: "relaciona", title: "Relacionado" },
];

const PATHWAY_NAME: Record<ConnectionsBlock["items"][number]["pathway"], string> = {
  kids: "RoboLine Kids",
  line: "Rescue Line",
  maze: "Rescue Maze",
  spec: "Especializaciones",
};

function ConnectionsView({ block }: { block: ConnectionsBlock }) {
  // Dentro de la parte «Conexiones» del ConceptRenderer el título de la parte ya nombra el bloque:
  // no se repite, y los grupos quedan un nivel por debajo de ese título.
  const nested = useContext(BlockHeadingLevel) === 4;
  const groups = (
    <BlockHeadingLevel.Provider value={3}>
      <div className={styles.connGroups}>
        {CONNECTION_GROUPS.map(({ kind, title }) => {
          const items = block.items.filter((i) => i.kind === kind);
          if (!items.length) return null;
          return (
            <div key={kind} className={styles.connGroup} data-kind={kind}>
              <SubTitle>{title}</SubTitle>
              <ul>
                {items.map((i) => (
                  <li key={i.concept}>
                    <span className={styles.connConcept}>{i.label}</span>{" "}
                    {i.sameLesson ? (
                      <span className={styles.connWhere}>en esta lección</span>
                    ) : (
                      <Link className={styles.connWhere} href={`/lecciones/${i.lesson}`} prefetch={false}>
                        {i.lessonTitle}
                        {i.otherRoute ? ` (${PATHWAY_NAME[i.pathway]})` : ""}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </BlockHeadingLevel.Provider>
  );
  if (nested) return <div className={styles.connections}>{groups}</div>;
  return (
    <section className={styles.connections} aria-labelledby={`${block.id}-t`}>
      <BlockTitle id={`${block.id}-t`} className={styles.blockTitle}>
        Conexiones de este concepto
      </BlockTitle>
      {groups}
    </section>
  );
}

const CPP_KEYWORDS = /\b(float|int|bool|void|if|else|return|for|while|const|true|false|double|long|unsigned|char)\b/;

function highlight(line: string): ReactNode[] {
  const commentAt = line.indexOf("//");
  const code = commentAt >= 0 ? line.slice(0, commentAt) : line;
  const comment = commentAt >= 0 ? line.slice(commentAt) : "";
  const parts = code.split(/(\b\d+\.?\d*f?\b|\b[a-z]+\b)/i);
  const out: ReactNode[] = parts.map((p, i) => {
    if (/^\d/.test(p)) return <span key={i} className={styles.tokNum}>{p}</span>;
    if (CPP_KEYWORDS.test(p) && p.match(CPP_KEYWORDS)?.[0] === p) return <span key={i} className={styles.tokKw}>{p}</span>;
    return p;
  });
  if (comment) out.push(<span key="c" className={styles.tokComment}>{comment}</span>);
  return out;
}

function CodeView({ block }: { block: CodeBlock }) {
  const lines = block.source.split("\n");
  const [active, setActive] = useState<number | null>(null);
  const explanation = block.lines.find((l) => l.line === active);
  return (
    <section className={styles.code} aria-labelledby={`${block.id}-t`}>
      <BlockTitle id={`${block.id}-t`} className={styles.blockTitle}>
        {block.title}
      </BlockTitle>
      <p>
        <strong>Propósito:</strong> {block.purpose}
      </p>
      <div className={styles.codeWrap}>
        <pre className={styles.pre} aria-label={`Código ${block.language}`}>
          {lines.map((line, i) => {
            const n = i + 1;
            const explained = block.lines.some((l) => l.line === n);
            return (
              <span key={n} className={styles.codeLine} data-active={active === n ? "true" : undefined}>
                {explained ? (
                  <button
                    type="button"
                    className={styles.lineNo}
                    aria-pressed={active === n}
                    aria-label={`Explicar línea ${n}`}
                    onClick={() => setActive(active === n ? null : n)}
                  >
                    {n}
                  </button>
                ) : (
                  <span className={styles.lineNo} aria-hidden="true">
                    {n}
                  </span>
                )}
                <code>{highlight(line)}</code>
                {"\n"}
              </span>
            );
          })}
        </pre>
        <div className={styles.lineExplain} role="status" aria-live="polite">
          {explanation ? (
            <p>
              <strong>Línea {explanation.line}.</strong> {explanation.explain}
            </p>
          ) : (
            <p className={styles.muted}>Pulsa un número de línea para ver qué hace.</p>
          )}
        </div>
      </div>
      <details className={styles.details}>
        <summary>Explicación completa, línea por línea</summary>
        <ol className={styles.plainList}>
          {block.lines.map((l) => (
            <li key={l.line}>
              <strong>Línea {l.line}:</strong> {l.explain}
            </li>
          ))}
        </ol>
      </details>
      {block.io ? (
        <p>
          <strong>Entradas y salidas:</strong> {block.io}
        </p>
      ) : null}
      {block.pitfalls?.length ? (
        <div>
          <SubTitle className={styles.h4}>Errores frecuentes</SubTitle>
          <ul className={styles.plainList}>
            {block.pitfalls.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <FeedbackLine tone="info">{block.executionNote}</FeedbackLine>
    </section>
  );
}

function ComponentCardsView({ block }: { block: ComponentCardsBlock }) {
  const [open, setOpen] = useState<string[]>([]);
  return (
    <div>
      <p className={styles.prompt}>{block.prompt}</p>
      <ul className={styles.cards}>
        {block.cards.map((c) => {
          const isOpen = open.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                className={styles.partCard}
                aria-expanded={isOpen}
                onClick={() => setOpen((o) => (isOpen ? o.filter((x) => x !== c.id) : [...o, c.id]))}
              >
                <Illustration id={c.illustration} className={styles.partArt} />
                <span className={styles.partName}>{c.name}</span>
                <span className={styles.partRole} data-open={isOpen ? "true" : undefined}>
                  {isOpen ? c.role : "¿Qué hace?"}
                </span>
                {isOpen && c.detail ? <span className={styles.partDetail}>{c.detail}</span> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p className={styles.muted} aria-live="polite">
        {open.length === block.cards.length ? "¡Las conoces todas!" : `${open.length} de ${block.cards.length} descubiertas`}
      </p>
    </div>
  );
}

function RobotLinkView({ block }: { block: RobotLinkBlock }) {
  const { track } = useRuntime();
  // La actividad fuera de la pantalla va en su propio párrafo, marcada como opcional: dentro del
  // mismo párrafo se leía como parte de lo que hay que hacer para seguir.
  const cut = block.body.indexOf(OFFSCREEN_PREFIX);
  const main = cut === -1 ? block.body : block.body.slice(0, cut).trim();
  const offscreen = cut === -1 ? "" : block.body.slice(cut + OFFSCREEN_PREFIX.length).trim();
  return (
    <section className={styles.robotLink} aria-labelledby={`${block.id}-t`}>
      {block.illustration ? <Illustration id={block.illustration} className={styles.robotArt} /> : null}
      {track === "kids" && !block.illustration ? (
        <div className={styles.robotArt}>
          <Chispa parts={block.reward?.part === "eyes" ? ["body", "eyes"] : ["body"]} size={160} />
        </div>
      ) : null}
      <div>
        <BlockTitle id={`${block.id}-t`} className={styles.blockTitle}>
          {block.title}
        </BlockTitle>
        {main ? (
          <p>
            <RichText text={main} />
          </p>
        ) : null}
        {offscreen ? (
          <p className={styles.offscreen}>
            <strong>Fuera de la pantalla</strong> <span className={styles.offscreenTag}>opcional</span>{" "}
            <RichText text={offscreen.charAt(0).toUpperCase() + offscreen.slice(1)} />
          </p>
        ) : null}
        {block.reward ? (
          <p className={styles.reward}>
            Al terminar la misión, tu robot gana: <strong>{block.reward.label}</strong>
          </p>
        ) : null}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Evaluables
// ---------------------------------------------------------------------------

/**
 * Orden en que se muestran las opciones: barajado y estable (igual en servidor y cliente), o
 * natural (A, B, C… o de menor a mayor) cuando las etiquetas son solo letras o números, donde
 * otro orden se vería descuidado. En ninguno de los dos casos el orden depende de cuál escribió
 * primero el autor.
 */
export function displayOrder(block: Pick<MultipleChoiceBlock, "id" | "options">): MultipleChoiceBlock["options"] {
  const labels = block.options.map((o) => o.label.trim());
  if (labels.every((l) => /^-?\d+(?:[.,]\d+)?$/.test(l))) {
    return [...block.options].sort((a, b) => Number(a.label.replace(",", ".")) - Number(b.label.replace(",", ".")));
  }
  if (labels.every((l) => /^[A-Za-z]$/.test(l))) return [...block.options].sort((a, b) => a.label.localeCompare(b.label));
  const byId = new Map(block.options.map((o) => [o.id, o]));
  return seededShuffle([...byId.keys()], block.id).map((id) => byId.get(id)!);
}

function MultipleChoiceView({ block }: { block: MultipleChoiceBlock }) {
  const { stateOf, respond, track } = useRuntime();
  const saved = stateOf(block.id)?.last;
  const initial = saved?.kind === "choice" ? saved.value : [];
  const [selected, setSelected] = useState<string[]>(initial);
  const [verdict, setVerdict] = useState<Verdict | null>(saved?.kind === "choice" ? gradeChoice(block, saved.value) : null);
  const multi = block.correct.length > 1;
  const name = useId();
  // Tarjetas grandes para Kids (texto) y para la selección visual (ilustración + texto).
  const visual = block.variant === "visual" || block.variant === "cards";
  const instant = track === "kids" && !multi;
  // El autor suele escribir primero la respuesta correcta: mostrarla siempre arriba permitiría acertar sin entender.
  const options = useMemo(() => displayOrder(block), [block]);

  function check(choice: string[]) {
    const v = gradeChoice(block, choice);
    setVerdict(v);
    respond(block, { kind: "choice", value: choice }, v);
  }

  function toggle(id: string) {
    const next = multi ? (selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]) : [id];
    setSelected(next);
    if (instant) check(next);
  }

  return (
    <fieldset className={styles.exercise}>
      <legend className={styles.prompt}>
        {block.prompt} <SolvedBadge blockId={block.id} />
      </legend>
      {multi ? <p className={styles.muted}>Puedes elegir varias opciones.</p> : null}
      <div className={visual ? styles.visualOptions : styles.options}>
        {options.map((o) => {
          const isSel = selected.includes(o.id);
          return (
            <label key={o.id} className={visual ? styles.visualOption : styles.option} data-selected={isSel ? "true" : undefined}>
              <input
                type={multi ? "checkbox" : "radio"}
                name={name}
                value={o.id}
                checked={isSel}
                onChange={() => toggle(o.id)}
                className={visual ? styles.srOnlyInput : undefined}
              />
              {o.illustration ? <Illustration id={o.illustration} className={styles.optionArt} /> : null}
              <span className={styles.optionLabel}>{o.label}</span>
            </label>
          );
        })}
      </div>
      {!instant ? (
        <div className={styles.actions}>
          <button type="button" className={styles.primaryBtn} disabled={selected.length === 0} onClick={() => check(selected)}>
            Comprobar
          </button>
        </div>
      ) : null}
      <VerdictView verdict={verdict} />
      <Hints block={block} hints={block.hints} />
    </fieldset>
  );
}

function PredictionView({ block }: { block: PredictionBlock }) {
  const { stateOf, respond, track } = useRuntime();
  const saved = stateOf(block.id)?.last;
  const recorded = saved?.kind === "prediction" ? saved.value : null;
  const [choice, setChoice] = useState<string>(recorded ?? "");
  const name = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!choice) return;
    respond(block, { kind: "prediction", value: choice }, gradePrediction(block, choice));
  }

  const recordedLabel = block.options.find((o) => o.id === recorded)?.label;
  return (
    <form className={styles.exercise} onSubmit={submit}>
      <fieldset className={styles.bare}>
        <legend className={styles.prompt}>{block.prompt}</legend>
        <p className={styles.muted}>{track === "kids" ? "No hay respuesta mala: es lo que tú crees." : "Una predicción no se califica: sirve para contrastar con lo que observes."}</p>
        <div className={styles.options}>
          {block.options.map((o) => (
            <label key={o.id} className={styles.option} data-selected={choice === o.id ? "true" : undefined}>
              <input type="radio" name={name} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} />
              <span className={styles.optionLabel}>{o.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.actions}>
        <button type="submit" className={styles.primaryBtn} disabled={!choice || choice === recorded}>
          {recorded ? "Cambiar predicción" : "Guardar predicción"}
        </button>
      </div>
      <div role="status" aria-live="polite">
        {recordedLabel ? (
          <FeedbackLine tone="info">
            Tu predicción: <strong>{recordedLabel}</strong>. {block.reveal}
          </FeedbackLine>
        ) : null}
      </div>
    </form>
  );
}

function OrderingView({ block }: { block: OrderingBlock }) {
  const { stateOf, respond } = useRuntime();
  const saved = stateOf(block.id)?.last;
  const [order, setOrder] = useState<string[]>(
    saved?.kind === "ordering" && saved.value.length === block.items.length ? saved.value : seededShuffle(block.items.map((i) => i.id), block.id),
  );
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const label = (id: string) => block.items.find((i) => i.id === id)?.label ?? id;

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target]!, next[index]!];
    setOrder(next);
    setVerdict(null);
  }

  function check() {
    const v = gradeOrdering(block, order);
    setVerdict(v);
    respond(block, { kind: "ordering", value: order }, v);
  }

  return (
    <div className={styles.exercise} role="group" aria-labelledby={`${block.id}-p`}>
      <p id={`${block.id}-p`} className={styles.prompt}>
        {block.prompt} <SolvedBadge blockId={block.id} />
      </p>
      <ol className={styles.orderList}>
        {order.map((id, i) => (
          <li key={id} className={styles.orderItem}>
            <span className={styles.orderPos} aria-hidden="true">
              {i + 1}
            </span>
            <span className={styles.orderText}>{label(id)}</span>
            <span className={styles.orderBtns}>
              <button type="button" className={styles.iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir: ${label(id)}`}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => move(i, 1)}
                disabled={i === order.length - 1}
                aria-label={`Bajar: ${label(id)}`}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <button type="button" className={styles.primaryBtn} onClick={check}>
          Comprobar orden
        </button>
      </div>
      <VerdictView verdict={verdict} />
      <Hints block={block} hints={block.hints} />
    </div>
  );
}

function MatchingView({ block }: { block: MatchingBlock }) {
  const { stateOf, respond } = useRuntime();
  const saved = stateOf(block.id)?.last;
  const [answer, setAnswer] = useState<Record<string, string>>(saved?.kind === "matching" ? saved.value : {});
  const [picked, setPicked] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const rights = seededShuffle(block.pairs.map((p) => p.id), `${block.id}-r`);
  const pairNo = (leftId: string) => block.pairs.findIndex((p) => p.id === leftId) + 1;
  const ownerOf = (rightId: string) => Object.keys(answer).find((l) => answer[l] === rightId);

  function chooseRight(rightId: string) {
    if (!picked) return;
    const next = { ...answer };
    for (const k of Object.keys(next)) if (next[k] === rightId) delete next[k];
    next[picked] = rightId;
    setAnswer(next);
    setPicked(null);
    setVerdict(null);
  }

  function check() {
    const v = gradeMatching(block, answer);
    setVerdict(v);
    respond(block, { kind: "matching", value: answer }, v);
  }

  return (
    <div className={styles.exercise} role="group" aria-labelledby={`${block.id}-p`}>
      <p id={`${block.id}-p`} className={styles.prompt}>
        {block.prompt} <SolvedBadge blockId={block.id} />
      </p>
      <p className={styles.muted}>{picked ? "Ahora toca su pareja a la derecha." : "Toca un elemento de la izquierda y luego su pareja."}</p>
      <div className={styles.matchGrid}>
        <ul className={styles.matchCol} aria-label="Elementos">
          {block.pairs.map((p) => {
            const paired = answer[p.id];
            const pairedLabel = block.pairs.find((x) => x.id === paired)?.right;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={styles.matchBtn}
                  aria-pressed={picked === p.id}
                  data-paired={paired ? String(pairNo(p.id)) : undefined}
                  onClick={() => setPicked(picked === p.id ? null : p.id)}
                >
                  {p.illustration ? <Illustration id={p.illustration} className={styles.matchArt} /> : null}
                  <span>{p.left}</span>
                  {pairedLabel ? <span className={styles.matchTag}>→ {pairedLabel}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
        <ul className={styles.matchCol} aria-label="Parejas">
          {rights.map((rid) => {
            const pair = block.pairs.find((p) => p.id === rid)!;
            const owner = ownerOf(rid);
            return (
              <li key={rid}>
                <button
                  type="button"
                  className={styles.matchBtn}
                  disabled={!picked}
                  data-paired={owner ? String(pairNo(owner)) : undefined}
                  onClick={() => chooseRight(rid)}
                >
                  <span>{pair.right}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.primaryBtn} onClick={check} disabled={Object.keys(answer).length < block.pairs.length}>
          Comprobar parejas
        </button>
      </div>
      <VerdictView verdict={verdict} />
      <Hints block={block} hints={block.hints} />
    </div>
  );
}

function NumericView({ block }: { block: NumericBlock }) {
  const { stateOf, respond } = useRuntime();
  const st = stateOf(block.id);
  const saved = st?.last;
  const [text, setText] = useState(saved?.kind === "numeric" ? String(saved.value) : "");
  const [verdict, setVerdict] = useState<Verdict | null>(saved?.kind === "numeric" ? gradeNumeric(block, saved.value) : null);
  const [showSolution, setShowSolution] = useState(false);
  const inputId = useId();
  const fbId = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = parseDecimal(text);
    const v = gradeNumeric(block, value);
    setVerdict(v);
    respond(block, { kind: "numeric", value }, v);
  }

  const canSeeSolution = st?.correct || (st?.attempts ?? 0) >= 3;
  return (
    <form className={styles.exercise} onSubmit={submit} noValidate>
      <label htmlFor={inputId} className={styles.prompt}>
        {block.prompt} <SolvedBadge blockId={block.id} />
      </label>
      <div className={styles.numericRow}>
        <input
          id={inputId}
          className={styles.numberInput}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          aria-describedby={fbId}
          aria-invalid={verdict?.invalid ? true : undefined}
          onChange={(e) => setText(e.target.value)}
        />
        <span className={styles.unit}>{block.unit}</span>
        <button type="submit" className={styles.primaryBtn} disabled={text.trim() === ""}>
          Comprobar
        </button>
      </div>
      <div id={fbId}>
        <VerdictView verdict={verdict} />
      </div>
      <Hints block={block} hints={block.hints} />
      {canSeeSolution ? (
        showSolution ? (
          <p className={styles.solution}>
            <strong>Solución:</strong> <span className={styles.math}>{block.solution}</span>
          </p>
        ) : (
          <button type="button" className={styles.ghostBtn} onClick={() => setShowSolution(true)}>
            Ver solución desarrollada
          </button>
        )
      ) : null}
    </form>
  );
}

function OpenResponseView({ block }: { block: OpenResponseBlock }) {
  const { stateOf, respond } = useRuntime();
  const saved = stateOf(block.id)?.last;
  const [text, setText] = useState(saved?.kind === "open" ? saved.value : "");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const id = useId();

  function submit(e: FormEvent) {
    e.preventDefault();
    const v = gradeOpen(block, text);
    setVerdict(v);
    respond(block, { kind: "open", value: text.slice(0, 4000) }, v);
  }

  return (
    <form className={styles.exercise} onSubmit={submit}>
      <label htmlFor={id} className={styles.prompt}>
        {block.prompt}
      </label>
      <ul className={styles.plainList}>
        {block.guidance.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
      <textarea id={id} className={styles.textarea} rows={5} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} />
      <div className={styles.actions}>
        <button type="submit" className={styles.primaryBtn}>
          Guardar respuesta
        </button>
        <span className={styles.muted}>
          {text.trim().length}/{block.minLength} caracteres mínimos · se guarda solo en este navegador
        </span>
      </div>
      <VerdictView verdict={verdict} />
    </form>
  );
}

function InteractiveView({ block }: { block: InteractiveBlock }) {
  const { stateOf, track } = useRuntime();
  const achieved = stateOf(block.id)?.correct ?? false;
  return (
    <section className={styles.interactive} aria-labelledby={`${block.id}-t`}>
      <header className={styles.interactiveHead}>
        <p id={`${block.id}-t`} className={styles.prompt}>
          {block.instructions}
        </p>
        {block.goal ? (
          <p className={styles.goal} data-done={achieved ? "true" : undefined}>
            {achieved ? <CheckGlyph /> : <span className={styles.goalDot} aria-hidden="true" />}
            <span>
              {track === "kids" ? "Meta" : "Objetivo"}: {block.goal}
              {achieved ? <span className={styles.srOnly}> (logrado)</span> : null}
            </span>
          </p>
        ) : null}
      </header>
      <InteractiveHost block={block} />
      <Hints block={block} hints={block.hints} />
      {/* En Kids la nota del modelo va en «Para saber más», al final del paso (kids/KidsExtras). */}
      {track === "kids" ? null : (
        <details className={styles.modelNote}>
          <summary>Modelo e hipótesis</summary>
          <p>{block.modelNote}</p>
        </details>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Kids: explorar una pieza y clasificar (SCA-04)
// ---------------------------------------------------------------------------

function AnatomyView({ block }: { block: AnatomyBlock }) {
  const [active, setActive] = useState<string | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const current = block.parts.find((p) => p.id === active) ?? null;
  return (
    <section className={styles.anatomy} aria-labelledby={`${block.id}-t`}>
      <BlockTitle id={`${block.id}-t`} className={styles.prompt}>
        {block.prompt}
      </BlockTitle>
      <div className={styles.anatomyGrid}>
        <div className={styles.anatomyArt}>
          <Anatomy component={block.component as AnatomyId} active={active} title={current ? `Parte resaltada: ${current.label}` : `Dibujo: ${block.parts.map((p) => p.label).join(", ")}`} />
        </div>
        <div>
          <ul className={styles.anatomyParts}>
            {block.parts.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={styles.anatomyBtn}
                  aria-pressed={active === p.id}
                  data-seen={seen.includes(p.id) ? "true" : undefined}
                  onClick={() => {
                    setActive(active === p.id ? null : p.id);
                    setSeen((x) => (x.includes(p.id) ? x : [...x, p.id]));
                  }}
                >
                  {p.label}
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.anatomyDoes} aria-live="polite">
            {current ? (
              <>
                <strong>{current.label}:</strong> {current.does}
              </>
            ) : (
              "Toca una parte para ver qué hace."
            )}
          </p>
          <p className={styles.muted}>{seen.length === block.parts.length ? "¡Ya conoces todas las partes!" : `${seen.length} de ${block.parts.length} partes descubiertas`}</p>
        </div>
      </div>
    </section>
  );
}

function SortView({ block }: { block: SortBlock }) {
  const { stateOf, respond } = useRuntime();
  const saved = stateOf(block.id)?.last;
  const [answer, setAnswer] = useState<Record<string, string>>(saved?.kind === "sort" ? saved.value : {});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const items = useMemo(() => seededShuffle(block.items, `${block.id}-items`), [block.items, block.id]);
  const done = block.items.every((i) => answer[i.id]);

  function choose(itemId: string, bin: string) {
    setAnswer((a) => ({ ...a, [itemId]: bin }));
    setVerdict(null);
  }

  function check() {
    const v = gradeSort(block, answer);
    setVerdict(v);
    respond(block, { kind: "sort", value: answer }, v);
  }

  return (
    <div className={styles.exercise} role="group" aria-labelledby={`${block.id}-p`}>
      <p id={`${block.id}-p`} className={styles.prompt}>
        {block.prompt} <SolvedBadge blockId={block.id} />
      </p>
      <ul className={styles.sortList}>
        {items.map((it) => (
          <li key={it.id} className={styles.sortItem}>
            <span className={styles.sortLabel} id={`${block.id}-${it.id}`}>
              {it.label}
            </span>
            <span className={styles.sortBins} role="radiogroup" aria-labelledby={`${block.id}-${it.id}`}>
              {block.bins.map((b) => (
                <button key={b.id} type="button" role="radio" aria-checked={answer[it.id] === b.id} className={styles.sortBin} onClick={() => choose(it.id, b.id)}>
                  {b.label}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <button type="button" className={styles.primaryBtn} onClick={check} disabled={!done}>
          Comprobar
        </button>
      </div>
      <VerdictView verdict={verdict} />
      <Hints block={block} hints={block.hints} />
    </div>
  );
}

// ---------------------------------------------------------------------------

export function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "text":
      return <TextView block={block} />;
    case "callout":
      return <CalloutView block={block} />;
    case "mission":
      return <MissionView block={block} />;
    case "illustration":
      return <IllustrationView block={block} />;
    case "visual-example":
      return <VisualExampleView block={block} />;
    case "more":
      return <MoreView block={block} />;
    case "concept":
      return <ConceptView block={block} />;
    case "formula":
      return <FormulaView block={block} />;
    case "worked-example":
      return <WorkedExampleView block={block} />;
    case "connections":
      return <ConnectionsView block={block} />;
    case "code":
      return <CodeView block={block} />;
    case "component-cards":
      return <ComponentCardsView block={block} />;
    case "robot-link":
      return <RobotLinkView block={block} />;
    case "multiple-choice":
      return <MultipleChoiceView block={block} />;
    case "prediction":
      return <PredictionView block={block} />;
    case "ordering":
      return <OrderingView block={block} />;
    case "matching":
      return <MatchingView block={block} />;
    case "sort":
      return <SortView block={block} />;
    case "anatomy":
      return <AnatomyView block={block} />;
    case "numeric":
      return <NumericView block={block} />;
    case "open-response":
      return <OpenResponseView block={block} />;
    case "interactive":
      return <InteractiveView block={block} />;
  }
}
