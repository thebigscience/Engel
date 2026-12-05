/**
 * Utilidades para las pruebas de referencia científica.
 *
 * Regla de estas pruebas: el valor esperado se escribe como número calculado a mano desde la
 * ecuación o el dato de la fuente (con el cálculo en un comentario), nunca llamando al propio
 * modelo. Así una prueba detecta si el modelo se aparta de la física, no solo si cambia.
 */
import { defaults, type ModelResult, type OutputValue } from "@/simulators/models";
import { getModel } from "@/lib/lessons/model-registry";

export function run(id: string, params: Record<string, number> = {}): ModelResult {
  const m = getModel(id);
  if (!m) throw new Error(`Modelo inexistente: ${id}`);
  return m.compute({ ...defaults(m), ...params });
}

export function output(id: string, params: Record<string, number>, out: string): OutputValue {
  const o = run(id, params).outputs.find((x) => x.id === out);
  if (!o) throw new Error(`${id} sin resultado ${out}`);
  return o;
}

export const val = (id: string, params: Record<string, number>, out: string): number => output(id, params, out).value;
export const txt = (id: string, params: Record<string, number>, out: string): string | undefined => output(id, params, out).text;
