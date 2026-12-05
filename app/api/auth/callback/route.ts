/**
 * GET /api/auth/callback → destino de los enlaces de correo de Supabase (verificación del coach y
 * restablecimiento de contraseña). Canjea el código por una sesión en cookies y redirige solo a
 * rutas internas.
 */
import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNext } from "@/lib/auth/http";
import { getServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("siguiente"), "/coach");
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.redirect(new URL("/ingresar", url));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  return NextResponse.redirect(new URL(ok ? next : "/ingresar/coach?estado=enlace-invalido", url));
}
