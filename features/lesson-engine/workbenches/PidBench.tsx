"use client";
/**
 * Banco PID: respuesta al escalón y a la carga, y la acción de control separada en P, I y D.
 * Se puede guardar un ensayo como referencia para comparar el siguiente ajuste.
 */
import { useMemo, useState } from "react";
import { Chart, thin, type Layer, type XY } from "@/features/viz/Chart";
import { LOAD_AT, PID_SP, STEP_AT, runPid } from "@/simulators/workbench/pid";
import { LabActions, LabFormula, LabOutputs, LabParam, type ModelLabState } from "../model-lab-core";
import w from "./workbench.module.css";

const series = (t: readonly number[], ys: readonly number[]): XY[] => thin(t.map((x, i) => ({ x, y: ys[i]! })), 220);
const fmt = (n: number, d = 1) => (Number.isFinite(n) ? (Number(n.toFixed(d)) || 0).toLocaleString("es-MX", { maximumFractionDigits: d }) : "no se establece");

export function PidBench({ lab }: { lab: ModelLabState }) {
  const v = lab.values;
  const run = useMemo(
    () => runPid({ kp: v.kp!, ki: v.ki!, kd: v.kd!, tf: v.tf!, dOnMeas: v.dOnMeas!, antiWindup: v.antiWindup!, uMax: v.uMax!, noise: v.noise!, delay: v.delay!, load: v.load! }),
    [v],
  );
  const [reference, setReference] = useState<{ points: XY[]; label: string } | null>(null);
  const groups: { title: string; ids: string[] }[] = [
    { title: "Ganancias", ids: ["kp", "ki", "kd"] },
    { title: "Cómo se programa", ids: ["dOnMeas", "tf", "antiWindup"] },
    { title: "Condiciones del ensayo", ids: ["uMax", "noise", "delay", "load"] },
  ].filter((g) => g.ids.some((id) => lab.config.show.includes(id)));

  const response: Layer[] = [
    ...(reference ? [{ kind: "line" as const, id: "ref", label: `Referencia guardada (${reference.label})`, points: reference.points, tone: "muted" as const, dashed: true }] : []),
    { kind: "line", id: "sp", label: "Setpoint", points: series(run.t, run.sp), tone: "c1", step: true, dashed: true },
    ...(v.noise ? [{ kind: "line" as const, id: "meas", label: "Medición con ruido", points: series(run.t, run.meas), tone: "muted" as const, width: 1 }] : []),
    { kind: "line", id: "y", label: "Velocidad real", points: series(run.t, run.y), tone: "c0" },
    { kind: "vline", id: "load", label: "carga", x: LOAD_AT, tone: "c4" },
  ];
  const control: Layer[] = [
    { kind: "hline", id: "umax", label: `Límite ±${v.uMax} %`, y: v.uMax!, tone: "muted" },
    { kind: "hline", id: "umin", label: "", y: -v.uMax!, tone: "muted" },
    { kind: "line", id: "p", label: "P", points: series(run.t, run.p), tone: "c1", width: 1.5 },
    { kind: "line", id: "i", label: "I", points: series(run.t, run.i), tone: "c2", width: 1.5 },
    { kind: "line", id: "d", label: "D", points: series(run.t, run.d), tone: "c3", width: 1.5 },
    { kind: "line", id: "u", label: "u aplicada (recortada)", points: series(run.t, run.u), tone: "c0" },
    { kind: "vline", id: "load2", label: "", x: LOAD_AT, tone: "c4" },
  ];
  const uLimit = Math.max(v.uMax! * 1.15, 20);
  const table = {
    caption: "Muestras cada 0.25 s",
    columns: ["t (s)", "setpoint", "velocidad", "u (%)", "P", "I", "D"],
    rows: run.t
      .map((t, i) => ({ t, i }))
      .filter(({ i }) => i % 50 === 0)
      .map(({ t, i }) => [fmt(t, 2), fmt(run.sp[i]!), fmt(run.y[i]!), fmt(run.u[i]!), fmt(run.p[i]!), fmt(run.i[i]!), fmt(run.d[i]!)]),
  };

  return (
    <div className={w.bench}>
      <div className={w.charts}>
        <Chart
          title="Respuesta del motor"
          layers={response}
          x={{ label: "tiempo", unit: "s" }}
          y={{ label: "velocidad", unit: "rad/s" }}
          summary={`El setpoint sube a ${PID_SP} rad/s en t = ${STEP_AT} s y a los ${LOAD_AT} s aparece una carga. Sobrepaso ${fmt(run.overshoot)} %, establecimiento ${fmt(run.settle, 2)} s, caída por la carga ${fmt(run.dip)} rad/s.`}
          table={table}
        />
        <Chart
          title="Acción de control y sus tres partes"
          layers={control}
          x={{ label: "tiempo", unit: "s" }}
          y={{ label: "acción", unit: "%", domain: [-uLimit, uLimit] }}
          summary={`La gráfica se recorta a ±${fmt(uLimit, 0)} %. Golpe derivativo ${fmt(run.kick, 0)} %; tiempo saturado ${fmt(run.saturated, 0)} %.`}
        />
      </div>
      <div className={w.timeline}>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => setReference({ points: series(run.t, run.y), label: `Kp ${v.kp}, Ki ${v.ki}, Kd ${v.kd}` })}
        >
          Guardar como referencia
        </button>
        {reference ? (
          <button type="button" className="btn btn--ghost" onClick={() => setReference(null)}>
            Quitar referencia
          </button>
        ) : null}
        <p className={w.status}>La referencia sirve para comparar dos ajustes en la misma gráfica; no se guarda al salir.</p>
      </div>

      <LabOutputs lab={lab} />

      <div className={w.groups}>
        {groups.map((g) => (
          <fieldset key={g.title} className={w.group}>
            <legend>{g.title}</legend>
            {g.ids.map((id) => (
              <LabParam key={id} lab={lab} id={id} />
            ))}
          </fieldset>
        ))}
      </div>

      <div className={w.footer}>
        <LabActions lab={lab} />
      </div>
      <LabFormula lab={lab} />
    </div>
  );
}
