/**
 * Archivos de programa de la Arena Kids (F4-EXPORT): guardar los bloques de un nivel como JSON y
 * volver a abrirlos en otra visita o en otra computadora.
 *
 * Abrir un archivo es leer una entrada no confiable: se reconstruye cada bloque campo por campo
 * (sin copiar propiedades desconocidas) y se rechaza lo que el editor no permite construir: un
 * nivel que no existe, bloques fuera de la paleta del nivel, repeticiones fuera de 1 a 9, más de
 * MAX_KIDS_DEPTH niveles de anidamiento o más de MAX_KIDS_BLOCKS bloques.
 */
import { KIDS_LEVELS, countBlocks, type Block, type Level } from "@/simulators/blocks";

export const KIDS_PROGRAM_FORMAT = "robotics-academy/programa-kids";
export const KIDS_PROGRAM_VERSION = 1;
export const MAX_KIDS_PROGRAM_BYTES = 50_000;
export const MAX_KIDS_BLOCKS = 60;
export const MAX_KIDS_DEPTH = 4;
/** Lo que permite el editor con sus botones «una vez más» y «una vez menos». */
export const KIDS_TIMES = { min: 1, max: 9 } as const;

export function kidsProgramToFile(level: Level, program: readonly Block[]): string {
  return JSON.stringify({ format: KIDS_PROGRAM_FORMAT, version: KIDS_PROGRAM_VERSION, level: level.id, levelTitle: level.title, program }, null, 2);
}

/** Nombre de archivo: el nivel y la fecha local, sin datos del alumno. */
export function kidsProgramFileName(level: Level, now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `arena-kids_${level.id}_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export type ParsedKidsProgram = { ok: true; level: Level; program: Block[] } | { ok: false; error: string };

class Invalid extends Error {}

function block(raw: unknown, level: Level, depth: number, count: { n: number }): Block {
  if (++count.n > MAX_KIDS_BLOCKS) throw new Invalid(`El programa tiene más de ${MAX_KIDS_BLOCKS} bloques.`);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Invalid("Hay un bloque que no tiene el formato esperado.");
  const b = raw as Record<string, unknown>;
  const op = b.op;
  if (typeof op !== "string" || !(level.palette as string[]).includes(op)) throw new Invalid(`El nivel «${level.title}» no tiene el bloque «${String(op).slice(0, 30)}».`);
  const nested = (v: unknown) => {
    if (depth >= MAX_KIDS_DEPTH) throw new Invalid(`Hay bloques uno dentro de otro más de ${MAX_KIDS_DEPTH} veces.`);
    return list(v, level, depth + 1, count);
  };
  switch (op) {
    case "avanzar":
    case "izquierda":
    case "derecha":
    case "luz":
      return { op };
    case "repetir": {
      const t = b.times;
      if (typeof t !== "number" || !Number.isInteger(t) || t < KIDS_TIMES.min || t > KIDS_TIMES.max) throw new Invalid(`«Repetir» debe ir de ${KIDS_TIMES.min} a ${KIDS_TIMES.max} veces.`);
      return { op, times: t, body: nested(b.body) };
    }
    case "si-camino":
      return { op, then: nested(b.then), else: nested(b.else) };
    case "hasta-meta":
      return { op, body: nested(b.body) };
    default:
      throw new Invalid(`Bloque desconocido: ${op.slice(0, 30)}.`);
  }
}

function list(raw: unknown, level: Level, depth: number, count: { n: number }): Block[] {
  if (!Array.isArray(raw)) throw new Invalid("Una lista de bloques no tiene el formato esperado.");
  return raw.map((r) => block(r, level, depth, count));
}

/** `levels` son los niveles que ofrece la arena donde se abre el archivo. */
export function parseKidsProgramFile(text: string, levels: readonly Level[] = KIDS_LEVELS): ParsedKidsProgram {
  if (text.length > MAX_KIDS_PROGRAM_BYTES) return { ok: false, error: "El archivo es demasiado grande para ser un programa de la Arena Kids." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "El archivo no es JSON válido." };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "El archivo no es un programa de la Arena Kids." };
  const x = raw as Record<string, unknown>;
  if (x.format !== KIDS_PROGRAM_FORMAT) return { ok: false, error: "El archivo no es un programa de la Arena Kids." };
  if (x.version !== KIDS_PROGRAM_VERSION) return { ok: false, error: `Versión de programa no compatible (${String(x.version).slice(0, 10)}).` };
  const level = levels.find((l) => l.id === x.level);
  if (!level) return { ok: false, error: "El programa es de un nivel que esta arena no tiene." };
  try {
    const program = list(x.program, level, 0, { n: 0 });
    if (countBlocks(program) === 0) return { ok: false, error: "El programa está vacío." };
    return { ok: true, level, program };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}
