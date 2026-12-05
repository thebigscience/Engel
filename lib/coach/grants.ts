import type { GrantInput } from "./service";

/** Convierte el cuerpo de la petición en permisos; null si alguno no tiene forma válida. */
export function parseGrants(v: unknown): GrantInput[] | null {
  if (!Array.isArray(v) || v.length > 500) return null;
  const out: GrantInput[] = [];
  for (const g of v) {
    if (!g || typeof g !== "object") return null;
    const { type, id } = g as Record<string, unknown>;
    if ((type !== "lesson" && type !== "unit" && type !== "specialization") || typeof id !== "string") return null;
    out.push({ type, id });
  }
  return out;
}
