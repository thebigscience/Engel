import { isBrowserSafeKey } from "./keys";

/**
 * Configuración pública de Supabase. La clave anon es pública por diseño (la protección es
 * RLS); la service role NUNCA se usa en el cliente ni se lee aquí.
 */
export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

export function readSupabaseEnv(
  url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
): SupabaseEnv | null {
  if (!url || !anonKey) return null;
  try {
    const u = new URL(url);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol !== "https:" && !(local && u.protocol === "http:")) return null;
  } catch {
    return null;
  }
  if (anonKey.length < 20) return null;
  // Defensa en profundidad: una clave secreta o de service role en una variable pública no se
  // usa nunca (se avisa sin mostrar la clave). scripts/check-secrets.mjs la detecta antes.
  if (!isBrowserSafeKey(anonKey)) {
    console.error("NEXT_PUBLIC_SUPABASE_ANON_KEY no es una clave publicable o anon: no se usará. Rota la clave y usa la publicable.");
    return null;
  }
  return { url, anonKey };
}
