/**
 * Compilación real con arduino-cli, solo en el servidor y solo si se habilita explícitamente.
 *
 * Requisitos para que esté disponible:
 * - variable de entorno ARDUINO_CLI_ENABLE=1 (apagada por defecto, también en producción);
 * - arduino-cli instalado (en el PATH o en ARDUINO_CLI_PATH) con el núcleo arduino:avr
 *   (`arduino-cli core install arduino:avr`, lo instala la persona que administra el equipo).
 *
 * Medidas: el sketch pasa antes por checkSketch (lista blanca del preprocesador); se compila en
 * una carpeta temporal propia que se borra al terminar; un solo trabajo a la vez; límite de tiempo;
 * sin shell; entorno mínimo; solo la placa arduino:avr:uno; la salida se limpia de rutas.
 * Solo se compila: nunca se sube nada a una placa ni se ejecuta el binario.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSketch, sanitizeCompilerOutput } from "./sketch-guard";

export const ALLOWED_FQBN = ["arduino:avr:uno"] as const;
export const COMPILE_TIMEOUT_MS = 120_000;

export type Availability = { available: true; version: string } | { available: false; reason: string };

export interface CompileResponse {
  ok: boolean;
  /** Mensajes del compilador, sin rutas del servidor. */
  output: string;
  /** «Sketch uses N bytes (X%) …» si arduino-cli lo informa. */
  summary: string | null;
  ms: number;
}

function cliPath(): string {
  return process.env.ARDUINO_CLI_PATH || "arduino-cli";
}

function minimalEnv(): NodeJS.ProcessEnv {
  const keep = ["PATH", "Path", "SystemRoot", "HOME", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "TEMP", "TMP", "ARDUINO_DIRECTORIES_DATA", "ARDUINO_DIRECTORIES_USER"];
  const env: Record<string, string> = {};
  for (const k of keep) {
    const v = process.env[k];
    if (v) env[k] = v;
  }
  return env as NodeJS.ProcessEnv;
}

let cached: { at: number; value: Availability } | null = null;

export function compilerAvailability(): Availability {
  if (process.env.ARDUINO_CLI_ENABLE !== "1") {
    return { available: false, reason: "La compilación real está apagada en este servidor (ARDUINO_CLI_ENABLE no vale 1)." };
  }
  if (cached && Date.now() - cached.at < 60_000) return cached.value;
  const r = spawnSync(cliPath(), ["version"], { encoding: "utf8", timeout: 15_000, shell: false, env: minimalEnv() });
  const value: Availability =
    r.status === 0 && r.stdout ? { available: true, version: r.stdout.trim().split("\n")[0]! } : { available: false, reason: "arduino-cli no está instalado o no se encontró en este servidor." };
  cached = { at: Date.now(), value };
  return value;
}

let busy = false;

export class CompileError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly problems: string[] = [],
  ) {
    super(message);
  }
}

export async function compileSketch(code: string, fqbn: string): Promise<CompileResponse> {
  const availability = compilerAvailability();
  if (!availability.available) throw new CompileError(availability.reason, 503);
  if (!(ALLOWED_FQBN as readonly string[]).includes(fqbn)) throw new CompileError(`Placa no permitida: ${fqbn}.`, 400);
  const guard = checkSketch(code);
  if (!guard.ok) throw new CompileError("El programa usa construcciones que no se compilan aquí.", 400, guard.problems);
  if (busy) throw new CompileError("Hay otra compilación en curso; intenta en unos segundos.", 429);
  busy = true;
  const root = await mkdtemp(join(tmpdir(), "ra-sketch-"));
  const started = Date.now();
  try {
    const dir = join(root, "sketch");
    await mkdir(dir);
    await writeFile(join(dir, "sketch.ino"), code, "utf8");
    const { status, text } = await new Promise<{ status: number | null; text: string }>((resolve) => {
      const child = spawn(cliPath(), ["compile", "--fqbn", fqbn, "--no-color", dir], { shell: false, env: minimalEnv(), windowsHide: true });
      let text = "";
      const add = (b: Buffer) => {
        if (text.length < 200_000) text += b.toString("utf8");
      };
      child.stdout.on("data", add);
      child.stderr.on("data", add);
      const timer = setTimeout(() => {
        child.kill();
        text += "\n[compilación detenida: superó el tiempo límite]";
      }, COMPILE_TIMEOUT_MS);
      child.on("close", (status) => {
        clearTimeout(timer);
        resolve({ status, text });
      });
      child.on("error", (e) => {
        clearTimeout(timer);
        resolve({ status: -1, text: e.message });
      });
    });
    const output = sanitizeCompilerOutput(text, root);
    const summary = /Sketch uses[^\n]*/.exec(output)?.[0] ?? null;
    return { ok: status === 0, output, summary, ms: Date.now() - started };
  } finally {
    busy = false;
    await rm(root, { recursive: true, force: true });
  }
}
