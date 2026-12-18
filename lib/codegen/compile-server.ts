/**
 * Compilación real con arduino-cli, solo en el servidor y solo si se habilita explícitamente.
 *
 * Requisitos para que esté disponible:
 * - ARDUINO_CLI_ENABLE=1 (apagada por defecto, también en producción);
 * - un modo de aislamiento (lib/codegen/compile-sandbox.ts): `ARDUINO_SANDBOX=docker` con la
 *   imagen fijada por digest, que es el único modo para alumnos, o `local-trusted` para que quien
 *   administra pruebe en su máquina (rechazado con NODE_ENV=production).
 *
 * Medidas comunes: el sketch pasa antes por checkSketch (lista blanca del preprocesador); se
 * compila en una carpeta temporal propia que se borra al terminar; un solo trabajo a la vez;
 * límite de tiempo; sin shell; entorno mínimo; solo la placa arduino:avr:uno; salida acotada y
 * limpia de rutas. Solo se compila: nunca se sube nada a una placa ni se ejecuta el binario.
 */
import { spawn, spawnSync } from "node:child_process";
import { chmod, mkdtemp, readFile, rm, stat, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSketch, sanitizeCompilerOutput } from "./sketch-guard";
import { createOutputCollector, dockerClientEnv, dockerRunArgs, jobName, sandboxDecision } from "./compile-sandbox";

export const ALLOWED_FQBN = ["arduino:avr:uno"] as const;
/** Menor que el tiempo que espera el sitio (REMOTE_TIMEOUT_MS): el contenedor se detiene antes. */
export const COMPILE_TIMEOUT_MS = 50_000;
/** Un .hex del Uno (32 KB de flash) ocupa menos de 100 KB; más que esto no es un .hex válido. */
export const MAX_HEX_BYTES = 256_000;

import { CompileError, isIntelHex, type Availability, type CompileResponse } from "./compile-types";

export { CompileError, isIntelHex, type Availability, type CompileResponse };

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
  const decision = sandboxDecision(process.env);
  if (!decision.allowed) return { available: false, reason: decision.reason };
  if (cached && Date.now() - cached.at < 60_000) return cached.value;
  let value: Availability;
  if (decision.mode === "docker") {
    const image = process.env.ARDUINO_SANDBOX_IMAGE!;
    const r = spawnSync("docker", ["image", "inspect", "--format", "{{.Id}}", image], { encoding: "utf8", timeout: 15_000, shell: false, env: dockerClientEnv(process.env) });
    value = r.status === 0 ? { available: true, version: `contenedor aislado ${image.split("@")[0]}` } : { available: false, reason: "Docker o la imagen del compilador aislado no están disponibles en este servidor." };
  } else {
    const r = spawnSync(/*turbopackIgnore: true*/ cliPath(), ["version"], { encoding: "utf8", timeout: 15_000, shell: false, env: minimalEnv() });
    value = r.status === 0 && r.stdout ? { available: true, version: r.stdout.trim().split(/\r?\n/)[0]! } : { available: false, reason: "arduino-cli no está instalado o no se encontró en este servidor." };
  }
  cached = { at: Date.now(), value };
  return value;
}

let busy = false;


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
    const outDir = join(root, "out");
    await mkdir(dir);
    await mkdir(outDir);
    await writeFile(join(dir, "sketch.ino"), code, "utf8");
    const docker = sandboxDecision(process.env).mode === "docker";
    // El contenedor corre como nobody: necesita escribir en /out. La carpeta raíz (mkdtemp) es 0700,
    // así que nadie más en el anfitrión llega a ella.
    if (docker) await chmod(outDir, 0o777);
    const name = jobName();
    const [cmd, args, env] = docker
      ? ["docker", dockerRunArgs({ image: process.env.ARDUINO_SANDBOX_IMAGE!, hostSketchDir: dir, hostOutputDir: outDir, fqbn, name }), dockerClientEnv(process.env)]
      : [cliPath(), ["compile", "--fqbn", fqbn, "--no-color", "--output-dir", outDir, dir], minimalEnv()];
    const { status, text } = await new Promise<{ status: number | null; text: string }>((resolve) => {
      const child = spawn(cmd, args, { shell: false, env, windowsHide: true });
      const out = createOutputCollector();
      child.stdout.on("data", out.add);
      child.stderr.on("data", out.add);
      const timer = setTimeout(() => {
        child.kill();
        // Matar el cliente no detiene el contenedor: se mata por nombre.
        if (docker) spawn("docker", ["kill", name], { shell: false, env: dockerClientEnv(process.env), windowsHide: true }).on("error", () => {});
        out.add(`\n[compilación detenida: superó el tiempo límite]`);
      }, COMPILE_TIMEOUT_MS);
      child.on("close", (status) => {
        clearTimeout(timer);
        resolve({ status, text: out.text() });
      });
      child.on("error", (e) => {
        clearTimeout(timer);
        resolve({ status: -1, text: e.message });
      });
    });
    const output = sanitizeCompilerOutput(text, root);
    const summary = /Sketch uses[^\n]*/.exec(output)?.[0] ?? null;
    const hex = status === 0 ? await readHex(join(outDir, "sketch.ino.hex")) : null;
    return { ok: status === 0, output, summary, ms: Date.now() - started, hex };
  } finally {
    busy = false;
    await rm(root, { recursive: true, force: true });
  }
}

async function readHex(file: string): Promise<string | null> {
  try {
    if ((await stat(file)).size > MAX_HEX_BYTES) return null;
    const text = await readFile(file, "utf8");
    return isIntelHex(text) ? text : null;
  } catch {
    return null;
  }
}
