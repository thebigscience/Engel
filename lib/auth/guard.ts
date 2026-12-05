import "server-only";
/**
 * Comprobación en el servidor de quién llama a la API (32.2, 32.11). La interfaz nunca decide
 * permisos: cada ruta de /api/coach llama a requireCoach() y, además, la base de datos aplica
 * RLS. Las operaciones con la clave secreta solo ocurren después de esta comprobación.
 */
import { NextResponse } from "next/server";
import type { RouteId } from "@/content/routes";
import { getServerClient } from "@/lib/supabase/server";

export interface Access {
  userId: string;
  role: "student" | "coach" | "admin";
  status: "active" | "suspended" | "archived";
  routes: RouteId[];
  username: string | null;
  displayName: string;
}

export async function currentAccess(): Promise<Access | null> {
  const supabase = await getServerClient();
  if (!supabase) return null;
  const { data: claims } = await supabase.auth.getClaims();
  const sub = claims?.claims?.sub;
  if (!sub) return null;
  const { data } = await supabase.rpc("my_access");
  if (!data) return null;
  const a = data as { role: Access["role"]; status: Access["status"]; routes: RouteId[]; username: string | null; display_name: string };
  return { userId: sub, role: a.role, status: a.status, routes: a.routes ?? [], username: a.username, displayName: a.display_name };
}

export type Guarded = { ok: true; access: Access } | { ok: false; response: NextResponse };

export async function requireCoach(): Promise<Guarded> {
  const access = await currentAccess();
  if (!access) return { ok: false, response: NextResponse.json({ error: "Inicia sesión como coach." }, { status: 401 }) };
  if (access.status !== "active" || (access.role !== "coach" && access.role !== "admin")) {
    return { ok: false, response: NextResponse.json({ error: "Sin permiso." }, { status: 403 }) };
  }
  return { ok: true, access };
}

/** Solo acepta JSON del mismo origen (defensa CSRF además de SameSite=Lax de las cookies). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}
