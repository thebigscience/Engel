"use client";
/**
 * Reproductor Kids: navegación inmersiva. Arriba solo «Salir de la misión», el avance discreto
 * y la ayuda; en el centro una pantalla con una idea; abajo una sola acción siguiente.
 * No se muestran a la vez la navegación global y todas las pantallas de la misión.
 */
import Link from "next/link";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { Chispa } from "@/features/kids/Chispa";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import type { MascotState } from "@/lib/mascot/registry";
import type { LessonDefinition, LessonStep } from "@/lib/lessons/types";
import { allBlocks } from "@/lib/lessons/types";
import { LessonLoading, LessonNotices, ResetControl } from "../core/LessonNotices";
import { SceneRenderer } from "../core/SceneRenderer";
import { useLessonController, type LessonController } from "../core/useLessonController";
import { LessonRuntimeProvider } from "../runtime";
import s from "./kids-player.module.css";

/**
 * Engel según la escena. Presenta, pregunta y explica; en las pantallas donde el niño manipula
 * un simulador, construye o programa (`null`) se aparta para no competir con la actividad y
 * vuelve en la pista y en la retroalimentación.
 */
const SCENE_STATE: Record<string, MascotState | null> = {
  mision: "greeting",
  explorar: "curious",
  mirar: "curious",
  observar: "curious",
  pieza: "curious",
  mecanismo: "curious",
  reto: "curious",
  descubrir: "idea",
  concluir: "idea",
  predecir: "thinking",
  planear: "thinking",
  clasificar: "thinking",
  comprobar: "thinking",
  investigar: "thinking",
  codigo: "explaining",
  explicar: "explaining",
  aplicar: "explaining",
  revisar: "explaining",
  falla: "error",
  errores: "error",
  arreglar: "retry",
  depurar: "retry",
  probar: null,
  experimentar: null,
  mover: null,
  construir: null,
  armar: null,
  programar: null,
  resolver: null,
};

export function KidsLessonPlayer({ lesson }: { lesson: LessonDefinition }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const c = useLessonController(lesson, headingRef);
  const [help, setHelp] = useState(false);
  const total = lesson.steps.length;

  return (
    <div className={s.player} data-track="kids" data-route="kids">
      <header className={s.bar}>
        <Link href="/misiones" className={s.exit}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span>Salir de la misión</span>
        </Link>
        <h1 className={s.mission}>{lesson.title}</h1>
        <div className={s.dots} role="img" aria-label={`Pantalla ${c.stepIndex + 1} de ${total}`}>
          {lesson.steps.map((st, i) => (
            <span key={st.id} className={s.dot} data-state={i < c.stepIndex || (c.progress.completedAt && i <= c.progress.maxStep) ? "done" : i === c.stepIndex ? "current" : undefined} />
          ))}
        </div>
        <button type="button" className={s.helpBtn} aria-expanded={help} aria-controls="kids-ayuda" onClick={() => setHelp((v) => !v)}>
          <span aria-hidden="true">?</span>
          <span className={s.helpText}>Ayuda</span>
        </button>
      </header>

      {help ? (
        <HelpPanel step={c.step} onClose={() => setHelp(false)}>
          {c.hydrated ? <ResetControl lesson={lesson} progress={c.progress} /> : null}
        </HelpPanel>
      ) : null}

      <LessonNotices lesson={lesson} c={c} />

      {!c.hydrated ? (
        <div className={s.stage}>
          <LessonLoading kids />
        </div>
      ) : (
        <LessonRuntimeProvider lesson={lesson} progress={c.progress}>
          <section className={s.stage} aria-labelledby="step-heading" data-scene={c.step.scene}>
            {c.showCompletion ? (
              <Completion lesson={lesson} c={c} headingRef={headingRef} />
            ) : (
              <>
                <div className={s.stepHead}>
                  {/* En la pantalla de misión Engel ya aparece dentro del bloque. */}
                  {(() => {
                    if (c.step.blocks.some((b) => b.kind === "mission")) return null;
                    const state = SCENE_STATE[c.step.scene ?? ""];
                    return state === null ? null : <LearningMascot character="engel" state={state ?? "explaining"} size={72} className={s.mascot} />;
                  })()}
                  <div>
                    <p className={s.stepLabel}>{c.step.label}</p>
                    <h2 id="step-heading" ref={headingRef} tabIndex={-1} className={s.stepTitle}>
                      {c.step.title}
                    </h2>
                  </div>
                </div>
                <SceneRenderer lessonId={lesson.id} step={c.step} />
              </>
            )}
          </section>
          {!c.showCompletion ? <ActionBar c={c} /> : null}
        </LessonRuntimeProvider>
      )}
    </div>
  );
}

function ActionBar({ c }: { c: LessonController }) {
  const locked = c.pending.length > 0;
  return (
    <div className={s.actions}>
      {c.stepIndex > 0 ? (
        <button type="button" className={s.back} onClick={() => c.go(c.stepIndex - 1)}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Atrás
        </button>
      ) : (
        <span />
      )}
      <div className={s.nextWrap}>
        {locked ? (
          <span className={s.reason} id="next-reason">
            Completa la meta de esta pantalla para seguir.
          </span>
        ) : null}
        <button
          type="button"
          className={s.next}
          disabled={locked}
          aria-describedby={locked ? "next-reason" : undefined}
          onClick={() => (c.isLast ? c.finish() : c.go(c.stepIndex + 1))}
        >
          {c.isLast ? (c.progress.completedAt ? "Ver mi logro" : "Terminar misión") : "Siguiente"}
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Ayuda contextual: qué hacer en esta pantalla y dónde están las pistas. */
function HelpPanel({ step, onClose, children }: { step: LessonStep; onClose: () => void; children?: ReactNode }) {
  const hasHints = step.blocks.some((b) => "hints" in b && Array.isArray(b.hints) && b.hints.length > 0);
  const hasMore = step.blocks.some((b) => b.kind === "more");
  return (
    <aside id="kids-ayuda" className={s.help} aria-label="Ayuda">
      <LearningMascot character="engel" state="hint" size={96} />
      <div>
        <p className={s.helpTitle}>¿Te atoraste?</p>
        <ul className={s.helpList}>
          <li>Lee la instrucción de la actividad otra vez, despacio.</li>
          {hasHints ? <li>Toca «Pedir una pista»: las pistas no quitan puntos.</li> : null}
          {hasMore ? <li>Abre «¿Por qué pasa?» para ver la explicación.</li> : null}
          <li>Puedes volver a la pantalla anterior con «Atrás».</li>
          <li>Si sigue sin salir, pide ayuda a tu coach.</li>
        </ul>
        <button type="button" className={s.helpClose} onClick={onClose}>
          Entendido
        </button>
        {children}
      </div>
    </aside>
  );
}

function Completion({ lesson, c, headingRef }: { lesson: LessonDefinition; c: LessonController; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const reward = allBlocks(lesson).find((b) => b.kind === "robot-link" && b.reward);
  const part = reward && reward.kind === "robot-link" ? reward.reward : undefined;
  return (
    <div className={s.completion}>
      <div className={s.celebration}>
        <LearningMascot character="engel" state="celebration" size={160} animated cycles={2} priority />
        {part ? <Chispa parts={part.part === "body" ? ["body"] : ["body", part.part]} size={170} title="Tu robot con su pieza nueva" /> : null}
      </div>
      <h2 ref={headingRef} tabIndex={-1} id="step-heading" className={s.stepTitle}>
        ¡Misión cumplida!
      </h2>
      <p className={s.completionText}>
        {part ? (
          <>
            Desbloqueaste una pieza para tu robot: <strong>{part.label}</strong>.
          </>
        ) : (
          "Aprendiste algo nuevo para tu robot."
        )}
      </p>
      <div className={s.completionActions}>
        <Link href="/misiones" className={s.next}>
          Volver a Misiones
        </Link>
        {part ? (
          <Link href="/mi-robot" className={s.secondary}>
            Ver mi robot
          </Link>
        ) : null}
        <button type="button" className={s.secondary} onClick={c.review}>
          Repasar la misión
        </button>
      </div>
    </div>
  );
}
