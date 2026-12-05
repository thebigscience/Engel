"use client";
/**
 * Interactivo Kids `kids-traffic-light` (unidad 3): programar con bloques el loop() de un
 * Arduino que controla un semáforo de tres LEDs (pines de salida) y, en modo «peatón», un
 * botón (pin de entrada). La línea de tiempo y la evaluación vienen de
 * simulators/traffic-light.ts y lib/lessons/interactive-goals-traffic.ts; aquí solo se
 * edita el programa y se anima el resultado.
 */
import { Fragment, useEffect, useRef, useState } from "react";
import { TRAFFIC_RULES, readTrafficGoal, trafficCheck, trafficPalette, trafficReference, type TrafficCheck, type TrafficReason } from "@/lib/lessons/interactive-goals-traffic";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { BUTTON_PIN, LIGHTS, TRAFFIC_PINS, lightsAt, toArduino, type Light, type Segment, type TrafficBlock } from "@/simulators/traffic-light";
import k from "@/features/arena/kids.module.css";
import { useRuntime } from "./runtime";
import { usePrefersReducedMotion } from "./useReducedMotion";
import styles from "./engine.module.css";

const LIGHT_NAME: Record<Light, string> = { verde: "verde", amarillo: "amarillo", rojo: "rojo" };
const LIGHT_TITLE: Record<Light, string> = { verde: "Verde", amarillo: "Amarillo", rojo: "Rojo" };

export function blockLabel(b: TrafficBlock): string {
  switch (b.op) {
    case "encender":
      return `Encender ${LIGHT_NAME[b.light]}`;
    case "apagar":
      return `Apagar ${LIGHT_NAME[b.light]}`;
    case "esperar":
      return `Esperar ${b.seconds} s`;
    case "esperar-boton":
      return "Esperar el botón";
  }
}

export const REASON_TEXT: Record<TrafficReason, string> = {
  vacio: "Tu programa está vacío. Toca bloques de la paleta para armarlo.",
  "sin-espera": "Las luces cambian tan rápido que nadie las ve. Agrega bloques «Esperar».",
  atorado: "El programa se quedó esperando el botón y nadie más lo aprieta. Usa «Esperar el botón» una sola vez.",
  "dos-luces": "Hubo dos luces encendidas a la vez. Apaga una luz antes de encender la siguiente.",
  apagado: "El semáforo se quedó apagado un rato. Enciende la siguiente luz antes de esperar.",
  "faltan-colores": "Faltan colores: un semáforo usa verde, amarillo y rojo.",
  orden: "Ese orden confunde a los autos. Va verde, luego amarillo, luego rojo, y otra vez verde.",
  "verde-corto": `El verde dura muy poco: debe durar al menos ${TRAFFIC_RULES.minGreen} s.`,
  "rojo-corto": `El rojo dura muy poco: debe durar al menos ${TRAFFIC_RULES.minRed} s.`,
  amarillo: `El amarillo es un aviso corto: entre ${TRAFFIC_RULES.yellow[0]} y ${TRAFFIC_RULES.yellow[1]} s.`,
  "sin-boton": "El verde tiene que esperar al botón del peatón. Usa el bloque «Esperar el botón».",
  "boton-fuera": "Espera el botón mientras está el verde y, justo después, cambia al amarillo.",
};

const fmt = (s: number) => `${Number(s.toFixed(1)).toLocaleString("es-MX")} s`;

function segmentName(s: Segment): string {
  if (s.on.length === 0) return "Apagado";
  return s.on.map((l, i) => (i ? LIGHT_NAME[l] : LIGHT_TITLE[l])).join(" y ");
}

/** Resumen en texto de la línea de tiempo (también es la alternativa accesible del gráfico). */
export function timelineSummary(segments: readonly Segment[], until: number): string {
  const parts = segments.filter((s) => s.start < until).map((s) => `${segmentName(s)} ${fmt(Math.min(s.end, until) - s.start)}`);
  return parts.join(", ");
}

/** Dónde entran los bloques nuevos: después del índice, -1 = al principio, null = al final. */
type Cursor = number | null;

export function KidsTrafficLight({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const goal = readTrafficGoal(block.config) ?? { mode: "ciclo" as const, pressAt: 5 };
  const peaton = goal.mode === "peaton";
  const palette = trafficPalette(goal);
  const reduced = usePrefersReducedMotion();
  const achieved = stateOf(block.id)?.correct ?? false;

  const [program, setProgram] = useState<TrafficBlock[]>(() =>
    block.config.startWith === "ciclo" ? trafficReference({ mode: "ciclo", pressAt: goal.pressAt }) : [],
  );
  const [cursor, setCursor] = useState<Cursor>(null);
  const [check, setCheck] = useState<TrafficCheck | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  const started = useRef(false);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const full = program.length >= TRAFFIC_RULES.maxBlocks;

  function touch() {
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started");
    }
    cancelAnimationFrame(raf.current);
    setPlaying(false);
    setCheck(null);
    setTime(null);
  }

  function edit(next: TrafficBlock[], nextCursor: Cursor) {
    touch();
    setProgram(next);
    setCursor(nextCursor);
    param(block, { bloques: next.length });
  }

  function add(b: TrafficBlock) {
    if (full) return;
    const at = cursor === null ? program.length : cursor + 1;
    edit([...program.slice(0, at), b, ...program.slice(at)], cursor === null ? null : at);
  }

  function remove(i: number) {
    const next = program.filter((_, j) => j !== i);
    // El hueco queda marcado: lo siguiente que toques entra donde estaba el bloque quitado.
    edit(next, next.length === 0 ? null : i - 1 >= next.length - 1 ? null : i - 1);
  }

  function finish(result: TrafficCheck) {
    setPlaying(false);
    setTime(result.run.segments.at(-1)?.end ?? 0);
    respond(
      block,
      { kind: "interactive", value: { achieved: result.ok, summary: `modo:${goal.mode};bloques:${program.length};motivo:${result.reason ?? "ok"}` } },
      { correct: result.ok, message: result.ok ? "¡Tu semáforo funciona!" : REASON_TEXT[result.reason ?? "vacio"] },
    );
    if (result.ok) simEvent(block, "simulator_experiment_completed", { bloques: program.length });
  }

  function run() {
    touch();
    const result = trafficCheck(goal, program);
    setCheck(result);
    const end = result.run.segments.at(-1)?.end ?? 0;
    if (reduced || end === 0) {
      finish(result);
      return;
    }
    // Tiempo acelerado: la animación dura a lo más ~6 s aunque el programa dure más.
    const speed = Math.max(2, end / 6);
    setPlaying(true);
    let t0 = -1;
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const t = Math.min(end, ((now - t0) / 1000) * speed);
      setTime(t);
      if (t < end) raf.current = requestAnimationFrame(step);
      else finish(result);
    };
    raf.current = requestAnimationFrame(step);
  }

  function skip() {
    if (!check) return;
    cancelAnimationFrame(raf.current);
    finish(check);
  }

  const run_ = check?.run ?? null;
  const end = run_?.segments.at(-1)?.end ?? 0;
  const lit: Light[] = run_ && time !== null ? lightsAt(run_, Math.min(time, end - 1e-9)) : [];
  const pressed = peaton && time !== null && time >= goal.pressAt;
  const done = check !== null && !playing;

  const status = playing
    ? "Mira tu semáforo…"
    : done && check
      ? check.ok
        ? peaton
          ? "¡Funciona! El verde esperó al peatón y luego vino el amarillo y el rojo."
          : "¡Funciona! Verde, amarillo y rojo en orden, cada uno el tiempo justo."
        : `Todavía no: ${REASON_TEXT[check.reason ?? "vacio"]}`
      : achieved
        ? "Ya lo lograste. Puedes seguir probando."
        : "Arma el programa con los bloques y pulsa Probar.";

  const insertAt = cursor === null ? program.length : cursor + 1;
  const marker = (key: string) => (
    <li key={key} className={styles.trafficMarker} aria-hidden="true">
      Los bloques nuevos entran aquí
    </li>
  );

  return (
    <div className={styles.trafficLab} data-outcome={done && check ? (check.ok ? "ok" : "fail") : undefined}>
      <div className={styles.trafficStage}>
        <TrafficLightSvg lit={lit} peaton={peaton} pressed={pressed} time={time} />
        {run_ && end > 0 ? <Timeline segments={run_.segments} end={end} time={time ?? 0} pressAt={peaton ? goal.pressAt : null} /> : null}
        {done && run_ && end > 0 ? (
          <p className={styles.trafficSummary}>
            {peaton ? "Lo que pasó" : "Una vuelta del programa"}: {timelineSummary(run_.segments, peaton ? end : run_.loopSeconds)}.
          </p>
        ) : null}
        {peaton ? <p className={styles.trafficNote}>Un peatón aprieta el botón a los {goal.pressAt} s.</p> : null}
      </div>

      <section className={styles.trafficEditor} aria-label="Tu programa">
        <div className={`${k.palette} ${styles.trafficPalette}`} role="group" aria-label="Bloques disponibles: toca uno para agregarlo">
          {palette.map((b) => (
            <button key={blockLabel(b)} type="button" className={k.blockBtn} data-op={b.op} onClick={() => add(b)} disabled={playing || full}>
              <BlockIcon block={b} />
              <span>{blockLabel(b)}</span>
            </button>
          ))}
        </div>

        <div className={k.program}>
          <p className={styles.trafficLoop}>Se repite para siempre (loop):</p>
          <ol className={k.list} aria-label={`Programa: ${program.length} de ${TRAFFIC_RULES.maxBlocks} bloques`}>
            {insertAt === 0 && program.length > 0 ? marker("top") : null}
            {program.map((b, i) => (
              <Fragment key={i}>
                <li className={k.item} data-op={b.op}>
                  <div className={k.itemHead}>
                    <button
                      type="button"
                      className={styles.trafficPick}
                      aria-pressed={cursor === i}
                      aria-label={`Bloque ${i + 1}: ${blockLabel(b)}. ${cursor === i ? "Los nuevos entran después de este." : "Toca para agregar después de este."}`}
                      onClick={() => setCursor(cursor === i ? null : i)}
                      disabled={playing}
                    >
                      <BlockIcon block={b} />
                      <span>{blockLabel(b)}</span>
                    </button>
                    <button type="button" className={k.remove} onClick={() => remove(i)} disabled={playing} aria-label={`Quitar bloque ${i + 1}: ${blockLabel(b)}`}>
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </li>
                {cursor !== null && insertAt === i + 1 && i < program.length - 1 ? marker(`after-${i}`) : null}
              </Fragment>
            ))}
          </ol>
          {program.length === 0 ? <p className={k.empty}>Toca un bloque de arriba para empezar.</p> : null}
        </div>

        <div className={k.actions}>
          <button type="button" className={k.go} onClick={run} disabled={program.length === 0 || playing}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" fill="currentColor" />
            </svg>
            Probar
          </button>
          {playing ? (
            <button type="button" className="btn btn--secondary" onClick={skip}>
              Ver el resultado
            </button>
          ) : null}
          <button type="button" className="btn btn--ghost" onClick={() => edit([], null)} disabled={playing || program.length === 0}>
            Borrar todo
          </button>
          <span className={k.counter} aria-hidden="true">
            {program.length}/{TRAFFIC_RULES.maxBlocks}
          </span>
        </div>

        <p className={styles.circuitStatus} role="status" data-outcome={done && check ? (check.ok ? "ok" : "fail") : undefined}>
          {status}
        </p>

        {program.length > 0 ? (
          <details className={styles.details}>
            <summary>Para curiosos: tus bloques escritos para Arduino</summary>
            <p className={styles.muted}>Es la traducción de tus bloques a código de Arduino. Aquí no se compila ni se carga a una placa.</p>
            <pre className={styles.trafficCode}>
              <code>{toArduino(program)}</code>
            </pre>
          </details>
        ) : null}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------

const LAMP_FILL: Record<Light, string> = { verde: "#16a34a", amarillo: "#f59e0b", rojo: "#dc2626" };

function BlockIcon({ block }: { block: TrafficBlock }) {
  if (block.op === "encender" || block.op === "apagar") {
    const on = block.op === "encender";
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className={styles.trafficIcon}>
        <circle cx="12" cy="12" r="9" fill={on ? LAMP_FILL[block.light] : "#1e293b"} stroke="#fff" strokeWidth="2.5" />
        {on ? null : <circle cx="12" cy="12" r="4" fill="none" stroke={LAMP_FILL[block.light]} strokeWidth="2.5" />}
      </svg>
    );
  }
  if (block.op === "esperar") {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className={styles.trafficIcon}>
        <circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <path d="M12 9v4l3 2M10 3h4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className={styles.trafficIcon}>
      <rect x="3" y="12" width="18" height="8" rx="3" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M8 12V9a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}

function TrafficLightSvg({ lit, peaton, pressed, time }: { lit: Light[]; peaton: boolean; pressed: boolean; time: number | null }) {
  const label =
    `Semáforo: ${lit.length ? `encendido ${lit.map((l) => LIGHT_NAME[l]).join(" y ")}` : "todo apagado"}` +
    (peaton ? `. Botón del peatón ${pressed ? "apretado" : "sin apretar"}` : "") +
    (time !== null ? `. Tiempo ${fmt(time)}.` : ".");
  return (
    <svg viewBox="0 0 320 254" className={styles.trafficSvg} role="img" aria-label={label}>
      {/* Poste y caja del semáforo */}
      <rect x={92} y={196} width={16} height={46} className={styles.trafficPole} />
      <rect x={56} y={14} width={88} height={186} rx={20} className={styles.trafficBox} />
      {LIGHTS.map((l, i) => {
        const on = lit.includes(l);
        const cy = 50 + i * 57;
        return (
          <g key={l}>
            {on ? <circle cx={100} cy={cy} r={34} fill={LAMP_FILL[l]} opacity={0.3} /> : null}
            <circle cx={100} cy={cy} r={24} fill={on ? LAMP_FILL[l] : "#334155"} stroke={LAMP_FILL[l]} strokeWidth={on ? 0 : 3} />
            <text x={152} y={cy + 5} className={styles.trafficPin}>
              {LIGHT_TITLE[l]} · pin {TRAFFIC_PINS[l]}
            </text>
          </g>
        );
      })}
      {peaton ? (
        <g>
          <rect x={224} y={184} width={82} height={40} rx={12} className={styles.trafficBox} />
          <circle cx={265} cy={204} r={pressed ? 11 : 13} className={pressed ? styles.trafficBtnOn : styles.trafficBtn} />
          <text x={265} y={244} textAnchor="middle" className={styles.trafficPin}>
            Botón · pin {BUTTON_PIN}
          </text>
        </g>
      ) : null}
      {time !== null ? (
        <text x={12} y={26} className={styles.trafficClock}>
          {fmt(time)}
        </text>
      ) : null}
    </svg>
  );
}

function Timeline({ segments, end, time, pressAt }: { segments: readonly Segment[]; end: number; time: number; pressAt: number | null }) {
  const W = 300;
  const x = (t: number) => (t / end) * W;
  return (
    <svg viewBox={`0 0 ${W} 50`} className={styles.trafficTimeline} aria-hidden="true">
      {segments.map((s, i) => {
        const w = x(s.end) - x(s.start);
        if (s.on.length === 0) return <rect key={i} x={x(s.start)} y={2} width={w} height={20} className={styles.trafficGap} />;
        const h = 20 / s.on.length;
        return s.on.map((l, j) => <rect key={`${i}-${l}`} x={x(s.start)} y={2 + j * h} width={w} height={h} fill={LAMP_FILL[l]} />);
      })}
      {segments.slice(1).map((s, i) => (
        <line key={i} x1={x(s.start)} x2={x(s.start)} y1={2} y2={22} className={styles.trafficTick} />
      ))}
      {pressAt !== null && pressAt <= end ? <path d={`M${x(pressAt)} 24 l-5 8 h10 z`} className={styles.trafficPress} /> : null}
      <line x1={Math.max(1.5, Math.min(W - 1.5, x(time)))} x2={Math.max(1.5, Math.min(W - 1.5, x(time)))} y1={0} y2={25} className={styles.trafficHead} />
      <text x={0} y={46} className={styles.trafficAxis}>
        0 s
      </text>
      <text x={W} y={46} textAnchor="end" className={styles.trafficAxis}>
        {fmt(end)}
      </text>
    </svg>
  );
}
