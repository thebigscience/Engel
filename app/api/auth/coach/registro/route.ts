/**
 * POST /api/auth/coach/registro {correo, contrasena} → alta de coach (32.2).
 * Solo prosperan los correos de la lista autorizada (coach_allowlist): la base de datos rechaza
 * cualquier otro alta y concede el rol coach únicamente al verificar el correo. La respuesta es la
 * misma tanto si el correo está autorizado como si no (no revela la lista).
 */
import { isTechnicalEmail, MIN_PASSWORD } from "@/lib/auth/accounts";
import { clientAddress, json, readJson } from "@/lib/auth/http";
import { loginByAddress } from "@/lib/auth/rate-limit";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const SAME = "Si el correo está autorizado, te enviamos un enlace para verificarlo. Revisa tu bandeja.";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return json({ error: "Solicitud no válida." }, 400);
  if (!loginByAddress.hit(clientAddress(request))) return json({ error: "Demasiados intentos. Espera unos minutos." }, 429);
  const email = (typeof body.correo === "string" ? body.correo : "").trim().toLowerCase();
  const password = typeof body.contrasena === "string" ? body.contrasena : "";
  if (!EMAIL_RE.test(email) || isTechnicalEmail(email)) return json({ error: "Escribe un correo válido." }, 400);
  if (password.length < Math.max(MIN_PASSWORD, 10) || password.length > 72) return json({ error: "La contraseña debe tener entre 10 y 72 caracteres." }, 400);
  const supabase = await getServerClient();
  if (!supabase) return json({ error: "Las cuentas no están configuradas en este servidor." }, 503);
  const origin = new URL(request.url).origin;
  // El error de un correo no autorizado no se distingue en la respuesta.
  await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/api/auth/callback?siguiente=/coach` } });
  await supabase.auth.signOut();
  return json({ ok: true, message: SAME });
}
