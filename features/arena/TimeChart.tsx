/**
 * Gráfica de series temporales en SVG (sin dependencias). Submuestrea a ≤ 400 puntos y
 * usa un eje Y simétrico cuando se pide, para que el cero (sin error) quede al centro.
 */
import styles from "./arena.module.css";

export interface Series {
  label: string;
  color: string;
  values: readonly number[];
  dashed?: boolean;
}

export function TimeChart({
  title,
  unit,
  t,
  series,
  symmetric = false,
  minSpan = 1,
}: {
  title: string;
  unit: string;
  t: readonly number[];
  series: Series[];
  symmetric?: boolean;
  minSpan?: number;
}) {
  const W = 560;
  const H = 150;
  const PL = 46;
  const PR = 8;
  const PT = 8;
  const PB = 24;
  const tMax = Math.max(5, t.at(-1) ?? 0);
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of series)
    for (const v of s.values) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  if (!Number.isFinite(lo)) {
    lo = -minSpan;
    hi = minSpan;
  }
  if (symmetric) {
    const m = Math.max(minSpan, Math.abs(lo), Math.abs(hi));
    lo = -m;
    hi = m;
  } else if (hi - lo < minSpan) {
    const mid = (hi + lo) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  const x = (v: number) => PL + (v / tMax) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - lo) / (hi - lo)) * (H - PT - PB);
  const stride = Math.max(1, Math.ceil(t.length / 400));
  const path = (vals: readonly number[]) => {
    let d = "";
    for (let i = 0; i < t.length; i += stride) d += `${d ? "L" : "M"}${x(t[i]!).toFixed(1)} ${y(vals[i]!).toFixed(1)}`;
    return d;
  };
  const ticksY = symmetric ? [lo, 0, hi] : [lo, (lo + hi) / 2, hi];
  const stepT = tMax > 30 ? 10 : tMax > 10 ? 5 : 1;
  const ticksT = Array.from({ length: Math.floor(tMax / stepT) + 1 }, (_, i) => i * stepT);
  const fmt = (v: number) => (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(Math.abs(v) >= 1 ? 1 : 2));

  return (
    <figure className={styles.chart}>
      <figcaption className={styles.chartHead}>
        <span className={styles.chartTitle}>
          {title} <span className={styles.unit}>({unit})</span>
        </span>
        <span className={styles.legend}>
          {series.map((s) => (
            <span key={s.label} className={styles.legendItem}>
              <svg width="18" height="8" aria-hidden="true">
                <line x1="0" y1="4" x2="18" y2="4" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dashed ? "4 3" : undefined} />
              </svg>
              {s.label}
            </span>
          ))}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.chartSvg} role="img" aria-label={`${title}: ${series.map((s) => s.label).join(", ")} en ${unit} contra tiempo en segundos`}>
        {ticksY.map((v) => (
          <g key={`y${v}`}>
            <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} className={v === 0 ? styles.axisZero : styles.grid} />
            <text x={PL - 6} y={y(v) + 4} textAnchor="end" className={styles.tick}>
              {fmt(v)}
            </text>
          </g>
        ))}
        {ticksT.map((v) => (
          <text key={`t${v}`} x={x(v)} y={H - 6} textAnchor="middle" className={styles.tick}>
            {v} s
          </text>
        ))}
        {series.map((s) => (
          <path key={s.label} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="1.8" strokeDasharray={s.dashed ? "5 4" : undefined} strokeLinejoin="round" />
        ))}
      </svg>
    </figure>
  );
}
