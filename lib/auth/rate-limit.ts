/**
 * Límite de intentos de inicio de sesión por usuario y por dirección (ventana deslizante).
 * Vive en la memoria del proceso: protege un servidor; con varias instancias cada una cuenta
 * aparte, y Supabase Auth aplica además sus propios límites por IP. Documentado en
 * docs/SECURITY_AUDIT.md.
 */
export interface Limiter {
  /** true si se permite otro intento; registra el intento. */
  hit(key: string, now?: number): boolean;
  reset(key: string): void;
}

export function createLimiter(max: number, windowMs: number): Limiter {
  const hits = new Map<string, number[]>();
  return {
    hit(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 10_000) for (const k of [...hits.keys()].slice(0, 1000)) hits.delete(k);
      return true;
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

/** 8 intentos por usuario y 30 por dirección cada 10 minutos. */
export const loginByUser = createLimiter(8, 10 * 60_000);
export const loginByAddress = createLimiter(30, 10 * 60_000);
