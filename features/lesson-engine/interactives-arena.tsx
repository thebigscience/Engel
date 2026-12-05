"use client";
/**
 * Interactivos de lección que usan los simuladores de las arenas:
 * - line-tuner: elegir controlador y ganancias y probarlos en una pista
 *   (simulators/line-follower.ts, el mismo modelo de la Arena Line).
 * - maze-explorer: elegir un algoritmo de navegación y ver cómo explora un laberinto
 *   (simulators/maze.ts, el mismo modelo de la Arena Maze).
 * El veredicto lo dan las funciones puras de lib/lessons/interactive-goals-arena.ts.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MazeView } from "@/features/arena/MazeView";
import { TimeChart } from "@/features/arena/TimeChart";
import { Slider, fmt } from "@/features/labs/controls";
import labs from "@/features/labs/labs.module.css";
import {
  LINE_TUNER,
  buildPresetMaze,
  lineTunerRun,
  mazeExplorerRun,
  readLineTunerGoal,
  readMazeExplorerGoal,
  type MazeExplorerResult,
  type TunerResult,
  type TunerSetting,
} from "@/lib/lessons/interactive-goals-arena";
import type { InteractiveBlock } from "@/lib/lessons/types";
import type { ControllerKind } from "@/simulators/line-follower";
import type { MazeAlgorithm } from "@/simulators/maze";
import { TRACKS } from "@/simulators/track";
import { Meter, Shell, statusText, useDesign } from "./interactives-design";
import { usePrefersReducedMotion } from "./useReducedMotion";
import styles from "./engine.module.css";

const KIND_LABEL: Record<ControllerKind, string> = {
  binario: "Binario (todo o nada)",
  P: "Proporcional (P)",
  PD: "Proporcional-derivativo (PD)",
  PID: "PID",
};

const LINE_OUTCOME: Record<TunerResult["outcome"], string> = {
  completado: "Completó la pista",
  "fuera-de-pista": "Se salió de la pista",
  "linea-perdida": "Perdió la línea",
  "tiempo-agotado": "Tiempo agotado",
};

function Unavailable() {
  return <p className={styles.muted}>Este interactivo no está disponible: su configuración no es válida.</p>;
}

// ---------------------------------------------------------------------------

export function LineTuner({ block }: { block: InteractiveBlock }) {
  const goal = useMemo(() => readLineTunerGoal(block.config), [block.config]);
  if (!goal) return <Unavailable />;
  return <LineTunerInner block={block} goal={goal} />;
}

function LineTunerInner({ block, goal }: { block: InteractiveBlock; goal: NonNullable<ReturnType<typeof readLineTunerGoal>> }) {
  const id = useId();
  const d = useDesign(block);
  const track = useMemo(() => TRACKS[goal.track](), [goal.track]);
  const [setting, setSetting] = useState<TunerSetting>({ kind: goal.kinds[0]!, kp: 0.1, kd: 0.005 });
  const [result, setResult] = useState<TunerResult | null>(null);

  const change = (patch: Partial<TunerSetting>) => {
    const next = { ...setting, ...patch };
    setSetting(next);
    setResult(null);
    d.touch({ controlador: next.kind, kp: next.kp, kd: next.kd });
  };

  function run() {
    const r = lineTunerRun(goal, setting);
    setResult(r);
    const m = r.metrics;
    d.submit(
      r.ok,
      `${setting.kind};kp:${setting.kp};kd:${setting.kd};${r.outcome};media:${m.meanAbsDeviationCm.toFixed(3)}`,
      r.ok ? `${LINE_OUTCOME[r.outcome]} con desviación media de ${fmt(m.meanAbsDeviationCm, 2)} cm.` : `Todavía no: ${r.reason}.`,
      { controlador: setting.kind, kp: setting.kp, kd: setting.kd },
    );
  }

  // Vista de la pista: escala uniforme para no deformar las curvas.
  const W = 320;
  const pad = 12;
  const b = track.bounds;
  const H = Math.round(Math.min(260, Math.max(130, (W - 2 * pad) * ((b.maxY - b.minY) / (b.maxX - b.minX)) + 2 * pad)));
  const scale = Math.min((W - 2 * pad) / (b.maxX - b.minX), (H - 2 * pad) / (b.maxY - b.minY));
  const ox = (W - (b.maxX - b.minX) * scale) / 2;
  const oy = (H - (b.maxY - b.minY) * scale) / 2;
  const X = (x: number) => ox + (x - b.minX) * scale;
  const Y = (y: number) => H - (oy + (y - b.minY) * scale);
  const tape = track.points.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join("") + (track.closed ? "Z" : "");
  const poses = result?.telemetry.map((f) => f.pose) ?? [];
  const trail = poses.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join("");
  const end = poses.at(-1);

  const kinds = goal.kinds;
  const m = result?.metrics;

  return (
    <Shell
      controls={
        <>
          <p className={styles.muted}>
            Pista «{track.name}» · velocidad base {fmt(goal.baseSpeed, 2)} m/s
            {goal.maxMeanDevCm !== null ? ` · desviación media menor de ${fmt(goal.maxMeanDevCm, 2)} cm` : ""}
          </p>
          {kinds.length > 1 ? (
            <div className={styles.field}>
              <label htmlFor={`${id}-kind`}>Controlador</label>
              <select id={`${id}-kind`} className="select" value={setting.kind} onChange={(e) => change({ kind: e.target.value as ControllerKind })}>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className={styles.muted}>Controlador: {KIND_LABEL[setting.kind]}</p>
          )}
          {setting.kind === "binario" ? (
            <p className={styles.muted}>
              Corrige siempre con ±{fmt(LINE_TUNER.bangSpeed, 1)} m/s cuando el error pasa de 0.2 cm; no tiene ganancias que ajustar.
            </p>
          ) : (
            <Slider
              id={`${id}-kp`}
              label="Kp"
              unit="(m/s)/cm"
              min={LINE_TUNER.kp.min}
              max={LINE_TUNER.kp.max}
              step={LINE_TUNER.kp.step}
              value={setting.kp}
              onChange={(v) => change({ kp: v })}
            />
          )}
          {setting.kind === "PD" ? (
            <Slider
              id={`${id}-kd`}
              label="Kd"
              unit="(m/s)/(cm/s)"
              min={LINE_TUNER.kd.min}
              max={LINE_TUNER.kd.max}
              step={LINE_TUNER.kd.step}
              value={setting.kd}
              onChange={(v) => change({ kd: v })}
            />
          ) : null}
          <button type="button" className="btn btn--primary" onClick={run}>
            Probar en la pista
          </button>
        </>
      }
      view={
        <>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className={labs.svg}
            role="img"
            aria-label={
              result
                ? `Pista ${track.name}: ${LINE_OUTCOME[result.outcome].toLowerCase()}; desviación media ${fmt(result.metrics.meanAbsDeviationCm, 2)} cm.`
                : `Pista ${track.name}, todavía sin recorrido.`
            }
          >
            <path d={tape} className={styles.trackTape} />
            {trail ? <path d={trail} className={styles.robotPath} /> : null}
            <circle cx={X(track.start.x)} cy={Y(track.start.y)} r={4} className={labs.part} />
            {end ? <circle cx={X(end.x)} cy={Y(end.y)} r={5} className={result?.outcome === "completado" ? labs.partAccent : styles.crashDot} /> : null}
          </svg>
          <Meter
            items={[
              { label: "Resultado", value: result ? LINE_OUTCOME[result.outcome] : "—", over: result ? result.outcome !== "completado" : false },
              { label: "Tiempo", value: m ? `${fmt(m.time, 2)} s` : "—" },
              {
                label: "Desviación media",
                value: m ? `${fmt(m.meanAbsDeviationCm, 2)} cm` : "—",
                over: m && goal.maxMeanDevCm !== null ? m.meanAbsDeviationCm >= goal.maxMeanDevCm : false,
              },
              { label: "Desviación máxima", value: m ? `${fmt(m.maxAbsDeviationCm, 2)} cm` : "—" },
            ]}
          />
          {result ? (
            <TimeChart
              title="Error medido en la barra de sensores"
              unit="cm"
              t={result.telemetry.map((f) => f.t)}
              symmetric
              series={[{ label: "Error", color: "var(--action)", values: result.telemetry.map((f) => f.error) }]}
            />
          ) : null}
        </>
      }
      status={statusText(d.checked, d.achieved, "Meta cumplida.", `Todavía no: ${result?.reason ?? "prueba otros valores"}.`)}
    />
  );
}

// ---------------------------------------------------------------------------

const ALGORITHM_LABEL: Record<MazeAlgorithm, { label: string; idea: string }> = {
  "mano-izquierda": { label: "Mano izquierda", idea: "Si puede gira a la izquierda; si no, sigue recto; si no, a la derecha; si no, media vuelta." },
  "mano-derecha": { label: "Mano derecha", idea: "Igual, pero prefiere la derecha." },
  dfs: { label: "Exploración DFS", idea: "Entra a celdas no visitadas y retrocede cuando no quedan; recuerda lo que vio." },
  "dfs-luego-bfs": { label: "DFS + ruta BFS", idea: "Explora todo, vuelve a la salida y recorre la ruta más corta de su mapa." },
};

const MAZE_OUTCOME: Record<MazeExplorerResult["outcome"], string> = {
  meta: "Llegó a la meta",
  choque: "Chocó con una pared",
  "sin-salida": "Exploró todo sin encontrar la meta",
  "limite-de-pasos": "Se agotaron los pasos",
};

export function MazeExplorer({ block }: { block: InteractiveBlock }) {
  const goal = useMemo(() => readMazeExplorerGoal(block.config), [block.config]);
  if (!goal) return <Unavailable />;
  return <MazeExplorerInner block={block} goal={goal} />;
}

function MazeExplorerInner({ block, goal }: { block: InteractiveBlock; goal: NonNullable<ReturnType<typeof readMazeExplorerGoal>> }) {
  const id = useId();
  const d = useDesign(block);
  const reduced = usePrefersReducedMotion();
  const maze = useMemo(() => buildPresetMaze(goal.maze), [goal.maze]);
  const [algorithm, setAlgorithm] = useState<MazeAlgorithm>(goal.algorithms[0]!);
  const [result, setResult] = useState<MazeExplorerResult | null>(null);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  const finishRef = useRef<() => void>(() => {});
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function pick(a: MazeAlgorithm) {
    cancelAnimationFrame(raf.current);
    setPlaying(false);
    setAlgorithm(a);
    setResult(null);
    setShown(0);
    d.touch({ algoritmo: a });
  }

  function run() {
    cancelAnimationFrame(raf.current);
    const r = mazeExplorerRun(goal, algorithm);
    const last = r.replay.length - 1;
    setResult(r);
    const m = r.metrics;
    const finish = () => {
      cancelAnimationFrame(raf.current);
      setShown(last);
      setPlaying(false);
      const optimal = goal.target === "ruta-optima" && r.outcome === "meta" && m.finalRunMoves === null ? " Llegó, pero no garantiza la ruta más corta." : "";
      d.submit(
        r.ok,
        `${algorithm};${r.outcome};pasos:${m.steps};segunda:${m.finalRunMoves ?? "-"}`,
        r.ok ? `${MAZE_OUTCOME[r.outcome]} en ${m.steps} pasos.` : `${MAZE_OUTCOME[r.outcome]}.${optimal}`,
        { algoritmo: algorithm, pasos: m.steps },
      );
    };
    finishRef.current = finish;
    if (reduced) {
      finish();
      return;
    }
    setPlaying(true);
    setShown(0);
    const duration = Math.min(4000, last * 40);
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setShown(Math.round(p * last));
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else finish();
    };
    raf.current = requestAnimationFrame(tick);
  }

  const replay = useMemo(() => result?.replay ?? [], [result]);
  const at = replay[Math.min(shown, replay.length - 1)];
  const path = useMemo(() => replay.slice(0, shown + 1).map((s) => ({ x: s.x, y: s.y })), [replay, shown]);
  const empty = useMemo(() => maze.walls.map(() => -1), [maze]);
  const frame = at ?? { x: maze.start.x, y: maze.start.y, dir: maze.start.dir };
  const done = result !== null && !playing;
  const m = result?.metrics;

  const ko =
    result && result.outcome === "meta" && goal.target === "ruta-optima"
      ? "Todavía no: llegó, pero nada garantiza que esa sea la ruta más corta. Prueba otro algoritmo."
      : `Todavía no: ${result ? MAZE_OUTCOME[result.outcome].toLowerCase() : "prueba otro algoritmo"}.`;

  return (
    <Shell
      controls={
        <>
          <fieldset className={styles.algoPicker}>
            <legend>Algoritmo</legend>
            {goal.algorithms.map((a) => (
              <label key={a} className={styles.algoOption}>
                <input type="radio" name={`${id}-algo`} value={a} checked={algorithm === a} onChange={() => pick(a)} />
                <span>
                  <strong>{ALGORITHM_LABEL[a].label}</strong>
                  <span className={styles.muted}>{ALGORITHM_LABEL[a].idea}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <button type="button" className="btn btn--primary" onClick={run} disabled={playing}>
            Ejecutar
          </button>
          {playing ? (
            <button type="button" className="btn btn--ghost" onClick={() => finishRef.current()}>
              Ver el resultado
            </button>
          ) : null}
        </>
      }
      view={
        <>
          <MazeView
            maze={maze}
            frame={frame}
            known={at?.known ?? empty}
            visits={at?.visits ?? maze.walls.map(() => 0)}
            path={path}
            showTruth
          />
          <p className={styles.muted}>Trazo fuerte: paredes que el robot ya sensó. Trazo tenue: paredes reales. Cuadro verde: meta.</p>
          <Meter
            items={[
              { label: "Resultado", value: done && result ? MAZE_OUTCOME[result.outcome] : playing ? "Explorando…" : "—", over: done && result ? result.outcome !== "meta" : false },
              { label: "Pasos", value: done && m ? String(m.steps) : "—" },
              { label: "Celdas visitadas", value: done && m ? String(m.uniqueCells) : "—" },
              { label: "Ruta más corta", value: done && m && m.optimal !== null ? `${m.optimal} celdas` : "—" },
              { label: "Segunda pasada", value: done && m ? (m.finalRunMoves !== null ? `${m.finalRunMoves} celdas` : "no hace") : "—" },
            ]}
          />
        </>
      }
      status={done ? statusText(d.checked, d.achieved, "Meta cumplida.", ko) : d.achieved ? "Ya lograste este objetivo; puedes seguir explorando." : ""}
    />
  );
}
