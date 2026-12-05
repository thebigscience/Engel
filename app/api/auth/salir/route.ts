/** POST /api/auth/salir → cierra la sesión (borra las cookies de Supabase). */
import { sameOrigin } from "@/lib/auth/guard";
import { json } from "@/lib/auth/http";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  const supabase = await getServerClient();
  if (supabase) await supabase.auth.signOut();
  return json({ ok: true, next: "/ingresar" });
}
