"use client";
/**
 * Arena Line: seguidor de línea con simulación dinámica (simulators/line-follower.ts).
 * La interfaz solo dibuja y controla; la física y el controlador viven en el simulador.
 * Cada vuelta terminada se guarda en el historial local y se evalúa contra los retos.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge, type Tone } from "@/components/ui";
import { LINE_CHALLENGES, completedChallenges } from "@/content/arena-challenges";
import {
  DEFAULT_CONTROLLER,
  DEFAULT_ROBOT,
  DEFAULT_SIM,
  createLineSim,
  sensorOffsets,
  type ControllerKind,
  type ControllerParams,
  type Frame,
  type LineSim,
  type Outcome,
} from "@/simulators/line-follower";
import type { Pose } from "@/simulators/diff-drive";
import { TRACKS, type Track, type TrackId } from "@/simulators/track";
import { createAttemptStore, isLineAttempt, newAttemptId, type LineAttempt } from "./attempts";
import { TimeChart } from "./TimeChart";
import { useAttempts } from "./useAttempts";
import styles from "./arena.module.css";

const store = createAttemptStore("robotics-academy:arena-line:v1", isLineAttempt);

const TRACK_LABEL: Record<TrackId, string> = { ovalo: "Óvalo", "curva-s": "Curva en S", "curvas-cerradas": "Curvas cerradas" };
const KIND_LABEL: Record<ControllerKind, string> = { binario: "Binario", P: "P", PD: "PD", PID: "PID" };
const OUTCOME: Record<Exclude<Outcome, "en-curso">, { text: string; tone: Tone }> = {
  completado: { text: "Vuelta completada", tone: "success" },
  "fuera-de-pista": { text: "Se salió de la pista", tone: "danger" },
  "linea-perdida": { text: "Perdió la línea", tone: "warning" },
  "tiempo-agotado": { text: "Tiempo agotado", tone: "warning" },
};
const SPEEDS = [0.25, 0.5, 1, 2, 4] as const;

interface Config {
  track: TrackId;
  controller: ControllerParams;
  baseSpeed: number;
  noise: number;
}

interface Tele {
  t: number[];
  error: number[];
  deviation: number[];
  vL: number[];
  vR: number[];
}

type Status = "listo" | "corriendo" | "pausado" | "terminado";

interface View {
  status: Status;
  frame: Frame;
  outcome: Outcome;
  tele: Tele;
  trail: Pose[];
  metrics: ReturnType<LineSim["metrics"]>;
}

const DEFAULT_CONFIG: Config = { track: "ovalo", controller: DEFAULT_CONTROLLER, baseSpeed: DEFAULT_ROBOT.baseSpeed, noise: DEFAULT_ROBOT.noise };
const emptyTele = (): Tele => ({ t: [], error: [], deviation: [], vL: [], vR: [] });

function makeSim(c: Config, track: Track): LineSim {
  return createLineSim(track, c.controller, { ...DEFAULT_ROBOT, baseSpeed: c.baseSpeed, noise: c.noise }, DEFAULT_SIM);
}

function initialView(sim: LineSim): View {
  return { status: "listo", frame: sim.frame, outcome: sim.outcome, tele: emptyTele(), trail: [sim.frame.pose], metrics: sim.metrics() };
}

export function LineArena() {
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const track = useMemo(() => TRACKS[config.track](), [config.track]);
  const simRef = useRef<LineSim | null>(null);
  const [view, setViewState] = useState<View>(() => initialView(makeSim(DEFAULT_CONFIG, TRACKS[DEFAULT_CONFIG.track]())));
  // Espejo de la vista para el bucle: el simulador se avanza fuera de los "updaters" de
  // React (que en modo estricto pueden ejecutarse dos veces).
  const viewRef = useRef(view);
  const commit = useCallback((next: View) => {
    viewRef.current = next;
    setViewState(next);
  }, []);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [announce, setAnnounce] = useState("");
  const attempts = useAttempts(store);
  const done = useMemo(() => completedChallenges(LINE_CHALLENGES, attempts), [attempts]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef(config);
  const speedRef = useRef(speed);
  useEffect(() => {
    configRef.current = config;
    speedRef.current = speed;
  }, [config, speed]);

  const getSim = useCallback(() => {
    simRef.current ??= makeSim(configRef.current, TRACKS[configRef.current.track]());
    return simRef.current;
  }, []);

  /** Avanza n pasos de control y devuelve la vista nueva (función pura sobre `prev`). */
  const advance = useCallback(
    (prev: View, n: number): View => {
      const sim = getSim();
      const t = { t: [...prev.tele.t], error: [...prev.tele.error], deviation: [...prev.tele.deviation], vL: [...prev.tele.vL], vR: [...prev.tele.vR] };
      const trail = [...prev.trail];
      let f = sim.frame;
      for (let i = 0; i < n && sim.outcome === "en-curso"; i++) {
        f = sim.step();
        const k = Math.round(f.t / DEFAULT_SIM.dt);
        if (k % 5 === 0) {
          t.t.push(f.t);
          t.error.push(f.error);
          t.deviation.push(f.deviation);
          t.vL.push(f.vL);
          t.vR.push(f.vR);
        }
        if (k % 3 === 0) trail.push(f.pose);
      }
      const status: Status = sim.outcome === "en-curso" ? prev.status : "terminado";
      return { ...prev, status, frame: f, outcome: sim.outcome, tele: t, trail, metrics: sim.metrics() };
    },
    [getSim],
  );

  const finish = useCallback((sim: LineSim) => {
    const c = configRef.current;
    const outcome = sim.outcome as LineAttempt["outcome"];
    const attempt: LineAttempt = {
      id: newAttemptId(),
      at: new Date().toISOString(),
      track: c.track,
      controller: c.controller,
      baseSpeed: c.baseSpeed,
      noise: c.noise,
      outcome,
      metrics: sim.metrics(),
    };
    const before = completedChallenges(LINE_CHALLENGES, store.snapshot());
    const after = completedChallenges(LINE_CHALLENGES, store.add(attempt));
    const fresh = LINE_CHALLENGES.filter((ch) => after.has(ch.id) && !before.has(ch.id)).map((ch) => ch.title);
    setAnnounce(`${OUTCOME[outcome].text}.${fresh.length ? ` Reto cumplido: ${fresh.join(", ")}.` : ""}`);
  }, []);

  // Bucle de animación: tiempo real × velocidad elegida, con tope de pasos por cuadro.
  useEffect(() => {
    if (view.status !== "corriendo") return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      acc += ((now - last) / 1000) * speedRef.current;
      last = now;
      const n = Math.min(400, Math.floor(acc / DEFAULT_SIM.dt));
      acc -= n * DEFAULT_SIM.dt;
      const sim = getSim();
      if (n > 0) commit(advance(viewRef.current, n));
      if (sim.outcome === "en-curso") raf = requestAnimationFrame(loop);
      else finish(sim);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [view.status, advance, getSim, finish, commit]);

  function reset(next: Config = config) {
    simRef.current = makeSim(next, TRACKS[next.track]());
    commit(initialView(simRef.current));
    setAnnounce("");
  }

  function update(patch: Partial<Config>) {
    const next = { ...config, ...patch };
    setConfig(next);
    configRef.current = next;
    reset(next);
  }

  function setGain(key: "kp" | "ki" | "kd" | "bangSpeed", value: number) {
    update({ controller: { ...config.controller, [key]: value } });
  }

  function setStatus(status: Status) {
    commit({ ...viewRef.current, status });
  }

  function stepOnce() {
    const sim = getSim();
    if (sim.outcome !== "en-curso") return;
    commit(advance({ ...viewRef.current, status: "pausado" }, 1));
    if (sim.outcome !== "en-curso") finish(sim);
  }

  // Dibujo del lienzo.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    draw(canvas, track, view);
    const ro = new ResizeObserver(() => draw(canvas, track, view));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [track, view]);

  const f = view.frame;
  const running = view.status === "corriendo";
  const ended = view.status === "terminado";
  const metrics = view.metrics;
  const kind = config.controller.kind;

  return (
    <div className={styles.arena}>
      <div className={styles.stage}>
        <div className={styles.viewport}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            role="img"
            aria-label={`Pista ${TRACK_LABEL[config.track]}. Robot a ${Math.round(f.progress * 100)} % del recorrido, desviación ${f.deviation.toFixed(1)} cm.`}
          />
          <div className={styles.hud} aria-hidden="true">
            <span>t {f.t.toFixed(2)} s</span>
            <span>avance {Math.round(f.progress * 100)} %</span>
          </div>
          {ended && view.outcome !== "en-curso" ? (
            <div className={styles.result}>
              <StatusBadge tone={OUTCOME[view.outcome].tone}>{OUTCOME[view.outcome].text}</StatusBadge>
              <span className="mono small">
                {metrics.time.toFixed(2)} s · desv. media {metrics.meanAbsDeviationCm.toFixed(2)} cm
              </span>
            </div>
          ) : null}
        </div>

        <div className={styles.transport} role="group" aria-label="Control de la simulación">
          {running ? (
            <button type="button" className="btn btn--primary" onClick={() => setStatus("pausado")}>
              Pausar
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                if (ended) reset();
                setStatus("corriendo");
              }}
            >
              {ended ? "Nueva vuelta" : view.status === "pausado" ? "Continuar" : "Arrancar"}
            </button>
          )}
          <button type="button" className="btn btn--secondary" disabled={running || ended} onClick={stepOnce}>
            Avanzar 10 ms
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => reset()}>
            Reiniciar
          </button>
          <label className={styles.speed}>
            Velocidad de reproducción
            <select className="select" value={speed} onChange={(e) => setSpeed(Number(e.target.value) as (typeof SPEEDS)[number])}>
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  ×{s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="visually-hidden" role="status" aria-live="polite">
          {announce}
        </p>
      </div>

      <aside className={styles.panel} aria-labelledby="line-config">
        <h2 id="line-config" className={styles.panelTitle}>
          Configuración
        </h2>
        <p className={styles.note}>Cambiar un parámetro reinicia la vuelta.</p>
        <div className="field">
          <label htmlFor="line-track">Pista</label>
          <select id="line-track" className="select" value={config.track} onChange={(e) => update({ track: e.target.value as TrackId })}>
            {(Object.keys(TRACKS) as TrackId[]).map((id) => (
              <option key={id} value={id}>
                {TRACK_LABEL[id]}
              </option>
            ))}
          </select>
        </div>
        <fieldset className={styles.kinds}>
          <legend>Controlador</legend>
          {(Object.keys(KIND_LABEL) as ControllerKind[]).map((k) => (
            <label key={k} className={styles.kind}>
              <input type="radio" name="line-kind" value={k} checked={kind === k} onChange={() => update({ controller: { ...config.controller, kind: k } })} />
              <span>{KIND_LABEL[k]}</span>
            </label>
          ))}
        </fieldset>
        {kind === "binario" ? (
          <Slider id="bang" label="Corrección fija" unit="m/s" min={0} max={1} step={0.05} value={config.controller.bangSpeed} onChange={(v) => setGain("bangSpeed", v)} />
        ) : (
          <Slider id="kp" label="Kp" unit="(m/s)/cm" min={0} max={1} step={0.01} value={config.controller.kp} onChange={(v) => setGain("kp", v)} />
        )}
        {kind === "PID" ? (
          <Slider id="ki" label="Ki" unit="(m/s)/(cm·s)" min={0} max={1} step={0.01} value={config.controller.ki} onChange={(v) => setGain("ki", v)} />
        ) : null}
        {kind === "PD" || kind === "PID" ? (
          <Slider id="kd" label="Kd" unit="(m/s)/(cm/s)" min={0} max={0.05} step={0.001} value={config.controller.kd} onChange={(v) => setGain("kd", v)} />
        ) : null}
        <Slider id="base" label="Velocidad base" unit="m/s" min={0.1} max={1} step={0.05} value={config.baseSpeed} onChange={(v) => update({ baseSpeed: v })} />
        <Slider id="noise" label="Ruido de sensor (σ)" unit="" min={0} max={0.4} step={0.01} value={config.noise} onChange={(v) => update({ noise: v })} />
        <button type="button" className="btn btn--ghost" onClick={() => update(DEFAULT_CONFIG)}>
          Valores por defecto
        </button>
      </aside>

      <section className={styles.readout} aria-labelledby="line-live">
        <h2 id="line-live" className={styles.panelTitle}>
          Lo que el robot mide y decide
        </h2>
        <div className={styles.sensors} aria-label="Lecturas de los sensores, de izquierda a derecha">
          {f.sensors.map((d, i) => (
            <div key={i} className={styles.sensor}>
              <div className={styles.sensorBar}>
                <div className={styles.sensorFill} style={{ height: `${Math.round(d * 100)}%` }} />
              </div>
              <span className="mono small">{d.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <dl className={styles.values}>
          <div>
            <dt>Error e</dt>
            <dd className="mono">{f.lost ? "línea perdida" : `${f.error.toFixed(2)} cm`}</dd>
          </div>
          <div>
            <dt>Corrección u</dt>
            <dd className="mono">{f.correction.toFixed(3)} m/s</dd>
          </div>
          <div>
            <dt>Rueda izquierda</dt>
            <dd className="mono">{f.vL.toFixed(3)} m/s</dd>
          </div>
          <div>
            <dt>Rueda derecha</dt>
            <dd className="mono">{f.vR.toFixed(3)} m/s</dd>
          </div>
        </dl>
        <p className={styles.formula}>
          <span className="mono">e = Σ dᵢ·yᵢ / Σ dᵢ</span>
          <span className="mono">u = Kp·e + Ki·∫e dt + Kd·de/dt</span>
          <span className="mono">vL = v − u, vR = v + u</span>
        </p>
      </section>

      <section className={styles.charts} aria-label="Telemetría">
        <TimeChart
          title="Error y desviación"
          unit="cm"
          t={view.tele.t}
          symmetric
          series={[
            { label: "Error medido en la barra", color: "var(--action)", values: view.tele.error },
            { label: "Desviación real del eje", color: "var(--line)", values: view.tele.deviation, dashed: true },
          ]}
        />
        <TimeChart
          title="Velocidad de las ruedas"
          unit="m/s"
          t={view.tele.t}
          minSpan={0.4}
          series={[
            { label: "Izquierda", color: "var(--kids)", values: view.tele.vL },
            { label: "Derecha", color: "var(--maze)", values: view.tele.vR, dashed: true },
          ]}
        />
      </section>

      <Challenges done={done} onPrepare={(track) => update({ track })} />
      <History
        attempts={attempts}
        onLoad={(a) => update({ track: a.track as TrackId, controller: a.controller, baseSpeed: a.baseSpeed, noise: a.noise })}
      />

      <details className={styles.model}>
        <summary>Modelo, supuestos y límites</summary>
        <ul>
          <li>Control discreto a 100 Hz (dt = 10 ms). Cinco sensores separados 1.2 cm, 7 cm delante del eje.</li>
          <li>Cada sensor mide la fracción de su mancha de lectura (radio 4 mm) que cae sobre la cinta, más ruido gaussiano con semilla fija: la misma configuración da siempre el mismo resultado.</li>
          <li>Motores con respuesta de primer orden (τ = 0.12 s) y saturación a ±1 m/s.</li>
          <li>Adherencia: la aceleración lateral v·ω no supera μ·g con μ = 0.7; si la orden la supera, el robot derrapa y gira menos.</li>
          <li>No se modelan suelo irregular, latencia de comunicación, luz ambiental ni la forma de los neumáticos.</li>
          <li>Las pistas son escenarios de aprendizaje; no reproducen pistas oficiales de competencia.</li>
        </ul>
      </details>
    </div>
  );
}

function Slider({
  id,
  label,
  unit,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const decimals = step < 0.01 ? 3 : 2;
  return (
    <div className={styles.slider}>
      <label htmlFor={`s-${id}`}>
        {label} {unit ? <span className={styles.unit}>{unit}</span> : null}
      </label>
      <div className={styles.sliderRow}>
        <input id={`s-${id}`} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <input
          type="number"
          aria-label={`${label}, valor exacto`}
          className={styles.num}
          min={min}
          max={max}
          step={step}
          value={Number(value.toFixed(decimals))}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
          }}
        />
      </div>
    </div>
  );
}

function Challenges({ done, onPrepare }: { done: Set<string>; onPrepare: (track: TrackId) => void }) {
  const trackOf = (id: string): TrackId => (id === "l-primera-vuelta" || id === "l-precision" ? "ovalo" : id === "l-ruido" ? "curva-s" : "curvas-cerradas");
  return (
    <section className={styles.block} aria-labelledby="line-retos">
      <h2 id="line-retos" className={styles.panelTitle}>
        Retos <span className={styles.count}>{done.size} de {LINE_CHALLENGES.length}</span>
      </h2>
      <ul className={styles.challenges}>
        {LINE_CHALLENGES.map((c) => (
          <li key={c.id} className={styles.challenge} data-done={done.has(c.id) || undefined}>
            <div>
              <h3 className={styles.challengeTitle}>{c.title}</h3>
              <p>{c.goal}</p>
              <p className={styles.note}>Pista: {c.hint}</p>
            </div>
            <div className={styles.challengeSide}>
              {done.has(c.id) ? <StatusBadge tone="success">Cumplido</StatusBadge> : <StatusBadge tone="neutral">Pendiente</StatusBadge>}
              <button type="button" className="btn btn--ghost" onClick={() => onPrepare(trackOf(c.id))}>
                Usar su pista
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function History({ attempts, onLoad }: { attempts: LineAttempt[]; onLoad: (a: LineAttempt) => void }) {
  const [confirm, setConfirm] = useState(false);
  const gains = (a: LineAttempt) => {
    const c = a.controller;
    if (c.kind === "binario") return `±${c.bangSpeed.toFixed(2)}`;
    if (c.kind === "P") return `Kp ${c.kp}`;
    if (c.kind === "PD") return `Kp ${c.kp} · Kd ${c.kd}`;
    return `Kp ${c.kp} · Ki ${c.ki} · Kd ${c.kd}`;
  };
  return (
    <section className={styles.block} aria-labelledby="line-historial">
      <h2 id="line-historial" className={styles.panelTitle}>
        Historial de intentos
      </h2>
      {attempts.length === 0 ? (
        <p className={styles.note}>Aún no hay vueltas terminadas. Cada vuelta que termine se guarda aquí, en este navegador, para comparar configuraciones.</p>
      ) : (
        <>
          <div className={styles.tableWrap} role="region" tabIndex={0} aria-label="Intentos terminados">
            <table className="data-table">
              <caption className="visually-hidden">Intentos terminados, del más reciente al más antiguo</caption>
              <thead>
                <tr>
                  <th scope="col">Pista</th>
                  <th scope="col">Controlador</th>
                  <th scope="col">v base</th>
                  <th scope="col">Ruido</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Tiempo</th>
                  <th scope="col">Desv. media</th>
                  <th scope="col">Desv. máx.</th>
                  <th scope="col">
                    <span className="visually-hidden">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td>{TRACK_LABEL[a.track as TrackId] ?? a.track}</td>
                    <td className="mono">
                      {KIND_LABEL[a.controller.kind]} {gains(a)}
                    </td>
                    <td className="mono">{a.baseSpeed.toFixed(2)}</td>
                    <td className="mono">{a.noise.toFixed(2)}</td>
                    <td>{OUTCOME[a.outcome].text}</td>
                    <td className="mono">{a.metrics.time.toFixed(2)} s</td>
                    <td className="mono">{a.metrics.meanAbsDeviationCm.toFixed(2)} cm</td>
                    <td className="mono">{a.metrics.maxAbsDeviationCm.toFixed(2)} cm</td>
                    <td>
                      <button type="button" className="btn btn--ghost" onClick={() => onLoad(a)}>
                        Repetir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {confirm ? (
            <span role="group" aria-label="Confirmar borrado del historial" className={styles.confirm}>
              Se borrarán {attempts.length} intentos de este navegador.
              <button type="button" className="btn btn--danger" onClick={() => (store.clear(), setConfirm(false))}>
                Borrar historial
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirm(false)}>
                Cancelar
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={() => setConfirm(true)}>
              Borrar historial
            </button>
          )}
        </>
      )}
    </section>
  );
}

function css(el: Element, name: string, fallback: string): string {
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

/** Dibuja pista, rastro y robot ajustando la escala al tamaño del lienzo. */
function draw(canvas: HTMLCanvasElement, track: Track, view: View) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = track.bounds;
  const margin = 0.15;
  const sx = w / (b.maxX - b.minX + 2 * margin);
  const sy = h / (b.maxY - b.minY + 2 * margin);
  const s = Math.min(sx, sy);
  const ox = (w - (b.maxX - b.minX) * s) / 2 - b.minX * s;
  const oy = (h + (b.maxY - b.minY) * s) / 2 + b.minY * s;
  const X = (x: number) => ox + x * s;
  const Y = (y: number) => oy - y * s; // y hacia arriba

  ctx.fillStyle = css(canvas, "--surface", "#fff");
  ctx.fillRect(0, 0, w, h);
  // Cuadrícula de 10 cm.
  ctx.strokeStyle = css(canvas, "--ill-grid-minor", "rgba(37,99,235,.07)");
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.floor((b.minX - margin) * 10) / 10; gx <= b.maxX + margin; gx += 0.1) {
    ctx.moveTo(X(gx), 0);
    ctx.lineTo(X(gx), h);
  }
  for (let gy = Math.floor((b.minY - margin) * 10) / 10; gy <= b.maxY + margin; gy += 0.1) {
    ctx.moveTo(0, Y(gy));
    ctx.lineTo(w, Y(gy));
  }
  ctx.stroke();

  // Cinta.
  ctx.strokeStyle = css(canvas, "--ill-track", "#1e293b");
  ctx.lineWidth = Math.max(2, track.tapeWidth * s);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  track.points.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
  if (track.closed) ctx.closePath();
  ctx.stroke();

  // Salida / meta.
  const st = track.start;
  ctx.save();
  ctx.translate(X(st.x), Y(st.y));
  ctx.rotate(-st.theta);
  ctx.fillStyle = css(canvas, "--success", "#146c35");
  ctx.fillRect(-2, -0.05 * s, 4, 0.1 * s);
  ctx.restore();
  if (!track.closed) {
    const end = track.points.at(-1)!;
    ctx.fillStyle = css(canvas, "--danger", "#b91c1c");
    ctx.beginPath();
    ctx.arc(X(end.x), Y(end.y), 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rastro del eje.
  ctx.strokeStyle = css(canvas, "--line", "#0d9488");
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  view.trail.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Robot (a escala real: 12 cm entre ruedas, 14 cm de largo).
  const pose = view.frame.pose;
  const r = DEFAULT_ROBOT;
  ctx.save();
  ctx.translate(X(pose.x), Y(pose.y));
  ctx.rotate(-pose.theta);
  const L = 0.14 * s;
  const Wd = r.wheelBase * s;
  ctx.fillStyle = css(canvas, "--ill-chassis", "#fff");
  ctx.strokeStyle = css(canvas, "--action", "#2563eb");
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-0.04 * s, -Wd / 2, L, Wd, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = css(canvas, "--ill-chip", "#1e293b");
  const ww = 0.05 * s;
  const wt = Math.max(2, 0.012 * s);
  ctx.fillRect(-ww / 2, -Wd / 2 - wt, ww, wt);
  ctx.fillRect(-ww / 2, Wd / 2, ww, wt);
  // Barra de sensores: el color de cada punto es la lectura.
  const offs = sensorOffsets(r.sensorCount, r.sensorSpacing);
  offs.forEach((o, i) => {
    const d = view.frame.sensors[i] ?? 0;
    ctx.beginPath();
    ctx.arc(r.ahead * s, -o * s, Math.max(2.5, 0.005 * s), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(234, 88, 12, ${0.2 + 0.8 * d})`;
    ctx.fill();
  });
  ctx.restore();
}
