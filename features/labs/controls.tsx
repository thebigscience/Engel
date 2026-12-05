"use client";
/** Controles compartidos de los laboratorios: deslizador + campo numérico con unidades. */
import type { ReactNode } from "react";
import s from "./labs.module.css";

export function Slider({
  id,
  label,
  unit,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const decimals = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3;
  return (
    <div className={s.slider}>
      <label htmlFor={`lab-${id}`}>
        {label} {unit ? <span className={s.unit}>{unit}</span> : null}
      </label>
      <div className={s.sliderRow}>
        <input id={`lab-${id}`} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <input
          type="number"
          className={s.num}
          aria-label={`${label}, valor exacto${unit ? ` en ${unit}` : ""}`}
          min={min}
          max={max}
          step={step}
          value={Number(value.toFixed(decimals))}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
          }}
        />
      </div>
    </div>
  );
}

export function Readout({ items }: { items: { label: string; value: string; strong?: boolean }[] }) {
  return (
    <dl className={s.readout}>
      {items.map((i) => (
        <div key={i.label} data-strong={i.strong || undefined}>
          <dt>{i.label}</dt>
          <dd className="mono">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function LabLayout({ controls, view, results, tryThis }: { controls: ReactNode; view: ReactNode; results: ReactNode; tryThis: string[] }) {
  return (
    <div className={s.layout}>
      <section className={s.controls} aria-label="Parámetros">
        {controls}
      </section>
      <section className={s.view} aria-label="Visualización">
        {view}
      </section>
      <section className={s.results} aria-label="Resultados">
        {results}
      </section>
      <section className={s.try} aria-labelledby="prueba-esto">
        <h2 id="prueba-esto" className={s.h2}>
          Prueba esto
        </h2>
        <ul>
          {tryThis.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");

/** Con signo explícito («+1.2», «−0.3», «0.0»): un valor que redondea a cero no muestra «−0.0». */
export function signed(v: number, d = 1): string {
  if (!Number.isFinite(v)) return "—";
  const r = Number(v.toFixed(d));
  const x = r === 0 ? 0 : r;
  return `${x > 0 ? "+" : ""}${fmt(x, d)}`;
}
