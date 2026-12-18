"use client";

/**
 * Interactivos registrados del motor. Cada uno usa un modelo puro de simulators/ y reporta
 * al reproductor solo cuando el MODELO cumple el objetivo (no por tiempo ni por clics).
 */
import { useEffect, useId, useRef, useState } from "react";
import { LedSimulator } from "@/features/lesson/LedSimulator";
import { formatOhms, parseDecimal } from "@/features/lesson/format";
import type { InteractiveBlock } from "@/lib/lessons/types";
import {
  analyzeCircuit,
  goalReached,
  missionCircuit,
  type CircuitAnalysis,
  type GapId,
  type MissionCircuitState,
  type MissionGoal,
} from "@/simulators/kids-circuit";
import { computeOhm, ivLine, OHM_LIMITS } from "@/simulators/ohm";
import { simulateSenseThinkAct, type Frame, type Outcome, type Rule } from "@/simulators/sense-think-act";
import { Battery, LedGlyph } from "./illustrations";
import { FeedbackLine } from "./feedback";
import { DiffDriveDesigner, GearDesigner, PwmDesigner, UltrasonicCalibrator } from "./interactives-design";
import { DividerDesigner, KidsBlocks } from "./interactives-sim";
import { LineTuner, MazeExplorer } from "./interactives-arena";
import { KidsLineSensor, KidsWheels } from "./interactives-kids";
import { KidsTrafficLight } from "./interactives-traffic";
import { HBridgeDesigner } from "./interactives-hbridge";
import { ModelLab } from "./interactives-model";
import { usePrefersReducedMotion } from "./useReducedMotion";
import { useRuntime } from "./runtime";
import styles from "./engine.module.css";

export function InteractiveHost({ block }: { block: InteractiveBlock }) {
  switch (block.interactive) {
    case "kids-circuit":
      return <KidsCircuit block={block} />;
    case "sense-think-act":
      return <SenseThinkAct block={block} />;
    case "ohm-explorer":
      return <OhmExplorer block={block} />;
    case "led-resistor":
      return <LedResistor />;
    case "kids-blocks":
      return <KidsBlocks block={block} />;
    case "pwm-designer":
      return <PwmDesigner block={block} />;
    case "ultrasonic-calibrator":
      return <UltrasonicCalibrator block={block} />;
    case "gear-designer":
      return <GearDesigner block={block} />;
    case "diff-drive-designer":
      return <DiffDriveDesigner block={block} />;
    case "kids-wheels":
      return <KidsWheels block={block} />;
    case "kids-line-sensor":
      return <KidsLineSensor block={block} />;
    case "kids-traffic-light":
      return <KidsTrafficLight block={block} />;
    case "line-tuner":
      return <LineTuner block={block} />;
    case "maze-explorer":
      return <MazeExplorer block={block} />;
    case "divider-designer":
      return <DividerDesigner block={block} />;
    case "model-lab":
      return <ModelLab block={block} />;
    case "hbridge-designer":
      return <HBridgeDesigner block={block} />;
  }
}

// ---------------------------------------------------------------------------
// Circuito Kids
// ---------------------------------------------------------------------------

function readCircuitConfig(config: Record<string, unknown>): { initial: MissionCircuitState; allowFlip: boolean; shortcutSlot: boolean; goal: MissionGoal } {
  const wires = Array.isArray(config.wires) ? config.wires.filter((w): w is GapId => w === "gap-top" || w === "gap-bottom" || w === "shortcut") : [];
  const goal = config.goal === "toggle" || config.goal === "short" ? config.goal : "lit";
  return {
    initial: { wires, switchClosed: config.switchClosed === true, ledReversed: config.ledReversed === true },
    allowFlip: config.allowFlip === true,
    shortcutSlot: config.shortcutSlot === true,
    goal,
  };
}

const LOOP_PATH = "M68 120 V60 H480 V130 M480 190 V260 H68 V200";
const FLOW_PATH = "M68 120 V60 H480 V260 H68 V200";
const SHORT_PATH = "M68 120 V92 H24 V228 H68 V200";

const STATE_TEXT: Record<CircuitAnalysis["state"], string> = {
  open: "El camino está abierto. La electricidad no puede dar la vuelta.",
  lit: "¡El LED brilla! La electricidad da toda la vuelta.",
  // No dice la causa: descubrir que el LED está al revés es el reto de esta pantalla.
  reversed: "Todo está conectado, pero el LED no enciende. ¿Qué le pasa?",
  short: "¡Cortocircuito! La electricidad se va por el atajo y no pasa por el LED. La pila se calienta.",
};

function KidsCircuit({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const cfg = readCircuitConfig(block.config);
  const [state, setState] = useState<MissionCircuitState>(cfg.initial);
  // La historia incluye el estado inicial: la meta "toggle" parte de un circuito ya encendido.
  const initialEntry = () => [{ state: cfg.initial, analysis: analyzeCircuit(missionCircuit(cfg.initial)) }];
  const history = useRef<{ state: MissionCircuitState; analysis: CircuitAnalysis }[]>(initialEntry());
  const started = useRef(false);
  const analysis = analyzeCircuit(missionCircuit(state));
  const achieved = stateOf(block.id)?.correct ?? false;
  const reduced = usePrefersReducedMotion();

  function change(next: MissionCircuitState, what: string) {
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started");
    }
    param(block, { control: what });
    setState(next);
    const a = analyzeCircuit(missionCircuit(next));
    history.current = [...history.current.slice(-20), { state: next, analysis: a }];
    if (!achieved && goalReached(cfg.goal, history.current)) {
      respond(block, { kind: "interactive", value: { achieved: true, summary: `estado:${a.state}` } }, { correct: true, message: "" });
      simEvent(block, "simulator_experiment_completed", { state: a.state });
    }
  }

  const toggleWire = (g: GapId) =>
    change({ ...state, wires: state.wires.includes(g) ? state.wires.filter((w) => w !== g) : [...state.wires, g] }, `cable:${g}`);
  const toggleSwitch = () => change({ ...state, switchClosed: !state.switchClosed }, "interruptor");
  const flip = () => change({ ...state, ledReversed: !state.ledReversed }, "girar-led");
  const reset = () => {
    setState(cfg.initial);
    history.current = initialEntry();
  };

  const lit = analysis.state === "lit";
  const flowing = lit || analysis.state === "short";
  const has = (g: GapId) => state.wires.includes(g);

  return (
    <div className={styles.circuitLab} data-state={analysis.state}>
      <svg viewBox="0 0 560 300" className={styles.circuitSvg} aria-hidden="true">
        <path d={LOOP_PATH} fill="none" stroke="var(--ill-ink)" strokeWidth={4} strokeLinejoin="round" />
        {/* Huecos (se tapan con fondo y se dibujan punteados si faltan) */}
        {(["gap-top", "gap-bottom"] as const).map((g) => {
          const x = g === "gap-top" ? 280 : 170;
          const y = g === "gap-top" ? 60 : 260;
          return (
            <g key={g} className={styles.gapHit} onClick={() => toggleWire(g)}>
              <rect x={x - 6} y={y - 22} width={92} height={44} fill="transparent" />
              <line x1={x} y1={y} x2={x + 80} y2={y} stroke="var(--surface)" strokeWidth={8} />
              {has(g) ? (
                <line x1={x} y1={y} x2={x + 80} y2={y} stroke="var(--kids)" strokeWidth={5} strokeLinecap="round" />
              ) : (
                <line x1={x} y1={y} x2={x + 80} y2={y} stroke="var(--ill-soft)" strokeWidth={3} strokeDasharray="6 6" />
              )}
              <circle cx={x} cy={y} r={5} fill="var(--ill-ink)" />
              <circle cx={x + 80} cy={y} r={5} fill="var(--ill-ink)" />
            </g>
          );
        })}
        {/* Interruptor */}
        <g className={styles.gapHit} onClick={toggleSwitch}>
          <rect x={140} y={20} width={72} height={58} fill="transparent" />
          <line x1={146} y1={60} x2={204} y2={60} stroke="var(--surface)" strokeWidth={8} />
          <line
            x1={150}
            y1={60}
            x2={state.switchClosed ? 200 : 192}
            y2={state.switchClosed ? 60 : 28}
            stroke="var(--kids)"
            strokeWidth={6}
            strokeLinecap="round"
          />
          <circle cx={150} cy={60} r={6} fill="var(--ill-ink)" />
          <circle cx={200} cy={60} r={6} fill="var(--surface)" stroke="var(--ill-ink)" strokeWidth={3} />
        </g>
        {/* Resistencia protectora */}
        <g>
          <line x1={320} y1={260} x2={400} y2={260} stroke="var(--surface)" strokeWidth={8} />
          <rect x={330} y={248} width={60} height={24} rx={10} fill="var(--ill-part)" stroke="var(--ill-ink)" strokeWidth={2.5} />
          <path d="M344 248v24M356 248v24M368 248v24" stroke="var(--kids)" strokeWidth={4} />
          <line x1={320} y1={260} x2={330} y2={260} stroke="var(--ill-ink)" strokeWidth={4} />
          <line x1={390} y1={260} x2={400} y2={260} stroke="var(--ill-ink)" strokeWidth={4} />
        </g>
        {/* LED (vertical) */}
        {/* La cúpula apunta hacia afuera y las patas hacia el cable: la larga (+) arriba.
            Al revés se refleja: la pata larga queda hacia el lado −. */}
        <g transform={state.ledReversed ? "translate(0 320) scale(1 -1)" : undefined}>
          <g transform="translate(480 160) rotate(90) translate(-480 -160)">
            <LedGlyph x={480} y={164} lit={lit} />
          </g>
        </g>
        <path d="M480 130 V138 H450 V155 H462 M462 165 H450 V182 H480 V190" fill="none" stroke="var(--ill-ink)" strokeWidth={4} strokeLinejoin="round" />
        {/* Pila */}
        <line x1={68} y1={118} x2={68} y2={202} stroke="var(--surface)" strokeWidth={8} />
        <Battery x={54} y={122} h={76} />
        {/* Nombres de las piezas (mismo vocabulario que las tarjetas de la lección) */}
        <g fontSize={14} fontWeight={700} fill="var(--text-2)">
          <text x={92} y={164}>Pila</text>
          <text x={175} y={96} textAnchor="middle">Interruptor</text>
          <text x={506} y={165}>LED</text>
          <text x={360} y={294} textAnchor="middle">Resistencia</text>
        </g>
        {/* Atajo */}
        {cfg.shortcutSlot ? (
          <g className={styles.gapHit} onClick={() => toggleWire("shortcut")}>
            <rect x={6} y={84} width={60} height={152} fill="transparent" />
            <path
              d="M68 92 H24 V228 H68"
              fill="none"
              stroke={has("shortcut") ? "var(--danger)" : "var(--ill-soft)"}
              strokeWidth={has("shortcut") ? 5 : 3}
              strokeDasharray={has("shortcut") ? undefined : "6 6"}
            />
          </g>
        ) : null}
        {/* Flujo de corriente (sentido convencional) */}
        {flowing && !reduced
          ? Array.from({ length: analysis.state === "short" ? 6 : 10 }, (_, i) => (
              <circle
                key={`${analysis.state}-${i}`}
                r={analysis.state === "short" ? 5 : 4.5}
                className={styles.flowDot}
                data-short={analysis.state === "short" ? "true" : undefined}
                style={{
                  offsetPath: `path("${analysis.state === "short" ? SHORT_PATH : FLOW_PATH}")`,
                  animationDelay: `${-(i * (analysis.state === "short" ? 0.2 : 0.4))}s`,
                }}
              />
            ))
          : null}
        {flowing && reduced ? (
          <text x={280} y={40} textAnchor="middle" fontSize={14} fill="var(--ill-ink)">
            Corriente: de + a −
          </text>
        ) : null}
      </svg>

      <p className={styles.circuitStatus} role="status" aria-live="polite">
        {STATE_TEXT[analysis.state]}
      </p>

      <div className={styles.bigControls} role="group" aria-label="Controles del circuito">
        <button type="button" className={styles.bigBtn} aria-pressed={has("gap-top")} onClick={() => toggleWire("gap-top")}>
          {has("gap-top") ? "Quitar cable de arriba" : "Poner cable arriba"}
        </button>
        <button type="button" className={styles.bigBtn} aria-pressed={has("gap-bottom")} onClick={() => toggleWire("gap-bottom")}>
          {has("gap-bottom") ? "Quitar cable de abajo" : "Poner cable abajo"}
        </button>
        <button type="button" className={styles.bigBtn} aria-pressed={state.switchClosed} onClick={toggleSwitch}>
          {state.switchClosed ? "Abrir interruptor" : "Cerrar interruptor"}
        </button>
        {cfg.allowFlip ? (
          <button type="button" className={styles.bigBtn} onClick={flip}>
            Girar LED
          </button>
        ) : null}
        {cfg.shortcutSlot ? (
          <button type="button" className={`${styles.bigBtn} ${styles.bigBtnDanger}`} aria-pressed={has("shortcut")} onClick={() => toggleWire("shortcut")}>
            {has("shortcut") ? "Quitar atajo" : "Poner atajo"}
          </button>
        ) : null}
        <button type="button" className={styles.ghostBtn} onClick={reset}>
          Empezar de nuevo
        </button>
      </div>
      {achieved ? <FeedbackLine tone="success">¡Meta lograda!</FeedbackLine> : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sentir → pensar → actuar
// ---------------------------------------------------------------------------

const RULE_LABEL: Record<Rule, string> = { seguir: "sigue avanzando", detenerse: "se detiene", girar: "gira" };
const OUTCOME_TEXT: Record<Outcome, string> = {
  choque: "¡Pum! El robot chocó con la pared.",
  detenido: "El robot se detuvo antes de la pared.",
  giro: "El robot giró y evitó la pared.",
};
const THRESHOLD_CM = 30;
const PX_PER_CM = 3.6;
const WALL_X = 540;
const ROBOT_LEN = 64;

function SenseThinkAct({ block }: { block: InteractiveBlock }) {
  const { respond, param, simEvent, stateOf } = useRuntime();
  const [hasSensor, setHasSensor] = useState(false);
  const [rule, setRule] = useState<Rule>("seguir");
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [shown, setShown] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const reduced = usePrefersReducedMotion();
  const timer = useRef<number | null>(null);
  const runs = stateOf(block.id)?.attempts ?? 0;

  useEffect(() => () => {
    if (timer.current !== null) window.clearInterval(timer.current);
  }, []);

  function run() {
    if (timer.current !== null) window.clearInterval(timer.current);
    const result = simulateSenseThinkAct({ hasSensor, rule, thresholdCm: THRESHOLD_CM });
    simEvent(block, "simulator_started", { hasSensor, rule });
    setFrames(result.frames);
    setOutcome(null);
    const finish = () => {
      setOutcome(result.outcome);
      const ok = result.outcome !== "choque";
      respond(
        block,
        { kind: "interactive", value: { achieved: ok, summary: `sensor:${hasSensor};regla:${rule};${result.outcome}` } },
        { correct: ok, message: "" },
      );
      simEvent(block, "simulator_experiment_completed", { outcome: result.outcome });
    };
    if (reduced) {
      setShown(result.frames.length - 1);
      finish();
      return;
    }
    setShown(0);
    let i = 0;
    timer.current = window.setInterval(() => {
      i++;
      if (i >= result.frames.length) {
        if (timer.current !== null) window.clearInterval(timer.current);
        timer.current = null;
        finish();
        return;
      }
      setShown(i);
    }, 220);
  }

  const frame = frames?.[shown];
  const distance = frame?.distanceCm ?? 100;
  const robotX = WALL_X - ROBOT_LEN - distance * PX_PER_CM;
  const turned = frame?.heading === "girado";
  const crashed = outcome === "choque";
  const running = frames !== null && outcome === null;

  return (
    <div className={styles.senseLab}>
      <svg viewBox="0 0 580 170" className={styles.senseSvg} aria-hidden="true">
        <rect x="0" y="120" width="580" height="8" fill="var(--surface-3)" />
        <rect x={WALL_X} y="20" width="18" height="108" fill="var(--ill-ink)" rx="2" />
        <line x1={WALL_X - ROBOT_LEN - THRESHOLD_CM * PX_PER_CM + ROBOT_LEN} y1="30" x2={WALL_X - THRESHOLD_CM * PX_PER_CM} y2="128" stroke="var(--kids)" strokeDasharray="4 6" strokeWidth="2" />
        <text x={WALL_X - THRESHOLD_CM * PX_PER_CM} y="22" textAnchor="middle" fontSize="12" fill="var(--text-2)">
          “cerca” = {THRESHOLD_CM} cm
        </text>
        <g transform={`translate(${robotX} 64) ${turned ? "rotate(-35 32 28)" : ""}`} className={styles.robotSprite}>
          {hasSensor && frame && !crashed ? (
            <path d={`M${ROBOT_LEN} 28 L${ROBOT_LEN + Math.min(140, distance * PX_PER_CM)} 6 V50 Z`} fill="var(--kids)" opacity="0.14" />
          ) : null}
          <rect x="0" y="6" width={ROBOT_LEN} height="44" rx="10" fill="var(--surface)" stroke="var(--ill-ink)" strokeWidth="2.5" />
          <circle cx="14" cy="54" r="10" fill="var(--ill-part)" stroke="var(--ill-ink)" strokeWidth="2.5" />
          <circle cx="50" cy="54" r="10" fill="var(--ill-part)" stroke="var(--ill-ink)" strokeWidth="2.5" />
          {hasSensor ? (
            <g>
              <rect x={ROBOT_LEN - 4} y="16" width="10" height="24" rx="3" fill="var(--ill-ink)" />
              <circle cx={ROBOT_LEN + 1} cy="22" r="3" fill="var(--surface)" />
              <circle cx={ROBOT_LEN + 1} cy="34" r="3" fill="var(--surface)" />
            </g>
          ) : null}
          <circle cx="24" cy="24" r="4" fill={crashed ? "var(--danger)" : "var(--ill-led)"} />
        </g>
        {crashed ? (
          <path d={`M${WALL_X - 6} 70 l-14 -10 M${WALL_X - 6} 84 l-18 0 M${WALL_X - 6} 98 l-14 10`} stroke="var(--danger)" strokeWidth="3" strokeLinecap="round" />
        ) : null}
      </svg>

      <p className={styles.telemetry} aria-live="off">
        <span>Sentir: {frame ? (frame.readingCm === null ? "sin sensor" : `${frame.readingCm} cm`) : "—"}</span>
        <span>Pensar: {frame ? (frame.decision === "avanzar" ? "avanzar" : RULE_LABEL[frame.decision]) : "—"}</span>
        <span>Actuar: {frame ? (frame.heading === "girado" ? "girar" : frame.decision === "detenerse" ? "frenar" : "motores adelante") : "—"}</span>
      </p>

      <div className={styles.choiceRows}>
        <div role="group" aria-labelledby={`${block.id}-sensor`} className={styles.choiceRow}>
          <span id={`${block.id}-sensor`} className={styles.choiceLabel}>
            Sensor de distancia
          </span>
          <div className={styles.segmented}>
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={hasSensor === v}
                disabled={running}
                onClick={() => {
                  setHasSensor(v);
                  param(block, { hasSensor: v });
                }}
              >
                {v ? "Con sensor" : "Sin sensor"}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-labelledby={`${block.id}-rule`} className={styles.choiceRow}>
          <span id={`${block.id}-rule`} className={styles.choiceLabel}>
            Si la pared está cerca, el robot…
          </span>
          <div className={styles.segmented}>
            {(["seguir", "detenerse", "girar"] as Rule[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={rule === r}
                disabled={running}
                onClick={() => {
                  setRule(r);
                  param(block, { rule: r });
                }}
              >
                {RULE_LABEL[r]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.primaryBtnLarge} onClick={run} disabled={running}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
          {running ? "Probando…" : "Probar"}
        </button>
        {runs > 0 ? <span className={styles.muted}>Pruebas: {runs}</span> : null}
      </div>
      <div role="status" aria-live="polite">
        {outcome ? (
          <FeedbackLine tone={outcome === "choque" ? "warning" : "success"}>
            {OUTCOME_TEXT[outcome]}{" "}
            {outcome === "choque"
              ? hasSensor
                ? "El sensor vio la pared, pero la regla era seguir."
                : "Sin sensor, el robot no sabe que la pared está ahí."
              : "Sintió la pared, pensó y actuó: ¡eso hace un robot!"}
          </FeedbackLine>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Explorador de la ley de Ohm
// ---------------------------------------------------------------------------

const R_PRESETS = [100, 220, 470, 1000, 2200, 4700, 10_000] as const;

interface Row {
  v: number;
  r: number;
  imA: number;
}

export function proportionalityReached(rows: readonly Row[], minRows: number): boolean {
  const byR = new Map<number, Set<number>>();
  for (const row of rows) {
    if (row.v <= 0) continue;
    const set = byR.get(row.r) ?? new Set<number>();
    set.add(row.v);
    byR.set(row.r, set);
  }
  return [...byR.values()].some((s) => s.size >= minRows);
}

function OhmExplorer({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const minRows = typeof block.config.minRows === "number" ? block.config.minRows : 3;
  const [vText, setVText] = useState("5");
  const [r, setR] = useState<number>(1000);
  const [rows, setRows] = useState<Row[]>([]);
  const achieved = stateOf(block.id)?.correct ?? false;
  const id = useId();
  const started = useRef(false);

  const v = parseDecimal(vText);
  const calc = computeOhm({ voltage: v, resistance: r });
  const result = calc.ok ? calc.result : null;

  function touch(data: Record<string, number>) {
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started");
    }
    param(block, data);
  }

  function record() {
    if (!result) return;
    const next = [...rows, { v: result.voltage, r: result.resistance, imA: result.currentmA }].slice(-8);
    setRows(next);
    if (!achieved && proportionalityReached(next, minRows)) {
      respond(block, { kind: "interactive", value: { achieved: true, summary: `filas:${next.length};R:${r}` } }, { correct: true, message: "" });
      simEvent(block, "simulator_experiment_completed", { rows: next.length });
    }
  }

  // Gráfica I–V
  const W = 320;
  const H = 200;
  const PAD = 40;
  const iMax = (OHM_LIMITS.voltageMax / r) * 1000;
  const sx = (volts: number) => PAD + (volts / OHM_LIMITS.voltageMax) * (W - PAD - 10);
  const sy = (mA: number) => H - PAD + 10 - (mA / iMax) * (H - PAD - 10);
  const line = ivLine(r);
  const fmt = (x: number) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2));

  return (
    <div className={styles.ohmLab}>
      <div className={styles.ohmControls}>
        <div className={styles.field}>
          <label htmlFor={`${id}-v`}>Voltaje de la fuente V</label>
          <div className={styles.sliderRow}>
            <input
              id={`${id}-v`}
              type="range"
              min={0}
              max={OHM_LIMITS.voltageMax}
              step={0.5}
              value={Number.isFinite(v) ? Math.min(OHM_LIMITS.voltageMax, Math.max(0, v)) : 0}
              onChange={(e) => {
                setVText(e.target.value);
                touch({ voltage: Number(e.target.value) });
              }}
            />
            <input
              aria-label="Voltaje en volts"
              className={styles.numberInputSm}
              type="text"
              inputMode="decimal"
              value={vText}
              onChange={(e) => {
                setVText(e.target.value);
                touch({ voltage: parseDecimal(e.target.value) });
              }}
            />
            <span className={styles.unit}>V</span>
          </div>
        </div>
        <fieldset className={styles.field}>
          <legend>Resistencia R</legend>
          <div className={styles.presetRow}>
            {R_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={r === p}
                className={styles.preset}
                onClick={() => {
                  setR(p);
                  touch({ resistance: p });
                }}
              >
                {formatOhms(p)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={styles.ohmOut}>
        <dl className={styles.meter} aria-live="polite">
          <div>
            <dt>Corriente I</dt>
            <dd>{result ? `${fmt(result.currentmA)} mA` : "—"}</dd>
          </div>
          <div>
            <dt>Potencia P</dt>
            <dd>{result ? `${fmt(result.powermW)} mW` : "—"}</dd>
          </div>
          <div>
            <dt>Uso de 1/4 W</dt>
            <dd data-over={result?.overRating ? "true" : undefined}>{result ? `${Math.round(result.ratingUse * 100)} %` : "—"}</dd>
          </div>
        </dl>
        {!calc.ok ? (
          <FeedbackLine tone="warning">Escribe un voltaje entre 0 y {OHM_LIMITS.voltageMax} V.</FeedbackLine>
        ) : result?.overRating ? (
          <FeedbackLine tone="error">
            El resistor disiparía {fmt(result.powermW)} mW: supera su potencia nominal de 250 mW y se sobrecalentaría.
          </FeedbackLine>
        ) : null}

        <figure className={styles.plot}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Gráfica corriente contra voltaje para R = ${formatOhms(r)}: recta que pasa por el origen hasta ${fmt(iMax)} mA a ${OHM_LIMITS.voltageMax} V.`}>
            <line x1={PAD} y1={H - PAD + 10} x2={W - 10} y2={H - PAD + 10} stroke="var(--border-strong)" />
            <line x1={PAD} y1={10} x2={PAD} y2={H - PAD + 10} stroke="var(--border-strong)" />
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <text x={PAD - 6} y={sy(iMax * f) + 4} textAnchor="end" fontSize="10" fill="var(--text-2)">
                  {fmt(iMax * f)}
                </text>
                <text x={sx(OHM_LIMITS.voltageMax * f)} y={H - PAD + 24} textAnchor="middle" fontSize="10" fill="var(--text-2)">
                  {OHM_LIMITS.voltageMax * f}
                </text>
              </g>
            ))}
            <text x={W - 10} y={H - 6} textAnchor="end" fontSize="10" fill="var(--text-2)">
              V (volts)
            </text>
            <text x={6} y={14} fontSize="10" fill="var(--text-2)">
              I (mA)
            </text>
            <polyline points={line.map((p) => `${sx(p.v)},${sy(p.imA)}`).join(" ")} fill="none" stroke="var(--line)" strokeWidth="2.5" />
            {rows
              .filter((row) => row.r === r)
              .map((row, i) => (
                <rect key={i} x={sx(row.v) - 4} y={sy(row.imA) - 4} width="8" height="8" fill="var(--surface)" stroke="var(--text)" strokeWidth="1.5" />
              ))}
            {result ? <circle cx={sx(result.voltage)} cy={sy(result.currentmA)} r="6" fill="var(--action)" /> : null}
          </svg>
          <figcaption>Recta I–V del resistor seleccionado. Punto azul: estado actual. Cuadros: tus mediciones con esta R.</figcaption>
        </figure>
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.primaryBtn} onClick={record} disabled={!result || rows.length >= 8}>
          Registrar medición
        </button>
        {rows.length > 0 ? (
          <button type="button" className={styles.ghostBtn} onClick={() => setRows([])}>
            Borrar tabla
          </button>
        ) : null}
        {achieved ? <span className={styles.solved}>Objetivo cumplido</span> : <span className={styles.muted}>{rows.length} medición(es)</span>}
      </div>

      {rows.length > 0 ? (
        <table className={styles.dataTable}>
          <caption>Bitácora de mediciones</caption>
          <thead>
            <tr>
              <th scope="col">V (V)</th>
              <th scope="col">R</th>
              <th scope="col">I (mA)</th>
              <th scope="col">I / V (mA/V)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <td>{row.v}</td>
                <td>{formatOhms(row.r)}</td>
                <td>{fmt(row.imA)}</td>
                <td>{row.v > 0 ? fmt(row.imA / row.v) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}

function LedResistor() {
  const { track } = useRuntime();
  return <LedSimulator audience={track === "kids" ? "kids" : "tecnico"} />;
}
