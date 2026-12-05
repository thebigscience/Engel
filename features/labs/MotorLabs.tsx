"use client";
/**
 * Laboratorio del puente H: cuatro interruptores ideales o un canal del TB6612FNG.
 * La interfaz solo presenta; los estados vienen de simulators/hbridge.ts (probado contra la
 * tabla de la hoja de datos publicada en la biblioteca).
 */
import Link from "next/link";
import { useId, useState } from "react";
import { StatusBadge, type Tone } from "@/components/ui";
import { TB6612_TRUTH_TABLE } from "@/content/components";
import {
  OPEN,
  analyzeBridge,
  averageMotorVolts,
  motorWaveform,
  switchesFor,
  tb6612,
  type BridgeMode,
  type LegOutput,
  type Level,
  type Switches,
  type Tb6612Mode,
} from "@/simulators/hbridge";
import { LabLayout, Readout, Slider, fmt, signed } from "./controls";
import s from "./labs.module.css";

const MODE_NAME: Record<BridgeMode, string> = {
  "giro-horario": "Gira: corriente de OUT1 a OUT2",
  "giro-antihorario": "Gira: corriente de OUT2 a OUT1",
  "freno-bajo": "Freno: terminales unidas a GND",
  "freno-alto": "Freno: terminales unidas a VM",
  libre: "Libre: el motor no recibe energía",
  corto: "Corto: VM unido a GND",
};

const MODE_TONE: Record<BridgeMode, Tone> = {
  "giro-horario": "success",
  "giro-antihorario": "success",
  "freno-bajo": "info",
  "freno-alto": "info",
  libre: "neutral",
  corto: "danger",
};

export const MODE_TEXT: Record<BridgeMode, string> = {
  "giro-horario":
    "OUT1 queda en VM y OUT2 en GND: la corriente cruza el motor de OUT1 a OUT2. Hacia qué lado gira la rueda depende de cómo conectaste los cables del motor.",
  "giro-antihorario": "Es la diagonal contraria: OUT2 en VM y OUT1 en GND. La corriente cruza el motor al revés y el giro se invierte.",
  "freno-bajo":
    "Las dos terminales del motor quedan unidas a GND: 0 V entre ellas. Si el motor venía girando, genera un voltaje que hace circular corriente por ese camino y lo frena.",
  "freno-alto": "Las dos terminales quedan unidas a VM. El motor también ve 0 V y frena igual que con los dos bajos.",
  libre:
    "Al menos una salida está desconectada: la corriente de la fuente no tiene camino por el motor. Si venía girando, se detiene solo por fricción.",
  corto:
    "El alto y el bajo del mismo lado unen VM con GND sin nada en medio. La corriente solo la limitan los transistores, los cables y la batería: se calientan y pueden quemarse. Un driver como el TB6612FNG lo evita con un tiempo muerto interno.",
};

const TB_MODE: Record<Tb6612Mode, string> = {
  cw: "Horario (CW)",
  ccw: "Antihorario (CCW)",
  freno: "Freno corto",
  paro: "Paro (alta impedancia)",
  standby: "Standby",
};

const OUT_TEXT: Record<LegOutput, string> = { H: "H (a VM)", L: "L (a GND)", OFF: "libre", CORTO: "corto" };

type Source = "interruptores" | "tb6612";

const SWITCHES: { key: keyof Switches; label: string }[] = [
  { key: "highA", label: "Alto de OUT1 (a VM)" },
  { key: "lowA", label: "Bajo de OUT1 (a GND)" },
  { key: "highB", label: "Alto de OUT2 (a VM)" },
  { key: "lowB", label: "Bajo de OUT2 (a GND)" },
];

function LevelSelect({ id, label, value, onChange }: { id: string; label: string; value: Level; onChange: (v: Level) => void }) {
  return (
    <div className="field">
      <label htmlFor={`lab-${id}`}>{label}</label>
      <select id={`lab-${id}`} className="select" value={value} onChange={(e) => onChange(e.target.value as Level)}>
        <option value="H">H</option>
        <option value="L">L</option>
      </select>
    </div>
  );
}

export function HBridgeLab() {
  const [source, setSource] = useState<Source>("interruptores");
  const [sw, setSw] = useState<Switches>({ ...OPEN, highA: true, lowB: true });
  const [vm, setVm] = useState(6);
  const [in1, setIn1] = useState<Level>("H");
  const [in2, setIn2] = useState<Level>("L");
  const [stby, setStby] = useState<Level>("H");
  const [duty, setDuty] = useState(100);
  const [phase, setPhase] = useState<Level>("H");

  // Nivel de PWM en el instante dibujado: fijo en 0 % y 100 %; elegible en medio.
  const pwmNow: Level = duty >= 100 ? "H" : duty <= 0 ? "L" : phase;
  const chip = source === "tb6612" ? tb6612(in1, in2, pwmNow, stby) : null;
  const unlisted = source === "tb6612" && chip === null;
  const switches = source === "interruptores" ? sw : chip ? switchesFor(chip.out1, chip.out2) : OPEN;
  const state = analyzeBridge(switches, vm);
  const average = source === "tb6612" ? averageMotorVolts(in1, in2, stby, duty / 100, vm) : null;

  const voltsText = state.mode === "corto" ? "Corto" : state.motorVolts === null ? "Sin definir (salida libre)" : `${signed(state.motorVolts)} V`;

  return (
    <LabLayout
      controls={
        <>
          <fieldset className={s.stage}>
            <legend>Qué controlas</legend>
            <label className={s.check}>
              <input type="radio" name="fuente" checked={source === "interruptores"} onChange={() => setSource("interruptores")} />
              Cuatro interruptores (puente armado a mano)
            </label>
            <label className={s.check}>
              <input type="radio" name="fuente" checked={source === "tb6612"} onChange={() => setSource("tb6612")} />
              Un canal del driver TB6612FNG
            </label>
          </fieldset>
          <Slider id="vm" label="Voltaje de los motores VM" unit="V" min={3} max={12} step={0.5} value={vm} onChange={setVm} />
          {source === "interruptores" ? (
            <fieldset className={s.stage}>
              <legend>Interruptores cerrados</legend>
              {SWITCHES.map(({ key, label }) => (
                <label key={key} className={s.check}>
                  <input type="checkbox" checked={sw[key]} onChange={(e) => setSw((x) => ({ ...x, [key]: e.target.checked }))} />
                  {label}
                </label>
              ))}
            </fieldset>
          ) : (
            <fieldset className={s.stage}>
              <legend>Entradas del canal A</legend>
              <div className={s.levelGrid}>
                <LevelSelect id="in1" label="AIN1" value={in1} onChange={setIn1} />
                <LevelSelect id="in2" label="AIN2" value={in2} onChange={setIn2} />
                <LevelSelect id="stby" label="STBY" value={stby} onChange={setStby} />
              </div>
              <p className={s.hint}>H = nivel alto, L = nivel bajo.</p>
              <Slider id="duty" label="Ciclo de trabajo en PWMA" unit="%" min={0} max={100} step={5} value={duty} onChange={setDuty} />
              {duty > 0 && duty < 100 ? (
                <div className="field">
                  <label htmlFor="lab-fase">Instante que se dibuja</label>
                  <select id="lab-fase" className="select" value={phase} onChange={(e) => setPhase(e.target.value as Level)}>
                    <option value="H">PWMA en alto</option>
                    <option value="L">PWMA en bajo</option>
                  </select>
                </div>
              ) : null}
            </fieldset>
          )}
        </>
      }
      view={<BridgeDiagram switches={switches} state={state} vm={vm} unlisted={unlisted} />}
      results={
        <div className={s.hbResults}>
          {unlisted ? (
            <p className={s.note} role="status">
              <StatusBadge tone="warning">Combinación no listada</StatusBadge> La hoja del TB6612FNG no dice qué pasa con AIN1 = AIN2 = L y PWMA = L.
              El simulador no lo inventa: en un robot real, evita esta combinación o compruébala con un multímetro.
            </p>
          ) : (
            <p className={s.note} role="status">
              <StatusBadge tone={MODE_TONE[state.mode]}>{MODE_NAME[state.mode]}</StatusBadge> {MODE_TEXT[state.mode]}
            </p>
          )}
          <Readout
            items={[
              { label: "OUT1", value: OUT_TEXT[state.out1] },
              { label: "OUT2", value: OUT_TEXT[state.out2] },
              { label: "Voltaje en el motor (OUT1 − OUT2)", value: unlisted ? "No listado" : voltsText, strong: true },
              ...(source === "tb6612"
                ? [
                    { label: "Modo en la hoja", value: chip ? TB_MODE[chip.mode] : "No listado" },
                    { label: "Promedio con PWM", value: average === null ? "Sin definir" : `${signed(average)} V` },
                  ]
                : []),
            ]}
          />
          {source === "tb6612" ? <TruthTable in1={in1} in2={in2} pwm={pwmNow} stby={stby} /> : null}
          {source === "tb6612" && in1 !== in2 && stby === "H" && duty > 0 && duty < 100 ? (
            <Waveform in1={in1} in2={in2} stby={stby} duty={duty} vm={vm} />
          ) : null}
        </div>
      }
      tryThis={[
        "Con los interruptores, haz girar el motor en un sentido y luego en el otro. ¿Qué pares de interruptores cambiaste?",
        "Cierra los dos bajos. ¿Qué voltaje ve el motor? ¿Por qué eso frena en lugar de dejarlo girar libre?",
        "Encuentra todas las combinaciones que dan corto (son 7 de 16). ¿Alguna entrada del TB6612FNG llega a una de ellas?",
        "En el TB6612FNG pon AIN1 = H, AIN2 = L y PWMA al 25 %. Cambia el instante dibujado: ¿entre qué dos estados alterna el driver?",
        "Busca la combinación de entradas que la hoja de datos no lista.",
      ]}
    />
  );
}

/** Dibujo del puente: rieles VM y GND, dos medios puentes y el motor entre OUT1 y OUT2. */
export function BridgeDiagram({ switches, state, vm, unlisted }: { switches: Switches; state: ReturnType<typeof analyzeBridge>; vm: number; unlisted: boolean }) {
  const arrowId = useId().replace(/:/g, "");
  const xA = 100;
  const xB = 260;
  const yTop = 34;
  const yOut = 140;
  const yBot = 246;
  const mx = 180;
  const r = 22;

  // Interruptor vertical entre y1 y y2: contactos en el centro, cuchilla cerrada o abierta.
  const sw = (x: number, y1: number, y2: number, closed: boolean, label: string, short: boolean) => {
    const c1 = y1 + (y2 - y1) * 0.35;
    const c2 = y1 + (y2 - y1) * 0.65;
    const cls = short ? s.hbShort : closed ? s.hbOn : s.wire;
    return (
      <g>
        <line x1={x} x2={x} y1={y1} y2={c1} className={cls} />
        <line x1={x} x2={x} y1={c2} y2={y2} className={cls} />
        <circle cx={x} cy={c1} r={3} className={s.node} />
        <circle cx={x} cy={c2} r={3} className={s.node} />
        {closed ? <line x1={x} x2={x} y1={c1} y2={c2} className={cls} /> : <line x1={x} y1={c2} x2={x + 18} y2={c1 + 4} className={s.wire} />}
        <text x={x < mx ? x - 10 : x + 26} y={(c1 + c2) / 2 + 4} textAnchor={x < mx ? "end" : "start"} className={s.label}>
          {label} {closed ? "cerrado" : "abierto"}
        </text>
      </g>
    );
  };

  const shortA = state.shorted.includes("A");
  const shortB = state.shorted.includes("B");
  const lvl = (o: LegOutput) => (o === "H" ? "H" : o === "L" ? "L" : o === "OFF" ? "libre" : "corto");

  // Camino de la corriente para los estados con motor conectado.
  // Cada tramo termina en flecha: de VM hasta el motor, y del motor hasta GND.
  let paths: string[] = [];
  let dashed = false;
  if (state.mode === "giro-horario") paths = [`M${xA} ${yTop} V${yOut} H${mx - r - 2}`, `M${mx + r} ${yOut} H${xB} V${yBot - 2}`];
  if (state.mode === "giro-antihorario") paths = [`M${xB} ${yTop} V${yOut} H${mx + r + 2}`, `M${mx - r} ${yOut} H${xA} V${yBot - 2}`];
  if (state.mode === "freno-bajo") {
    paths = [`M${mx + r} ${yOut} H${xB} V${yBot - 8} H${xA} V${yOut} H${mx - r}`];
    dashed = true;
  }
  if (state.mode === "freno-alto") {
    paths = [`M${mx + r} ${yOut} H${xB} V${yTop + 8} H${xA} V${yOut} H${mx - r}`];
    dashed = true;
  }

  const label = unlisted
    ? "Puente H con todos los interruptores abiertos: combinación no listada en la hoja de datos."
    : `Puente H con VM = ${fmt(vm, 1)} V. ${MODE_NAME[state.mode]}. OUT1 ${lvl(state.out1)}, OUT2 ${lvl(state.out2)}.`;

  return (
    <svg viewBox="0 0 360 290" className={s.svg} role="img" aria-label={label}>
      <defs>
        <marker id={arrowId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" className={s.hbArrow} />
        </marker>
      </defs>
      <line x1={60} x2={300} y1={yTop} y2={yTop} className={s.hbRail} />
      <line x1={60} x2={300} y1={yBot} y2={yBot} className={s.hbRail} />
      <text x={56} y={yTop + 4} textAnchor="end" className={s.tick}>
        VM {fmt(vm, 1)} V
      </text>
      <text x={56} y={yBot + 4} textAnchor="end" className={s.tick}>
        GND
      </text>
      {sw(xA, yTop, yOut, switches.highA, "Alto 1", shortA)}
      {sw(xA, yOut, yBot, switches.lowA, "Bajo 1", shortA)}
      {sw(xB, yTop, yOut, switches.highB, "Alto 2", shortB)}
      {sw(xB, yOut, yBot, switches.lowB, "Bajo 2", shortB)}
      <line x1={xA} x2={mx - r} y1={yOut} y2={yOut} className={s.wire} />
      <line x1={mx + r} x2={xB} y1={yOut} y2={yOut} className={s.wire} />
      <circle cx={xA} cy={yOut} r={4} className={s.node} />
      <circle cx={xB} cy={yOut} r={4} className={s.node} />
      <circle cx={mx} cy={yOut} r={r} className={state.motorVolts !== null && state.motorVolts !== 0 ? s.partAccent : s.part} />
      <text x={mx} y={yOut + 5} textAnchor="middle" className={s.labelStrong}>
        M
      </text>
      <text x={xA - 10} y={yOut + 4} textAnchor="end" className={s.tick}>
        OUT1 {lvl(state.out1)}
      </text>
      <text x={xB + 10} y={yOut + 4} className={s.tick}>
        OUT2 {lvl(state.out2)}
      </text>
      {paths.map((d) => (
        <path key={d} d={d} className={dashed ? s.hbBrake : s.hbCurrent} markerEnd={dashed ? undefined : `url(#${arrowId})`} />
      ))}
      {state.mode === "corto" ? (
        <text x={mx} y={280} textAnchor="middle" className={s.labelBad}>
          Corto en el lado {state.shorted.map((x) => (x === "A" ? "de OUT1" : "de OUT2")).join(" y ")}
        </text>
      ) : dashed ? (
        <text x={mx} y={280} textAnchor="middle" className={s.tick}>
          línea punteada: camino de la corriente de frenado
        </text>
      ) : paths.length ? (
        <text x={mx} y={280} textAnchor="middle" className={s.tick}>
          flecha: camino de la corriente de la fuente
        </text>
      ) : null}
    </svg>
  );
}

function TruthTable({ in1, in2, pwm, stby }: { in1: Level; in2: Level; pwm: Level; stby: Level }) {
  const fits = (want: "H" | "L" | "X", got: Level) => want === "X" || want === got;
  return (
    <div className={s.tableWrap} role="region" tabIndex={0} aria-label="Tabla de verdad del TB6612FNG">
      <table className={`data-table ${s.truth}`}>
        <caption className={s.caption}>
          Tabla de la hoja de datos del TB6612FNG (H-SW control function). Resaltada: la fila de las entradas actuales.{" "}
          <Link href="/biblioteca/tb6612fng">Ver la ficha</Link>
        </caption>
        <thead>
          <tr>
            <th scope="col">IN1</th>
            <th scope="col">IN2</th>
            <th scope="col">PWM</th>
            <th scope="col">STBY</th>
            <th scope="col">OUT1</th>
            <th scope="col">OUT2</th>
            <th scope="col">Modo</th>
          </tr>
        </thead>
        <tbody>
          {TB6612_TRUTH_TABLE.map((r, i) => {
            const active = fits(r.in1, in1) && fits(r.in2, in2) && fits(r.pwm, pwm) && r.stby === stby;
            return (
              <tr key={i} data-active={active || undefined} aria-current={active ? "true" : undefined}>
                <td>{r.in1}</td>
                <td>{r.in2}</td>
                <td>{r.pwm}</td>
                <td>{r.stby}</td>
                <td>{r.out1}</td>
                <td>{r.out2}</td>
                <td>{r.mode}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Waveform({ in1, in2, stby, duty, vm }: { in1: Level; in2: Level; stby: Level; duty: number; vm: number }) {
  const pts = motorWaveform(in1, in2, stby, duty / 100, vm, 3);
  const W = 380;
  const H = 136;
  const right = W - 112;
  const X = (t: number) => 34 + (t / 3) * (right - 34);
  const Y = (v: number) => 24 + (H - 24) / 2 - (v / vm) * ((H - 24) / 2 - 12);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p.v ?? 0).toFixed(1)}`).join("");
  const avg = averageMotorVolts(in1, in2, stby, duty / 100, vm) ?? 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={s.svgWave} role="img" aria-label={`Voltaje en el motor durante 3 periodos de PWM al ${duty} %: alterna entre ${signed(pts[0]?.v ?? 0)} V y 0 V; promedio ${signed(avg)} V.`}>
      <text x={34} y={12} className={s.label}>
        OUT1 − OUT2 durante 3 periodos de PWM
      </text>
      <line x1={34} x2={right} y1={Y(0)} y2={Y(0)} className={s.axis} />
      <text x={28} y={Y(0) + 4} textAnchor="end" className={s.tick}>
        0
      </text>
      <text x={28} y={Y(vm) + 4} textAnchor="end" className={s.tick}>
        +{fmt(vm, 0)}
      </text>
      <text x={28} y={Y(-vm) + 4} textAnchor="end" className={s.tick}>
        −{fmt(vm, 0)}
      </text>
      <path d={d} className={s.signal} />
      <line x1={34} x2={right} y1={Y(avg)} y2={Y(avg)} className={s.avg} />
      <text x={right + 6} y={Y(avg) + 4} className={s.label}>
        promedio {signed(avg)} V
      </text>
    </svg>
  );
}
