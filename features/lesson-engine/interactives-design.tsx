"use client";
/**
 * Interactivos de diseño dentro de una lección: el alumno ajusta parámetros y pulsa
 * «Comprobar». El veredicto lo dan las funciones puras de lib/lessons/interactive-goals.ts
 * (las mismas que usan el validador y las pruebas), que a su vez llaman a los modelos de
 * simulators/. La interfaz solo muestra lo que el modelo calcula.
 */
import { useId, useRef, useState, type ReactNode } from "react";
import { Slider, fmt, signed } from "@/features/labs/controls";
import labs from "@/features/labs/labs.module.css";
import {
  DIFF_SPEED,
  DIFF_START,
  GEAR_TEETH,
  ULTRASONIC_K,
  diffMeetsGoal,
  diffPath,
  gearMeetsGoal,
  idealK,
  pwmMeetsGoal,
  readDiffGoal,
  readGearGoal,
  readPwmGoal,
  readUltrasonicGoal,
  ultrasonicMeasure,
} from "@/lib/lessons/interactive-goals";
import type { EventData } from "@/lib/lessons/events";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { speedOfSound } from "@/simulators/ultrasonic";
import type { GearStage } from "@/simulators/gears";
import { pwmSamples } from "@/simulators/pwm";
import { useRuntime } from "./runtime";
import styles from "./engine.module.css";

/** Ciclo común: primer cambio = simulador iniciado; «Comprobar» = respuesta evaluada. */
export function useDesign(block: InteractiveBlock) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const started = useRef(false);
  const [checked, setChecked] = useState<boolean | null>(null);
  const achieved = stateOf(block.id)?.correct ?? false;
  return {
    checked,
    achieved,
    touch(data: EventData) {
      if (!started.current) {
        started.current = true;
        simEvent(block, "simulator_started");
      }
      setChecked(null);
      param(block, data);
    },
    submit(ok: boolean, summary: string, message: string, data: EventData) {
      setChecked(ok);
      respond(
        block,
        { kind: "interactive", value: { achieved: ok, summary } },
        { correct: ok, message },
      );
      if (ok) simEvent(block, "simulator_experiment_completed", data);
    },
  };
}

export function Meter({
  items,
}: {
  items: { label: string; value: string; over?: boolean }[];
}) {
  return (
    <dl className={styles.meter} aria-live="polite">
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd data-over={i.over || undefined}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Shell({
  controls,
  view,
  status,
}: {
  controls: ReactNode;
  view: ReactNode;
  status: string;
}) {
  return (
    <div className={styles.designLab}>
      <div className={styles.designControls}>{controls}</div>
      <div className={styles.designView}>{view}</div>
      <p role="status" className={styles.muted}>
        {status}
      </p>
    </div>
  );
}

export function statusText(
  checked: boolean | null,
  achieved: boolean,
  ok: string,
  ko: string,
): string {
  if (checked === true) return ok;
  if (checked === false) return ko;
  return achieved ? "Ya lograste este objetivo; puedes seguir explorando." : "";
}

const pct = (x: number) => `${signed(x * 100, 1)} %`;

// ---------------------------------------------------------------------------

export function PwmDesigner({ block }: { block: InteractiveBlock }) {
  const goal = readPwmGoal(block.config);
  const max = 2 ** goal.bits - 1;
  const [value, setValue] = useState(Math.round(max / 2));
  const d = useDesign(block);
  const id = useId();
  const res = pwmMeetsGoal(goal, value);
  const samples = pwmSamples(
    { duty: res.duty, vHigh: goal.vHigh, frequencyHz: goal.frequencyHz },
    3,
    120,
  );
  const W = 320;
  const H = 150;
  const T = samples.at(-1)!.t || 1;
  const X = (t: number) => 30 + (t / T) * (W - 40);
  const Y = (v: number) => H - 24 - (v / goal.vHigh) * (H - 44);
  const path = samples
    .map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`)
    .join("");
  const periodMs = 1000 / goal.frequencyHz;

  return (
    <Shell
      controls={
        <>
          <p className={styles.muted}>
            Fuente VH = {fmt(goal.vHigh, 1)} V · objetivo {fmt(goal.target, 2)}{" "}
            V ± {Math.round(goal.tolerance * 100)} % · {goal.frequencyHz} Hz
          </p>
          <Slider
            id={`${id}-pwm`}
            label={`Valor de analogWrite (0–${max})`}
            min={0}
            max={max}
            step={1}
            value={value}
            onChange={(v) => {
              setValue(v);
              d.touch({ value: v });
            }}
          />
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              d.submit(
                res.ok,
                `valor:${value};medio:${res.average.toFixed(3)}`,
                res.ok
                  ? `Medio = ${fmt(res.average, 2)} V: dentro de ±${Math.round(goal.tolerance * 100)} % de ${fmt(goal.target, 2)} V.`
                  : `Medio = ${fmt(res.average, 2)} V. Necesitas ${fmt(goal.target, 2)} V ± ${Math.round(goal.tolerance * 100)} %.`,
                { value },
              )
            }
          >
            Comprobar valor
          </button>
        </>
      }
      view={
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className={labs.svg}
            role="img"
            aria-label={`Señal PWM con ciclo de trabajo de ${fmt(res.duty * 100, 1)} % y valor medio de ${fmt(res.average, 2)} V.`}
          >
            <line
              x1={30}
              x2={W - 10}
              y1={Y(0)}
              y2={Y(0)}
              className={labs.axis}
            />
            <line
              x1={30}
              x2={30}
              y1={Y(goal.vHigh)}
              y2={Y(0)}
              className={labs.axis}
            />
            <line
              x1={30}
              x2={W - 10}
              y1={Y(goal.target)}
              y2={Y(goal.target)}
              className={labs.rangeLine}
            />
            <path d={path} className={labs.signal} />
            <line
              x1={30}
              x2={W - 10}
              y1={Y(res.average)}
              y2={Y(res.average)}
              className={labs.avg}
            />
            <text x={4} y={Y(goal.vHigh) + 4} className={labs.tick}>
              {fmt(goal.vHigh, 1)}
            </text>
            <text x={12} y={Y(0) + 4} className={labs.tick}>
              0
            </text>
            <text x={30} y={H - 6} className={labs.tick}>
              3 periodos = {fmt(3 * periodMs, 2)} ms · línea punteada: objetivo
            </text>
          </svg>
          <Meter
            items={[
              {
                label: "Ciclo de trabajo D",
                value: `${fmt(res.duty * 100, 1)} %`,
              },
              {
                label: "Voltaje medio D·VH",
                value: `${fmt(res.average, 3)} V`,
              },
              {
                label: "Diferencia",
                value: pct((res.average - goal.target) / goal.target),
              },
            ]}
          />
        </>
      }
      status={statusText(
        d.checked,
        d.achieved,
        "Valor correcto.",
        "Todavía no: ajusta el valor y vuelve a comprobar.",
      )}
    />
  );
}

// ---------------------------------------------------------------------------

export function UltrasonicCalibrator({ block }: { block: InteractiveBlock }) {
  const goal = readUltrasonicGoal(block.config);
  const [k, setK] = useState(58);
  const d = useDesign(block);
  const id = useId();
  const res = ultrasonicMeasure(goal, k);

  return (
    <Shell
      controls={
        <>
          <p className={styles.muted}>
            Aire a {goal.tempC} °C (c ≈ {fmt(speedOfSound(goal.tempC), 1)} m/s)
            · error máximo ±{fmt(goal.tolerance * 100, 1)} %
          </p>
          <Slider
            id={`${id}-k`}
            label="Constante K del programa"
            unit="µs/cm"
            min={ULTRASONIC_K.min}
            max={ULTRASONIC_K.max}
            step={ULTRASONIC_K.step}
            value={k}
            onChange={(v) => {
              setK(v);
              d.touch({ k: v });
            }}
          />
          <p className={styles.muted}>
            El programa calcula <code>distancia = eco / K</code>.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              d.submit(
                res.ok,
                `K:${k};error:${(res.relError * 100).toFixed(2)}%`,
                res.ok
                  ? `Error de ${pct(res.relError)}: dentro de la tolerancia.`
                  : `Error de ${pct(res.relError)}. Ajusta K a la temperatura real.`,
                { k },
              )
            }
          >
            Comprobar calibración
          </button>
        </>
      }
      view={
        <>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <caption className="visually-hidden">
                Mediciones con la K elegida
              </caption>
              <thead>
                <tr>
                  <th scope="col">Distancia real</th>
                  <th scope="col">Eco</th>
                  <th scope="col">Medida</th>
                  <th scope="col">Error</th>
                </tr>
              </thead>
              <tbody>
                {res.rows.map((r) => (
                  <tr key={r.trueCm}>
                    <td>{r.trueCm} cm</td>
                    <td className="mono">{fmt(r.echoUs, 0)} µs</td>
                    <td className="mono">{fmt(r.measuredCm, 1)} cm</td>
                    <td className="mono">{`${signed(r.errorCm, 1)} cm`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Meter
            items={[
              {
                label: "Error relativo",
                value: pct(res.relError),
                over: !res.ok,
              },
              {
                label: "K ideal a esta temperatura",
                value: d.achieved
                  ? `${fmt(idealK(goal.tempC), 2)} µs/cm`
                  : "Descúbrela",
              },
            ]}
          />
        </>
      }
      status={statusText(
        d.checked,
        d.achieved,
        "Calibración correcta.",
        "Todavía no: el error supera la tolerancia.",
      )}
    />
  );
}

// ---------------------------------------------------------------------------

export function GearDesigner({ block }: { block: InteractiveBlock }) {
  const goal = readGearGoal(block.config);
  const [stages, setStages] = useState<GearStage[]>([
    { driver: 12, driven: 36 },
  ]);
  const d = useDesign(block);
  const id = useId();
  const res = gearMeetsGoal(goal, stages);
  const summary = stages.map((s) => `${s.driver}:${s.driven}`).join("+");

  function update(next: GearStage[]) {
    setStages(next);
    d.touch({ tren: next.map((s) => `${s.driver}:${s.driven}`).join("+") });
  }

  const select = (i: number, key: keyof GearStage, label: string) => (
    <div className={styles.field}>
      <label htmlFor={`${id}-${i}-${key}`}>{label}</label>
      <select
        id={`${id}-${i}-${key}`}
        className="select"
        value={stages[i]![key]}
        onChange={(e) =>
          update(
            stages.map((s, j) =>
              j === i ? { ...s, [key]: Number(e.target.value) } : s,
            ),
          )
        }
      >
        {GEAR_TEETH.map((t) => (
          <option key={t} value={t}>
            {t} dientes
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <Shell
      controls={
        <>
          <p className={styles.muted}>
            Motor: {goal.motorRpm} rpm y {fmt(goal.motorTorqueNm, 3)} N·m ·
            rueda de {goal.wheelDiameterMm} mm · eficiencia{" "}
            {Math.round(goal.efficiency * 100)} % por etapa
          </p>
          {stages.map((_, i) => (
            <fieldset key={i} className={labs.stage}>
              <legend>Etapa {i + 1}</legend>
              {select(i, "driver", "Conductor (en el eje que gira primero)")}
              {select(i, "driven", "Conducido")}
            </fieldset>
          ))}
          <div className={labs.row}>
            <button
              type="button"
              className="btn btn--secondary"
              disabled={stages.length >= goal.maxStages}
              onClick={() => update([...stages, { driver: 12, driven: 36 }])}
            >
              Agregar etapa
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={stages.length <= 1}
              onClick={() => update(stages.slice(0, -1))}
            >
              Quitar etapa
            </button>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              d.submit(
                res.ok,
                `tren:${summary};v:${res.speed.toFixed(3)};par:${res.torque.toFixed(3)}`,
                res.ok
                  ? `Relación ${fmt(res.ratio, 2)}:1 → ${fmt(res.speed, 2)} m/s y ${fmt(res.torque, 3)} N·m. Cumple ambos requisitos.`
                  : `${res.speedOk ? "Velocidad correcta" : `Velocidad ${fmt(res.speed, 2)} m/s fuera de ${fmt(goal.vMin, 2)}–${fmt(goal.vMax, 2)} m/s`}; ${
                      res.torqueOk
                        ? "par suficiente"
                        : `par ${fmt(res.torque, 3)} N·m menor que ${fmt(goal.minTorqueNm, 3)} N·m`
                    }.`,
                { tren: summary },
              )
            }
          >
            Comprobar tren
          </button>
        </>
      }
      view={
        <Meter
          items={[
            { label: "Relación total", value: `${fmt(res.ratio, 2)} : 1` },
            {
              label: "Velocidad del robot",
              value: `${fmt(res.speed, 3)} m/s`,
              over: !res.speedOk,
            },
            {
              label: "Par en la rueda",
              value: `${fmt(res.torque, 3)} N·m`,
              over: !res.torqueOk,
            },
          ]}
        />
      }
      status={statusText(
        d.checked,
        d.achieved,
        "Diseño correcto.",
        `Requisitos: ${fmt(goal.vMin, 2)}–${fmt(goal.vMax, 2)} m/s y al menos ${fmt(goal.minTorqueNm, 3)} N·m.`,
      )}
    />
  );
}

// ---------------------------------------------------------------------------

export function DiffDriveDesigner({ block }: { block: InteractiveBlock }) {
  const goal = readDiffGoal(block.config);
  const [vL, setVL] = useState(0.2);
  const [vR, setVR] = useState(0.2);
  const d = useDesign(block);
  const id = useId();
  const res = diffMeetsGoal(goal, vL, vR);
  const path = diffPath(goal, vL, vR);

  // Encuadre: incluye el inicio, la meta y la trayectoria; escala uniforme.
  const xs = [DIFF_START.x, goal.target.x, ...path.map((p) => p.x)];
  const ys = [DIFF_START.y, goal.target.y, ...path.map((p) => p.y)];
  const minX = Math.min(...xs) - 0.1;
  const maxX = Math.max(...xs) + 0.1;
  const minY = Math.min(...ys) - 0.1;
  const maxY = Math.max(...ys) + 0.1;
  const span = Math.max(maxX - minX, maxY - minY, 0.4);
  const S = 240 / span;
  const X = (x: number) => 40 + (x - minX) * S;
  const Y = (y: number) => 260 - (y - minY) * S;
  const end = res.end;
  const tTheta = ((90 + goal.target.turnDeg) * Math.PI) / 180;
  const line = path
    .map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`)
    .join("");
  const arrow = (
    x: number,
    y: number,
    theta: number,
    cls: string | undefined,
    key: string,
  ) => (
    <g
      key={key}
      transform={`translate(${X(x)} ${Y(y)}) rotate(${(-theta * 180) / Math.PI})`}
    >
      <path d="M12 0 L-8 -8 L-8 8 Z" className={cls} />
    </g>
  );

  const set = (which: "vL" | "vR", v: number) => {
    if (which === "vL") setVL(v);
    else setVR(v);
    d.touch({ [which]: v });
  };

  return (
    <Shell
      controls={
        <>
          <p className={styles.muted}>
            Separación entre ruedas b = {fmt(goal.wheelBase, 2)} m · duración{" "}
            {goal.seconds} s · tolerancia {fmt(goal.posTol * 100, 0)} cm y{" "}
            {goal.angTolDeg}°
          </p>
          <Slider
            id={`${id}-vl`}
            label="Rueda izquierda vL"
            unit="m/s"
            min={DIFF_SPEED.min}
            max={DIFF_SPEED.max}
            step={DIFF_SPEED.step}
            value={vL}
            onChange={(v) => set("vL", v)}
          />
          <Slider
            id={`${id}-vr`}
            label="Rueda derecha vR"
            unit="m/s"
            min={DIFF_SPEED.min}
            max={DIFF_SPEED.max}
            step={DIFF_SPEED.step}
            value={vR}
            onChange={(v) => set("vR", v)}
          />
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              d.submit(
                res.ok,
                `vL:${vL};vR:${vR};dPos:${res.dPos.toFixed(3)};giro:${res.turnDeg.toFixed(1)}`,
                res.ok
                  ? `Llegó a ${fmt(res.dPos * 100, 1)} cm de la meta con un giro de ${fmt(res.turnDeg, 1)}°.`
                  : `Quedó a ${fmt(res.dPos * 100, 1)} cm de la meta y giró ${fmt(res.turnDeg, 1)}° (se piden ${goal.target.turnDeg}°).`,
                { vL, vR },
              )
            }
          >
            Comprobar movimiento
          </button>
        </>
      }
      view={
        <>
          <svg
            viewBox="0 0 320 300"
            className={labs.svg}
            role="img"
            aria-label={`Trayectoria de ${goal.seconds} s: termina a ${fmt(res.dPos * 100, 1)} cm de la meta.`}
          >
            <circle
              cx={X(goal.target.x)}
              cy={Y(goal.target.y)}
              r={Math.max(4, goal.posTol * S)}
              className={styles.goalZone}
            />
            {arrow(
              goal.target.x,
              goal.target.y,
              tTheta,
              styles.goalArrow,
              "meta",
            )}
            <path d={line} className={labs.signal} />
            {arrow(
              DIFF_START.x,
              DIFF_START.y,
              DIFF_START.theta,
              labs.part,
              "inicio",
            )}
            {arrow(end.x, end.y, end.theta, labs.partAccent, "fin")}
            <text x="8" y="292" className={labs.tick}>
              cuadro de {fmt(span, 2)} m · contorno punteado: meta
            </text>
          </svg>
          <Meter
            items={[
              {
                label: "Distancia a la meta",
                value: `${fmt(res.dPos * 100, 1)} cm`,
                over: res.dPos > goal.posTol,
              },
              {
                label: "Giro neto",
                value: `${fmt(res.turnDeg, 1)}°`,
                over: res.dAngDeg > goal.angTolDeg,
              },
              {
                label: "v y ω",
                value: `${fmt((vL + vR) / 2, 2)} m/s · ${fmt((vR - vL) / goal.wheelBase, 2)} rad/s`,
              },
            ]}
          />
        </>
      }
      status={statusText(
        d.checked,
        d.achieved,
        "Movimiento correcto.",
        "Todavía no: ajusta vL y vR y vuelve a comprobar.",
      )}
    />
  );
}
