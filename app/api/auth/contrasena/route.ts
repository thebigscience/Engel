/**
 * POST /api/auth/contrasena {contrasena} → el coach fija una contraseña nueva después de abrir el
 * enlace de restablecimiento. Los alumnos no cambian su contraseña aquí: la restablece su coach.
 */
import { currentAccess } from "@/lib/auth/guard";
import { json, readJson } from "@/lib/auth/http";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return json({ error: "Solicitud no válida." }, 400);
  const access = await currentAccess();
  if (!access) return json({ error: "El enlace caducó. Pide uno nuevo." }, 401);
  if (access.role === "student") return json({ error: "Tu coach restablece tu contraseña." }, 403);
  const password = typeof body.contrasena === "string" ? body.contrasena : "";
  if (password.length < 10 || password.length > 72) return json({ error: "La contraseña debe tener entre 10 y 72 caracteres." }, 400);
  const supabase = (await getServerClient())!;
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return json({ error: "No se pudo cambiar la contraseña. Pide un enlace nuevo." }, 400);
  return json({ ok: true, next: "/coach" });
}
