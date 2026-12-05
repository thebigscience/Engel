"use client";
/**
 * Interactivo `hbridge-designer` (Line 4 · Motores): el alumno cierra interruptores o fija las
 * entradas del TB6612FNG y pulsa «Comprobar». El veredicto lo da hbridgeCheck
 * (lib/lessons/interactive-goals-hbridge.ts), la misma función del validador y las pruebas.
 */
import { useId, useState } from "react";
import { BridgeDiagram } from "@/features/labs/MotorLabs";
import { Slider, signed } from "@/features/labs/controls";
import labs from "@/features/labs/labs.module.css";
import {
  HBRIDGE_DUTY_STEP,
  hbridgeCheck,
  readHBridgeGoal,
  type HBridgeAttempt,
  type HBridgeGoal,
  type HBridgeReason,
} from "@/lib/lessons/interactive-goals-hbridge";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { OPEN, analyzeBridge, switchesFor, tb6612, type Level, type Switches } from "@/simulators/hbridge";
import { Shell, statusText, useDesign } from "./interactives-design";
import styles from "./engine.module.css";

export const HBRIDGE_REASON_TEXT: Record<HBridgeReason, string> = {
  corto: "Hay un corto: el alto y el bajo de un mismo lado unen VM con GND. Abre uno de los dos.",
  "no-listada": "La hoja del TB6612FNG no dice qué pasa con AIN1 = AIN2 = L y PWMA en bajo. Elige una combinación de la tabla.",
  standby: "STBY está en bajo: el driver está en standby y no mueve nada.",
  "sin-energia": "El motor no recibe voltaje de la fuente: falta cerrar un camino de VM a GND a través del motor (o el PWM está en 0 %).",
  "sentido-contrario": "El motor gira, pero en el sentido contrario al pedido. Invierte la diagonal.",
  "no-frena": "Para frenar, las dos terminales del motor deben quedar unidas entre sí (las dos a GND o las dos a VM).",
  "no-libre": "Para dejarlo libre, al menos una salida debe quedar desconectada.",
  promedio: "El sentido es correcto, pero el voltaje promedio no es el pedido. Ajusta el ciclo de trabajo.",
};

const SWITCHES: { key: keyof Switches; label: string }[] = [
  { key: "highA", label: "Alto de OUT1 (a VM)" },
  { key: "lowA", label: "Bajo de OUT1 (a GND)" },
  { key: "highB", label: "Alto de OUT2 (a VM)" },
  { key: "lowB", label: "Bajo de OUT2 (a GND)" },
];

export function HBridgeDesigner({ block }: { block: InteractiveBlock }) {
  const goal = readHBridgeGoal(block.config);
  if (!goal) return <p className={styles.muted}>Configuración del interactivo no válida.</p>;
  return <Designer block={block} goal={goal} />;
}

function Designer({ block, goal }: { block: InteractiveBlock; goal: HBridgeGoal }) {
  const id = useId();
  const d = useDesign(block);
  const [sw, setSw] = useState<Switches>(OPEN);
  const [in1, setIn1] = useState<Level>("L");
  const [in2, setIn2] = useState<Level>("L");
  const [stby, setStby] = useState<Level>("L");
  const [duty, setDuty] = useState(100);

  const attempt: HBridgeAttempt =
    goal.source === "interruptores" ? { source: "interruptores", switches: sw } : { source: "tb6612", in1, in2, stby, dutyPct: duty };
  const res = hbridgeCheck(goal, attempt);

  // Lo que se dibuja: los interruptores, o los que cierra el driver con PWMA en alto.
  const chip = goal.source === "tb6612" ? tb6612(in1, in2, duty > 0 ? "H" : "L", stby) : null;
  const drawn = goal.source === "interruptores" ? sw : chip ? switchesFor(chip.out1, chip.out2) : OPEN;
  const state = analyzeBridge(drawn, goal.vm);

  const summary =
    goal.source === "interruptores"
      ? `interruptores:${(["highA", "lowA", "highB", "lowB"] as const).map((k) => (sw[k] ? 1 : 0)).join("")}`
      : `tb6612:${in1}${in2}${stby};pwm:${duty}`;

  const level = (key: string, label: string, value: Level, set: (v: Level) => void) => (
    <div className="field">
      <label htmlFor={`${id}-${key}`}>{label}</label>
      <select
        id={`${id}-${key}`}
        className="select"
        value={value}
        onChange={(e) => {
          set(e.target.value as Level);
          d.touch({ [key]: e.target.value });
        }}
      >
        <option value="H">H</option>
        <option value="L">L</option>
      </select>
    </div>
  );

  return (
    <Shell
      controls={
        <>
          {goal.source === "interruptores" ? (
            <fieldset className={labs.stage}>
              <legend>Interruptores cerrados</legend>
              {SWITCHES.map(({ key, label }) => (
                <label key={key} className={labs.check}>
                  <input
                    type="checkbox"
                    checked={sw[key]}
                    onChange={(e) => {
                      setSw((x) => ({ ...x, [key]: e.target.checked }));
                      d.touch({ [key]: e.target.checked ? 1 : 0 });
                    }}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          ) : (
            <fieldset className={labs.stage}>
              <legend>Entradas del canal A del TB6612FNG</legend>
              <div className={labs.levelGrid}>
                {level("in1", "AIN1", in1, setIn1)}
                {level("in2", "AIN2", in2, setIn2)}
                {level("stby", "STBY", stby, setStby)}
              </div>
              <p className={labs.hint}>H = nivel alto, L = nivel bajo.</p>
              <Slider
                id={`${id}-duty`}
                label="Ciclo de trabajo en PWMA"
                unit="%"
                min={0}
                max={100}
                step={HBRIDGE_DUTY_STEP}
                value={duty}
                onChange={(v) => {
                  setDuty(v);
                  d.touch({ duty: v });
                }}
              />
            </fieldset>
          )}
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              d.submit(
                res.ok,
                summary,
                res.ok
                  ? res.average !== null && goal.averageVolts !== null
                    ? `Puente correcto. Promedio en el motor: ${signed(res.average)} V.`
                    : "Puente correcto: hace lo que pediste."
                  : HBRIDGE_REASON_TEXT[res.reason ?? "sin-energia"],
                { ok: res.ok ? 1 : 0 },
              )
            }
          >
            Comprobar puente
          </button>
        </>
      }
      view={
        <>
          <BridgeDiagram switches={drawn} state={state} vm={goal.vm} unlisted={goal.source === "tb6612" && chip === null} />
          {goal.source === "tb6612" ? (
            <p className={styles.muted}>
              Dibujo: el instante con PWMA en alto. Promedio en el motor: {res.average === null ? "sin definir" : `${signed(res.average)} V`}.
            </p>
          ) : null}
        </>
      }
      status={statusText(
        d.checked,
        d.achieved,
        res.ok ? "Puente correcto." : "",
        res.ok ? "" : `Todavía no: ${HBRIDGE_REASON_TEXT[res.reason ?? "sin-energia"]}`,
      )}
    />
  );
}
