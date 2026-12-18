/**
 * POST /api/compilar → compila un sketch con arduino-cli.
 * GET  /api/compilar → dice si la compilación real está disponible y con qué versión.
 *
 * Si COMPILE_SERVICE_URL está configurada, compila el servicio externo con Docker
 * (lib/codegen/compile-remote.ts; es el modo para Vercel). Si no, el propio servidor, cuando lo
 * permite lib/codegen/compile-server.ts. Las medidas de seguridad están en esos archivos.
 */
import { NextResponse } from "next/server";
import { remoteAvailability, remoteCompile, remoteConfig } from "@/lib/codegen/compile-remote";
import { CompileError, compileSketch, compilerAvailability } from "@/lib/codegen/compile-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Cabe en el límite de las funciones de Vercel; el servicio corta antes (REMOTE_TIMEOUT_MS).
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const remote = remoteConfig(process.env);
  if (remote && "error" in remote) return NextResponse.json({ available: false, reason: remote.error }, { headers: NO_STORE });
  return NextResponse.json(remote ? await remoteAvailability(remote) : compilerAvailability(), { headers: NO_STORE });
}

export async function POST(req: Request) {
  // Solo peticiones de esta misma página: un sitio ajeno no puede usar el compilador.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return NextResponse.json({ error: "Se espera JSON." }, { status: 415 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  const { code, fqbn } = (body ?? {}) as { code?: unknown; fqbn?: unknown };
  if (typeof code !== "string" || typeof fqbn !== "string") return NextResponse.json({ error: "Faltan code y fqbn." }, { status: 400 });

  try {
    const remote = remoteConfig(process.env);
    if (remote && "error" in remote) throw new CompileError(remote.error, 503);
    const result = remote ? await remoteCompile(remote, code, fqbn) : await compileSketch(code, fqbn);
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (e) {
    if (e instanceof CompileError) return NextResponse.json({ error: e.message, problems: e.problems }, { status: e.status });
    return NextResponse.json({ error: "Error interno al compilar." }, { status: 500 });
  }
}
