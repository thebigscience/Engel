import "server-only";
/**
 * Cliente de Supabase en el servidor con la sesión del usuario (cookies). Usa la clave
 * publicable: los permisos los decide RLS con el token del propio usuario.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readSupabaseEnv } from "./env";

export async function getServerClient() {
  const env = readSupabaseEnv();
  if (!env) return null;
  const store = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Desde un componente de servidor no se pueden escribir cookies; el proxy las renueva.
        }
      },
    },
  });
}
