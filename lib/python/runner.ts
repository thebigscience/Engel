/**
 * Cliente del ejecutor de Python en el navegador. Crea el worker bajo demanda, espera a que
 * Pyodide arranque, ejecuta programas uno a la vez y termina el worker si un programa excede el
 * límite de tiempo (después hay que volver a arrancarlo).
 */
import { parseWorkerMessage, type RunRequest } from "./protocol";

export const PYTHON_WORKER_URL = "/workers/python-worker.mjs";
export const RUN_TIMEOUT_MS = 5000;
/** Pyodide pesa unos 13 MB entre wasm y biblioteca estándar. */
export const PYODIDE_MEGABYTES = 13;

export interface RunOutput {
  ok: boolean;
  timedOut: boolean;
  output: { stream: "stdout" | "stderr"; text: string }[];
  error: string | null;
  check: { passed: boolean; message: string } | null;
  ms: number;
}

export class PythonRunner {
  private worker: Worker | null = null;
  private starting: Promise<string> | null = null;
  private counter = 0;
  private busy = false;

  /** Arranca Pyodide (si hace falta) y devuelve su versión. */
  start(): Promise<string> {
    if (this.starting) return this.starting;
    const worker = new Worker(PYTHON_WORKER_URL, { type: "module", name: "python-sandbox" });
    this.worker = worker;
    this.starting = new Promise<string>((resolve, reject) => {
      const onMessage = (e: MessageEvent) => {
        const m = parseWorkerMessage(e.data);
        if (m?.type === "ready") {
          worker.removeEventListener("message", onMessage);
          resolve(m.version);
        } else if (m?.type === "init-error") {
          worker.removeEventListener("message", onMessage);
          reject(new Error(m.message));
        }
      };
      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", (e) => reject(new Error(e.message || "No se pudo iniciar el ejecutor de Python.")), { once: true });
    });
    this.starting.catch(() => this.dispose());
    return this.starting;
  }

  async run(code: string, check?: string, timeoutMs = RUN_TIMEOUT_MS): Promise<RunOutput> {
    if (this.busy) throw new Error("Ya hay un programa en ejecución.");
    await this.start();
    const worker = this.worker!;
    const id = `run-${++this.counter}`;
    const output: RunOutput["output"] = [];
    this.busy = true;
    const started = performance.now();
    try {
      return await new Promise<RunOutput>((resolve) => {
        const timer = setTimeout(() => {
          worker.removeEventListener("message", onMessage);
          this.dispose();
          resolve({ ok: false, timedOut: true, output, error: null, check: null, ms: performance.now() - started });
        }, timeoutMs);
        const onMessage = (e: MessageEvent) => {
          const m = parseWorkerMessage(e.data);
          if (!m || !("id" in m) || m.id !== id) return;
          if (m.type === "stdout" || m.type === "stderr") output.push({ stream: m.type, text: m.text });
          else if (m.type === "done") {
            clearTimeout(timer);
            worker.removeEventListener("message", onMessage);
            resolve({ ok: m.ok, timedOut: false, output, error: m.error, check: m.check, ms: m.ms });
          }
        };
        worker.addEventListener("message", onMessage);
        const req: RunRequest = { type: "run", id, code, ...(check ? { check } : {}) };
        worker.postMessage(req);
      });
    } finally {
      this.busy = false;
    }
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.starting = null;
  }
}
