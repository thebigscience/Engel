/**
 * Clasifica una clave de Supabase sin revelarla. Solo las claves publicables (`sb_publishable_…`)
 * o los JWT con rol `anon` pueden llegar al navegador. Las claves secretas (`sb_secret_…`) y los
 * JWT con rol `service_role` solo existen en el servidor.
 */
export type KeyKind = "publishable" | "anon-jwt" | "secret" | "service-role-jwt" | "unknown";

export function classifySupabaseKey(key: string): KeyKind {
  const k = key.trim();
  if (k.startsWith("sb_secret_")) return "secret";
  if (k.startsWith("sb_publishable_")) return "publishable";
  const parts = k.split(".");
  if (parts.length === 3 && k.startsWith("eyJ")) {
    try {
      const b64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
      const json = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("utf8");
      const role = (JSON.parse(json) as { role?: unknown }).role;
      if (role === "anon") return "anon-jwt";
      if (role === "service_role") return "service-role-jwt";
    } catch {
      return "unknown";
    }
  }
  return "unknown";
}

/** Puede usarse en el navegador. */
export function isBrowserSafeKey(key: string): boolean {
  const kind = classifySupabaseKey(key);
  return kind === "publishable" || kind === "anon-jwt";
}
