import "server-only";
/**
 * Cliente administrativo de Supabase. SOLO servidor: usa SUPABASE_SECRET_KEY (clave secreta
 * `sb_secret_…` o la service role), que nunca lleva prefijo NEXT_PUBLIC_ y nunca llega al
 * navegador. Las rutas que lo usan comprueban antes que quien llama es coach del alumno.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { classifySupabaseKey } from "./keys";

export function adminConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

export function getAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Falta SUPABASE_SECRET_KEY en el servidor.");
  const kind = classifySupabaseKey(key);
  if (kind !== "secret" && kind !== "service-role-jwt") throw new Error("SUPABASE_SECRET_KEY no es una clave secreta de servidor.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
