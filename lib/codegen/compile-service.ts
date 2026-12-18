/**
 * Lógica HTTP del servicio de compilación (infra/compile-service/server.mjs). Pura respecto al
 * transporte para poder probarla: recibe método, ruta, cabecera de autorización y cuerpo.
 *
 * - GET  /health  → disponibilidad del compilador aislado.
 * - POST /compile → {code, fqbn} → CompileResponse (con .hex si compiló).
 * Ambas exigen «Authorization: Bearer <COMPILE_SERVICE_TOKEN>», comparado en tiempo constante.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { CompileError, type Availability, type CompileResponse } from "./compile-types";

export const MAX_BODY_BYTES = 64_000;

export interface ServiceRequest {
  method: string;
  path: string;
  authorization: string | undefined;
  contentType: string | undefined;
  body: string;
}

export interface ServiceDeps {
  token: string;
  availability: () => Availability;
  compile: (code: string, fqbn: string) => Promise<CompileResponse>;
}

export interface ServiceResponse {
  status: number;
  body: unknown;
}

function sameToken(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function handleServiceRequest(req: ServiceRequest, deps: ServiceDeps): Promise<ServiceResponse> {
  if (deps.token.length < 32) return { status: 503, body: { error: "El servicio no tiene configurada su clave." } };
  const given = /^Bearer (.+)$/.exec(req.authorization ?? "")?.[1] ?? "";
  if (!sameToken(given, deps.token)) return { status: 401, body: { error: "No autorizado." } };

  if (req.method === "GET" && req.path === "/health") {
    const a = deps.availability();
    return { status: a.available ? 200 : 503, body: a };
  }
  if (req.method !== "POST" || req.path !== "/compile") return { status: 404, body: { error: "No encontrado." } };
  if (!(req.contentType ?? "").includes("application/json")) return { status: 415, body: { error: "Se espera JSON." } };
  if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) return { status: 413, body: { error: "El programa es demasiado grande." } };

  let parsed: unknown;
  try {
    parsed = JSON.parse(req.body);
  } catch {
    return { status: 400, body: { error: "JSON inválido." } };
  }
  const { code, fqbn } = (parsed ?? {}) as { code?: unknown; fqbn?: unknown };
  if (typeof code !== "string" || typeof fqbn !== "string") return { status: 400, body: { error: "Faltan code y fqbn." } };
  try {
    return { status: 200, body: await deps.compile(code, fqbn) };
  } catch (e) {
    if (e instanceof CompileError) return { status: e.status, body: { error: e.message, problems: e.problems } };
    return { status: 500, body: { error: "Error interno al compilar." } };
  }
}
