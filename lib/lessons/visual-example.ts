/**
 * Cuadros de un ejemplo con dibujos (VisualExampleBlock): calcula el modelo en cada cuadro y
 * sustituye `{salida}` en el texto por su valor. Lo usan el reproductor, el validador de
 * lecciones y las pruebas, para que los tres vean exactamente lo mismo.
 */
import { defaults, type Model, type ModelResult, type OutputValue } from "@/simulators/models";
import { getModel } from "./model-registry";
import type { VisualExampleBlock } from "./types";

export interface ResolvedFrame {
  caption: string;
  illustration?: string;
  params?: Record<string, number>;
  result?: ModelResult;
  /** Salidas que nombra el texto, en el orden en que aparecen. */
  cited: OutputValue[];
}

export type ResolvedExample = { ok: true; model?: Model; frames: ResolvedFrame[] } | { ok: false; error: string };

const PLACEHOLDER = /\{([A-Za-z0-9_]+)\}/g;

/** Número en el formato de las lecciones (es-MX, sin ceros de relleno). */
export function formatCited(o: OutputValue): string {
  if (o.text !== undefined) return o.text;
  if (!Number.isFinite(o.value)) return "—";
  const digits = o.digits ?? 2;
  const rounded = Number(o.value.toFixed(digits)) || 0;
  return rounded.toLocaleString("es-MX", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

export function resolveVisualExample(block: Pick<VisualExampleBlock, "model" | "base" | "frames">): ResolvedExample {
  const model = block.model ? getModel(block.model) : undefined;
  if (block.model && !model) return { ok: false, error: `modelo inexistente: ${block.model}` };
  if (block.frames.length < 2) return { ok: false, error: "un ejemplo con dibujos necesita al menos 2 cuadros" };
  const frames: ResolvedFrame[] = [];
  for (const [i, f] of block.frames.entries()) {
    const where = `cuadro ${i + 1}`;
    if (!f.caption.trim()) return { ok: false, error: `${where}: sin texto` };
    if (f.illustration) {
      if (f.set) return { ok: false, error: `${where}: tiene ilustración y parámetros a la vez` };
      if (PLACEHOLDER.test(f.caption)) return { ok: false, error: `${where}: un cuadro con ilustración no puede citar salidas del modelo` };
      PLACEHOLDER.lastIndex = 0;
      frames.push({ caption: f.caption, illustration: f.illustration, cited: [] });
      continue;
    }
    if (!model) return { ok: false, error: `${where}: sin modelo ni ilustración` };
    const params = { ...defaults(model), ...(block.base ?? {}), ...(f.set ?? {}) };
    for (const [k, v] of Object.entries({ ...(block.base ?? {}), ...(f.set ?? {}) })) {
      const p = model.params.find((x) => x.id === k);
      if (!p) return { ok: false, error: `${where}: ${model.id} no tiene el control ${k}` };
      const inRange = p.choices ? p.choices.some((c) => c.value === v) : v >= p.min - 1e-9 && v <= p.max + 1e-9;
      if (!inRange) return { ok: false, error: `${where}: ${k} = ${v} fuera del rango de ${model.id}` };
    }
    const result = model.compute(params);
    const cited: OutputValue[] = [];
    let missing = "";
    const caption = f.caption.replace(PLACEHOLDER, (_, id: string) => {
      const o = result.outputs.find((x) => x.id === id);
      if (!o) {
        missing = id;
        return "";
      }
      cited.push(o);
      return formatCited(o);
    });
    if (missing) return { ok: false, error: `${where}: ${model.id} no tiene la salida ${missing}` };
    // Una salida que ya cierra con signo («¡Se quema!») no lleva otro punto detrás.
    frames.push({ caption: caption.replace(/([.!?])\.(?=\s|$)/g, "$1"), params, result, cited });
  }
  return { ok: true, model, frames };
}
