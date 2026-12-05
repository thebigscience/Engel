"use client";
/**
 * Interactivo genérico `model-lab`: mueve parámetros con unidades, observa resultados
 * calculados por un modelo de simulators/models y, si hay objetivo, comprueba con el MODELO
 * si se cumple. Los valores elegidos se guardan en el dispositivo para continuar después.
 */
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { clampParam, type OutputValue, type ParamSpec } from "@/simulators/models";
import { describeCondition, goalMet, readModelLab } from "@/lib/lessons/model-goals";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { ModelVisual } from "./model-visuals";
import { useRuntime } from "./runtime";
import s from "./model-lab.module.css";

const STORE = "ra:model-lab:v1";

const noopSubscribe = () => () => {};
const readStore = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

function savedFor(raw: string | null, key: string): Record<string, number> | null {
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as Record<string, Record<string, number>>)[key] ?? null;
  } catch {
    return null;
  }
}

function save(key: string, values: Record<string, number>) {
  try {
    const all = JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, Record<string, number>>;
    all[key] = values;
    localStorage.setItem(STORE, JSON.stringify(all));
  } catch {
    /* almacenamiento no disponible: el laboratorio sigue funcionando sin guardar */
  }
}

function formatValue(o: OutputValue): string {
  if (o.text) return o.text;
  if (!Number.isFinite(o.value)) return "—";
  const digits = o.digits ?? 2;
  // Redondear antes de formatear evita mostrar «−0» cuando el valor es un negativo diminuto.
  const rounded = Number(o.value.toFixed(digits)) || 0;
  return rounded.toLocaleString("es-MX", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function ParamControl({ spec, value, kids, uid, onChange }: { spec: ParamSpec; value: number; kids: boolean; uid: string; onChange: (v: number) => void }) {
  const id = `${uid}-${spec.id}`;
  const label = kids && spec.kids ? spec.kids : spec.label;
  if (spec.choices) {
    return (
      <fieldset className={s.choices}>
        <legend>{label}</legend>
        <div>
          {spec.choices.map((c) => (
            <button key={c.value} type="button" className={s.choice} aria-pressed={value === c.value} onClick={() => onChange(c.value)}>
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>
    );
  }
  const decimals = spec.step >= 1 ? 0 : spec.step >= 0.1 ? 1 : spec.step >= 0.01 ? 2 : 3;
  return (
    <div className={s.param}>
      <label htmlFor={id}>
        {label}
        {spec.unit ? <span className={s.unit}> ({spec.unit})</span> : null}
      </label>
      <div className={s.paramRow}>
        <input id={id} type="range" min={spec.min} max={spec.max} step={spec.step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        {kids ? (
          <output htmlFor={id} className={s.kidsValue}>
            {value.toLocaleString("es-MX", { maximumFractionDigits: decimals })}
            {spec.unit ? ` ${spec.unit}` : ""}
          </output>
        ) : (
          <input
            type="number"
            className={s.num}
            aria-label={`${label}, valor exacto${spec.unit ? ` en ${spec.unit}` : ""}`}
            min={spec.min}
            max={spec.max}
            step={spec.step}
            value={Number(value.toFixed(decimals))}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (e.target.value !== "" && Number.isFinite(v)) onChange(v);
            }}
          />
        )}
      </div>
    </div>
  );
}

export function ModelLab({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent, track, lesson } = useRuntime();
  const kids = track === "kids";
  const read = useMemo(() => readModelLab(block.config), [block.config]);
  const uid = useId();
  const key = `${lesson.id}/${block.id}`;
  const raw = useSyncExternalStore(noopSubscribe, readStore, () => null);
  const restored = useMemo(() => {
    if (!read.ok) return {};
    const next = { ...read.config.initial };
    const saved = savedFor(raw, key);
    if (saved) for (const spec of read.config.model.params) if (typeof saved[spec.id] === "number") next[spec.id] = clampParam(spec, saved[spec.id]!);
    return next;
    // Solo al montar: después manda el estado local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, key]);
  const [edited, setValues] = useState<Record<string, number> | null>(null);
  const values = edited ?? restored;
  const [checked, setChecked] = useState<boolean | null>(null);
  const started = useRef(false);
  const achieved = stateOf(block.id)?.correct ?? false;

  if (!read.ok) {
    return (
      <p role="alert" className={s.error}>
        Este laboratorio está mal configurado ({read.error}). Avísale a tu coach.
      </p>
    );
  }
  const { model, show, outputs, goal } = read.config;
  const result = model.compute(values);
  const visible = outputs ? result.outputs.filter((o) => outputs.includes(o.id)) : result.outputs;
  const shown = kids ? visible.slice(0, 3) : visible;

  function change(spec: ParamSpec, raw: number) {
    const v = clampParam(spec, raw);
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started", { model: model.id });
    }
    const next = { ...values, [spec.id]: v };
    setValues(next);
    setChecked(null);
    save(key, next);
    param(block, { [spec.id]: v });
  }

  function reset() {
    if (!read.ok) return;
    setValues(read.config.initial);
    setChecked(null);
    save(key, read.config.initial);
  }

  function check() {
    const res = model.compute(values);
    const ok = goalMet(res, goal);
    setChecked(ok);
    const summary = show.map((id) => `${id}:${values[id]}`).join(";");
    const status = goal
      .map((c) =>
        describeCondition(
          res.outputs.find((o) => o.id === c[0]),
          c,
        ),
      )
      .join("; ");
    const now = goal
      .map(([id]) => res.outputs.find((o) => o.id === id))
      .filter((o): o is OutputValue => Boolean(o))
      .map((o) => `${o.label}: ${formatValue(o)}${o.text ? "" : o.unit ? ` ${o.unit}` : ""}`)
      .join("; ");
    respond(
      block,
      { kind: "interactive", value: { achieved: ok, summary } },
      {
        correct: ok,
        message: ok ? `Logrado. ${now}.` : `Todavía no. Ahora: ${now}. Se necesita: ${status}.`,
      },
    );
    if (ok) simEvent(block, "simulator_experiment_completed", { model: model.id });
  }

  // En los diagramas la parte se elige tocando el dibujo (cada parte es un botón accesible).
  const specs = show.map((id) => model.params.find((p) => p.id === id)!).filter((p) => p && !(model.visual === "diagram" && p.id === "part"));
  return (
    <div className={s.lab} data-kids={kids ? "true" : undefined} data-status={result.status}>
      <div className={s.stage}>
        <ModelVisual
          model={model}
          params={values}
          result={result}
          onParam={(id, v) => {
            const spec = model.params.find((p) => p.id === id);
            if (spec && show.includes(id)) change(spec, v);
          }}
        />
        <dl className={s.outputs} aria-live="polite">
          {shown.map((o) => (
            <div key={o.id} data-flag={o.text !== undefined && o.unit === "" ? (o.value ? "yes" : "no") : undefined}>
              <dt>{kids && o.kids ? o.kids : o.label}</dt>
              <dd>
                {formatValue(o)}
                {!o.text && o.unit ? <span className={s.unit}> {o.unit}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
        {result.say ? <p className={s.say}>{result.say}</p> : null}
      </div>
      <div className={s.controls}>
        {specs.map((spec) => (
          <ParamControl key={spec.id} spec={spec} value={values[spec.id] ?? spec.value} kids={kids} uid={uid} onChange={(v) => change(spec, v)} />
        ))}
        <div className={s.actions}>
          {goal.length ? (
            <button type="button" className="btn btn--primary" onClick={check}>
              {kids ? "¡Comprobar!" : "Comprobar con el modelo"}
            </button>
          ) : null}
          <button type="button" className="btn btn--ghost" onClick={reset}>
            Restablecer
          </button>
        </div>
        <p role="status" className={s.verdict} data-ok={checked === null ? undefined : String(checked)}>
          {checked === true
            ? kids
              ? "¡Lo lograste!"
              : "Objetivo cumplido según el modelo."
            : checked === false
              ? kids
                ? "Casi. Mueve los controles y prueba otra vez."
                : "Aún no se cumple: revisa los resultados y ajusta."
              : achieved
                ? "Ya cumpliste este objetivo; puedes seguir explorando."
                : ""}
        </p>
      </div>
      <details className={s.formula}>
        <summary>{kids ? "¿Qué cuenta hace el simulador?" : "Ecuaciones del modelo"}</summary>
        <ul>
          {model.formula.map((f) => (
            <li key={f}>
              <code>{f}</code>
            </li>
          ))}
        </ul>
        <p>{model.assumptions}</p>
      </details>
    </div>
  );
}
