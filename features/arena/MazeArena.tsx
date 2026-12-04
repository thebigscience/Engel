"use client";
/**
 * Arena Maze: exploración de laberintos con sensores de pared (simulators/maze.ts).
 * Muestra lado a lado lo que existe (paredes reales, tenues) y lo que el robot cree
 * saber (su mapa). La comparación de algoritmos ejecuta el mismo modelo, no valores fijos.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge, type Tone } from "@/components/ui";
import { MAZE_CHALLENGES, completedChallenges } from "@/content/arena-challenges";
import {
  createMazeRun,
  generateMaze,
  majorityError,
  runMaze,
  type Dir,
  type Maze,
  type MazeAlgorithm,
  type MazeFrame,
  type MazeOutcome,
  type MazeRun,
} from "@/simulators/maze";
import { createAttemptStore, isMazeAttempt, newAttemptId, type MazeAttempt } from "./attempts";
import { MAZE_PRESETS } from "./maze-presets";
import { useAttempts } from "./useAttempts";
import styles from "./arena.module.css";
import mz from "./maze.module.css";

const store = createAttemptStore("robotics-academy:arena-maze:v1", isMazeAttempt);

const ALGORITHMS: { id: MazeAlgorithm; label: string; idea: string }[] = [
  { id: "mano-izquierda", label: "Mano izquierda", idea: "Si puede, gira a la izquierda; si no, sigue recto; si no, a la derecha; si no, media vuelta." },
  { id: "mano-derecha", label: "Mano derecha", idea: "Igual, pero prefiere la derecha." },
  { id: "dfs", label: "Exploración DFS", idea: "Entra a celdas no visitadas y retrocede cuando no quedan; recuerda lo que ya vio." },
  { id: "dfs-luego-bfs", label: "DFS + ruta BFS", idea: "Explora todo con DFS, vuelve a la salida y recorre la ruta más corta de su mapa." },
];
const OUTCOME: Record<Exclude<MazeOutcome, "en-curso">, { text: string; tone: Tone }> = {
  meta: { text: "Llegó a la meta", tone: "success" },
  choque: { text: "Chocó con una pared", tone: "danger" },
  "sin-salida": { text: "Exploró todo sin encontrar la meta", tone: "warning" },
  "limite-de-pasos": { text: "Se agotaron los pasos", tone: "warning" },
};
const ACTION_LABEL: Record<MazeFrame["action"], string> = {
  avanzar: "Avanzar",
  "girar-izquierda": "Girar a la izquierda",
  "girar-derecha": "Girar a la derecha",
  "media-vuelta": "Media vuelta",
  nada: "Esperar",
};
const PHASE_LABEL: Record<MazeFrame["phase"], string> = {
  explorando: "Explorando",
  regresando: "Regresando a la salida",
  "ruta-optima": "Recorriendo la ruta más corta",
  terminado: "Terminado",
};
const RATES = [2, 5, 10, 30, 120] as const;
const SIZES = [6, 8, 10] as const;
const MAX_STEPS = 1500;

type Source = { kind: "gen"; size: (typeof SIZES)[number]; seed: number } | { kind: "preset"; id: string };

interface Config {
  source: Source;
  algorithm: MazeAlgorithm;
  sensorError: number;
  samples: 1 | 3 | 5;
}

type Status = "listo" | "corriendo" | "pausado" | "terminado";

interface View {
  status: Status;
  frame: MazeFrame;
  outcome: MazeOutcome;
  known: number[];
  visits: number[];
  path: { x: number; y: number }[];
  metrics: ReturnType<MazeRun["metrics"]>;
}

const DEFAULT: Config = { source: { kind: "gen", size: 8, seed: 4 }, algorithm: "mano-izquierda", sensorError: 0, samples: 1 };

function mazeId(s: Source): string {
  return s.kind === "gen" ? `gen-${s.size}-${s.seed}` : s.id;
}
function mazeName(id: string): string {
  const g = /^gen-(\d+)-(\d+)$/.exec(id);
  if (g) return `Generado n.º ${g[2]} (${g[1]}×${g[1]})`;
  return MAZE_PRESETS.find((p) => p.id === id)?.name ?? id;
}
function buildMaze(s: Source): Maze {
  if (s.kind === "gen") return generateMaze(s.size, s.size, s.seed);
  return (MAZE_PRESETS.find((p) => p.id === s.id) ?? MAZE_PRESETS[0]!).build();
}
function makeRun(m: Maze, c: Config): MazeRun {
  return createMazeRun(m, c.algorithm, { sensorError: c.sensorError, samples: c.samples, seed: 3, maxSteps: MAX_STEPS });
}
function viewOf(run: MazeRun, status: Status, path: { x: number; y: number }[]): View {
  return { status, frame: run.frame, outcome: run.outcome, known: [...run.known], visits: [...run.visits], path, metrics: run.metrics() };
}

export function MazeArena() {
  const [config, setConfig] = useState<Config>(DEFAULT);
  const maze = useMemo(() => buildMaze(config.source), [config.source]);
  const runRef = useRef<MazeRun | null>(null);
  const configRef = useRef(config);
  const mazeRef = useRef(maze);
  const [rate, setRate] = useState<(typeof RATES)[number]>(10);
  const rateRef = useRef(rate);
  const [showTruth, setShowTruth] = useState(true);
  const [announce, setAnnounce] = useState("");
  const [comparison, setComparison] = useState<{ key: string; rows: { alg: MazeAlgorithm; outcome: MazeOutcome; metrics: ReturnType<MazeRun["metrics"]> }[] } | null>(null);
  const [view, setViewState] = useState<View>(() => {
    const m = buildMaze(DEFAULT.source);
    return viewOf(makeRun(m, DEFAULT), "listo", [{ x: m.start.x, y: m.start.y }]);
  });
  const viewRef = useRef(view);
  const attempts = useAttempts(store);
  const done = useMemo(() => completedChallenges(MAZE_CHALLENGES, attempts), [attempts]);

  useEffect(() => {
    configRef.current = config;
    mazeRef.current = maze;
    rateRef.current = rate;
  }, [config, maze, rate]);

  const commit = useCallback((v: View) => {
    viewRef.current = v;
    setViewState(v);
  }, []);
  const getRun = useCallback(() => {
    runRef.current ??= makeRun(mazeRef.current, configRef.current);
    return runRef.current;
  }, []);

  const advance = useCallback(
    (n: number, status: Status) => {
      const run = getRun();
      const path = [...viewRef.current.path];
      for (let i = 0; i < n && run.outcome === "en-curso"; i++) {
        const f = run.step();
        const last = path.at(-1);
        if (!last || last.x !== f.x || last.y !== f.y) path.push({ x: f.x, y: f.y });
      }
      commit(viewOf(run, run.outcome === "en-curso" ? status : "terminado", path));
      return run;
    },
    [getRun, commit],
  );

  const finish = useCallback((run: MazeRun) => {
    const c = configRef.current;
    const attempt: MazeAttempt = {
      id: newAttemptId(),
      at: new Date().toISOString(),
      maze: mazeId(c.source),
      algorithm: c.algorithm,
      sensorError: c.sensorError,
      samples: c.samples,
      outcome: run.outcome as MazeAttempt["outcome"],
      metrics: run.metrics(),
    };
    const before = completedChallenges(MAZE_CHALLENGES, store.snapshot());
    const after = completedChallenges(MAZE_CHALLENGES, store.add(attempt));
    const fresh = MAZE_CHALLENGES.filter((ch) => after.has(ch.id) && !before.has(ch.id)).map((ch) => ch.title);
    setAnnounce(`${OUTCOME[attempt.outcome].text}.${fresh.length ? ` Reto cumplido: ${fresh.join(", ")}.` : ""}`);
  }, []);

  useEffect(() => {
    if (view.status !== "corriendo") return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      acc += ((now - last) / 1000) * rateRef.current;
      last = now;
      const n = Math.min(200, Math.floor(acc));
      acc -= n;
      const run = n > 0 ? advance(n, "corriendo") : getRun();
      if (run.outcome === "en-curso") raf = requestAnimationFrame(loop);
      else finish(run);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [view.status, advance, getRun, finish]);

  function reset(next: Config = config) {
    const m = buildMaze(next.source);
    mazeRef.current = m;
    configRef.current = next;
    runRef.current = makeRun(m, next);
    commit(viewOf(runRef.current, "listo", [{ x: m.start.x, y: m.start.y }]));
    setAnnounce("");
  }
  function update(patch: Partial<Config>) {
    const next = { ...config, ...patch };
    setConfig(next);
    reset(next);
  }
  function stepOnce() {
    const run = advance(1, "pausado");
    if (run.outcome !== "en-curso") finish(run);
  }
  function compare() {
    const key = `${mazeId(config.source)}|${config.sensorError}|${config.samples}`;
    const rows = ALGORITHMS.map((a) => {
      const r = runMaze(maze, a.id, { sensorError: config.sensorError, samples: config.samples, seed: 3, maxSteps: MAX_STEPS });
      return { alg: a.id, outcome: r.outcome, metrics: r.metrics };
    });
    setComparison({ key, rows });
  }

  const f = view.frame;
  const running = view.status === "corriendo";
  const ended = view.status === "terminado";
  const currentKey = `${mazeId(config.source)}|${config.sensorError}|${config.samples}`;
  const preset = config.source.kind === "preset" ? MAZE_PRESETS.find((p) => p.id === (config.source as { id: string }).id) : null;
  const effective = majorityError(config.sensorError, config.samples);

  return (
    <div className={styles.arena}>
      <div className={styles.stage}>
        <div className={`${styles.viewport} ${mz.viewport}`}>
          <MazeView maze={maze} view={view} showTruth={showTruth} />
          <div className={styles.hud} aria-hidden="true">
            <span>paso {view.metrics.steps}</span>
            <span>{PHASE_LABEL[f.phase]}</span>
          </div>
          {ended && view.outcome !== "en-curso" ? (
            <div className={styles.result}>
              <StatusBadge tone={OUTCOME[view.outcome].tone}>{OUTCOME[view.outcome].text}</StatusBadge>
            </div>
          ) : null}
        </div>
        <div className={styles.transport} role="group" aria-label="Control de la simulación">
          {running ? (
            <button type="button" className="btn btn--primary" onClick={() => commit({ ...viewRef.current, status: "pausado" })}>
              Pausar
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                if (ended) reset();
                commit({ ...viewRef.current, status: "corriendo" });
              }}
            >
              {ended ? "Nueva carrera" : view.status === "pausado" ? "Continuar" : "Arrancar"}
            </button>
          )}
          <button type="button" className="btn btn--secondary" disabled={running || ended} onClick={stepOnce}>
            Un paso
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => reset()}>
            Reiniciar
          </button>
          <label className={mz.check}>
            <input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} />
            Mostrar paredes reales
          </label>
          <label className={styles.speed}>
            Pasos por segundo
            <select className="select" value={rate} onChange={(e) => setRate(Number(e.target.value) as (typeof RATES)[number])}>
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="visually-hidden" role="status" aria-live="polite">
          {announce}
        </p>
      </div>

      <aside className={styles.panel} aria-labelledby="maze-config">
        <h2 id="maze-config" className={styles.panelTitle}>
          Configuración
        </h2>
        <p className={styles.note}>Cambiar un parámetro reinicia la carrera.</p>
        <div className="field">
          <label htmlFor="maze-source">Laberinto</label>
          <select
            id="maze-source"
            className="select"
            value={config.source.kind === "gen" ? "gen" : config.source.id}
            onChange={(e) =>
              update({ source: e.target.value === "gen" ? { kind: "gen", size: 8, seed: 4 } : { kind: "preset", id: e.target.value } })
            }
          >
            <option value="gen">Generado al azar (sin ciclos)</option>
            {MAZE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        {config.source.kind === "gen" ? (
          <div className={mz.genRow}>
            <div className="field">
              <label htmlFor="maze-size">Tamaño</label>
              <select
                id="maze-size"
                className="select"
                value={config.source.size}
                onChange={(e) => update({ source: { kind: "gen", size: Number(e.target.value) as (typeof SIZES)[number], seed: (config.source as { seed: number }).seed } })}
              >
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}×{s}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                const s = config.source as { size: (typeof SIZES)[number]; seed: number };
                update({ source: { kind: "gen", size: s.size, seed: s.seed + 1 } });
              }}
            >
              Otro laberinto
            </button>
          </div>
        ) : (
          <p className={styles.note}>{preset?.idea}</p>
        )}
        <fieldset className={mz.algs}>
          <legend>Algoritmo</legend>
          {ALGORITHMS.map((a) => (
            <label key={a.id} className={mz.alg}>
              <input type="radio" name="maze-alg" value={a.id} checked={config.algorithm === a.id} onChange={() => update({ algorithm: a.id })} />
              <span>
                <strong>{a.label}</strong>
                <span className={styles.note}>{a.idea}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className={styles.slider}>
          <label htmlFor="maze-err">Error de cada lectura de sensor</label>
          <div className={styles.sliderRow}>
            <input id="maze-err" type="range" min={0} max={0.2} step={0.01} value={config.sensorError} onChange={(e) => update({ sensorError: Number(e.target.value) })} />
            <output htmlFor="maze-err" className={`${styles.num} ${mz.out}`}>
              {Math.round(config.sensorError * 100)} %
            </output>
          </div>
        </div>
        <div className="field">
          <label htmlFor="maze-samples">Lecturas por decisión (mayoría)</label>
          <select id="maze-samples" className="select" value={config.samples} onChange={(e) => update({ samples: Number(e.target.value) as 1 | 3 | 5 })}>
            <option value={1}>1 lectura</option>
            <option value={3}>3 lecturas</option>
            <option value={5}>5 lecturas</option>
          </select>
        </div>
        {config.sensorError > 0 ? (
          <p className={styles.note}>
            Error efectivo por pared tras votar: <span className="mono">{(effective * 100).toFixed(2)} %</span>
          </p>
        ) : null}
      </aside>

      <section className={styles.readout} aria-labelledby="maze-live">
        <h2 id="maze-live" className={styles.panelTitle}>
          Lo que el robot sensa y decide
        </h2>
        <div className={mz.sensed} aria-label="Sensores de pared">
          {(["left", "front", "right"] as const).map((k) => (
            <div key={k} className={mz.sensor} data-wall={f.sensed[k] || undefined}>
              <span className={styles.note}>{k === "left" ? "Izquierda" : k === "front" ? "Frente" : "Derecha"}</span>
              <strong>{view.metrics.steps === 0 ? "—" : f.sensed[k] ? "Pared" : "Libre"}</strong>
            </div>
          ))}
        </div>
        <dl className={styles.values}>
          <div>
            <dt>Decisión</dt>
            <dd>{view.metrics.steps === 0 ? "—" : ACTION_LABEL[f.action]}</dd>
          </div>
          <div>
            <dt>Movimientos</dt>
            <dd className="mono">{view.metrics.moves}</dd>
          </div>
          <div>
            <dt>Celdas distintas visitadas</dt>
            <dd className="mono">
              {view.metrics.uniqueCells} de {maze.width * maze.height}
            </dd>
          </div>
          <div>
            <dt>Ruta más corta posible</dt>
            <dd className="mono">{view.metrics.optimal ?? "—"} movimientos</dd>
          </div>
        </dl>
      </section>

      <section className={styles.block} aria-labelledby="maze-compare">
        <h2 id="maze-compare" className={styles.panelTitle}>
          Comparar algoritmos en este laberinto
        </h2>
        <p className={styles.note}>Ejecuta los cuatro algoritmos con los mismos sensores y la misma semilla, sin animación.</p>
        <div>
          <button type="button" className="btn btn--secondary" onClick={compare}>
            Comparar ahora
          </button>
        </div>
        {comparison && comparison.key === currentKey ? (
          <div className={styles.tableWrap}>
            <table className="data-table">
              <caption className="visually-hidden">Resultado de cada algoritmo</caption>
              <thead>
                <tr>
                  <th scope="col">Algoritmo</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Movimientos totales</th>
                  <th scope="col">Celdas visitadas</th>
                  <th scope="col">Segunda pasada</th>
                  <th scope="col">Óptimo</th>
                </tr>
              </thead>
              <tbody>
                {comparison.rows.map((r) => (
                  <tr key={r.alg}>
                    <th scope="row">{ALGORITHMS.find((a) => a.id === r.alg)!.label}</th>
                    <td>{r.outcome === "en-curso" ? "—" : OUTCOME[r.outcome].text}</td>
                    <td className="mono">{r.metrics.moves}</td>
                    <td className="mono">{r.metrics.uniqueCells}</td>
                    <td className="mono">{r.metrics.finalRunMoves ?? "—"}</td>
                    <td className="mono">{r.metrics.optimal ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className={styles.block} aria-labelledby="maze-retos">
        <h2 id="maze-retos" className={styles.panelTitle}>
          Retos <span className={styles.count}>{done.size} de {MAZE_CHALLENGES.length}</span>
        </h2>
        <ul className={styles.challenges}>
          {MAZE_CHALLENGES.map((c) => (
            <li key={c.id} className={styles.challenge} data-done={done.has(c.id) || undefined}>
              <div>
                <h3 className={styles.challengeTitle}>{c.title}</h3>
                <p>{c.goal}</p>
                <p className={styles.note}>Pista: {c.hint}</p>
              </div>
              <div className={styles.challengeSide}>
                {done.has(c.id) ? <StatusBadge tone="success">Cumplido</StatusBadge> : <StatusBadge tone="neutral">Pendiente</StatusBadge>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <MazeHistory attempts={attempts} />

      <details className={styles.model}>
        <summary>Modelo, supuestos y límites</summary>
        <ul>
          <li>Cuadrícula discreta: cada paso es una decisión (avanzar una celda, girar 90° o media vuelta). No se simulan giros continuos, derrapes ni tiempos de motor.</li>
          <li>Tres sensores de pared (frente, izquierda, derecha). Con error p, cada lectura se invierte con probabilidad p; con n lecturas por mayoría el error baja según la distribución binomial.</li>
          <li>Si el robot cree que no hay pared y la hay, choca y la carrera termina.</li>
          <li>Los laberintos generados no tienen ciclos (árbol); «Isla» y «Pasillos con atajo» sí, para mostrar cuándo falla el seguidor de pared.</li>
          <li>Son escenarios de aprendizaje; no reproducen arenas ni reglas oficiales de competencia.</li>
        </ul>
      </details>
    </div>
  );
}

function MazeHistory({ attempts }: { attempts: MazeAttempt[] }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <section className={styles.block} aria-labelledby="maze-historial">
      <h2 id="maze-historial" className={styles.panelTitle}>
        Historial de intentos
      </h2>
      {attempts.length === 0 ? (
        <p className={styles.note}>Aún no hay carreras terminadas. Cada carrera se guarda aquí, en este navegador.</p>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className="data-table">
              <caption className="visually-hidden">Carreras terminadas, de la más reciente a la más antigua</caption>
              <thead>
                <tr>
                  <th scope="col">Laberinto</th>
                  <th scope="col">Algoritmo</th>
                  <th scope="col">Sensores</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Movimientos</th>
                  <th scope="col">Celdas</th>
                  <th scope="col">Segunda pasada / óptimo</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td>{mazeName(a.maze)}</td>
                    <td>{ALGORITHMS.find((x) => x.id === a.algorithm)?.label}</td>
                    <td className="mono">
                      {Math.round(a.sensorError * 100)} % × {a.samples}
                    </td>
                    <td>{OUTCOME[a.outcome].text}</td>
                    <td className="mono">{a.metrics.moves}</td>
                    <td className="mono">{a.metrics.uniqueCells}</td>
                    <td className="mono">
                      {a.metrics.finalRunMoves ?? "—"} / {a.metrics.optimal ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {confirm ? (
            <span role="group" aria-label="Confirmar borrado del historial" className={styles.confirm}>
              Se borrarán {attempts.length} carreras de este navegador.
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

const BIT = [1, 2, 4, 8] as const;

/** Laberinto en SVG: paredes reales tenues, mapa del robot en trazo fuerte, visitas sombreadas. */
function MazeView({ maze, view, showTruth }: { maze: Maze; view: View; showTruth: boolean }) {
  const C = 40;
  const P = 6;
  const W = maze.width * C + 2 * P;
  const H = maze.height * C + 2 * P;
  const maxVisits = Math.max(1, ...view.visits);
  const walls = (mask: (i: number) => number, cls: string | undefined) => {
    let d = "";
    for (let y = 0; y < maze.height; y++)
      for (let x = 0; x < maze.width; x++) {
        const m = mask(y * maze.width + x);
        if (m < 0) continue;
        const x0 = P + x * C;
        const y0 = P + y * C;
        // Cada celda dibuja sus 4 lados: una pared compartida se traza dos veces sin efecto visible.
        if (m & BIT[0]) d += `M${x0} ${y0}h${C}`;
        if (m & BIT[1]) d += `M${x0 + C} ${y0}v${C}`;
        if (m & BIT[2]) d += `M${x0} ${y0 + C}h${C}`;
        if (m & BIT[3]) d += `M${x0} ${y0}v${C}`;
      }
    return <path d={d} className={cls} />;
  };
  const f = view.frame;
  const angle = [0, 90, 180, 270][f.dir as Dir];
  const cx = P + f.x * C + C / 2;
  const cy = P + f.y * C + C / 2;
  const pathD = view.path.map((p, i) => `${i ? "L" : "M"}${P + p.x * C + C / 2} ${P + p.y * C + C / 2}`).join("");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={mz.svg}
      role="img"
      aria-label={`Laberinto de ${maze.width} por ${maze.height}. Robot en la columna ${f.x + 1}, fila ${f.y + 1}. Meta en la columna ${maze.goal.x + 1}, fila ${maze.goal.y + 1}.`}
    >
      {view.visits.map((v, i) =>
        v > 0 ? (
          <rect
            key={i}
            x={P + (i % maze.width) * C}
            y={P + Math.floor(i / maze.width) * C}
            width={C}
            height={C}
            className={mz.visit}
            style={{ opacity: 0.12 + 0.5 * (v / maxVisits) }}
          />
        ) : null,
      )}
      <rect x={P + maze.goal.x * C + 6} y={P + maze.goal.y * C + 6} width={C - 12} height={C - 12} rx={4} className={mz.goal} />
      <circle cx={P + maze.start.x * C + C / 2} cy={P + maze.start.y * C + C / 2} r={4} className={mz.start} />
      {showTruth ? walls((i) => maze.walls[i]!, mz.truth) : null}
      {walls((i) => view.known[i]!, mz.known)}
      <path d={pathD} className={mz.trail} />
      <g transform={`translate(${cx} ${cy}) rotate(${angle})`}>
        <path d="M0 -13 L10 10 L0 5 L-10 10 Z" className={mz.robot} />
      </g>
    </svg>
  );
}
