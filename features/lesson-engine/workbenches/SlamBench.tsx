"use client";
/**
 * Banco de SLAM de cuadrícula: el entorno real, el mapa armado con solo odometría y el mapa de
 * la mejor partícula, recorridos paso a paso. Las paredes de los mapas estimados que no
 * coinciden con el entorno real se marcan en rojo (eso solo lo sabe el simulador, no el robot).
 */
import { useEffect, useMemo, useState } from "react";
import { Chart, type Layer } from "@/features/viz/Chart";
import { ACTION_NAME, DIR_NAME, edgeCount, edgeSegment, isBoundary, runSlam, type Maze, type Pose } from "@/simulators/workbench/grid-slam";
import { LabActions, LabFormula, LabOutputs, LabParam, type ModelLabState } from "../model-lab-core";
import { usePrefersReducedMotion } from "../useReducedMotion";
import w from "./workbench.module.css";

const C = 36;
const M = 6;

function RobotMark({ p, ghost }: { p: Pose; ghost?: boolean }) {
  const cx = M + (p.x + 0.5) * C;
  const cy = M + (p.y + 0.5) * C;
  const r = C * 0.3;
  const rot = p.d * 90;
  return <polygon points={`${cx},${cy - r} ${cx + r * 0.8},${cy + r * 0.7} ${cx - r * 0.8},${cy + r * 0.7}`} transform={`rotate(${rot} ${cx} ${cy})`} className={ghost ? w.robotGhost : w.robot} />;
}

function MazeView({ maze, map, label, pose, ghost, cloud, particles, observed }: { maze: Maze; map: readonly number[] | null; label: string; pose: Pose; ghost?: Pose; cloud?: readonly number[]; particles?: number; observed?: readonly boolean[] }) {
  const W = maze.w * C + 2 * M;
  const H = maze.h * C + 2 * M;
  const edges = Array.from({ length: edgeCount(maze.w, maze.h) }, (_, e) => e);
  const seg = (e: number) => {
    const s = edgeSegment(maze.w, maze.h, e);
    return { x1: M + s.x1 * C, y1: M + s.y1 * C, x2: M + s.x2 * C, y2: M + s.y2 * C };
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={w.svg} role="img" aria-label={label}>
      <rect x={M} y={M} width={maze.w * C} height={maze.h * C} className={w.cellFloor} />
      {cloud && particles
        ? cloud.map((n, i) => (n ? <rect key={i} x={M + (i % maze.w) * C + 2} y={M + Math.floor(i / maze.w) * C + 2} width={C - 4} height={C - 4} className={w.cloud} opacity={0.12 + 0.6 * (n / particles)} /> : null))
        : null}
      {edges.map((e) => {
        const truth = maze.walls[e]!;
        if (!map) return truth ? <line key={e} {...seg(e)} className={w.wall} /> : null;
        const est = isBoundary(maze.w, maze.h, e) ? 1 : map[e]!;
        if (est === 0) return null;
        const wrong = observed?.[e] && est === 1 !== truth;
        if (est === 1) return <line key={e} {...seg(e)} className={wrong ? w.wallWrong : w.wall} />;
        return <line key={e} {...seg(e)} className={wrong ? w.freeWrong : w.free} />;
      })}
      {ghost ? <RobotMark p={ghost} ghost /> : null}
      <RobotMark p={pose} />
    </svg>
  );
}

const where = (p: Pose) => `celda (${p.x + 1}, ${p.y + 1}) mirando al ${DIR_NAME[p.d]}`;

export function SlamBench({ lab }: { lab: ModelLabState }) {
  const v = lab.values;
  const run = useMemo(() => runSlam({ maze: v.maze!, slip: v.slip!, sensorErr: v.sensorErr!, particles: v.particles!, seed: v.seed! }), [v]);
  const last = run.steps.length - 1;
  const [at, setAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const reduced = usePrefersReducedMotion();
  const k = Math.min(last, at ?? last);
  const s = run.steps[k]!;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(
      () =>
        setAt((cur) => {
          const next = (cur ?? 0) + 1;
          if (next >= last) setPlaying(false);
          return Math.min(last, next);
        }),
      reduced ? 600 : 220,
    );
    return () => window.clearInterval(id);
  }, [playing, last, reduced]);

  const errLayers: Layer[] = [
    { kind: "line", id: "odom", label: "Solo odometría", points: run.steps.map((x, i) => ({ x: i, y: Math.abs(x.odom.x - x.truth.x) + Math.abs(x.odom.y - x.truth.y) })), tone: "c1", step: true },
    { kind: "line", id: "slam", label: "SLAM (mejor partícula)", points: run.steps.map((x, i) => ({ x: i, y: Math.abs(x.best.x - x.truth.x) + Math.abs(x.best.y - x.truth.y) })), tone: "c0", step: true },
  ];
  const readings = s.reading.map((wall, d) => `${DIR_NAME[d]}: ${wall ? "pared" : "libre"}`).join(", ");
  const action = s.action ? `${ACTION_NAME[s.action]}${s.action === "F" ? (s.slipped ? " (patinó: no cambió de celda)" : " (avanzó)") : ""}` : "inicio";
  const ids = ["maze", "slip", "sensorErr", "particles", "seed"].filter((id) => lab.config.show.includes(id));

  return (
    <div className={w.bench}>
      <div className={w.panels}>
        <section className={w.panel} aria-labelledby={`${lab.uid}-real`}>
          <p id={`${lab.uid}-real`} className={w.panelTitle}>
            Entorno real
          </p>
          <MazeView maze={run.maze} map={null} pose={s.truth} label={`Laberinto real. El robot está en la ${where(s.truth)}.`} />
          <p className={w.panelNote}>Solo lo conoce el simulador.</p>
        </section>
        <section className={w.panel} aria-labelledby={`${lab.uid}-odom`}>
          <p id={`${lab.uid}-odom`} className={w.panelTitle}>
            Mapa con solo odometría
          </p>
          <MazeView maze={run.maze} map={s.odomMap} pose={s.odom} ghost={s.truth} observed={run.observed} label={`Mapa armado con la odometría. El robot cree estar en la ${where(s.odom)}.`} />
          <p className={w.panelNote}>Cada avance contado se suma, aunque la rueda haya patinado.</p>
        </section>
        <section className={w.panel} aria-labelledby={`${lab.uid}-slam`}>
          <p id={`${lab.uid}-slam`} className={w.panelTitle}>
            Mapa SLAM
          </p>
          <MazeView maze={run.maze} map={s.slamMap} pose={s.best} ghost={s.truth} cloud={s.cloud} particles={v.particles} observed={run.observed} label={`Mapa de la mejor partícula. Estima la ${where(s.best)}. Las celdas sombreadas muestran dónde están las ${v.particles} partículas.`} />
          <p className={w.panelNote}>Sombra: dónde están las partículas. Contorno punteado: posición real.</p>
        </section>
      </div>

      <div className={w.footer}>
        <div className={w.timeline}>
          <button type="button" className="btn btn--ghost" onClick={() => (setPlaying(false), setAt(0))}>
            Inicio
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => (setPlaying(false), setAt(Math.max(0, k - 1)))} disabled={k <= 0}>
            Anterior
          </button>
          <input type="range" min={0} max={last} step={1} value={k} onChange={(e) => (setPlaying(false), setAt(Number(e.target.value)))} aria-label="Paso del recorrido" aria-valuetext={`Paso ${k} de ${last}`} />
          <button type="button" className="btn btn--ghost" onClick={() => (setPlaying(false), setAt(Math.min(last, k + 1)))} disabled={k >= last}>
            Siguiente
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            aria-pressed={playing}
            onClick={() => {
              if (!playing && k >= last) setAt(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pausar" : "Reproducir"}
          </button>
        </div>
        <p className={w.status} aria-live={playing ? "off" : "polite"}>
          Paso {k} de {last}: {action}. Lecturas: {readings}. Partículas efectivas: {Math.round(s.ess)} de {v.particles}
          {s.resampled ? " (se remuestrea)" : ""}.
        </p>
        <p className={w.panelNote}>En rojo, lo que el mapa estimado tiene mal: línea gruesa, una pared que no existe; punteada, un paso libre donde sí hay pared.</p>
      </div>

      <Chart
        title="Error de pose en cada paso"
        layers={errLayers}
        x={{ label: "paso" }}
        y={{ label: "error", unit: "celdas" }}
        cursor={k}
        summary={`Error medio: odometría ${run.poseErrOdom.toFixed(2)} celdas, SLAM ${run.poseErrSlam.toFixed(2)} celdas.`}
      />

      <LabOutputs lab={lab} />

      {ids.length ? (
        <div className={w.groups}>
          <fieldset className={w.group}>
            <legend>Ensayo</legend>
            {ids.map((id) => (
              <LabParam key={id} lab={lab} id={id} />
            ))}
          </fieldset>
        </div>
      ) : null}

      <div className={w.footer}>
        <LabActions lab={lab} />
      </div>
      <LabFormula lab={lab} />
    </div>
  );
}
