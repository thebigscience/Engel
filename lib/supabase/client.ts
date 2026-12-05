"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { readSupabaseEnv } from "./env";

let client: SupabaseClient | null | undefined;

/** Cliente del navegador, o null si la cuenta en línea no está configurada. */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const env = readSupabaseEnv();
  // La sesión vive en cookies (las lee también el proxy del servidor), no en localStorage.
  client = env ? createBrowserClient(env.url, env.anonKey) : null;
  if (client) {
    client.auth.onAuthStateChange((_event, s) => {
      session = s;
      for (const l of listeners) l();
    });
    void client.auth.getSession().then(({ data }) => {
      session = data.session;
      ready = true;
      for (const l of listeners) l();
    });
  } else {
    ready = true;
  }
  return client;
}

let session: Session | null = null;
let ready = false;
const listeners = new Set<() => void>();

function subscribe(l: () => void) {
  getSupabase();
  listeners.add(l);
  return () => listeners.delete(l);
}

export interface SessionState {
  configured: boolean;
  ready: boolean;
  session: Session | null;
}

let cached: SessionState = { configured: false, ready: false, session: null };
function snapshot(): SessionState {
  const configured = getSupabase() !== null;
  if (cached.configured !== configured || cached.ready !== ready || cached.session !== session) {
    cached = { configured, ready, session };
  }
  return cached;
}
const serverSnapshot: SessionState = { configured: false, ready: false, session: null };

export function useSession(): SessionState {
  return useSyncExternalStore(subscribe, snapshot, () => serverSnapshot);
}
