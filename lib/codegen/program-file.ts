/**
 * Archivos de programa (F4-EXPORT): guardar los bloques como JSON para abrirlos después, y
 * descargar el C++ como .ino para el Arduino IDE.
 *
 * Abrir un archivo es leer una entrada no confiable: se reconstruye cada bloque campo por campo
 * (sin copiar propiedades desconocidas), se rechazan operaciones, tipos y rangos fuera del editor
 * y se aplica validateProgram (profundidad, número de bloques, sensores).
 */
import { LINE_SENSORS, MAX_BLOCKS, MAX_DEPTH, MAX_TEXT, validateProgram, type ArduinoBlock, type ArduinoProgram } from "./arduino";

export const PROGRAM_FORMAT = "robotics-academy/programa-bloques";
export const PROGRAM_VERSION = 1;
export const MAX_PROGRAM_BYTES = 200_000;

export function programToFile(program: ArduinoProgram, name: string): string {
  return JSON.stringify({ format: PROGRAM_FORMAT, version: PROGRAM_VERSION, name: name.slice(0, 60), board: "arduino:avr:uno", program }, null, 2);
}

/** Nombre de archivo seguro: el IDE de Arduino exige que el .ino viva en una carpeta del mismo nombre. */
export function programSlug(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 40) || "programa"
  );
}

type Parsed = { ok: true; program: ArduinoProgram; name: string } | { ok: false; error: string };

class Invalid extends Error {}

const int = (v: unknown, lo: number, hi: number, what: string): number => {
  if (typeof v !== "number" || !Number.isInteger(v) || v < lo || v > hi) throw new Invalid(`${what} debe ser un entero entre ${lo} y ${hi}.`);
  return v;
};

function block(raw: unknown, depth: number, count: { n: number }): ArduinoBlock {
  if (++count.n > MAX_BLOCKS) throw new Invalid(`El programa tiene más de ${MAX_BLOCKS} bloques.`);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Invalid("Hay un bloque que no tiene el formato esperado.");
  const b = raw as Record<string, unknown>;
  const sensor = () => int(b.sensor, 1, LINE_SENSORS.length, "El sensor");
  const list = (v: unknown) => blocks(v, depth + 1, count);
  switch (b.op) {
    case "motores":
      return { op: "motores", izquierdo: int(b.izquierdo, -255, 255, "La velocidad izquierda"), derecho: int(b.derecho, -255, 255, "La velocidad derecha") };
    case "detener":
      return { op: "detener" };
    case "frenar":
      return { op: "frenar" };
    case "esperar":
      return { op: "esperar", ms: int(b.ms, 0, 60_000, "La espera") };
    case "led":
      if (typeof b.encendido !== "boolean") throw new Invalid("El bloque LED necesita encendido o apagado.");
      return { op: "led", encendido: b.encendido };
    case "imprimir":
      if (typeof b.texto !== "string" || b.texto.length > MAX_TEXT) throw new Invalid(`El texto a escribir debe tener como máximo ${MAX_TEXT} caracteres.`);
      return { op: "imprimir", texto: b.texto };
    case "imprimir-sensor":
      return { op: "imprimir-sensor", sensor: sensor() };
    case "si-sensor":
      if (depth >= MAX_DEPTH) throw new Invalid(`Hay bloques anidados más de ${MAX_DEPTH} niveles.`);
      if (b.comparador !== "<" && b.comparador !== ">") throw new Invalid("La comparación debe ser «<» o «>».");
      return { op: "si-sensor", sensor: sensor(), comparador: b.comparador, umbral: int(b.umbral, 0, 1023, "El umbral"), entonces: list(b.entonces), sino: list(b.sino) };
    case "repetir":
      if (depth >= MAX_DEPTH) throw new Invalid(`Hay bloques anidados más de ${MAX_DEPTH} niveles.`);
      return { op: "repetir", veces: int(b.veces, 1, 1000, "Las repeticiones"), cuerpo: list(b.cuerpo) };
    default:
      throw new Invalid(`Bloque desconocido: ${String(b.op).slice(0, 40)}.`);
  }
}

function blocks(raw: unknown, depth: number, count: { n: number }): ArduinoBlock[] {
  if (!Array.isArray(raw)) throw new Invalid("Una lista de bloques no tiene el formato esperado.");
  return raw.map((r) => block(r, depth, count));
}

export function parseProgramFile(text: string): Parsed {
  if (text.length > MAX_PROGRAM_BYTES) return { ok: false, error: "El archivo es demasiado grande para ser un programa de bloques." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "El archivo no es JSON válido." };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "El archivo no es un programa de bloques." };
  const x = raw as Record<string, unknown>;
  if (x.format !== PROGRAM_FORMAT) return { ok: false, error: "El archivo no es un programa de bloques de Robotics Academy." };
  if (x.version !== PROGRAM_VERSION) return { ok: false, error: `Versión de programa no compatible (${String(x.version)}).` };
  const p = x.program as Record<string, unknown> | undefined;
  if (!p || typeof p !== "object") return { ok: false, error: "El archivo no trae el programa." };
  try {
    const count = { n: 0 };
    const program: ArduinoProgram = { setup: blocks(p.setup, 0, count), loop: blocks(p.loop, 0, count) };
    const problems = validateProgram(program);
    if (problems.length) return { ok: false, error: problems[0]! };
    const name = typeof x.name === "string" ? x.name.slice(0, 60) : "";
    return { ok: true, program, name };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}
