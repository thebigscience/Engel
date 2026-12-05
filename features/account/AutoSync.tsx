"use client";
/**
 * Con sesión iniciada sincroniza al entrar y 3 s después de cada cambio local.
 * Sin Supabase configurado no hace nada: el progreso sigue solo en el navegador.
 * El módulo de sincronización se carga solo cuando hay sesión.
 */
import { useEffect } from "react";
import { getSupabase, useSession } from "@/lib/supabase/client";
import { subscribeStorage } from "@/lib/storage";
import { setAccount } from "@/lib/learners";
import { setSyncState } from "./sync-store";

let inFlight = false;

export async function runSync(): Promise<void> {
  const client = getSupabase();
  if (!client || inFlight) return;
  const { data } = await client.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return;
  inFlight = true;
  setSyncState({ running: true });
  try {
    // Importación diferida: la sincronización arrastra el catálogo de lecciones y solo hace
    // falta con sesión iniciada (antes se descargaba en todas las rutas).
    const { syncAll } = await import("@/lib/sync/sync");
    setSyncState({ last: await syncAll(client, userId) });
  } finally {
    inFlight = false;
    setSyncState({ running: false });
  }
}

export function AutoSync() {
  const { ready, session } = useSession();
  const userId = session?.user.id ?? null;
  // Cada cuenta guarda en su propio espacio (SCA-14). Al iniciar o cerrar sesión cambia el
  // dueño de los datos; se recarga para que ninguna pantalla conserve los del anterior.
  useEffect(() => {
    if (!ready) return;
    if (setAccount(userId)) window.location.reload();
  }, [ready, userId]);
  useEffect(() => {
    if (!userId) return;
    void runSync();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribeStorage(() => {
      if (inFlight) return;
      clearTimeout(timer);
      timer = setTimeout(() => void runSync(), 3000);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [userId]);
  return null;
}
