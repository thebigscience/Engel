"use client";
/**
 * Interactivos Kids manipulables (unidades 4 y 5):
 * - kids-wheels: elegir cómo gira cada rueda y ver la trayectoria. El tipo de movimiento lo
 *   decide la cinemática diferencial (simulators/diff-drive.ts), no la interfaz.
 * - kids-line-sensor: pasear un sensor sobre el tapete, leer su «oscuridad» y elegir el
 *   umbral que separa la línea negra del piso (mezcla por cobertura de simulators/line-follower.ts).
 */
import { useEffect, useId, useRef, useState } from "react";
import {
  KIDS_MAT,
  KIDS_THRESHOLD,
  KIDS_WHEEL_LEVELS,
  classifyMotion,
  kidsSensorReading,
  kidsThresholdCheck,
  kidsWheelsPath,
  readKidsSensorGoal,
  readKidsWheelsGoal,
  type KidsMotion,
} from "@/lib/lessons/interactive-goals";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { useRuntime } from "./runtime";
import { usePrefersReducedMotion } from "./useReducedMotion";
import styles from "./engine.module.css";

export const MOTION_NAMES: Record<KidsMotion, string> = {
  quieto: "se queda quieto",
  recto: "va derecho hacia adelante",
  atras: "va derecho hacia atrás",
  "gira-izquierda": "gira en su lugar hacia la izquierda",
  "gira-derecha": "gira en su lugar hacia la derecha",
  "curva-izquierda": "hace una curva hacia la izquierda",
  "curva-derecha": "hace una curva hacia la derecha",
  "curva-atras": "hace una curva hacia atrás",
};

const LEVEL_NAMES: Record<number, string> = { [-2]: "Atrás rápido", [-1]: "Atrás", 0: "Quieta", 1: "Adelante", 2: "Adelante rápido" };

function useStart(block: InteractiveBlock) {
  const { simEvent } = useRuntime();
  const started = useRef(false);
  return () => {
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started");
    }
  };
}

// ---------------------------------------------------------------------------

export function KidsWheels({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const goal = readKidsWheelsGoal(block.config) ?? "recto";
  const start = useStart(block);
  const reduced = usePrefersReducedMotion();
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);
  const [shown, setShown] = useState<{ left: number; right: number; progress: number } | null>(null);
  const [result, setResult] = useState<KidsMotion | null>(null);
  const achieved = stateOf(block.id)?.correct ?? false;
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function pick(side: "left" | "right", level: number) {
    start();
    if (side === "left") setLeft(level);
    else setRight(level);
    setResult(null);
    setShown(null);
    param(block, { [side]: level });
  }

  function run() {
    start();
    const motion = classifyMotion(left, right);
    const ok = motion === goal;
    cancelAnimationFrame(raf.current);
    const finish = () => {
      setResult(motion);
      respond(
        block,
        { kind: "interactive", value: { achieved: ok, summary: `izq:${left};der:${right};mov:${motion}` } },
        { correct: ok, message: ok ? `¡Sí! Tu robot ${MOTION_NAMES[motion]}.` : `Tu robot ${MOTION_NAMES[motion]}. Prueba otra combinación.` },
      );
      if (ok) simEvent(block, "simulator_experiment_completed", { left, right });
    };
    if (reduced) {
      setShown({ left, right, progress: 1 });
      finish();
      return;
    }
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 1500);
      setShown({ left, right, progress: p });
      if (p < 1) raf.current = requestAnimationFrame(step);
      else finish();
    };
    raf.current = requestAnimationFrame(step);
  }

  // Tapete de 1 m × 1 m; el robot sale del centro abajo mirando hacia arriba.
  const S = 300; // px por metro
  const X = (x: number) => 160 + x * S;
  const Y = (y: number) => 250 - y * S;
  const path = shown ? kidsWheelsPath(shown.left, shown.right) : [];
  const visible = path.slice(0, Math.max(1, Math.round(path.length * (shown?.progress ?? 0))));
  const pose = visible.at(-1) ?? { x: 0, y: 0, theta: Math.PI / 2 };
  const d = visible.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join("");

  const wheel = (side: "left" | "right", value: number, label: string) => (
    <fieldset className={styles.wheelPicker}>
      <legend>{label}</legend>
      <div className={styles.wheelOptions}>
        {[...KIDS_WHEEL_LEVELS].reverse().map((lv) => (
          <button key={lv} type="button" className={styles.bigBtn} aria-pressed={value === lv} onClick={() => pick(side, lv)}>
            {LEVEL_NAMES[lv]}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className={styles.senseLab}>
      <svg viewBox="0 0 320 300" className={styles.senseSvg} role="img" aria-label={result ? `Tu robot ${MOTION_NAMES[result]}.` : "Tapete con tu robot en el centro, mirando hacia arriba."}>
        <rect x={10} y={10} width={300} height={280} rx={16} className={styles.mat} />
        {d ? <path d={d} className={styles.trail} /> : null}
        <g transform={`translate(${X(pose.x)} ${Y(pose.y)}) rotate(${(-pose.theta * 180) / Math.PI + 90})`}>
          <rect x={-22} y={-18} width={44} height={36} rx={8} className={styles.botBody} />
          <rect x={-30} y={-12} width={8} height={24} rx={3} className={styles.botWheel} data-level={shown?.left ?? left} />
          <rect x={22} y={-12} width={8} height={24} rx={3} className={styles.botWheel} data-level={shown?.right ?? right} />
          <path d="M-8 -18 L0 -28 L8 -18 Z" className={styles.botNose} />
        </g>
      </svg>
      <div className={styles.wheelControls}>
        {wheel("left", left, "Rueda izquierda")}
        {wheel("right", right, "Rueda derecha")}
      </div>
      <button type="button" className={styles.primaryBtnLarge} onClick={run}>
        Probar
      </button>
      <p className={styles.circuitStatus} role="status">
        {result
          ? result === goal
            ? `¡Lo lograste! Tu robot ${MOTION_NAMES[result]}.`
            : `Tu robot ${MOTION_NAMES[result]}. Esa no es la misión: prueba otra combinación.`
          : achieved
            ? "Ya lo lograste. Puedes seguir probando."
            : "Elige cómo gira cada rueda y pulsa Probar."}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function KidsLineSensor({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const goal = readKidsSensorGoal(block.config);
  const start = useStart(block);
  const id = useId();
  const [x, setX] = useState(2);
  const [threshold, setThreshold] = useState(10);
  const [checked, setChecked] = useState<ReturnType<typeof kidsThresholdCheck> | null>(null);
  const achieved = stateOf(block.id)?.correct ?? false;
  const reading = Math.round(kidsSensorReading(goal, x));
  const saysLine = reading > threshold;

  const W = 320;
  const CM = (W - 20) / KIDS_MAT.length;
  const PX = (cm: number) => 10 + cm * CM;

  function check() {
    start();
    const res = kidsThresholdCheck(goal, threshold);
    setChecked(res);
    respond(
      block,
      { kind: "interactive", value: { achieved: res.ok, summary: `umbral:${threshold}` } },
      { correct: res.ok, message: res.ok ? "¡Tu robot ya distingue la línea!" : "Tu robot se confunde con alguna superficie." },
    );
    if (res.ok) simEvent(block, "simulator_experiment_completed", { threshold });
  }

  return (
    <div className={styles.senseLab}>
      <svg viewBox={`0 0 ${W} 150`} className={styles.senseSvg} role="img" aria-label={`El sensor está sobre ${surfaceAt(x)} y lee ${reading}.`}>
        <rect x={10} y={60} width={W - 20} height={70} rx={8} className={styles.matWhite} />
        <rect x={PX(KIDS_MAT.gray[0])} y={60} width={(KIDS_MAT.gray[1] - KIDS_MAT.gray[0]) * CM} height={70} className={styles.matGray} />
        <rect x={PX(KIDS_MAT.tapeCenter - KIDS_MAT.tapeWidth / 2)} y={60} width={KIDS_MAT.tapeWidth * CM} height={70} className={styles.matBlack} />
        <g transform={`translate(${PX(x)} 0)`}>
          <rect x={-16} y={8} width={32} height={34} rx={6} className={styles.botBody} />
          <line x1={0} y1={42} x2={0} y2={95} className={styles.sensorBeam} />
          <circle cx={0} cy={95} r={KIDS_MAT.spot * CM + 3} className={styles.sensorSpot} />
        </g>
      </svg>

      <div className={styles.field}>
        <label htmlFor={`${id}-x`}>Mueve el sensor sobre el tapete</label>
        <input
          id={`${id}-x`}
          type="range"
          min={0}
          max={KIDS_MAT.length}
          step={0.5}
          value={x}
          onChange={(e) => {
            start();
            setX(Number(e.target.value));
            param(block, { x: Number(e.target.value) });
          }}
        />
      </div>

      <div className={styles.sensorMeter} aria-live="polite">
        <div className={styles.sensorBar} role="img" aria-label={`Lectura ${reading} de 100; umbral ${threshold}.`}>
          <span className={styles.sensorFill} style={{ width: `${reading}%` }} />
          <span className={styles.sensorThreshold} style={{ left: `${threshold}%` }} />
        </div>
        <p className={styles.sensorText}>
          Lee <strong>{reading}</strong> · tu robot dice: <strong>{saysLine ? "¡Línea!" : "Piso"}</strong>
        </p>
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-t`}>Umbral: más oscuro que {threshold} es línea</label>
        <input
          id={`${id}-t`}
          type="range"
          min={KIDS_THRESHOLD.min}
          max={KIDS_THRESHOLD.max}
          step={KIDS_THRESHOLD.step}
          value={threshold}
          onChange={(e) => {
            start();
            setThreshold(Number(e.target.value));
            setChecked(null);
            param(block, { umbral: Number(e.target.value) });
          }}
        />
      </div>

      <button type="button" className={styles.primaryBtnLarge} onClick={check}>
        Probar umbral
      </button>
      {checked ? (
        <ul className={styles.sensorChecks}>
          {checked.cases.map((c) => (
            <li key={c.surface} data-right={c.right}>
              {SURFACE_NAMES[c.surface]}: tu robot dice «{c.saysLine ? "línea" : "piso"}» · {c.right ? "bien" : "se equivoca"}
            </li>
          ))}
        </ul>
      ) : null}
      <p className={styles.circuitStatus} role="status">
        {checked ? (checked.ok ? "¡Lo lograste! Solo la cinta negra cuenta como línea." : "Todavía no: mide cada superficie y mueve el umbral.") : achieved ? "Ya lo lograste. Puedes seguir probando." : "Mide el blanco, el gris y el negro. Luego elige el umbral."}
      </p>
    </div>
  );
}

const SURFACE_NAMES: Record<string, string> = { blanco: "Piso blanco", gris: "Mancha gris", negro: "Cinta negra" };

function surfaceAt(x: number): string {
  if (Math.abs(x - KIDS_MAT.tapeCenter) <= KIDS_MAT.tapeWidth / 2) return "la cinta negra";
  if (x >= KIDS_MAT.gray[0] && x <= KIDS_MAT.gray[1]) return "la mancha gris";
  return "el piso blanco";
}
