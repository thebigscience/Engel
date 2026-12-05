/**
 * Datos del alumno en este navegador: exportar, importar y borrar (F2-RETENTION, parte local).
 *
 * Sin cuenta, todo el avance vive en localStorage con el alcance del perfil activo
 * (lib/learner-scope). Este módulo es puro: recibe las claves físicas y una función de lectura,
 * y devuelve qué exportar o qué borrar. La interfaz (features/account/LocalDataPanel.tsx) aplica
 * el resultado.
 *
 * - Exportar: solo las claves del alumno activo, con su nombre lógico (sin el sufijo del perfil),
 *   para que el archivo se pueda importar en otro perfil u otra computadora.
 * - Importar: el archivo es una entrada no confiable. Se aceptan solo claves con los prefijos de
 *   datos del alumno, valores de texto y tamaños acotados. Cada pantalla vuelve a validar su propio
 *   formato al leer, como ya hace con datos dañados.
 * - Borrar: todas las claves físicas del dueño. Preferencias del dispositivo (tema, movimiento
 *   reducido, ruta) y la lista de perfiles no son datos del alumno y no se tocan.
 */
import { isScopedKey, logicalKey, physicalKeysOf } from "@/lib/learner-scope";

export const EXPORT_FORMAT = "robotics-academy/datos-del-alumno";
export const EXPORT_VERSION = 1;
/** Límites de importación: localStorage suele admitir unos 5 MB por origen. */
export const MAX_IMPORT_BYTES = 4_000_000;
export const MAX_IMPORT_ENTRIES = 2_000;

export interface LearnerExport {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  /** Alias del perfil (animal y color); nunca un nombre real. */
  alias: string;
  /** Clave lógica → valor tal como estaba guardado. */
  entries: Record<string, string>;
}

/** Claves lógicas y valores del dueño, en orden alfabético para que el archivo sea estable. */
export function collectLearnerData(physicalKeys: readonly string[], read: (key: string) => string | null, owner: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const physical of [...physicalKeysOf(physicalKeys, owner)].sort()) {
    const logical = logicalKey(physical, owner);
    const value = read(physical);
    if (logical !== null && value !== null) out[logical] = value;
  }
  return out;
}

export function buildExport(entries: Record<string, string>, alias: string, now = new Date()): LearnerExport {
  return { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: now.toISOString(), alias, entries };
}

/** Nombre de archivo sin datos personales: alias normalizado y fecha. */
export function exportFileName(alias: string, now = new Date()): string {
  const slug =
    alias
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "perfil";
  return `robotics-academy-${slug}-${now.toISOString().slice(0, 10)}.json`;
}

export type ImportResult = { ok: true; data: LearnerExport } | { ok: false; error: string };

/** Valida un archivo exportado. No confía en nada del archivo. */
export function parseExport(text: string): ImportResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: "El archivo es demasiado grande para ser una exportación de Robotics Academy." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "El archivo no es JSON válido." };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "El archivo no tiene el formato de una exportación." };
  const x = raw as Record<string, unknown>;
  if (x.format !== EXPORT_FORMAT) return { ok: false, error: "Este archivo no es una exportación de datos de Robotics Academy." };
  if (x.version !== EXPORT_VERSION) return { ok: false, error: `Versión de exportación no compatible (${String(x.version)}).` };
  if (!x.entries || typeof x.entries !== "object" || Array.isArray(x.entries)) return { ok: false, error: "La exportación no trae datos." };
  const entries: Record<string, string> = {};
  const list = Object.entries(x.entries as Record<string, unknown>);
  if (list.length > MAX_IMPORT_ENTRIES) return { ok: false, error: `La exportación trae ${list.length} entradas; el máximo es ${MAX_IMPORT_ENTRIES}.` };
  for (const [key, value] of list) {
    // Solo claves lógicas de datos del alumno: nada de preferencias, perfiles ni claves de otro perfil.
    if (!isScopedKey(key) || key.includes("@") || key.length > 200) return { ok: false, error: `Clave no permitida en la exportación: ${key.slice(0, 80)}` };
    if (typeof value !== "string") return { ok: false, error: `El valor de ${key} no es texto.` };
    entries[key] = value;
  }
  const alias = typeof x.alias === "string" ? x.alias.slice(0, 60) : "";
  const exportedAt = typeof x.exportedAt === "string" && !Number.isNaN(Date.parse(x.exportedAt)) ? x.exportedAt : "";
  return { ok: true, data: { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt, alias, entries } };
}

/** Claves físicas que hay que borrar para dejar vacío el espacio del dueño. */
export function deletionKeys(physicalKeys: readonly string[], owner: string): string[] {
  return physicalKeysOf(physicalKeys, owner);
}

/** Resumen legible de lo que hay guardado, por tipo de dato. */
export function summarize(entries: Record<string, string>): { label: string; count: number }[] {
  const GROUPS: [string, string][] = [
    ["robotics-academy:lesson:", "Lecciones en curso"],
    ["robotics-academy:progress:", "Progreso de rutas"],
    ["robotics-academy:events:", "Registro de actividad"],
    ["robotics-academy:arena-", "Intentos en las arenas"],
    ["robotics-academy:kids-robot:", "Piezas de «Mi robot»"],
    ["robotics-academy:kids:", "Misiones Kids"],
    ["robotics-academy:engineering-log:", "Bitácora de ingeniería"],
    ["robotics-academy:robots:", "Robots del constructor"],
    ["robotics-academy:editor:", "Programas del editor"],
    ["robotics-academy:lab:", "Laboratorios"],
  ];
  return GROUPS.map(([prefix, label]) => ({ label, count: Object.keys(entries).filter((k) => k.startsWith(prefix)).length })).filter((g) => g.count > 0);
}
