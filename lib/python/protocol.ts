/**
 * Protocolo entre la página y el ejecutor de Python (public/workers/python-worker.mjs).
 * Los mensajes del worker se validan antes de usarse y su texto se muestra como texto, nunca
 * como HTML.
 */
export interface RunRequest {
  type: "run";
  id: string;
  code: string;
  /** Código de comprobación que se ejecuta después, en el mismo espacio de nombres. */
  check?: string;
}

export type WorkerMessage =
  | { type: "ready"; version: string }
  | { type: "init-error"; message: string }
  | { type: "stdout" | "stderr"; id: string; text: string }
  | { type: "done"; id: string; ok: boolean; error: string | null; check: { passed: boolean; message: string } | null; ms: number };

export function parseWorkerMessage(data: unknown): WorkerMessage | null {
  if (!data || typeof data !== "object") return null;
  const m = data as Record<string, unknown>;
  switch (m.type) {
    case "ready":
      return typeof m.version === "string" ? { type: "ready", version: m.version } : null;
    case "init-error":
      return typeof m.message === "string" ? { type: "init-error", message: m.message } : null;
    case "stdout":
    case "stderr":
      return typeof m.id === "string" && typeof m.text === "string" ? { type: m.type, id: m.id, text: m.text } : null;
    case "done": {
      if (typeof m.id !== "string" || typeof m.ok !== "boolean" || typeof m.ms !== "number") return null;
      const error = typeof m.error === "string" ? m.error : null;
      const c = m.check as Record<string, unknown> | null | undefined;
      const check = c && typeof c.passed === "boolean" && typeof c.message === "string" ? { passed: c.passed, message: c.message } : null;
      return { type: "done", id: m.id, ok: m.ok, error, check, ms: m.ms };
    }
    default:
      return null;
  }
}
