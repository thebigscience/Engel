"use client";
/**
 * Núcleo compartido de `model-lab` y de los bancos de trabajo.
 *
 * Interactivo genérico `model-lab`: mueve parámetros con unidades, observa resultados
 * calculados por un modelo de simulators/models y, si hay objetivo, comprueba con el MODELO
 * si se cumple. Los valores elegidos se guardan en el dispositivo para continuar después.
 */
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { clampParam, type ModelResult, type OutputValue, type ParamSpec } from "@/simulators/models";
import { describeCondition, goalMet, readModelLab, type ModelLabConfig } from "@/lib/lessons/model-goals";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { useRuntime } from "./runtime";
import { majorVersion } from "@/lib/lessons/types";
import { LAB_STORE, LAB_STORE_V1, migrateV1, parseLabStore, restoreEntry, withEntry, type LabStore } from "@/lib/lessons/lab-store";
import { DEFAULT_LEARNER } from "@/lib/learner-scope";
import { currentOwner, rawRead, rawRemove, readKey, writeKey } from "@/lib/storage";
import s from "./model-lab.module.css";

const noopSubscribe = () => () => {};

/**
 * Lee el almacén del alumno actual. La primera vez en el perfil principal incorpora la clave
 * v1, que era global (lib/lessons/lab-store, SCA-14).
 */
function readStore(): LabStore {
  const store = parseLabStore(readKey(LAB_STORE));
  if (currentOwner() !== DEFAULT_LEARNER) return store;
  const v1 = rawRead(LAB_STORE_V1);
  if (v1 === null) return store;
  const merged = migrateV1(v1, store);
  try {
    writeKey(LAB_STORE, JSON.stringify(merged));
    rawRemove(LAB_STORE_V1);
  } catch {
    /* sin almacenamiento: se migra la próxima vez */
  }
  return merged;
}

const readRaw = () => readKey(LAB_STORE);

function save(key: string, model: string, major: number, values: Record<string, number>) {
  try {
    writeKey(LAB_STORE, JSON.stringify(withEntry(readStore(), key, model, major, values)));
  } catch {
    /* almacenamiento no disponible: el laboratorio sigue funcionando sin guardar */
  }
}

export function formatValue(o: OutputValue): string {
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

export function ParamControl({ spec, value, kids, uid, onChange }: { spec: ParamSpec; value: number; kids: boolean; uid: string; onChange: (v: number) => void }) {
  const id = `${uid}-${spec.id}`;
  const label = kids && spec.kids ? spec.kids : spec.label;
  if (spec.choices) {
    return (
      <fieldset className={s.choices}>
        <legend>{label}</legend>
        <div>
          {spec.choices.map((c) => (
            <button key={c.value} type="button" className={s.choice} aria-pressed={value === c.value} onClick={() => onChange(c.value)}>
              {kids && c.kids ? c.kids : c.label}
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

export interface ModelLabState {
  block: InteractiveBlock;
  kids: boolean;
  uid: string;
  config: ModelLabConfig;
  values: Record<string, number>;
  result: ModelResult;
  checked: boolean | null;
  achieved: boolean;
  /** Cambia uno o varios parámetros visibles (los demás se ignoran). */
  set(changes: Record<string, number>): void;
  reset(): void;
  check(): void;
}

/**
 * Estado común de model-lab y de los bancos de trabajo: valores guardados en el dispositivo,
 * cálculo del modelo, comprobación del objetivo y eventos de la simulación.
 */
export function useModelLab(block: InteractiveBlock): { ok: true; lab: ModelLabState } | { ok: false; error: string } {
  const { respond, stateOf, param, simEvent, track, lesson } = useRuntime();
  const kids = track === "kids";
  const read = useMemo(() => readModelLab(block.config), [block.config]);
  const uid = useId();
  const key = `${lesson.id}/${block.id}`;
  const major = majorVersion(lesson.version);
  const raw = useSyncExternalStore(noopSubscribe, readRaw, () => null);
  const restored = useMemo(() => {
    if (!read.ok) return {};
    const next = { ...read.config.initial };
    const model = read.config.model;
    const saved = raw === null && rawRead(LAB_STORE_V1) === null ? null : restoreEntry(readStore(), key, model.id, major, model.params.map((p) => p.id));
    if (saved) for (const spec of model.params) if (typeof saved[spec.id] === "number") next[spec.id] = clampParam(spec, saved[spec.id]!);
    return next;
    // Solo al montar: después manda el estado local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, key, major]);
  const [edited, setValues] = useState<Record<string, number> | null>(null);
  const values = edited ?? restored;
  const [checked, setChecked] = useState<boolean | null>(null);
  const started = useRef(false);
  const achieved = stateOf(block.id)?.correct ?? false;
  const result = useMemo(() => (read.ok ? read.config.model.compute(values) : { outputs: [] }), [read, values]);

  if (!read.ok) return { ok: false, error: read.error };
  const config = read.config;
  const { model, show, goal } = config;

  function set(changes: Record<string, number>) {
    const next = { ...values };
    const applied: Record<string, number> = {};
    for (const [id, rawValue] of Object.entries(changes)) {
      const spec = model.params.find((p) => p.id === id);
      if (!spec || !show.includes(id)) continue;
      next[id] = clampParam(spec, rawValue);
      applied[id] = next[id]!;
    }
    if (!Object.keys(applied).length) return;
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started", { model: model.id });
    }
    setValues(next);
    setChecked(null);
    save(key, model.id, major, next);
    param(block, applied);
  }

  function reset() {
    setValues(config.initial);
    setChecked(null);
    save(key, model.id, major, config.initial);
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

  return { ok: true, lab: { block, kids, uid, config, values, result, checked, achieved, set, reset, check } };
}

/** Resultados visibles del modelo (los de `outputs` o todos). */
export function visibleOutputs(lab: ModelLabState): OutputValue[] {
  const { outputs } = lab.config;
  const visible = outputs ? lab.result.outputs.filter((o) => outputs.includes(o.id)) : lab.result.outputs;
  return lab.kids ? visible.slice(0, 3) : visible;
}

export function LabOutputs({ lab, items }: { lab: ModelLabState; items?: OutputValue[] }) {
  return (
    <dl className={s.outputs} aria-live="polite">
      {(items ?? visibleOutputs(lab)).map((o) => (
        <div key={o.id} data-flag={o.tone ? (o.tone === "good" ? "yes" : o.tone === "bad" ? "no" : undefined) : o.text !== undefined && o.unit === "" ? (o.value ? "yes" : "no") : undefined}>
          <dt>{lab.kids && o.kids ? o.kids : o.label}</dt>
          <dd>
            {formatValue(o)}
            {!o.text && o.unit ? <span className={s.unit}> {o.unit}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Control de un parámetro visible por id (no dibuja nada si el parámetro no es visible). */
export function LabParam({ lab, id }: { lab: ModelLabState; id: string }) {
  const spec = lab.config.model.params.find((p) => p.id === id);
  if (!spec || !lab.config.show.includes(id)) return null;
  return <ParamControl spec={spec} value={lab.values[id] ?? spec.value} kids={lab.kids} uid={lab.uid} onChange={(v) => lab.set({ [id]: v })} />;
}

export function LabActions({ lab }: { lab: ModelLabState }) {
  const { kids, checked, achieved, config } = lab;
  return (
    <>
      <div className={s.actions}>
        {config.goal.length ? (
          <button type="button" className="btn btn--primary" onClick={lab.check}>
            {kids ? "¡Comprobar!" : "Comprobar con el modelo"}
          </button>
        ) : null}
        <button type="button" className="btn btn--ghost" onClick={lab.reset}>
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
    </>
  );
}

export function LabFormula({ lab }: { lab: ModelLabState }) {
  const { model } = lab.config;
  return (
    <details className={s.formula}>
      <summary>{lab.kids ? "¿Qué cuenta hace el simulador?" : "Ecuaciones del modelo"}</summary>
      <ul>
        {model.formula.map((f) => (
          <li key={f}>
            <code>{f}</code>
          </li>
        ))}
      </ul>
      <p>{model.assumptions}</p>
    </details>
  );
}

