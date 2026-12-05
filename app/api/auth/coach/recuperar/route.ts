/**
 * POST /api/auth/coach/recuperar {correo} → envía el enlace para restablecer la contraseña del
 * coach. Misma respuesta exista o no la cuenta. Los alumnos no usan esto: su coach la restablece.
 */
import { isTechnicalEmail } from "@/lib/auth/accounts";
import { clientAddress, json, readJson } from "@/lib/auth/http";
import { loginByAddress } from "@/lib/auth/rate-limit";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return json({ error: "Solicitud no válida." }, 400);
  if (!loginByAddress.hit(clientAddress(request))) return json({ error: "Demasiados intentos. Espera unos minutos." }, 429);
  const email = (typeof body.correo === "string" ? body.correo : "").trim().toLowerCase();
  const supabase = await getServerClient();
  if (!supabase) return json({ error: "Las cuentas no están configuradas en este servidor." }, 503);
  if (email.includes("@") && !isTechnicalEmail(email)) {
    const origin = new URL(request.url).origin;
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/api/auth/callback?siguiente=/ingresar/restablecer` });
  }
  return json({ ok: true, message: "Si existe una cuenta de coach con ese correo, te enviamos un enlace para restablecer la contraseña." });
}
