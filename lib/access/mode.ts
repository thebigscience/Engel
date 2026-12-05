/**
 * Modo de acceso del servidor.
 * - "controlled": acceso controlado por el coach (producción). Es el valor por omisión cuando
 *   Supabase está configurado.
 * - "demo": demostración local sin cuentas; el avance vive en el navegador. Solo si Supabase no
 *   está configurado o si se pide de forma explícita con ROBOTICS_ACCESS=demo (pruebas e2e,
 *   presentaciones). Nunca debe usarse en un despliegue con alumnos reales.
 * Se lee en tiempo de ejecución (no se incrusta en el bundle del cliente).
 */
import { readSupabaseEnv } from "@/lib/supabase/env";

export type AccessMode = "controlled" | "demo";

export function accessMode(env: NodeJS.ProcessEnv = process.env): AccessMode {
  if (env.ROBOTICS_ACCESS === "demo") return "demo";
  return readSupabaseEnv(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ? "controlled" : "demo";
}

/** Cookie no sensible que indica a la interfaz el modo (oculta la demo y muestra «Salir»). */
export const MODE_COOKIE = "ra_mode";
