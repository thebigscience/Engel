/**
 * Valores guardados de los laboratorios de modelo (SCA-14).
 *
 * v1 (`ra:model-lab:v1`) era una sola clave global: dos alumnos del mismo navegador compartían
 * sus parámetros y una lección que cambiaba de modelo recuperaba valores de otro.
 *
 * v2 (`robotics-academy:lab:v2`) separa:
 * - por alumno: la clave tiene el alcance de lib/learner-scope (lib/storage lo aplica);
 * - por lección y bloque: `lessonId/blockId`;
 * - por laboratorio: se guarda el id del modelo y solo se restaura si coincide;
 * - por versión: se guarda la versión mayor de la lección; si cambió, los valores no se aplican.
 *
 * La migración mueve los datos de v1 al perfil principal (quien los creó, porque antes no había
 * perfiles), sin modelo ni versión conocidos: se restauran solo si los parámetros siguen
 * existiendo en el modelo actual. Después se borra la clave v1.
 */

export const LAB_STORE_V1 = "ra:model-lab:v1";
export const LAB_STORE = "robotics-academy:lab:v2";

export interface LabEntry {
  /** Id del modelo (simulators/models) con el que se guardaron los valores; null si vienen de v1. */
  model: string | null;
  /** Versión mayor de la lección; null si vienen de v1. */
  major: number | null;
  values: Record<string, number>;
  savedAt: string;
}

export type LabStore = Record<string, LabEntry>;

function finiteValues(x: unknown): Record<string, number> | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(x)) if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
  return out;
}

export function parseLabStore(raw: string | null): LabStore {
  if (!raw) return {};
  try {
    const x = JSON.parse(raw) as Record<string, unknown>;
    const out: LabStore = {};
    for (const [key, e] of Object.entries(x ?? {})) {
      if (!e || typeof e !== "object") continue;
      const entry = e as Partial<LabEntry>;
      const values = finiteValues(entry.values);
      if (!values) continue;
      out[key] = {
        model: typeof entry.model === "string" ? entry.model : null,
        major: typeof entry.major === "number" && Number.isInteger(entry.major) ? entry.major : null,
        values,
        savedAt: typeof entry.savedAt === "string" ? entry.savedAt : "",
      };
    }
    return out;
  } catch {
    return {};
  }
}

/** Combina v1 con un v2 existente; lo de v2 gana (es más reciente y tiene contexto). */
export function migrateV1(v1Raw: string | null, v2: LabStore): LabStore {
  if (!v1Raw) return v2;
  let old: Record<string, unknown>;
  try {
    old = JSON.parse(v1Raw) as Record<string, unknown>;
  } catch {
    return v2;
  }
  const out: LabStore = { ...v2 };
  for (const [key, v] of Object.entries(old ?? {})) {
    if (out[key]) continue;
    const values = finiteValues(v);
    if (values && Object.keys(values).length) out[key] = { model: null, major: null, values, savedAt: "" };
  }
  return out;
}

/** Valores restaurables para este bloque, o null si son de otro modelo o de otra versión. */
export function restoreEntry(store: LabStore, key: string, model: string, major: number, paramIds: readonly string[]): Record<string, number> | null {
  const e = store[key];
  if (!e) return null;
  if (e.model !== null && e.model !== model) return null;
  if (e.major !== null && e.major !== major) return null;
  const out: Record<string, number> = {};
  for (const id of paramIds) if (typeof e.values[id] === "number") out[id] = e.values[id]!;
  return Object.keys(out).length ? out : null;
}

export function withEntry(store: LabStore, key: string, model: string, major: number, values: Record<string, number>, now = new Date()): LabStore {
  return { ...store, [key]: { model, major, values: { ...values }, savedAt: now.toISOString() } };
}
