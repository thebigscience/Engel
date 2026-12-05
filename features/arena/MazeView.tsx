/**
 * Vista SVG de un laberinto de simulators/maze.ts. La usan la Arena Maze y los
 * interactivos de lección (features/lesson-engine/interactives-arena.tsx).
 */
import type { Dir, Maze, MazeFrame } from "@/simulators/maze";
import mz from "./maze.module.css";

const BIT = [1, 2, 4, 8] as const;

export interface MazeViewProps {
  maze: Maze;
  frame: Pick<MazeFrame, "x" | "y" | "dir">;
  /** Paredes que conoce el robot por celda (−1 = desconocida). */
  known: readonly number[];
  visits: readonly number[];
  path: readonly { x: number; y: number }[];
  showTruth: boolean;
}

/** Laberinto en SVG: paredes reales tenues, mapa del robot en trazo fuerte, visitas sombreadas. */
export function MazeView({ maze, frame, known, visits, path, showTruth }: MazeViewProps) {
  const C = 40;
  const P = 6;
  const W = maze.width * C + 2 * P;
  const H = maze.height * C + 2 * P;
  const maxVisits = Math.max(1, ...visits);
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
  const f = frame;
  const angle = [0, 90, 180, 270][f.dir as Dir];
  const cx = P + f.x * C + C / 2;
  const cy = P + f.y * C + C / 2;
  const pathD = path.map((p, i) => `${i ? "L" : "M"}${P + p.x * C + C / 2} ${P + p.y * C + C / 2}`).join("");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={mz.svg}
      role="img"
      aria-label={`Laberinto de ${maze.width} por ${maze.height}. Robot en la columna ${f.x + 1}, fila ${f.y + 1}. Meta en la columna ${maze.goal.x + 1}, fila ${maze.goal.y + 1}.`}
    >
      {visits.map((v, i) =>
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
      {walls((i) => known[i]!, mz.known)}
      <path d={pathD} className={mz.trail} />
      <g transform={`translate(${cx} ${cy}) rotate(${angle})`}>
        <path d="M0 -13 L10 10 L0 5 L-10 10 Z" className={mz.robot} />
      </g>
    </svg>
  );
}
