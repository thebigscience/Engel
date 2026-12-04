"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { LAST_STEP, LESSON_STEPS, MAX_HINTS, useProgress, type UseProgressResult } from "@/lib/progress";
import { evaluateChallenge, type ChallengeVerdict } from "./challenge";
import { getLessonContent, type LessonContent, type Ruta } from "./content";
import { formatOhms, parseDecimal } from "./format";
import { LedSimulator, WarningIcon } from "./LedSimulator";
import styles from "./LedLesson.module.css";

interface LedLessonProps {
  ruta: Ruta;
}

export function LedLesson({ ruta }: LedLessonProps) {
  const content = getLessonContent(ruta);
  const progress = useProgress(ruta);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);

  useEffect(() => {
    if (focusRequest > 0) headingRef.current?.focus();
  }, [focusRequest]);

  function goTo(target: number) {
    if (!progress.canEnterStep(target)) return;
    progress.goToStep(target);
    setFocusRequest((n) => n + 1);
  }

  const kids = content.audience === "kids";

  return (
    <div className={`${styles.root} ${kids ? styles.kids : ""}`} data-audience={content.audience}>
      <LessonHeader content={content} progress={progress} />

      {progress.hydrated && progress.recovered && (
        <div className={`${styles.notice} ${styles.noticeWarning}`} role="status" data-testid="recovered-notice">
          <WarningIcon />
          <div>
            <p>
              Encontramos datos de progreso dañados en este navegador y los descartamos. La lección empieza de nuevo.
            </p>
            <button type="button" className={`${styles.button} ${styles.buttonGhost}`} onClick={progress.dismissRecovery}>
              Entendido
            </button>
          </div>
        </div>
      )}
      {progress.hydrated && progress.storage === "memory" && (
        <div className={`${styles.notice} ${styles.noticeInfo}`} role="status">
          <InfoIcon />
          <p>Este navegador no permite guardar datos locales. Tu progreso se perderá al recargar la página.</p>
        </div>
      )}

      {!progress.hydrated ? (
        <div className={styles.loading} role="status" aria-live="polite">
          <span className={styles.spinner} aria-hidden="true" />
          Cargando tu progreso…
        </div>
      ) : (
        <div className={styles.layout}>
          <Stepper content={content} progress={progress} onSelect={goTo} />
          <section className={styles.card} aria-labelledby="lesson-step-heading">
            <p className={styles.stepCount}>
              Paso {progress.step + 1} de {LESSON_STEPS.length}
            </p>
            <h2 id="lesson-step-heading" ref={headingRef} tabIndex={-1} className={styles.stepHeading}>
              {content.stepLabels[progress.stepId]}
            </h2>
            <StepBody content={content} progress={progress} onRestart={() => goTo(0)} />
            <StepNav content={content} progress={progress} onGo={goTo} />
          </section>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Encabezado
// ---------------------------------------------------------------------------

function LessonHeader({ content, progress }: { content: LessonContent; progress: UseProgressResult }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <header className={styles.header}>
      <nav aria-label="Ruta de navegación">
        <ol className={styles.breadcrumbs}>
          <li>
            <Link href="/academia">Academia</Link>
          </li>
          <li>
            <Link href={`/academia/${content.ruta}`}>{content.routeName}</Link>
          </li>
          <li aria-current="page">{content.title}</li>
        </ol>
      </nav>
      <p className={styles.eyebrow}>
        {content.routeName} · {content.unitLabel}
      </p>
      <h1 className={styles.title}>{content.title}</h1>
      <p className={styles.subtitle}>{content.subtitle}</p>
      <ul className={styles.metaList} aria-label="Datos de la lección">
        <li className={styles.metaItem}>{content.durationMin} min</li>
        <li className={styles.metaItem}>{content.audience === "kids" ? "Nivel Kids" : "Nivel técnico"}</li>
        <li className={styles.metaItem}>Práctica virtual</li>
        <li className={styles.metaItem}>
          Versión {content.version}
        </li>
        {progress.hydrated && (
          <li className={progress.completed ? `${styles.metaItem} ${styles.badgeSuccess}` : styles.metaItem} data-testid="lesson-status">
            {progress.completed ? (
              <>
                <CheckIcon /> Dominio demostrado en el reto
              </>
            ) : progress.maxStep > 0 ? (
              "En curso"
            ) : (
              "Sin empezar"
            )}
          </li>
        )}
      </ul>
      {progress.hydrated && (
        <div className={styles.headerActions}>
          <span className={styles.helpText}>
            {progress.storage === "local"
              ? "Progreso demo guardado solo en este navegador."
              : "Progreso demo temporal (sin almacenamiento local)."}
          </span>
          {(progress.maxStep > 0 || progress.prediction !== null || progress.challenge.attempts > 0) &&
            (confirming ? (
              <span className={styles.confirm} role="group" aria-label="Confirmar reinicio">
                <span>¿Borrar el progreso de esta lección?</span>
                <button
                  type="button"
                  className={`${styles.button} ${styles.buttonDanger}`}
                  onClick={() => {
                    progress.reset();
                    setConfirming(false);
                  }}
                >
                  Sí, reiniciar
                </button>
                <button type="button" className={`${styles.button} ${styles.buttonGhost}`} onClick={() => setConfirming(false)}>
                  Cancelar
                </button>
              </span>
            ) : (
              <button type="button" className={`${styles.button} ${styles.buttonGhost}`} onClick={() => setConfirming(true)}>
                Reiniciar progreso
              </button>
            ))}
        </div>
      )}
    </header>
  );
}

// ---------------------------------------------------------------------------
// Pasos
// ---------------------------------------------------------------------------

function Stepper({
  content,
  progress,
  onSelect,
}: {
  content: LessonContent;
  progress: UseProgressResult;
  onSelect: (step: number) => void;
}) {
  return (
    <nav className={styles.stepper} aria-label="Pasos de la lección">
      <ol className={styles.stepperList}>
        {LESSON_STEPS.map((id, index) => {
          const current = index === progress.step;
          const enabled = progress.canEnterStep(index);
          const done = index < progress.maxStep || (id === "reto" && progress.completed) || (index === LAST_STEP && progress.completed);
          return (
            <li key={id}>
              <button
                type="button"
                className={styles.stepButton}
                aria-current={current ? "step" : undefined}
                data-done={done ? "true" : undefined}
                disabled={!enabled}
                onClick={() => onSelect(index)}
              >
                <span className={styles.stepIndex} aria-hidden="true">
                  {done ? <CheckIcon /> : index + 1}
                </span>
                <span className={styles.stepLabel}>{content.stepLabels[id]}</span>
                {done && <span className={styles.srOnly}> (completado)</span>}
                {!enabled && <span className={styles.srOnly}> (bloqueado)</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepNav({
  content,
  progress,
  onGo,
}: {
  content: LessonContent;
  progress: UseProgressResult;
  onGo: (step: number) => void;
}) {
  const reasonId = useId();
  const { step } = progress;
  const next = step + 1;
  const isLast = step === LAST_STEP;
  const canNext = !isLast && progress.canEnterStep(next);
  let reason: string | null = null;
  if (!isLast && !canNext) {
    if (progress.stepId === "prediccion") reason = "Registra tu predicción para continuar.";
    else if (progress.stepId === "reto") reason = "Supera el reto para ver el resumen.";
  }

  return (
    <div className={styles.stepNav}>
      {step > 0 ? (
        <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => onGo(step - 1)}>
          Anterior
        </button>
      ) : (
        <span />
      )}
      {isLast ? (
        <Link href={`/academia/${content.ruta}`} className={`${styles.button} ${styles.buttonPrimary}`}>
          Volver a {content.routeName}
        </Link>
      ) : (
        <div className={styles.nextWrap}>
          {reason && (
            <span id={reasonId} className={styles.helpText}>
              {reason}
            </span>
          )}
          <button
            type="button"
            className={`${styles.button} ${styles.buttonPrimary}`}
            disabled={!canNext}
            aria-describedby={reason ? reasonId : undefined}
            onClick={() => onGo(next)}
          >
            Siguiente: {content.stepLabels[LESSON_STEPS[next] ?? "resumen"]}
          </button>
        </div>
      )}
    </div>
  );
}

function StepBody({
  content,
  progress,
  onRestart,
}: {
  content: LessonContent;
  progress: UseProgressResult;
  onRestart: () => void;
}) {
  switch (progress.stepId) {
    case "objetivo":
      return <ObjectiveStep content={content} />;
    case "prediccion":
      return <PredictionStep content={content} progress={progress} />;
    case "simulador":
      return <SimulatorStep content={content} progress={progress} />;
    case "ejemplo":
      return <ExampleStep content={content} />;
    case "reto":
      return <ChallengeStep content={content} progress={progress} />;
    case "resumen":
      return <SummaryStep content={content} progress={progress} onRestart={onRestart} />;
  }
}

function ObjectiveStep({ content }: { content: LessonContent }) {
  return (
    <div className={styles.stack}>
      <div>
        <h3 className={styles.sectionTitle}>{content.objectiveHeading}</h3>
        <ul className={styles.list}>
          {content.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </div>

      <ul className={styles.parts} aria-label="Partes del circuito">
        {content.parts.map((part) => (
          <li key={part.name} className={styles.part}>
            <PartIcon kind={part.icon} />
            <span>
              <strong>{part.name}</strong>
              <span className={styles.partRole}>{part.role}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className={styles.callout}>
        <h3 className={styles.sectionTitle}>{content.audience === "kids" ? "Piensa en esto" : "Idea clave"}</h3>
        <p>{content.analogy}</p>
      </div>

      <div>
        <h3 className={styles.sectionTitle}>{content.audience === "kids" ? "¿Para qué le sirve a tu robot?" : "Conexión con el robot"}</h3>
        <p>{content.robotConnection}</p>
      </div>

      <div className={styles.twoCol}>
        <div>
          <h3 className={styles.sectionTitle}>Antes de empezar</h3>
          <ul className={styles.list}>
            {content.prerequisites.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className={styles.sectionTitle}>{content.audience === "kids" ? "Nuestro LED" : "Supuestos del modelo"}</h3>
          <p className={styles.small}>{content.modelNote}</p>
        </div>
      </div>

      <div className={`${styles.notice} ${styles.noticeInfo}`}>
        <InfoIcon />
        <p>
          <strong>Seguridad: </strong>
          {content.safetyNote}
        </p>
      </div>
    </div>
  );
}

function PredictionStep({ content, progress }: { content: LessonContent; progress: UseProgressResult }) {
  const [choice, setChoice] = useState<string>(progress.prediction ?? "");
  const recorded = content.prediction.options.find((o) => o.id === progress.prediction);
  const name = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (choice) progress.recordPrediction(choice);
  }

  return (
    <form className={styles.stack} onSubmit={submit}>
      <p className={styles.lead}>{content.prediction.context}</p>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{content.prediction.question}</legend>
        <div className={styles.options}>
          {content.prediction.options.map((option) => (
            <label key={option.id} className={styles.option}>
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={choice === option.id}
                onChange={() => setChoice(option.id)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.actions}>
        <button type="submit" className={`${styles.button} ${styles.buttonPrimary}`} disabled={!choice || choice === progress.prediction}>
          {recorded ? "Cambiar predicción" : "Registrar predicción"}
        </button>
      </div>
      <p className={styles.helpText} role="status">
        {recorded
          ? `Predicción registrada: “${recorded.label}”. La comprobarás en el siguiente paso.`
          : "Todavía no hay predicción. No se califica: sirve para comparar con lo que observes."}
      </p>
    </form>
  );
}

function SimulatorStep({ content, progress }: { content: LessonContent; progress: UseProgressResult }) {
  const [revealed, setRevealed] = useState(false);
  const recorded = content.prediction.options.find((o) => o.id === progress.prediction);

  return (
    <div className={styles.stack}>
      <p className={styles.lead}>{content.simulatorIntro}</p>
      <LedSimulator audience={content.audience} />
      <div className={styles.callout}>
        <h3 className={styles.sectionTitle}>Comprueba tu predicción</h3>
        <p>{content.prediction.checkInstruction}</p>
        {recorded ? (
          <>
            <p>
              Tu predicción: <strong>{recorded.label}</strong>
            </p>
            {revealed ? (
              <p
                className={`${styles.feedback} ${recorded.correct ? styles.feedbackSuccess : styles.feedbackWarning}`}
                role="status"
              >
                {recorded.correct ? <CheckIcon /> : <InfoIcon />}
                <span>
                  <strong>{recorded.correct ? "Acertaste. " : "No coincide. "}</strong>
                  {recorded.feedback}
                </span>
              </p>
            ) : (
              <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => setRevealed(true)}>
                Revisar mi predicción
              </button>
            )}
          </>
        ) : (
          <p className={styles.helpText}>No registraste una predicción.</p>
        )}
      </div>
    </div>
  );
}

function ExampleStep({ content }: { content: LessonContent }) {
  return (
    <div className={styles.stack}>
      <h3 className={styles.sectionTitle}>{content.example.title}</h3>
      <p className={styles.lead}>{content.example.intro}</p>
      <ol className={styles.exampleSteps}>
        {content.example.steps.map((s) => (
          <li key={s.label}>
            <strong>{s.label}</strong>
            <span className={content.audience === "kids" ? undefined : styles.math}>{s.detail}</span>
          </li>
        ))}
      </ol>
      <p className={styles.callout}>{content.example.conclusion}</p>
    </div>
  );
}

function ChallengeStep({ content, progress }: { content: LessonContent; progress: UseProgressResult }) {
  const { challenge } = content;
  const inputId = useId();
  const feedbackId = useId();
  const name = useId();
  const [answerText, setAnswerText] = useState(
    progress.challenge.lastAnswer !== null ? String(progress.challenge.lastAnswer) : "",
  );
  const [verdict, setVerdict] = useState<ChallengeVerdict | null>(null);

  // Tras recargar, mostrar el resultado persistido si el reto ya se superó.
  const shownVerdict =
    verdict ??
    (progress.challenge.passed && progress.challenge.lastAnswer !== null
      ? evaluateChallenge(challenge.spec, progress.challenge.lastAnswer)
      : null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const answer = parseDecimal(answerText);
    const result = evaluateChallenge(challenge.spec, answer);
    setVerdict(result);
    if (result.kind === "invalid") return;
    progress.recordChallengeAttempt({ answer, passed: result.kind === "pass" });
  }

  const hintsShown = challenge.hints.slice(0, progress.challenge.hintsUsed);
  const passed = shownVerdict?.kind === "pass";

  return (
    <div className={styles.stack}>
      <p className={styles.lead}>{challenge.statement}</p>
      <form className={styles.stack} onSubmit={submit} noValidate>
        {challenge.input.kind === "choice" ? (
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Elige la resistencia</legend>
            <div className={styles.options}>
              {challenge.input.options.map((ohms) => (
                <label key={ohms} className={styles.option}>
                  <input
                    type="radio"
                    name={name}
                    value={ohms}
                    checked={answerText === String(ohms)}
                    onChange={() => setAnswerText(String(ohms))}
                  />
                  <span>{formatOhms(ohms)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div className={styles.control}>
            <label className={styles.controlLabel} htmlFor={inputId}>
              Resistencia R (Ω)
            </label>
            <input
              id={inputId}
              className={styles.numberInput}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={answerText}
              aria-invalid={shownVerdict?.kind === "invalid" ? true : undefined}
              aria-describedby={shownVerdict ? feedbackId : undefined}
              onChange={(e) => setAnswerText(e.target.value)}
            />
          </div>
        )}
        <div className={styles.actions}>
          <button type="submit" className={`${styles.button} ${styles.buttonPrimary}`} disabled={answerText.trim() === ""}>
            Comprobar
          </button>
          <span className={styles.helpText} data-testid="challenge-attempts">
            Intentos: {progress.challenge.attempts}
          </span>
        </div>
      </form>

      <div id={feedbackId} role="status" aria-live="polite" data-testid="challenge-feedback">
        {shownVerdict && (
          <p
            className={`${styles.feedback} ${
              passed ? styles.feedbackSuccess : shownVerdict.kind === "overcurrent" ? styles.feedbackError : styles.feedbackWarning
            }`}
          >
            {passed ? <CheckIcon /> : <WarningIcon />}
            <span>{challenge.feedback(shownVerdict)}</span>
          </p>
        )}
      </div>

      {progress.completed && (
        <p className={`${styles.notice} ${styles.noticeSuccess}`} data-testid="mastery-evidence">
          <CheckIcon />
          <span>
            Evidencia registrada: reto superado en {progress.challenge.attempts}{" "}
            {progress.challenge.attempts === 1 ? "intento" : "intentos"}
            {progress.challenge.hintsUsed > 0 ? ` con ${progress.challenge.hintsUsed} pista(s)` : ""}. Puedes seguir
            probando otros valores.
          </span>
        </p>
      )}

      <div className={styles.hints}>
        <h3 className={styles.sectionTitle}>Pistas</h3>
        {hintsShown.length > 0 ? (
          <ol className={styles.list}>
            {hintsShown.map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ol>
        ) : (
          <p className={styles.helpText}>Intenta primero por tu cuenta. Pedir pistas no baja tu resultado.</p>
        )}
        {progress.challenge.hintsUsed < MAX_HINTS && progress.challenge.hintsUsed < challenge.hints.length && (
          <button type="button" className={`${styles.button} ${styles.buttonGhost}`} onClick={progress.revealHint}>
            Ver pista {progress.challenge.hintsUsed + 1} de {challenge.hints.length}
          </button>
        )}
      </div>
    </div>
  );
}

function SummaryStep({
  content,
  progress,
  onRestart,
}: {
  content: LessonContent;
  progress: UseProgressResult;
  onRestart: () => void;
}) {
  return (
    <div className={styles.stack}>
      <ul className={styles.list}>
        {content.summary.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <div className={`${styles.notice} ${styles.noticeSuccess}`}>
        <CheckIcon />
        <p>
          {content.audience === "kids"
            ? "Superaste el reto. Eso demuestra que sabes elegir una resistencia segura."
            : "Dominio registrado únicamente por el reto superado; leer o usar el simulador no cuenta como dominio."}{" "}
          Intentos: {progress.challenge.attempts}. Pistas: {progress.challenge.hintsUsed}.
        </p>
      </div>
      <div>
        <h3 className={styles.sectionTitle}>{content.audience === "kids" ? "Para seguir aprendiendo" : "Referencias técnicas"}</h3>
        <ul className={styles.list}>
          {content.summary.references.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </div>
      <div className={styles.actions}>
        <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={onRestart}>
          Repasar desde el inicio
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Iconos (SVG propios, decorativos: siempre acompañados de texto)
// ---------------------------------------------------------------------------

function CheckIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.6" r="1.2" fill="currentColor" />
    </svg>
  );
}

function PartIcon({ kind }: { kind: "battery" | "resistor" | "led" }) {
  return (
    <svg className={styles.partIcon} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      {kind === "battery" && (
        <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M20 4v10M20 26v10" />
          <path d="M9 14h22" strokeWidth="3.5" />
          <path d="M14 26h12" strokeWidth="3.5" />
          <path d="M31 6v6M28 9h6" strokeWidth="2" />
        </g>
      )}
      {kind === "resistor" && (
        <path
          d="M2 20h7l3-7 5 14 5-14 5 14 4-7h7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === "led" && (
        <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 20h6M28 20h6" />
          <path d="M14 11v18l13-9-13-9Z" />
          <path d="M27 11v18" />
          <path d="M24 7l4-4M30 9l4-4" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
