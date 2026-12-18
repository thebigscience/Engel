/**
 * POST /api/auth/coach {correo, contrasena} → inicio de sesión del coach (32.2). Solo cuentas
 * con rol coach o admin; un alumno no entra por aquí. Mensaje genérico ante cualquier fallo.
 */
import { isTechnicalEmail } from "@/lib/auth/accounts";
import { clientAddress, json, readJson } from "@/lib/auth/http";
import { loginByAddress, loginByUser } from "@/lib/auth/rate-limit";
import { landingAfterLogin, type Viewer } from "@/lib/access/policy";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GENERIC = "Correo o contraseña incorrectos, o el correo aún no está verificado.";
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return json({ error: "Solicitud no válida." }, 400);
  const email = (typeof body.correo === "string" ? body.correo : "").trim().toLowerCase();
  const password = typeof body.contrasena === "string" ? body.contrasena : "";
  if (!loginByAddress.hit(clientAddress(request)) || !loginByUser.hit(`c:${email}`)) {
    return json({ error: "Demasiados intentos. Espera unos minutos." }, 429);
  }
  if (!EMAIL_RE.test(email) || isTechnicalEmail(email) || password.length < 1 || password.length > 72) return json({ error: GENERIC }, 401);

  const supabase = await getServerClient();
  if (!supabase) return json({ error: "Las cuentas no están configuradas en este servidor." }, 503);
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return json({ error: GENERIC }, 401);
  const { data } = await supabase.rpc("my_access");
  const a = data as Partial<Viewer> | null;
  if (!a || (a.role !== "coach" && a.role !== "admin") || a.status !== "active") {
    await supabase.auth.signOut();
    return json({ error: "Esta cuenta no tiene permiso de coach. Si eres alumno, entra con tu usuario." }, 403);
  }
  loginByUser.reset(`c:${email}`);
  const viewer: Viewer = { role: a.role, status: "active", routes: a.routes ?? [], grants: a.grants ?? [] };
  return json({ ok: true, next: landingAfterLogin(viewer, typeof body.siguiente === "string" ? body.siguiente : null) });
}
