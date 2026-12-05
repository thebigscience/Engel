/**
 * Ejecutor de Python del editor (Pyodide 314 en un Web Worker de módulo).
 *
 * Aislamiento, en capas:
 * 1. Es un Web Worker: no ve la página, el DOM, las cookies ni los archivos del equipo.
 * 2. La cabecera Content-Security-Policy de este archivo (next.config.ts) solo permite cargar
 *    código y datos del mismo sitio: ningún import ni conexión a otros dominios.
 * 3. Tras arrancar Pyodide se eliminan fetch, XMLHttpRequest, WebSocket, WebTransport,
 *    EventSource, Worker, importScripts, indexedDB y caches del ámbito del worker. El módulo `js`
 *    se bloquea en sys.modules; un programa decidido puede recuperarlo, pero entonces solo
 *    encuentra esas APIs eliminadas, y eval/Function siguen prohibidos por la CSP.
 * 4. La página termina el worker si un programa tarda más del límite (bucles infinitos).
 * La salida se limita a 20 000 caracteres. Protocolo de mensajes: lib/python/protocol.ts.
 *
 * Archivo JavaScript plano (no TypeScript) para servirlo tal cual desde /workers sin pasar por el
 * empaquetador; lo cubre la prueba e2e del editor.
 */
import { loadPyodide } from "/vendor/pyodide/pyodide.mjs";

const MAX_OUTPUT = 20000;
let pyodide = null;
let budget = MAX_OUTPUT;
let current = null;

function emit(stream, text) {
  if (!current || budget <= 0) return;
  const chunk = text.length > budget ? text.slice(0, budget) + "\n[salida recortada a 20 000 caracteres]" : text;
  budget -= chunk.length;
  self.postMessage({ type: stream, id: current, text: chunk + "\n" });
}

function lockDown() {
  for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "Worker", "SharedWorker", "importScripts", "indexedDB", "caches", "BroadcastChannel", "WebTransport", "WebSocketStream", "fetchLater"]) {
    try {
      Object.defineProperty(self, name, { value: undefined, configurable: false, writable: false });
    } catch {
      try {
        self[name] = undefined;
      } catch {
        /* algunas propiedades no se pueden redefinir; las demás capas siguen activas */
      }
    }
  }
}

async function init() {
  pyodide = await loadPyodide({
    indexURL: "/vendor/pyodide/",
    stdout: (msg) => emit("stdout", msg),
    stderr: (msg) => emit("stderr", msg),
  });
  // Puente con JavaScript y gestor de paquetes fuera del alcance del programa del estudiante.
  pyodide.runPython(
    ["import sys", "for _m in ('js', 'pyodide_js', 'micropip', 'pyodide.http'):", "    sys.modules[_m] = None", "del _m"].join("\n"),
  );
  lockDown();
  self.postMessage({ type: "ready", version: pyodide.version });
}

const ready = init().catch((error) => {
  self.postMessage({ type: "init-error", message: String(error && error.message ? error.message : error) });
  throw error;
});

self.onmessage = async (event) => {
  const msg = event.data;
  if (!msg || msg.type !== "run" || typeof msg.id !== "string" || typeof msg.code !== "string") return;
  try {
    await ready;
  } catch {
    return;
  }
  current = msg.id;
  budget = MAX_OUTPUT;
  const started = performance.now();
  const ns = pyodide.globals.get("dict")();
  let ok = true;
  let error = null;
  let check = null;
  try {
    await pyodide.runPythonAsync(msg.code, { globals: ns, filename: "programa.py" });
  } catch (e) {
    ok = false;
    error = String(e && e.message ? e.message : e);
  }
  if (ok && typeof msg.check === "string" && msg.check) {
    try {
      await pyodide.runPythonAsync(msg.check, { globals: ns, filename: "comprobacion.py" });
      check = { passed: true, message: "" };
    } catch (e) {
      const text = String(e && e.message ? e.message : e);
      const last = text.trim().split("\n").pop() || text;
      check = { passed: false, message: last.replace(/^AssertionError:?\s*/, "") };
    }
  }
  ns.destroy();
  self.postMessage({ type: "done", id: msg.id, ok, error, check, ms: performance.now() - started });
  current = null;
};
