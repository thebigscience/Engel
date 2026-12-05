// @vitest-environment node
/**
 * Los ejercicios de Python se comprueban con el mismo Pyodide que usa el navegador: el código
 * inicial no debe aprobar y la solución de referencia sí. Así la comprobación no es texto fijo.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { loadPyodide, type PyodideAPI } from "pyodide";
import { PYTHON_EXERCISES, PYTHON_REFERENCE_SOLUTIONS } from "@/content/python-exercises";
import { parseWorkerMessage } from "@/lib/python/protocol";

let py: PyodideAPI;
beforeAll(async () => {
  py = await loadPyodide();
}, 120_000);

async function attempt(code: string, check: string): Promise<{ ran: boolean; passed: boolean; message: string }> {
  const ns = py.globals.get("dict")();
  try {
    py.setStdout({ batched: () => {} });
    await py.runPythonAsync(code, { globals: ns });
  } catch (e) {
    ns.destroy();
    return { ran: false, passed: false, message: String(e) };
  }
  try {
    await py.runPythonAsync(check, { globals: ns });
    return { ran: true, passed: true, message: "" };
  } catch (e) {
    const last = String(e).trim().split("\n").pop() ?? "";
    return { ran: true, passed: false, message: last.replace(/^AssertionError:?\s*/, "") };
  } finally {
    ns.destroy();
  }
}

describe("ejercicios de Python", () => {
  const graded = PYTHON_EXERCISES.filter((e) => e.check);

  it("todos los ejercicios con comprobación tienen solución de referencia", () => {
    for (const e of graded) expect(PYTHON_REFERENCE_SOLUTIONS[e.id], e.id).toBeTruthy();
  });

  it.each(graded.map((e) => [e.id, e] as const))("%s: el código inicial corre pero no aprueba; la referencia aprueba", async (_id, e) => {
    const start = await attempt(e.starter, e.check);
    expect(start.ran).toBe(true);
    expect(start.passed).toBe(false);
    expect(start.message.length).toBeGreaterThan(5);
    const ref = await attempt(PYTHON_REFERENCE_SOLUTIONS[e.id]!, e.check);
    expect(ref).toEqual({ ran: true, passed: true, message: "" });
  });

  it("la consola libre corre sin errores", async () => {
    const free = PYTHON_EXERCISES.find((e) => e.id === "libre")!;
    expect((await attempt(free.starter, "pass")).ran).toBe(true);
  });

  it("mediana: modificar la lista original se detecta con su mensaje", async () => {
    const e = PYTHON_EXERCISES.find((x) => x.id === "mediana")!;
    const r = await attempt("def mediana(l):\n    l.sort()\n    n = len(l)\n    return l[n // 2] if n % 2 else (l[n // 2 - 1] + l[n // 2]) / 2\n", e.check);
    expect(r.message).toBe("No modifiques la lista original: ordena una copia (sorted).");
  });
});

describe("protocolo del worker de Python", () => {
  it("acepta solo mensajes bien formados", () => {
    expect(parseWorkerMessage({ type: "ready", version: "314.0.8" })).toEqual({ type: "ready", version: "314.0.8" });
    expect(parseWorkerMessage({ type: "stdout", id: "a", text: "hola\n" })).toMatchObject({ type: "stdout" });
    expect(parseWorkerMessage({ type: "done", id: "a", ok: true, error: null, check: { passed: false, message: "x" }, ms: 3 })).toMatchObject({ check: { passed: false } });
    expect(parseWorkerMessage({ type: "done", id: "a", ok: "sí", ms: 3 })).toBeNull();
    expect(parseWorkerMessage({ type: "html", html: "<img onerror=alert(1)>" })).toBeNull();
    expect(parseWorkerMessage(null)).toBeNull();
  });
});
