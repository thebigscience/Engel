/**
 * Gráfica de capas para simuladores y bancos de trabajo.
 *
 * Una gráfica es una lista de capas sobre ejes compartidos: líneas (continuas, punteadas o
 * escalonadas), puntos, bandas (p. ej. ±2σ), líneas de referencia horizontales y marcas
 * verticales (eventos como «aparece la carga»), más un cursor opcional para recorrer un
 * ensayo paso a paso. No anima nada: la gráfica cambia solo cuando cambian los datos.
 *
 * Accesibilidad: el SVG lleva un resumen en `aria-label` y la tabla «Ver datos» ofrece los
 * valores muestreados para quien no puede leer la gráfica.
 */
import type { ReactNode } from "react";
import v from "./viz.module.css";

export interface XY {
  x: number;
  y: number;
}

export type Tone = "c0" | "c1" | "c2" | "c3" | "c4" | "muted";

export type Layer =
  | { kind: "line"; id: string; label: string; points: readonly XY[]; tone: Tone; dashed?: boolean; step?: boolean; width?: number }
  | { kind: "dots"; id: string; label: string; points: readonly XY[]; tone: Tone }
  | { kind: "band"; id: string; label: string; lower: readonly XY[]; upper: readonly XY[]; tone: Tone }
  | { kind: "hline"; id: string; label: string; y: number; tone: Tone }
  | { kind: "vline"; id: string; label: string; x: number; tone: Tone };

export interface Axis {
  label: string;
  unit?: string;
  domain?: [number, number];
}

export interface ChartTable {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
}

const W = 560;
const PAD = { l: 52, r: 14, t: 12, b: 40 };

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) ?? raw;
  const out: number[] = [];
  for (let t = Math.ceil(min / step) * step; t <= max + step * 1e-6; t += step) out.push(Number(t.toFixed(10)));
  return out;
}

export const fmtNum = (n: number, digits = 2) => (Number.isFinite(n) ? (Number(n.toFixed(digits)) || 0).toLocaleString("es-MX", { maximumFractionDigits: digits }) : "—");

function extent(layers: readonly Layer[], axis: "x" | "y"): [number, number] {
  const vals: number[] = [];
  for (const l of layers) {
    if (l.kind === "line" || l.kind === "dots") for (const p of l.points) vals.push(p[axis]);
    else if (l.kind === "band") for (const p of [...l.lower, ...l.upper]) vals.push(p[axis]);
    else if (l.kind === "hline" && axis === "y") vals.push(l.y);
    else if (l.kind === "vline" && axis === "x") vals.push(l.x);
  }
  const finite = vals.filter(Number.isFinite);
  if (!finite.length) return [0, 1];
  let a = Math.min(...finite);
  let b = Math.max(...finite);
  if (a === b) {
    a -= 1;
    b += 1;
  }
  return [a, b];
}

const unit = (a: Axis) => (a.unit ? ` (${a.unit})` : "");

export function Chart({
  title,
  layers,
  x,
  y,
  height = 220,
  cursor,
  summary,
  table,
  footer,
}: {
  title: string;
  layers: readonly Layer[];
  x: Axis;
  y: Axis;
  height?: number;
  /** Posición x del cursor (paso actual), si se recorre el ensayo. */
  cursor?: number;
  /** Lo que muestra la gráfica en una o dos frases (se suma al aria-label). */
  summary?: string;
  table?: ChartTable;
  footer?: ReactNode;
}) {
  const H = height;
  const [x0, xEnd] = x.domain ?? extent(layers, "x");
  const x1 = xEnd === x0 ? x0 + 1 : xEnd;
  let [y0, y1] = y.domain ?? extent(layers, "y");
  if (!y.domain) {
    const pad = (y1 - y0) * 0.06;
    y0 -= pad;
    y1 += pad;
  }
  if (y1 === y0) y1 = y0 + 1;
  const sx = (t: number) => PAD.l + ((t - x0) / (x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (t: number) => H - PAD.b - ((Math.min(y1, Math.max(y0, t)) - y0) / (y1 - y0)) * (H - PAD.t - PAD.b);
  const path = (pts: readonly XY[], step = false) =>
    pts
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
      .map((p, i) => (i === 0 ? `M${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}` : step ? `H${sx(p.x).toFixed(1)}V${sy(p.y).toFixed(1)}` : `L${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`))
      .join("");
  const xt = niceTicks(x0, x1);
  const yt = niceTicks(y0, y1);
  const named = layers.filter((l) => l.label);
  const label = `${title}. ${summary ?? ""} Eje horizontal: ${x.label}${unit(x)}; eje vertical: ${y.label}${unit(y)}. Series: ${named.map((l) => l.label).join(", ")}.`;
  return (
    <figure className={v.chart}>
      <figcaption className={v.title}>{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={v.svg}>
        {yt.map((t) => (
          <g key={`y${t}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className={v.grid} />
            <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" className={v.tick}>
              {fmtNum(t, 3)}
            </text>
          </g>
        ))}
        {xt.map((t) => (
          <text key={`x${t}`} x={sx(t)} y={H - PAD.b + 16} textAnchor="middle" className={v.tick}>
            {fmtNum(t, 3)}
          </text>
        ))}
        <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} className={v.axis} />
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} className={v.axis} />
        <text x={(PAD.l + W - PAD.r) / 2} y={H - 6} textAnchor="middle" className={v.axisLabel}>
          {x.label}
          {unit(x)}
        </text>
        <text x={12} y={(PAD.t + H - PAD.b) / 2} textAnchor="middle" transform={`rotate(-90 12 ${(PAD.t + H - PAD.b) / 2})`} className={v.axisLabel}>
          {y.label}
          {unit(y)}
        </text>
        {layers.map((l) => {
          switch (l.kind) {
            case "band": {
              const up = l.upper.filter((p) => Number.isFinite(p.y));
              const lo = [...l.lower].filter((p) => Number.isFinite(p.y)).reverse();
              if (!up.length) return null;
              const d = `${path(up)}${lo.map((p) => `L${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join("")}Z`;
              return <path key={l.id} d={d} className={`${v.band} ${v[l.tone]}`} />;
            }
            case "line":
              return <path key={l.id} d={path(l.points, l.step)} className={`${v.line} ${v[l.tone]} ${l.dashed ? v.dashed : ""}`} style={l.width ? { strokeWidth: l.width } : undefined} />;
            case "dots":
              return (
                <g key={l.id} className={v[l.tone]}>
                  {l.points.map((p, i) => (Number.isFinite(p.y) ? <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={2.6} className={v.dot} /> : null))}
                </g>
              );
            case "hline":
              return <line key={l.id} x1={PAD.l} x2={W - PAD.r} y1={sy(l.y)} y2={sy(l.y)} className={`${v.line} ${v.dashed} ${v[l.tone]}`} />;
            case "vline":
              return (
                <g key={l.id} className={v[l.tone]}>
                  <line x1={sx(l.x)} x2={sx(l.x)} y1={PAD.t} y2={H - PAD.b} className={v.marker} />
                  {l.label ? (
                    <text x={sx(l.x) + 4} y={H - PAD.b - 6} className={v.markerLabel}>
                      {l.label}
                    </text>
                  ) : null}
                </g>
              );
          }
        })}
        {cursor !== undefined && Number.isFinite(cursor) ? <line x1={sx(cursor)} x2={sx(cursor)} y1={PAD.t} y2={H - PAD.b} className={v.cursor} /> : null}
      </svg>
      <ul className={v.legend} aria-hidden="true">
        {layers
          .filter((l) => l.kind !== "vline" && l.label)
          .map((l) => (
            <li key={l.id} className={v[l.tone]}>
              <i className={l.kind === "dots" ? v.keyDot : l.kind === "band" ? v.keyBand : l.kind === "hline" || (l.kind === "line" && l.dashed) ? v.keyDashed : v.key} />
              {l.label}
            </li>
          ))}
      </ul>
      {table ? <DataTable table={table} /> : null}
      {footer}
    </figure>
  );
}

export function DataTable({ table }: { table: ChartTable }) {
  return (
    <details className={v.data}>
      <summary>Ver datos</summary>
      <div className={v.tableWrap} role="region" tabIndex={0} aria-label={table.caption}>
        <table>
          <caption>{table.caption}</caption>
          <thead>
            <tr>
              {table.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Toma cada n-ésimo punto (y siempre el último) para dibujar o tabular sin saturar. */
export function thin<T>(xs: readonly T[], max: number): T[] {
  if (xs.length <= max) return [...xs];
  const every = Math.ceil(xs.length / max);
  const out = xs.filter((_, i) => i % every === 0);
  if (out.at(-1) !== xs.at(-1)) out.push(xs.at(-1)!);
  return out;
}
