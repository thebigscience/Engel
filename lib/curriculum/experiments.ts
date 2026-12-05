/**
 * Experimentos de predicción (elemento 7-007).
 *
 * Los experimentos se DISEÑAN en la unidad (campo `experiment`). `deriveExperiment` es solo
 * una ayuda de autoría: scripts/draft-experiments.mjs la usa para escribir borradores en
 * content/curriculum/experiment-drafts.ts («si cambias X de a a b, ¿Y sube o baja?»), con la
 * respuesta calculada por el MISMO modelo que usa el alumno. La publicación ya no deriva nada:
 * toma el experimento diseñado, si no el borrador registrado (marcado como «borrador»), y si
 * no hay ninguno, una razón concreta de por qué no aplica.
 */
import { getModel } from "@/lib/lessons/model-registry";
import { clampParam, defaults, type Model, type OutputValue, type ParamSpec } from "@/simulators/models";
import { isNA, type ConceptUnit, type ExperimentSpec, type NA, type SimSpec } from "./units";

/** Parámetros que recorren una traza o eligen qué mirar: cambiarlos no es un experimento. */
const NAVIGATION_PARAMS = new Set(["step", "node", "wave", "pick", "view"]);

const REL_CHANGE = 0.01;

/** Valores distintos al actual que vale la pena probar, del cambio más natural al extremo. */
function candidateValues(p: ParamSpec, current: number): number[] {
  if (p.choices) return p.choices.map((c) => c.value).filter((v) => v !== current);
  const span = p.max - p.min;
  const raw = [current * 2, current / 2, current + span / 2, current - span / 2, p.max, p.min];
  const out: number[] = [];
  for (const c of raw) {
    const v = clampParam(p, c);
    if (v !== current && Math.abs(v - current) >= p.step && !out.includes(v)) out.push(v);
  }
  return out;
}

function fmt(n: number, digits = 2): string {
  const abs = Math.abs(n);
  const d = abs >= 100 ? 0 : abs >= 10 ? Math.min(1, digits) : digits;
  return (Number(n.toFixed(d)) || 0).toLocaleString("es-MX", { maximumFractionDigits: d });
}

function valueText(p: ParamSpec, v: number): string {
  const choice = p.choices?.find((c) => c.value === v);
  if (choice) return `«${choice.label}»`;
  if (p.unit === "hex") return `0x${Math.round(v).toString(16).toUpperCase().padStart(2, "0")}`;
  return `${fmt(v)}${p.unit ? ` ${p.unit}` : ""}`;
}

function outText(o: OutputValue): string {
  return `${fmt(o.value, o.digits ?? 2)}${o.unit ? ` ${o.unit}` : ""}`;
}

function shownParams(model: Model, show: string[] | undefined): ParamSpec[] {
  return (show ?? []).map((id) => model.params.find((p) => p.id === id)).filter((p): p is ParamSpec => Boolean(p) && !NAVIGATION_PARAMS.has(p!.id));
}

export interface DerivedExperiment extends ExperimentSpec {
  /** Para pruebas y auditoría: qué se cambió y qué se midió. */
  source: { model: string; param: string; from: number; to: number; output: string; before: number; after: number };
}

/** Parámetros que avanzan una simulación por pasos: permiten comparar el resultado final. */
const PROGRESS_PARAMS = ["step", "wave"];

interface Change {
  p: ParamSpec;
  from: number;
  to: number;
  o0: OutputValue;
  o1: OutputValue;
  categorical: boolean;
}

function numericChange(o0: OutputValue, o1: OutputValue): boolean {
  if (o0.text !== undefined || o1.text !== undefined || !Number.isFinite(o0.value) || !Number.isFinite(o1.value)) return false;
  const scale = Math.max(Math.abs(o0.value), Math.abs(o1.value), 1e-9);
  // Debe cambiar más de 1 % y verse distinto con los decimales que muestra la salida.
  return Math.abs(o1.value - o0.value) / scale >= REL_CHANGE && outText(o0) !== outText(o1);
}

function findChange(model: Model, base: Record<string, number>, shown: ParamSpec[], visible: (o: OutputValue) => boolean, categorical: boolean): Change | null {
  const before = model.compute(base).outputs.filter(visible);
  for (const p of shown) {
    const from = base[p.id]!;
    for (const to of candidateValues(p, from)) {
      const after = model.compute({ ...base, [p.id]: to }).outputs;
      for (const o0 of before) {
        const o1 = after.find((o) => o.id === o0.id);
        if (!o1) continue;
        const hit = categorical ? o0.text !== undefined && o1.text !== undefined && o0.text !== o1.text : numericChange(o0, o1);
        if (hit) return { p, from, to, o0, o1, categorical };
      }
    }
  }
  return null;
}

/** Deriva la predicción de un laboratorio de modelo, o null si el modelo no la admite. */
export function deriveExperiment(sim: SimSpec, kids: boolean): DerivedExperiment | null {
  if (sim.engine !== "model-lab") return null;
  const cfg = sim.config as { model?: string; params?: Record<string, number>; show?: string[]; outputs?: string[] };
  const model: Model | undefined = cfg.model ? getModel(cfg.model) : undefined;
  if (!model || model.id.startsWith("prog-") || model.id === "git-history" || model.visual === "sorter" || model.visual === "diagram") return null;
  const base = { ...defaults(model), ...(cfg.params ?? {}) };
  const shown = shownParams(model, cfg.show);
  const visible = (o: OutputValue) => !cfg.outputs || cfg.outputs.includes(o.id);
  const progress = model.params.find((p) => PROGRESS_PARAMS.includes(p.id) && (cfg.show ?? []).includes(p.id));

  // Primero en el estado inicial; si la simulación avanza por pasos, también al final del recorrido.
  const passes: { base: Record<string, number>; end: boolean }[] = [{ base, end: false }];
  if (progress) passes.push({ base: { ...base, [progress.id]: progress.max }, end: true });

  for (const pass of passes) {
    const c = findChange(model, pass.base, shown, visible, false) ?? findChange(model, pass.base, shown, visible, true);
    if (!c) continue;
    const pLabel = `«${kids ? (c.p.kids ?? c.p.label) : c.p.label}»`;
    const oLabel = `«${kids ? (c.o0.kids ?? c.o0.label) : c.o0.label}»`;
    const when = pass.end && progress ? (kids ? " al final del recorrido" : ` al llegar al final (${progress.label} = ${fmt(progress.max)})`) : "";
    const change = `${valueText(c.p, c.from)} a ${valueText(c.p, c.to)}`;
    const tryIt = pass.end && progress ? ` Avanza «${progress.label}» hasta el final con cada valor y compara.` : "";
    const source = { model: model.id, param: c.p.id, from: c.from, to: c.to, output: c.o0.id, before: c.o0.value, after: c.o1.value };

    if (c.categorical) {
      const options: [string, string][] = [
        ["antes", c.o0.text!],
        ["despues", c.o1.text!],
      ];
      options.sort((a, b) => a[1].localeCompare(b[1], "es"));
      return {
        prompt: kids
          ? `Si cambias ${pLabel} de ${change}, ¿qué dirá ${oLabel}${when}?`
          : `Predice antes de mover el simulador: si ${pLabel} pasa de ${change} y todo lo demás queda igual, ¿qué indicará ${oLabel}${when}?`,
        options,
        expected: "despues",
        reveal: kids
          ? `${oLabel} cambia de «${c.o0.text}» a «${c.o1.text}». Pruébalo tú en el simulador.${tryIt}`
          : `Con el modelo de este laboratorio, ${oLabel} cambia de «${c.o0.text}» a «${c.o1.text}». Compruébalo moviendo «${c.p.label}» en el simulador y explica la causa con la fórmula.${tryIt}`,
        source,
      };
    }

    const up = c.o1.value > c.o0.value;
    return {
      prompt: kids
        ? `Si cambias ${pLabel} de ${change}, ¿qué pasa con ${oLabel}${when}?`
        : `Predice antes de mover el simulador: si ${pLabel} pasa de ${change} y todo lo demás queda igual, ¿qué pasa con ${oLabel}${when}?`,
      options: kids
        ? [
            ["sube", "Sube"],
            ["baja", "Baja"],
            ["igual", "Se queda igual"],
          ]
        : [
            ["sube", "Aumenta"],
            ["baja", "Disminuye"],
            ["igual", "No cambia"],
          ],
      expected: up ? "sube" : "baja",
      reveal: kids
        ? `${oLabel} ${up ? "sube" : "baja"}: pasa de ${outText(c.o0)} a ${outText(c.o1)}. Pruébalo tú en el simulador.${tryIt}`
        : `Con el modelo de este laboratorio, ${oLabel} pasa de ${outText(c.o0)} a ${outText(c.o1)} (${up ? "aumenta" : "disminuye"}). Compruébalo moviendo «${c.p.label}» en el simulador y busca en la fórmula por qué.${tryIt}`,
      source,
    };
  }
  return null;
}

/** Razón honesta cuando no hay experimento de predicción. */
export function experimentNAReason(unit: ConceptUnit): string {
  if (isNA(unit.sim)) return "Este concepto no tiene simulación en la plataforma (ver la razón de la simulación): no hay un resultado que predecir y comprobar aquí.";
  const model = unit.sim.engine === "model-lab" ? (unit.sim.config as { model?: string }).model : undefined;
  if (model?.startsWith("prog-") || model === "git-history")
    return "Es la traza de un programa fijo: el alumno lo ejecuta línea por línea y observa cada variable; no hay una cantidad que predecir al cambiar un solo control.";
  if (unit.sim.engine !== "model-lab") return "El interactivo de este concepto ya es el experimento: el alumno manipula y observa el resultado antes de la comprobación.";
  const m = model ? getModel(model) : undefined;
  const cfg = unit.sim.config as { show?: string[] };
  if (m?.visual === "sorter")
    return "Es una actividad de clasificación: el alumno coloca cada ejemplo en su grupo y lee por qué va ahí; no hay una cantidad que predecir.";
  if (m?.visual === "diagram")
    return "Es un diagrama para explorar: el alumno señala cada parte y descubre su función; no hay una cantidad que predecir.";
  if (m && shownParams(m, cfg.show).length === 0)
    return "El laboratorio avanza un algoritmo paso a paso: observar cada paso es la actividad, y no hay una cantidad que predecir al cambiar un control.";
  return "Con los controles que muestra este laboratorio ningún resultado cambia de forma observable: se usa para explorar, y la comprobación evalúa el concepto.";
}

/** Borrador registrado: el experimento y de qué cambio del modelo salió. */
export interface ExperimentDraft extends ExperimentSpec {
  source: DerivedExperiment["source"];
}

/**
 * Completa el experimento de una unidad al publicar: deja el diseñado; si la unidad declara el
 * «no pertinente» por defecto, usa su borrador registrado; si no hay borrador, una razón
 * específica.
 */
export function applyExperiment(unit: ConceptUnit, defaultNA: NA, drafts: Readonly<Record<string, ExperimentDraft>>): ConceptUnit {
  if (!isNA(unit.experiment) || unit.experiment !== defaultNA) return unit;
  const draft = drafts[unit.id];
  if (draft) {
    const { prompt, options, expected, reveal } = draft;
    return { ...unit, experiment: { prompt, options, expected, reveal, origin: "borrador" } };
  }
  return { ...unit, experiment: { na: experimentNAReason(unit) } };
}
