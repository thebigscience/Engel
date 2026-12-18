/**
 * POST /api/auth/estudiante {usuario, contrasena, siguiente?} → inicia la sesión de un alumno (32.4)
 * y responde a dónde ir: la página pedida si su cuenta puede verla; si no, la ruta en la que está
 * inscrito (lib/access/policy.ts, landingAfterLogin).
 * - El alumno nunca escribe un correo: el servidor arma el identificador técnico.
 * - Mismo mensaje para usuario inexistente, contraseña incorrecta o cuenta suspendida (no se
 *   puede averiguar qué usuarios existen).
 * - Límite de intentos por usuario y por dirección.
 * - Si la cuenta no es de alumno (p. ej. un coach), se cierra la sesión: el coach entra por su
 *   propia pantalla.
 */
import { technicalEmail, normalizeUsername, USERNAME_RE } from "@/lib/auth/accounts";
import { clientAddress, json, readJson } from "@/lib/auth/http";
import { loginByAddress, loginByUser } from "@/lib/auth/rate-limit";
import { landingAfterLogin, type Viewer } from "@/lib/access/policy";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GENERIC = "Usuario o contraseña incorrectos. Si no puedes entrar, pide ayuda a tu coach.";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return json({ error: "Solicitud no válida." }, 400);
  const username = normalizeUsername(typeof body.usuario === "string" ? body.usuario : "");
  const password = typeof body.contrasena === "string" ? body.contrasena : "";
  if (!loginByAddress.hit(clientAddress(request)) || !loginByUser.hit(`u:${username}`)) {
    return json({ error: "Demasiados intentos. Espera unos minutos o pide ayuda a tu coach." }, 429);
  }
  if (!USERNAME_RE.test(username) || password.length < 1 || password.length > 72) return json({ error: GENERIC }, 401);

  const supabase = await getServerClient();
  if (!supabase) return json({ error: "Las cuentas no están configuradas en este servidor." }, 503);
  const { data, error } = await supabase.auth.signInWithPassword({ email: technicalEmail(username), password });
  if (error || !data.user) return json({ error: GENERIC }, 401);

  const { data: access } = await supabase.rpc("my_access");
  const a = access as Partial<Viewer> | null;
  if (!a || a.role !== "student" || a.status !== "active") {
    await supabase.auth.signOut();
    return json({ error: GENERIC }, 401);
  }
  loginByUser.reset(`u:${username}`);
  const viewer: Viewer = { role: "student", status: "active", routes: a.routes ?? [], grants: a.grants ?? [] };
  return json({ ok: true, next: landingAfterLogin(viewer, typeof body.siguiente === "string" ? body.siguiente : null) });
}
