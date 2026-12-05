"use client";
/**
 * Python en el navegador con Pyodide dentro de un Web Worker aislado (lib/python/runner.ts).
 * El borrador de cada ejercicio se guarda solo en este navegador.
 */
import { learnerStorage } from "@/lib/storage";
import { useEffect, useId, useRef, useState } from "react";
import { PYTHON_EXERCISES } from "@/content/python-exercises";
import { programSlug } from "@/lib/codegen/program-file";
import { downloadText } from "@/lib/download";
import { PYODIDE_MEGABYTES, PythonRunner, RUN_TIMEOUT_MS, type RunOutput } from "@/lib/python/runner";
import { CodeEditor } from "./CodeEditor";
import s from "./code.module.css";

const DRAFT_KEY = (id: string) => `robotics-academy:editor:py:${id}`;

type Engine = { state: "idle" } | { state: "loading" } | { state: "ready"; version: string } | { state: "error"; message: string };

function readDraft(id: string, fallback: string): string {
  try {
    const v = learnerStorage.getItem(DRAFT_KEY(id));
    return typeof v === "string" && v.length <= 50_000 ? v : fallback;
  } catch {
    return fallback;
  }
}

export function PythonLab() {
  const uid = useId();
  const runner = useRef<PythonRunner | null>(null);
  const [exerciseId, setExerciseId] = useState(PYTHON_EXERCISES[0]!.id);
  const exercise = PYTHON_EXERCISES.find((e) => e.id === exerciseId)!;
  const [code, setCode] = useState(exercise.starter);
  const [engine, setEngine] = useState<Engine>({ state: "idle" });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<(RunOutput & { checked: boolean }) | null>(null);

  useEffect(() => () => runner.current?.dispose(), []);

  // Al cambiar de ejercicio se carga su borrador guardado (o el código inicial).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lectura de localStorage tras montar
    setCode(readDraft(exercise.id, exercise.starter));
    setResult(null);
  }, [exercise.id, exercise.starter]);

  function edit(next: string) {
    setCode(next);
    try {
      learnerStorage.setItem(DRAFT_KEY(exercise.id), next);
    } catch {
      /* sin almacenamiento: el borrador vive solo en esta pestaña */
    }
  }

  async function run(withCheck: boolean) {
    if (running) return;
    setRunning(true);
    setResult(null);
    try {
      if (!runner.current) runner.current = new PythonRunner();
      if (engine.state !== "ready") {
        setEngine({ state: "loading" });
        const version = await runner.current.start();
        setEngine({ state: "ready", version });
      }
      const out = await runner.current.run(code, withCheck && exercise.check ? exercise.check : undefined);
      if (out.timedOut) setEngine({ state: "idle" });
      setResult({ ...out, checked: withCheck && !!exercise.check });
    } catch (e) {
      runner.current?.dispose();
      runner.current = null;
      setEngine({ state: "error", message: e instanceof Error ? e.message : String(e) });
    } finally {
      setRunning(false);
    }
  }

  const statusTone = !result ? null : result.timedOut || !result.ok ? "error" : result.check ? (result.check.passed ? "ok" : "warn") : "ok";
  const statusText = !result
    ? null
    : result.timedOut
      ? `El programa tardó más de ${RUN_TIMEOUT_MS / 1000} s y se detuvo. ¿Hay un bucle que nunca termina? Python se volverá a cargar en la siguiente ejecución.`
      : !result.ok
        ? "El programa terminó con un error: revisa la última línea de la consola."
        : result.check
          ? result.check.passed
            ? "Comprobación aprobada: todas las pruebas pasaron."
            : `Comprobación no aprobada: ${result.check.message}`
          : result.checked
            ? "Comprobación sin resultado."
            : `Programa ejecutado en ${result.ms.toFixed(0)} ms.`;

  return (
    <div className={s.panel}>
      <section className={`${s.card} ${s.wide}`} aria-labelledby={`${uid}-ex`}>
        <h2 id={`${uid}-ex`} className={s.h2}>
          Ejercicio
        </h2>
        <div className={s.chips} role="group" aria-label="Ejercicios de Python">
          {PYTHON_EXERCISES.map((e) => (
            <button key={e.id} type="button" className={s.chip} aria-pressed={e.id === exerciseId} onClick={() => setExerciseId(e.id)}>
              {e.title}
            </button>
          ))}
        </div>
        <p className={s.prompt}>{exercise.prompt}</p>
      </section>

      <section className={s.card} aria-labelledby={`${uid}-code`}>
        <h2 id={`${uid}-code`} className={s.h2}>
          Tu programa
        </h2>
        <CodeEditor value={code} onChange={edit} language="python" label={`Código de Python: ${exercise.title}`} minLines={14} />
        <div className={s.actions}>
          <button type="button" className="btn btn--primary" onClick={() => run(false)} disabled={running}>
            {running ? (engine.state === "loading" ? "Cargando Python…" : "Ejecutando…") : "Ejecutar"}
          </button>
          {exercise.check ? (
            <button type="button" className="btn btn--secondary" onClick={() => run(true)} disabled={running}>
              Comprobar
            </button>
          ) : null}
          <button type="button" className="btn btn--ghost" onClick={() => edit(exercise.starter)} disabled={running}>
            Restablecer código
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => downloadText(`${programSlug(exercise.title)}.py`, code, "text/x-python")}>
            Descargar .py
          </button>
        </div>
      </section>

      <section className={s.card} aria-labelledby={`${uid}-out`}>
        <h2 id={`${uid}-out`} className={s.h2}>
          Consola
        </h2>
        <p className={s.note}>
          {engine.state === "ready"
            ? `Python ${engine.version.startsWith("3") ? engine.version : `de Pyodide ${engine.version}`} en un Web Worker: sin acceso a la página, sin red y sin tus archivos. Se detiene a los ${RUN_TIMEOUT_MS / 1000} s.`
            : engine.state === "error"
              ? `No se pudo iniciar Python: ${engine.message}`
              : `Python (Pyodide, unos ${PYODIDE_MEGABYTES} MB) se descarga desde este sitio la primera vez que ejecutas. Corre aislado en un Web Worker, sin red ni acceso a tus archivos.`}
        </p>
        {statusText ? (
          <p className={s.status} data-tone={statusTone} role="status">
            {statusText}
          </p>
        ) : null}
        <pre className={s.console} tabIndex={0} aria-label="Salida del programa" aria-live="polite">
          {result?.output.length
            ? result.output.map((o, i) => (
                <span key={i} className={o.stream === "stderr" ? s.stderr : undefined}>
                  {o.text}
                </span>
              ))
            : null}
          {result?.error ? <span className={s.stderr}>{result.error}</span> : null}
          {!result ? <span>La salida de print() aparece aquí.</span> : null}
        </pre>
      </section>
    </div>
  );
}
