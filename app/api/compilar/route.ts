/**
 * POST /api/compilar → compila un sketch con arduino-cli (si el servidor lo habilitó).
 * GET  /api/compilar → dice si la compilación real está disponible y con qué versión.
 * Toda la lógica y las medidas de seguridad están en lib/codegen/compile-server.ts.
 */
import { NextResponse } from "next/server";
import { CompileError, compileSketch, compilerAvailability } from "@/lib/codegen/compile-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(compilerAvailability(), { headers: { "Cache-Control": "no-store" } });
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
    const result = await compileSketch(code, fqbn);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof CompileError) return NextResponse.json({ error: e.message, problems: e.problems }, { status: e.status });
    return NextResponse.json({ error: "Error interno al compilar." }, { status: 500 });
  }
}
