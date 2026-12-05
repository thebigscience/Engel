"use client";
/**
 * Monitor serie del robot virtual (F4-SERIAL). Ejecuta los bloques con lib/codegen/virtual-run.ts
 * y muestra lo que el programa escribiría con Serial.println, con la marca de tiempo del monitor
 * serie del Arduino IDE, y cuándo cambian los motores y el LED.
 *
 * No es la placa: interpreta los bloques, las lecturas de los sensores son fijas y el tiempo solo
 * avanza con «Esperar». La interfaz lo dice antes de ejecutar.
 */
import { useId, useState } from "react";
import { LINE_SENSORS, type ArduinoProgram } from "@/lib/codegen/arduino";
import { BAUD, MAX_SERIAL_LINES, MAX_ZERO_TIME_LOOPS, runVirtual, stamp, type VirtualRun } from "@/lib/codegen/virtual-run";
import s from "./code.module.css";

/** Lecturas de ejemplo con la convención del seguidor: valor alto = superficie oscura (línea). */
const PRESETS: { label: string; values: number[] }[] = [
  { label: "Todo sobre fondo blanco", values: LINE_SENSORS.map(() => 80) },
  { label: "Línea bajo el sensor central", values: LINE_SENSORS.map((_, i) => (i === Math.floor(LINE_SENSORS.length / 2) ? 900 : 80)) },
  { label: "Línea bajo el sensor 2", values: LINE_SENSORS.map((_, i) => (i === 1 ? 900 : 80)) },
  { label: "Línea bajo el sensor 4", values: LINE_SENSORS.map((_, i) => (i === 3 ? 900 : 80)) },
];

const DURATIONS = [1000, 5000, 10000, 30000];
const MAX_ROWS = 12;

const STOP_TEXT: Record<VirtualRun["stop"], (r: VirtualRun, ms: number) => string> = {
  tiempo: (r, ms) => `Se ejecutaron ${ms / 1000} s del robot: loop() dio ${r.loops} ${r.loops === 1 ? "vuelta completa" : "vueltas completas"}.`,
  "sin-espera": () =>
    `loop() no tiene ninguna espera que se cumpla: en la placa se repetiría miles de veces por segundo y llenaría el monitor. Se detuvo tras ${MAX_ZERO_TIME_LOOPS} vueltas. Agrega un bloque «Esperar».`,
  lineas: (r) => `El programa escribió ${MAX_SERIAL_LINES} líneas antes de ${stamp(r.endedAt)} y el monitor se detuvo. Escribe menos seguido o espera más entre líneas.`,
  pasos: () => "El programa ejecutó demasiados bloques sin avanzar el tiempo (repeticiones anidadas muy grandes) y se detuvo.",
};

const MODE: Record<"marcha" | "libre" | "freno", string> = { marcha: "en marcha", libre: "paro libre", freno: "freno corto" };

export function SerialMonitor({ program, disabled }: { program: ArduinoProgram; disabled: boolean }) {
  const uid = useId();
  const [readings, setReadings] = useState<number[]>(PRESETS[1]!.values);
  const [duration, setDuration] = useState(5000);
  const [run, setRun] = useState<{ key: string; result: VirtualRun; duration: number } | null>(null);
  const key = JSON.stringify(program);
  const stale = run && run.key !== key;

  const execute = () => setRun({ key, result: runVirtual(program, readings, duration), duration });

  const r = run?.result;
  return (
    <section className={`${s.card} ${s.wide}`} aria-labelledby={`${uid}-serial`}>
      <h2 id={`${uid}-serial`} className={s.h2}>
        Monitor serie del robot virtual
      </h2>
      <p className={s.note}>
        Ejecuta tus bloques en un robot virtual y muestra lo que escribirían en el monitor serie a {BAUD} baudios. No es la placa: interpreta los bloques, no el C++
        compilado; las lecturas de los sensores se quedan fijas y el tiempo solo avanza con «Esperar». En la placa, cada línea además tarda en salir (unos 1.04 ms por
        carácter a {BAUD} baudios).
      </p>

      <fieldset className={s.sensorSet}>
        <legend>Lecturas de los sensores de línea (0 a 1023; alto = superficie oscura)</legend>
        <div className={s.chips} role="group" aria-label="Lecturas de ejemplo">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className={s.chip} aria-pressed={p.values.every((v, i) => v === readings[i])} onClick={() => setReadings(p.values)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className={s.sensorInputs}>
          {LINE_SENSORS.map((pin, i) => (
            <label key={pin}>
              Sensor {i + 1} ({pin})
              <input
                type="number"
                min={0}
                max={1023}
                value={readings[i]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (e.target.value === "" || !Number.isFinite(v)) return;
                  setReadings((prev) => prev.map((x, j) => (j === i ? Math.min(1023, Math.max(0, Math.round(v))) : x)));
                }}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className={s.actions}>
        <label>
          Duración{" "}
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d / 1000} s
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn--primary" onClick={execute} disabled={disabled}>
          Ejecutar en el robot virtual
        </button>
      </div>
      {disabled ? <p className={s.note}>Corrige los problemas de los bloques para ejecutar.</p> : null}
      {stale ? <p className={s.note}>Cambiaste los bloques después de ejecutar; vuelve a ejecutar.</p> : null}

      {r && run ? (
        <p className={s.status} data-tone={r.stop === "tiempo" ? "ok" : "warn"} role="status">
          {STOP_TEXT[r.stop](r, run.duration)}
        </p>
      ) : null}

      <pre className={s.console} tabIndex={0} aria-label="Monitor serie" data-testid="serial-output">
        {r ? (r.serial.length ? r.serial.map((l, i) => <span key={i}>{`${stamp(l.t)} -> ${l.text}\n`}</span>) : <span>El programa no escribió nada en el monitor serie.</span>) : <span>Aquí aparece lo que tu programa escribe con «Escribir texto» o «Escribir la lectura».</span>}
      </pre>

      {r && (r.motors.length || r.led.length) ? (
        <div className={s.tableWrap}>
          <table className={s.runTable}>
            <caption>Cambios de los motores y del LED</caption>
            <thead>
              <tr>
                <th scope="col">Tiempo</th>
                <th scope="col">Qué cambió</th>
              </tr>
            </thead>
            <tbody>
              {[
                ...r.motors.map((m) => ({ t: m.t, text: m.modo === "marcha" ? `Motores: izquierdo ${m.izquierdo}, derecho ${m.derecho}` : `Motores: ${MODE[m.modo]}` })),
                ...r.led.map((l) => ({ t: l.t, text: `LED ${l.on ? "encendido" : "apagado"}` })),
              ]
                .sort((a, b) => a.t - b.t)
                .slice(0, MAX_ROWS)
                .map((row, i) => (
                  <tr key={i}>
                    <td>{stamp(row.t)}</td>
                    <td>{row.text}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          {r.motors.length + r.led.length > MAX_ROWS ? <p className={s.note}>Y {r.motors.length + r.led.length - MAX_ROWS} cambios más.</p> : null}
        </div>
      ) : null}
    </section>
  );
}
