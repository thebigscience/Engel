/**
 * Cliente del servicio de compilación externo (infra/compile-service).
 *
 * Vercel no puede ejecutar Docker, así que el sitio no compila en su propio servidor: envía el
 * sketch a un servicio aparte, en una máquina con Docker, que lo compila en el contenedor aislado
 * (lib/codegen/compile-sandbox.ts) y devuelve los mensajes y el .hex.
 *
 * Variables (solo del servidor, nunca NEXT_PUBLIC_):
 * - COMPILE_SERVICE_URL: https://… (http solo para localhost, en desarrollo);
 * - COMPILE_SERVICE_TOKEN: secreto compartido de al menos 32 caracteres.
 *
 * El sketch pasa antes por checkSketch aquí mismo: lo que no se compilaría no sale del sitio.
 */
import { MAX_OUTPUT_BYTES } from "./compile-sandbox";
import { CompileError, isIntelHex, type Availability, type CompileResponse } from "./compile-types";
import { checkSketch } from "./sketch-guard";

export const REMOTE_FQBN = ["arduino:avr:uno"] as const;
export const REMOTE_TIMEOUT_MS = 55_000;
export const HEALTH_TIMEOUT_MS = 5_000;
const MAX_HEX_CHARS = 256_000;

export interface RemoteConfig {
  url: string;
  token: string;
}

/** null si no hay servicio configurado; error si está a medias o es inseguro. */
export function remoteConfig(env: NodeJS.ProcessEnv): RemoteConfig | { error: string } | null {
  const raw = env.COMPILE_SERVICE_URL?.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { error: "COMPILE_SERVICE_URL no es una URL válida." };
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) return { error: "El servicio de compilación debe usar https." };
  if (url.username || url.password || url.search || url.hash) return { error: "COMPILE_SERVICE_URL no debe llevar usuario, consulta ni fragmento." };
  const token = env.COMPILE_SERVICE_TOKEN ?? "";
  if (token.length < 32) return { error: "Falta COMPILE_SERVICE_TOKEN (al menos 32 caracteres)." };
  return { url: url.href.replace(/\/+$/, ""), token };
}

type Fetch = typeof fetch;

async function call(cfg: RemoteConfig, path: string, init: RequestInit, timeoutMs: number, fetchImpl: Fetch): Promise<Response> {
  return fetchImpl(`${cfg.url}${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), authorization: `Bearer ${cfg.token}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

let cached: { at: number; value: Availability } | null = null;

export function resetRemoteCache() {
  cached = null;
}

export async function remoteAvailability(cfg: RemoteConfig, fetchImpl: Fetch = fetch): Promise<Availability> {
  if (cached && Date.now() - cached.at < 60_000) return cached.value;
  let value: Availability;
  try {
    const r = await call(cfg, "/health", { method: "GET" }, HEALTH_TIMEOUT_MS, fetchImpl);
    const body = (await r.json().catch(() => null)) as { available?: unknown; version?: unknown; reason?: unknown } | null;
    if (r.ok && body?.available === true && typeof body.version === "string") value = { available: true, version: `servicio externo · ${body.version.slice(0, 120)}` };
    else if (r.status === 401) value = { available: false, reason: "El servicio de compilación rechazó la clave (COMPILE_SERVICE_TOKEN)." };
    else value = { available: false, reason: typeof body?.reason === "string" ? body.reason.slice(0, 300) : "El servicio de compilación no está disponible." };
  } catch {
    value = { available: false, reason: "No se pudo contactar al servicio de compilación." };
  }
  cached = { at: Date.now(), value };
  return value;
}

function isCompileResponse(x: unknown): x is CompileResponse {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.ok === "boolean" &&
    typeof r.output === "string" &&
    r.output.length <= MAX_OUTPUT_BYTES + 100 &&
    (r.summary === null || typeof r.summary === "string") &&
    typeof r.ms === "number" &&
    (r.hex === null || (typeof r.hex === "string" && r.hex.length <= MAX_HEX_CHARS))
  );
}

export async function remoteCompile(cfg: RemoteConfig, code: string, fqbn: string, fetchImpl: Fetch = fetch): Promise<CompileResponse> {
  if (!(REMOTE_FQBN as readonly string[]).includes(fqbn)) throw new CompileError(`Placa no permitida: ${fqbn}.`, 400);
  const guard = checkSketch(code);
  if (!guard.ok) throw new CompileError("El programa usa construcciones que no se compilan aquí.", 400, guard.problems);
  let r: Response;
  try {
    r = await call(cfg, "/compile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, fqbn }) }, REMOTE_TIMEOUT_MS, fetchImpl);
  } catch {
    throw new CompileError("No se pudo contactar al servicio de compilación.", 502);
  }
  const body = (await r.json().catch(() => null)) as unknown;
  if (!r.ok) {
    const b = (body ?? {}) as { error?: unknown; problems?: unknown };
    const problems = Array.isArray(b.problems) ? b.problems.filter((p): p is string => typeof p === "string").slice(0, 20) : [];
    const status = [400, 413, 429, 503].includes(r.status) ? r.status : 502;
    throw new CompileError(typeof b.error === "string" ? b.error.slice(0, 300) : "El servicio de compilación falló.", status, problems);
  }
  if (!isCompileResponse(body)) throw new CompileError("Respuesta inválida del servicio de compilación.", 502);
  // Un .hex que no parece Intel HEX no se entrega para descargar.
  return { ...body, hex: body.ok && body.hex && isIntelHex(body.hex) ? body.hex : null };
}
