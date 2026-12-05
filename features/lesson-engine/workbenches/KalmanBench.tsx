"use client";
/**
 * Banco de Kalman: error respecto a la posición real (sensor, odometría y filtro con su banda
 * ±2σ), la ganancia K en el tiempo y el recorrido paso a paso de la predicción y la corrección.
 */
import { useMemo, useState } from "react";
import { Chart, type Layer } from "@/features/viz/Chart";
import { KF_DT, KF_STEPS, KF_V, runKalman } from "@/simulators/workbench/kalman";
import { LabActions, LabFormula, LabOutputs, LabParam, type ModelLabState } from "../model-lab-core";
import w from "./workbench.module.css";

const fmt = (n: number, d = 2) => (Number.isFinite(n) ? (Number(n.toFixed(d)) || 0).toLocaleString("es-MX", { maximumFractionDigits: d }) : "—");

export function KalmanBench({ lab }: { lab: ModelLabState }) {
  const v = lab.values;
  const run = useMemo(() => runKalman({ qTrue: v.qTrue!, rTrue: v.rTrue!, q: v.q!, r: v.r!, p0: v.p0!, x0Err: v.x0Err!, seed: v.seed! }), [v]);
  const [k, setK] = useState(1);
  const step = Math.min(KF_STEPS, Math.max(1, k));
  const i = step - 1;
  const t = (j: number) => (j + 1) * KF_DT;
  const err = (xs: readonly number[]) => xs.map((x, j) => ({ x: t(j), y: x - run.truth[j]! }));
  const sigma2 = run.p.map((p) => 2 * Math.sqrt(p));

  const errors: Layer[] = [
    { kind: "band", id: "band", label: "Banda ±2σ del filtro", lower: sigma2.map((s, j) => ({ x: t(j), y: -s })), upper: sigma2.map((s, j) => ({ x: t(j), y: s })), tone: "c0" },
    { kind: "hline", id: "zero", label: "", y: 0, tone: "muted" },
    { kind: "dots", id: "z", label: "Error del sensor", points: err(run.z), tone: "c1" },
    { kind: "line", id: "dead", label: "Error de la odometría", points: err(run.dead), tone: "c3", dashed: true },
    { kind: "line", id: "kf", label: "Error del filtro", points: err(run.x), tone: "c0" },
  ];
  const gains: Layer[] = [
    { kind: "hline", id: "kinf", label: `K estacionaria = ${fmt(run.kInf, 3)}`, y: run.kInf, tone: "muted" },
    { kind: "line", id: "k", label: "Ganancia K", points: run.k.map((x, j) => ({ x: t(j), y: x })), tone: "c0" },
  ];
  const show = (ids: string[]) => ids.filter((id) => lab.config.show.includes(id));
  const filterIds = show(["q", "r", "p0"]);
  const worldIds = show(["qTrue", "rTrue", "x0Err", "seed"]);
  const prevX = i === 0 ? v.x0Err! : run.x[i - 1]!;
  const prevP = i === 0 ? v.p0! : run.p[i - 1]!;
  const rows: [string, string, string][] = [
    ["Predicción", `x⁻ = x + v·Δt = ${fmt(prevX)} + ${fmt(KF_V * KF_DT)}`, `${fmt(run.xPrior[i]!)} cm`],
    ["Incertidumbre predicha", `P⁻ = P + Q = ${fmt(prevP)} + ${fmt(v.q!)}`, `${fmt(run.pPrior[i]!)} cm²`],
    ["Ganancia", `K = P⁻/(P⁻ + R) = ${fmt(run.pPrior[i]!)}/(${fmt(run.pPrior[i]!)} + ${fmt(v.r!)})`, fmt(run.k[i]!, 3)],
    ["Innovación", `z − x⁻ = ${fmt(run.z[i]!)} − ${fmt(run.xPrior[i]!)}`, `${fmt(run.innov[i]!)} cm`],
    ["Corrección", `x = x⁻ + K·(z − x⁻)`, `${fmt(run.x[i]!)} cm`],
    ["Incertidumbre corregida", `P = (1 − K)·P⁻`, `${fmt(run.p[i]!)} cm²`],
    ["Posición real (solo la conoce el simulador)", "", `${fmt(run.truth[i]!)} cm`],
  ];

  return (
    <div className={w.bench}>
      <div className={w.charts}>
        <Chart
          title="Error respecto a la posición real"
          layers={errors}
          x={{ label: "tiempo", unit: "s" }}
          y={{ label: "error", unit: "cm" }}
          cursor={t(i)}
          summary={`Error RMS: filtro ${fmt(run.rmseKf)} cm, solo sensor ${fmt(run.rmseZ)} cm, solo odometría ${fmt(run.rmseDead)} cm. La posición real queda dentro de ±2σ en ${fmt(run.cover, 0)} % de los pasos.`}
          table={{
            caption: "Cada 5 pasos, en cm",
            columns: ["paso", "real", "sensor", "filtro", "±2σ"],
            rows: run.truth.map((x, j) => ({ x, j })).filter(({ j }) => j % 5 === 4).map(({ x, j }) => [j + 1, fmt(x), fmt(run.z[j]!), fmt(run.x[j]!), fmt(sigma2[j]!)]),
          }}
        />
        <Chart title="Ganancia de Kalman" layers={gains} x={{ label: "tiempo", unit: "s" }} y={{ label: "K", domain: [0, 1] }} cursor={t(i)} summary={`K empieza en ${fmt(run.k[0]!, 3)} y termina en ${fmt(run.kFinal, 3)}.`} />
      </div>

      <section className={w.panel} aria-labelledby={`${lab.uid}-step`}>
        <p id={`${lab.uid}-step`} className={w.panelTitle}>
          Paso a paso
        </p>
        <div className={w.timeline}>
          <button type="button" className="btn btn--ghost" onClick={() => setK(step - 1)} disabled={step <= 1}>
            Anterior
          </button>
          <input type="range" min={1} max={KF_STEPS} step={1} value={step} onChange={(e) => setK(Number(e.target.value))} aria-label="Paso del ensayo" aria-valuetext={`Paso ${step} de ${KF_STEPS}`} />
          <button type="button" className="btn btn--ghost" onClick={() => setK(step + 1)} disabled={step >= KF_STEPS}>
            Siguiente
          </button>
        </div>
        <p className={w.status} aria-live="polite">
          Paso {step} de {KF_STEPS} (t = {fmt(t(i), 1)} s). El filtro supone Q = {fmt(v.q!)} y R = {fmt(v.r!)} cm².
        </p>
        <table className={w.steps}>
          <tbody>
            {rows.map(([name, how, value]) => (
              <tr key={name}>
                <th scope="row">
                  {name}
                  {how ? <span className={w.how}>{how}</span> : null}
                </th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <LabOutputs lab={lab} />

      <div className={w.groups}>
        {filterIds.length ? (
          <fieldset className={w.group}>
            <legend>Lo que supone el filtro</legend>
            {filterIds.map((id) => (
              <LabParam key={id} lab={lab} id={id} />
            ))}
          </fieldset>
        ) : null}
        {worldIds.length ? (
          <fieldset className={w.group}>
            <legend>El mundo real</legend>
            {worldIds.map((id) => (
              <LabParam key={id} lab={lab} id={id} />
            ))}
          </fieldset>
        ) : null}
      </div>

      <div className={w.footer}>
        <LabActions lab={lab} />
      </div>
      <LabFormula lab={lab} />
    </div>
  );
}
