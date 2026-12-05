import "server-only";
/**
 * Envoltura común de las rutas /api/coach: comprueba sesión de coach activa, mismo origen en
 * escrituras, JSON válido y que el servidor tenga la clave administrativa. El cliente
 * administrativo se crea solo después de todas esas comprobaciones.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { requireCoach, sameOrigin, type Access } from "@/lib/auth/guard";
import { adminConfigured, getAdminClient } from "@/lib/supabase/admin";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CoachContext {
  access: Access;
  admin: SupabaseClient;
  body: Record<string, unknown>;
}

const NO_STORE = { "Cache-Control": "no-store" };

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export async function withCoach(request: Request, handler: (ctx: CoachContext) => Promise<NextResponse>): Promise<NextResponse> {
  const write = request.method !== "GET";
  if (write && !sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  const guard = await requireCoach();
  if (!guard.ok) return guard.response;
  if (!adminConfigured()) return json({ error: "El servidor no tiene configurada la clave administrativa (SUPABASE_SECRET_KEY)." }, 503);
  let body: Record<string, unknown> = {};
  if (write) {
    if (!(request.headers.get("content-type") ?? "").includes("application/json")) return json({ error: "Se espera JSON." }, 415);
    try {
      const parsed = (await request.json()) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
      else return json({ error: "JSON inválido." }, 400);
    } catch {
      return json({ error: "JSON inválido." }, 400);
    }
  }
  try {
    return await handler({ access: guard.access, admin: getAdminClient(), body });
  } catch {
    return json({ error: "Error interno. No se guardó nada nuevo." }, 500);
  }
}

/** Para rutas con [id]: valida el formato y que el alumno sea de este coach. */
export async function studentParam(params: Promise<{ id: string }>): Promise<string | null> {
  const { id } = await params;
  return UUID_RE.test(id) ? id : null;
}
