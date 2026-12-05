/**
 * Metas de los interactivos de lección que usan los simuladores de las arenas:
 * - line-tuner: ajustar un controlador de seguidor de línea (simulators/line-follower.ts).
 * - maze-explorer: elegir el algoritmo de navegación (simulators/maze.ts).
 * Funciones puras compartidas por la interfaz, el validador y las pruebas. Cada meta del
 * sintonizador declara una configuración de referencia; el validador la ejecuta para
 * garantizar que la meta se puede cumplir con los controles de la interfaz.
 */
import { MAZE_PRESETS } from "@/features/arena/maze-presets";
import { DEFAULT_ROBOT, DEFAULT_SIM, runLineSim, type ControllerKind, type Frame, type Metrics, type Outcome } from "@/simulators/line-follower";
import { createMazeRun, type MazeAlgorithm, type MazeOutcome } from "@/simulators/maze";
import { TRACKS, type TrackId } from "@/simulators/track";

// ---------------------------------------------------------------------------
// Sintonizador de seguidor de línea

export const LINE_TUNER = {
  kp: { min: 0, max: 0.6, step: 0.01 },
  kd: { min: 0, max: 0.04, step: 0.001 },
  /** Corrección fija del controlador binario (m/s), la misma que la Arena Line por defecto. */
  bangSpeed: 0.3,
} as const;

export const TUNER_KINDS: readonly ControllerKind[] = ["binario", "P", "PD"];

export interface TunerSetting {
  kind: ControllerKind;
  kp: number;
  kd: number;
}

export interface LineTunerGoal {
  track: TrackId;
  baseSpeed: number;
  kinds: ControllerKind[];
  /** Desviación media máxima (cm), o null si basta con completar la pista. */
  maxMeanDevCm: number | null;
  reference: TunerSetting | null;
}

const isTrack = (v: unknown): v is TrackId => typeof v === "string" && v in TRACKS;
const isKind = (v: unknown): v is ControllerKind => typeof v === "string" && (TUNER_KINDS as readonly string[]).includes(v);

export function readLineTunerGoal(config: Record<string, unknown>): LineTunerGoal | null {
  const kinds = Array.isArray(config.kinds) ? config.kinds.filter(isKind) : [];
  if (!isTrack(config.track) || kinds.length === 0) return null;
  const base = typeof config.baseSpeed === "number" && config.baseSpeed > 0 && config.baseSpeed <= DEFAULT_ROBOT.maxSpeed ? config.baseSpeed : null;
  if (base === null) return null;
  const ref = config.reference as Partial<TunerSetting> | undefined;
  const reference =
    ref && isKind(ref.kind) && typeof ref.kp === "number" && typeof ref.kd === "number" ? { kind: ref.kind, kp: ref.kp, kd: ref.kd } : null;
  return {
    track: config.track,
    baseSpeed: base,
    kinds,
    maxMeanDevCm: typeof config.maxMeanDevCm === "number" ? config.maxMeanDevCm : null,
    reference,
  };
}

/** Un valor está en la rejilla del deslizador (para que la referencia sea alcanzable). */
export function onGrid(value: number, range: { min: number; max: number; step: number }): boolean {
  if (value < range.min - 1e-9 || value > range.max + 1e-9) return false;
  const k = (value - range.min) / range.step;
  return Math.abs(k - Math.round(k)) < 1e-6;
}

export interface TunerResult {
  outcome: Exclude<Outcome, "en-curso">;
  metrics: Metrics;
  telemetry: Frame[];
  ok: boolean;
  /** Motivo legible cuando no se cumple la meta. */
  reason: string | null;
}

export function lineTunerRun(goal: LineTunerGoal, s: TunerSetting): TunerResult {
  const r = runLineSim(
    TRACKS[goal.track](),
    { kind: s.kind, kp: s.kp, ki: 0, kd: s.kind === "PD" ? s.kd : 0, bangSpeed: LINE_TUNER.bangSpeed },
    { ...DEFAULT_ROBOT, baseSpeed: goal.baseSpeed },
    DEFAULT_SIM,
  );
  const outcome = r.outcome as TunerResult["outcome"];
  let reason: string | null = null;
  if (!goal.kinds.includes(s.kind)) reason = "este reto no permite ese controlador";
  else if (outcome !== "completado") reason = OUTCOME_REASON[outcome];
  else if (goal.maxMeanDevCm !== null && r.metrics.meanAbsDeviationCm >= goal.maxMeanDevCm)
    reason = `completó la pista, pero la desviación media es de ${r.metrics.meanAbsDeviationCm.toFixed(2)} cm`;
  return { outcome, metrics: r.metrics, telemetry: r.telemetry, ok: reason === null, reason };
}

const OUTCOME_REASON: Record<Exclude<Outcome, "en-curso" | "completado">, string> = {
  "fuera-de-pista": "el robot se salió de la pista",
  "linea-perdida": "el robot perdió la línea",
  "tiempo-agotado": "se acabó el tiempo",
};

/** La referencia existe, cabe en los controles y cumple la meta. */
export function lineTunerReferenceWorks(goal: LineTunerGoal): boolean {
  const ref = goal.reference;
  if (!ref || !goal.kinds.includes(ref.kind)) return false;
  if (!onGrid(ref.kp, LINE_TUNER.kp) || !onGrid(ref.kd, LINE_TUNER.kd)) return false;
  return lineTunerRun(goal, ref).ok;
}

// ---------------------------------------------------------------------------
// Explorador de laberintos

export const MAZE_EXPLORER_ALGORITHMS: readonly MazeAlgorithm[] = ["mano-izquierda", "mano-derecha", "dfs", "dfs-luego-bfs"];

export interface MazeExplorerGoal {
  maze: string;
  algorithms: MazeAlgorithm[];
  /** «meta»: llegar; «ruta-optima»: terminar con una pasada igual a la ruta más corta. */
  target: "meta" | "ruta-optima";
  maxSteps: number;
}

const isAlgorithm = (v: unknown): v is MazeAlgorithm => typeof v === "string" && (MAZE_EXPLORER_ALGORITHMS as readonly string[]).includes(v);

export function readMazeExplorerGoal(config: Record<string, unknown>): MazeExplorerGoal | null {
  const algorithms = Array.isArray(config.algorithms) ? config.algorithms.filter(isAlgorithm) : [];
  if (typeof config.maze !== "string" || !MAZE_PRESETS.some((p) => p.id === config.maze) || algorithms.length === 0) return null;
  const target = config.target === "ruta-optima" ? "ruta-optima" : config.target === "meta" ? "meta" : null;
  if (!target) return null;
  const maxSteps = typeof config.maxSteps === "number" && config.maxSteps > 0 ? Math.floor(config.maxSteps) : 400;
  return { maze: config.maze, algorithms, target, maxSteps };
}

export function buildPresetMaze(id: string) {
  return (MAZE_PRESETS.find((p) => p.id === id) ?? MAZE_PRESETS[0]!).build();
}

export interface MazeReplayStep {
  x: number;
  y: number;
  dir: 0 | 1 | 2 | 3;
  phase: string;
  known: number[];
  visits: number[];
}

export interface MazeExplorerResult {
  outcome: Exclude<MazeOutcome, "en-curso">;
  metrics: { steps: number; uniqueCells: number; moves: number; optimal: number | null; finalRunMoves: number | null };
  /** Estado inicial más un estado por paso, para reproducir la ejecución. */
  replay: MazeReplayStep[];
  ok: boolean;
}

export function mazeExplorerRun(goal: MazeExplorerGoal, algorithm: MazeAlgorithm): MazeExplorerResult {
  const run = createMazeRun(buildPresetMaze(goal.maze), algorithm, { seed: 3, maxSteps: goal.maxSteps });
  const snap = (): MazeReplayStep => ({ x: run.frame.x, y: run.frame.y, dir: run.frame.dir, phase: run.frame.phase, known: [...run.known], visits: [...run.visits] });
  const replay = [snap()];
  while (run.outcome === "en-curso") {
    run.step();
    replay.push(snap());
  }
  const metrics = run.metrics();
  const outcome = run.outcome as MazeExplorerResult["outcome"];
  const reached = outcome === "meta";
  const ok =
    goal.algorithms.includes(algorithm) &&
    reached &&
    (goal.target === "meta" || (metrics.finalRunMoves !== null && metrics.finalRunMoves === metrics.optimal));
  return { outcome, metrics, replay, ok };
}

export function mazeExplorerSolutions(goal: MazeExplorerGoal): MazeAlgorithm[] {
  return goal.algorithms.filter((a) => mazeExplorerRun(goal, a).ok);
}
