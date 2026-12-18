/**
 * Representaciones visuales del laboratorio `model-lab`. Cada dibujo usa SOLO los parámetros
 * y los datos `draw` que calcula el modelo: si el modelo cambia, el dibujo cambia con él.
 * Los dibujos son estáticos (sin animación continua); describen su estado en `aria-label`.
 */
import { useEffect, useRef } from "react";
import type { Model, ModelResult, Params, SeriesSpec } from "@/simulators/models";
import s from "./model-lab.module.css";

type DrawData = NonNullable<ModelResult["draw"]>;
const n = (d: DrawData | undefined, k: string, fallback = 0): number => {
  const v = d?.[k];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
};
const b = (d: DrawData | undefined, k: string): boolean => d?.[k] === true;
const arr = (d: DrawData | undefined, k: string): number[] => {
  const v = d?.[k];
  return Array.isArray(v) ? v.filter((x) => Number.isFinite(x)) : [];
};
const fmt = (v: number, digits = 1) => v.toLocaleString("es-MX", { maximumFractionDigits: digits });

// ---------------------------------------------------------------------------
// Gráficas
// ---------------------------------------------------------------------------

function niceTicks(min: number, max: number, count = 5): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

const SERIES_CLASS = [s.s0, s.s1, s.s2, s.s3];

export function XYChart({ series, scatter = false, title }: { series: SeriesSpec[]; scatter?: boolean; title: string }) {
  const pts = series.flatMap((x) => x.points).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (pts.length === 0) return null;
  const W = 360;
  const H = 220;
  const L = 48;
  const R = 12;
  const T = 12;
  const B = 40;
  const x0 = Math.min(...pts.map((p) => p.x));
  let x1 = Math.max(...pts.map((p) => p.x));
  let y0 = Math.min(...pts.map((p) => p.y));
  let y1 = Math.max(...pts.map((p) => p.y));
  if (x1 === x0) x1 = x0 + 1;
  if (y1 === y0) {
    y0 -= 1;
    y1 += 1;
  }
  const pad = (y1 - y0) * 0.06;
  y0 -= pad;
  y1 += pad;
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y: number) => H - B - ((y - y0) / (y1 - y0)) * (H - T - B);
  const first = series[0]!;
  const xt = niceTicks(x0, x1);
  const yt = niceTicks(y0, y1);
  const path = (sp: SeriesSpec) => {
    const p = sp.points.filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
    if (!sp.step) return p.map((q, i) => `${i ? "L" : "M"}${sx(q.x).toFixed(1)},${sy(q.y).toFixed(1)}`).join("");
    return p.map((q, i) => (i ? `H${sx(q.x).toFixed(1)}V${sy(q.y).toFixed(1)}` : `M${sx(q.x).toFixed(1)},${sy(q.y).toFixed(1)}`)).join("");
  };
  const unit = (u: string) => (u ? ` (${u})` : "");
  return (
    <figure className={s.chart}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${title}: ${series.map((x) => x.label).join(", ")}; eje horizontal ${first.xLabel}${unit(first.xUnit)}, eje vertical ${first.yLabel}${unit(first.yUnit)}.`}
      >
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} className={s.grid} />
            <text x={L - 6} y={sy(v) + 4} textAnchor="end" className={s.tick}>
              {fmt(v, 3)}
            </text>
          </g>
        ))}
        {xt.map((v) => (
          <text key={`x${v}`} x={sx(v)} y={H - B + 16} textAnchor="middle" className={s.tick}>
            {fmt(v, 3)}
          </text>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} className={s.axis} />
        <line x1={L} x2={L} y1={T} y2={H - B} className={s.axis} />
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className={s.axisLabel}>
          {first.xLabel}
          {unit(first.xUnit)}
        </text>
        <text x={12} y={(T + H - B) / 2} textAnchor="middle" transform={`rotate(-90 12 ${(T + H - B) / 2})`} className={s.axisLabel}>
          {first.yLabel}
          {unit(first.yUnit)}
        </text>
        {series.map((sp, i) =>
          scatter && !sp.reference ? (
            <g key={sp.id} className={SERIES_CLASS[i % 4]}>
              {sp.points.map((p, j) =>
                i % 2 ? <rect key={j} x={sx(p.x) - 3} y={sy(p.y) - 3} width={6} height={6} className={s.mark} /> : <circle key={j} cx={sx(p.x)} cy={sy(p.y)} r={3.2} className={s.mark} />,
              )}
            </g>
          ) : (
            <path key={sp.id} d={path(sp)} className={`${s.line} ${SERIES_CLASS[i % 4]} ${sp.reference ? s.ref : ""}`} />
          ),
        )}
      </svg>
      {series.length > 1 ? (
        <figcaption className={s.legend}>
          {series.map((sp, i) => (
            <span key={sp.id} className={SERIES_CLASS[i % 4]}>
              <i className={sp.reference ? s.keyRef : scatter ? (i % 2 ? s.keySquare : s.keyDot) : s.key} aria-hidden="true" />
              {sp.label}
            </span>
          ))}
        </figcaption>
      ) : null}
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Escenas físicas
// ---------------------------------------------------------------------------

function Frame({ label, children, h = 200 }: { label: string; children: React.ReactNode; h?: number }) {
  return (
    <svg viewBox={`0 0 360 ${h}`} role="img" aria-label={label} className={s.scene}>
      {children}
    </svg>
  );
}

function Wheel({ d }: { d: DrawData | undefined }) {
  const dia = n(d, "d", 6);
  const r = Math.max(10, Math.min(72, dia * 6));
  const circ = Math.PI * dia;
  const len = Math.min(320, circ * 6);
  // El suelo deja espacio debajo para la flecha y su texto: así nunca tapan la rueda.
  const ground = 152;
  return (
    <Frame label={`Rueda de ${fmt(dia)} cm de diámetro: una vuelta avanza ${fmt(circ)} cm.`}>
      <line x1={20} x2={340} y1={ground} y2={ground} className={s.ground} />
      <circle cx={20 + r} cy={ground - r} r={r} className={s.part} />
      {[0, 60, 120].map((a) => (
        <line
          key={a}
          x1={20 + r - r * Math.cos((a * Math.PI) / 180)}
          y1={ground - r - r * Math.sin((a * Math.PI) / 180)}
          x2={20 + r + r * Math.cos((a * Math.PI) / 180)}
          y2={ground - r + r * Math.sin((a * Math.PI) / 180)}
          className={s.thin}
        />
      ))}
      <line x1={20 + r} x2={20 + r + len} y1={ground + 14} y2={ground + 14} className={s.arrow} markerEnd="url(#ml-arrow)" />
      <text x={20 + r + len / 2} y={ground + 38} textAnchor="middle" className={s.label}>
        1 vuelta = {fmt(circ)} cm
      </text>
      <Defs />
    </Frame>
  );
}

function Gears({ d }: { d: DrawData | undefined }) {
  const z1 = Math.max(4, n(d, "z1", 12));
  const z2 = Math.max(4, n(d, "z2", 36));
  const k = 140 / (z1 + z2);
  const r1 = Math.max(8, z1 * k * 0.5);
  const r2 = Math.max(8, z2 * k * 0.5);
  const cy = 100;
  const c1 = 40 + r1;
  const c2 = c1 + r1 + r2;
  const teeth = (cx: number, r: number, z: number) =>
    Array.from({ length: Math.min(60, Math.round(z)) }, (_, i) => {
      const a = (i / Math.min(60, Math.round(z))) * 2 * Math.PI;
      return <line key={i} x1={cx + r * Math.cos(a)} y1={cy + r * Math.sin(a)} x2={cx + (r + 5) * Math.cos(a)} y2={cy + (r + 5) * Math.sin(a)} className={s.thin} />;
    });
  return (
    <Frame label={`Dos ruedas dentadas: entrada de ${fmt(z1, 0)} y salida de ${fmt(z2, 0)}; la grande gira ${fmt(z2 / z1, 2)} veces más lento.`}>
      <circle cx={c1} cy={cy} r={r1} className={s.part} />
      {teeth(c1, r1, z1)}
      <circle cx={c2} cy={cy} r={r2} className={s.partAlt} />
      {teeth(c2, r2, z2)}
      <circle cx={c1} cy={cy} r={3} className={s.dot} />
      <circle cx={c2} cy={cy} r={3} className={s.dot} />
      <text x={c1} y={cy + r1 + 22} textAnchor="middle" className={s.label}>
        entrada
      </text>
      <text x={Math.min(330, c2)} y={Math.min(196, cy + r2 + 22)} textAnchor="middle" className={s.label}>
        salida
      </text>
    </Frame>
  );
}

function Lever({ d }: { d: DrawData | undefined }) {
  const r = n(d, "r", 10);
  const F = n(d, "F", 5);
  const turns = b(d, "turns");
  const x = 60 + Math.min(260, r * 10);
  return (
    <Frame label={`Fuerza de ${fmt(F)} N aplicada a ${fmt(r)} cm del eje. ${turns ? "Logra girar." : "No logra girar."}`}>
      <Defs />
      <polygon points="60,130 50,150 70,150" className={s.partAlt} />
      <line x1={60} x2={330} y1={128} y2={128} className={s.beam} />
      <circle cx={60} cy={128} r={4} className={s.dot} />
      <line x1={x} x2={x} y1={50} y2={122} className={turns ? s.arrowOk : s.arrow} markerEnd="url(#ml-arrow)" />
      <text x={x} y={42} textAnchor="middle" className={s.label}>
        {fmt(F)} N
      </text>
      <line x1={60} x2={x} y1={170} y2={170} className={s.thin} />
      <text x={(60 + x) / 2} y={188} textAnchor="middle" className={s.label}>
        {fmt(r)} cm
      </text>
    </Frame>
  );
}

function Ramp({ d }: { d: DrawData | undefined }) {
  const ang = Math.max(0, Math.min(60, n(d, "angle", 10)));
  const slips = b(d, "slips");
  const a = (ang * Math.PI) / 180;
  const x0 = 30;
  const y0 = 180;
  const len = 300;
  const x1 = x0 + len * Math.cos(a);
  const y1 = y0 - len * Math.sin(a);
  const mx = x0 + 0.55 * len * Math.cos(a);
  const my = y0 - 0.55 * len * Math.sin(a);
  return (
    <Frame label={`Rampa de ${fmt(ang, 0)}°. ${slips ? "Las ruedas patinan." : "El robot sube."}`}>
      <polygon points={`${x0},${y0} ${x1},${y1} ${x1},${y0}`} className={s.surface} />
      <g transform={`translate(${mx} ${my}) rotate(${-ang})`}>
        <rect x={-26} y={-28} width={52} height={20} rx={4} className={slips ? s.partBad : s.part} />
        <circle cx={-14} cy={-6} r={6} className={s.dot} />
        <circle cx={14} cy={-6} r={6} className={s.dot} />
      </g>
      <text x={x0 + 40} y={y0 - 6} className={s.label}>
        {fmt(ang, 0)}°
      </text>
    </Frame>
  );
}

function Tip({ d }: { d: DrawData | undefined }) {
  const ang = Math.max(-45, Math.min(45, n(d, "angle", 0)));
  const x = n(d, "x", 0);
  const h = n(d, "h", 5);
  const tips = b(d, "tips");
  const k = 6;
  return (
    <Frame label={`Centro de masa a ${fmt(h)} cm de altura y ${fmt(x)} cm del centro, en una pendiente de ${fmt(ang, 0)}°. ${tips ? "Se vuelca." : "Se mantiene estable."}`}>
      <g transform={`translate(180 160) rotate(${-ang})`}>
        <line x1={-160} x2={160} y1={0} y2={0} className={s.ground} />
        <rect x={-60} y={-Math.max(30, h * k + 12)} width={120} height={Math.max(30, h * k + 12) - 8} rx={6} className={tips ? s.partBad : s.part} />
        <circle cx={-48} cy={-6} r={8} className={s.dot} />
        <circle cx={48} cy={-6} r={8} className={s.dot} />
        <circle cx={x * k} cy={-h * k} r={6} className={s.cog} />
      </g>
      <line
        x1={180 + x * k * Math.cos((ang * Math.PI) / 180) - h * k * Math.sin((ang * Math.PI) / 180)}
        y1={160 - h * k * Math.cos((ang * Math.PI) / 180) - x * k * Math.sin((ang * Math.PI) / 180)}
        x2={180 + x * k * Math.cos((ang * Math.PI) / 180) - h * k * Math.sin((ang * Math.PI) / 180)}
        y2={196}
        className={s.plumb}
      />
    </Frame>
  );
}

function RobotPath({ d }: { d: DrawData | undefined }) {
  const p = arr(d, "path");
  const pts: [number, number][] = [];
  for (let i = 0; i + 1 < p.length; i += 2) pts.push([p[i]!, p[i + 1]!]);
  if (pts.length < 2) {
    const len = n(d, "len", 100);
    return (
      <Frame label={`Trayecto recto de ${fmt(len)} cm.`}>
        <Defs />
        <line x1={20} x2={340} y1={100} y2={100} className={s.ground} />
        <line x1={20} x2={20 + Math.min(320, Math.max(10, len * 1.5))} y1={100} y2={100} className={s.arrowOk} markerEnd="url(#ml-arrow)" />
        <text x={20} y={86} className={s.label}>
          {fmt(len)} cm
        </text>
      </Frame>
    );
  }
  const tr = arr(d, "track");
  const trackPts: [number, number][] = [];
  for (let i = 0; i + 1 < tr.length; i += 2) trackPts.push([tr[i]!, tr[i + 1]!]);
  const box = arr(d, "box");
  const all = [
    ...pts,
    ...trackPts,
    ...(box.length === 4
      ? ([
          [box[0]!, box[1]!],
          [box[0]! + box[2]!, box[1]! + box[3]!],
        ] as [number, number][])
      : []),
  ];
  const xs = all.map((q) => q[0]);
  const ys = all.map((q) => q[1]);
  const span = Math.max(1e-6, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const k = 170 / span;
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const X = (x: number) => 180 + (x - cx) * k;
  const Y = (y: number) => 100 - (y - cy) * k;
  const last = pts[pts.length - 1]!;
  const prev = pts[Math.max(0, pts.length - 3)]!;
  const th = Math.hypot(last[0] - prev[0], last[1] - prev[1]) > 1e-6 ? Math.atan2(last[1] - prev[1], last[0] - prev[0]) : n(d, "heading", 0);
  return (
    <Frame label={`Trayectoria del robot${trackPts.length ? " sobre la pista" : ""}: termina en (${fmt(last[0])}, ${fmt(last[1])}) cm.`}>
      {trackPts.length ? <polyline points={trackPts.map((q) => `${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join(" ")} className={s.tape} style={{ strokeWidth: Math.max(2, 1.9 * k) }} /> : null}
      {box.length === 4 ? <rect x={X(box[0]!)} y={Y(box[1]! + box[3]!)} width={box[2]! * k} height={box[3]! * k} className={s.partBad} /> : null}
      <polyline points={pts.map((q) => `${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join(" ")} className={s.path} />
      <circle cx={X(pts[0]![0])} cy={Y(pts[0]![1])} r={4} className={s.dot} />
      <g transform={`translate(${X(last[0])} ${Y(last[1])}) rotate(${(-th * 180) / Math.PI})`}>
        <polygon points="10,0 -7,-7 -7,7" className={s.part} />
      </g>
    </Frame>
  );
}

function Motor({ d }: { d: DrawData | undefined }) {
  const rpm = n(d, "rpm", 0);
  return (
    <Frame label={`Motor girando a ${fmt(rpm, 0)} rpm.`}>
      <rect x={70} y={60} width={150} height={80} rx={10} className={s.part} />
      <rect x={220} y={92} width={60} height={16} className={s.partAlt} />
      <text x={145} y={106} textAnchor="middle" className={s.big}>
        {fmt(rpm, 0)} rpm
      </text>
    </Frame>
  );
}

function Water({ d }: { d: DrawData | undefined }) {
  const V = n(d, "V", 5);
  const R = n(d, "R", 100);
  const I = n(d, "I", 0);
  const hl = 30 + Math.min(120, V * 8);
  const pipe = Math.max(2, Math.min(22, 2200 / Math.max(R, 1)));
  return (
    <Frame label={`Analogía del agua: diferencia de altura ${fmt(V)} (voltaje), tubo de grosor según la resistencia ${fmt(R, 0)} Ω, flujo ${fmt(I)} mA.`}>
      <rect x={30} y={180 - hl} width={70} height={hl} className={s.water} />
      <rect x={30} y={20} width={70} height={160} className={s.tank} />
      <rect x={260} y={150} width={70} height={30} className={s.water} />
      <rect x={260} y={20} width={70} height={160} className={s.tank} />
      <rect x={100} y={176 - pipe} width={160} height={pipe} className={s.water} />
      <text x={180} y={150 - pipe} textAnchor="middle" className={s.label}>
        {fmt(I)} mA
      </text>
    </Frame>
  );
}

function LedScene({ d }: { d: DrawData | undefined }) {
  const I = n(d, "I", 0);
  const over = b(d, "over");
  const glow = Math.max(0, Math.min(1, I / 20));
  return (
    <Frame label={over ? `Corriente de ${fmt(I)} mA: el LED se dañaría.` : `Corriente de ${fmt(I)} mA: el LED brilla al ${fmt(glow * 100, 0)} % de su corriente típica.`}>
      <circle cx={180} cy={90} r={30 + glow * 40} className={s.halo} style={{ opacity: over ? 0 : glow * 0.7 }} />
      <path d="M160 120 V80 a20 20 0 0 1 40 0 V120 Z" className={over ? s.partBad : s.led} style={{ opacity: 0.35 + glow * 0.65 }} />
      <line x1={170} x2={170} y1={120} y2={175} className={s.thin} />
      <line x1={190} x2={190} y1={120} y2={165} className={s.thin} />
      {over ? (
        <text x={180} y={30} textAnchor="middle" className={s.bad}>
          Corriente excesiva
        </text>
      ) : null}
    </Frame>
  );
}

function Bulbs({ d, p }: { d: DrawData | undefined; p: Params }) {
  const count = Math.max(1, Math.min(4, Math.round(n(d, "n", 2))));
  const parallel = n(d, "mode", p.mode ?? 0) === 1;
  const P = n(d, "P", 0);
  const glow = Math.max(0.1, Math.min(1, P));
  return (
    <Frame label={`${count} focos en ${parallel ? "paralelo" : "serie"}; cada uno recibe ${fmt(P, 2)} de la potencia de un foco solo.`}>
      {Array.from({ length: count }, (_, i) => {
        const x = parallel ? 180 : 70 + i * (220 / Math.max(1, count - 1 || 1));
        const y = parallel ? 40 + i * (130 / Math.max(1, count - 1 || 1)) : 100;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={20} className={s.halo} style={{ opacity: glow * 0.7 }} />
            <circle cx={x} cy={y} r={12} className={s.led} style={{ opacity: 0.3 + glow * 0.7 }} />
          </g>
        );
      })}
      <text x={20} y={190} className={s.label}>
        {parallel ? "Paralelo: cada foco tiene su propio camino" : "Serie: un solo camino para todos"}
      </text>
    </Frame>
  );
}

function BatteryScene({ d }: { d: DrawData | undefined }) {
  const lvl = Math.max(0, Math.min(100, n(d, "level", 100)));
  const cells = Math.round(n(d, "n", 1));
  return (
    <Frame label={`Batería${cells > 1 ? ` de ${cells} celdas` : ""} con ${fmt(lvl, 0)} % de carga representada.`}>
      <rect x={80} y={60} width={190} height={80} rx={8} className={s.tank} />
      <rect x={270} y={85} width={12} height={30} className={s.partAlt} />
      <rect x={86} y={66} width={(178 * lvl) / 100} height={68} rx={4} className={lvl < 20 ? s.partBad : s.water} />
      <text x={175} y={108} textAnchor="middle" className={s.big}>
        {fmt(lvl, 0)} %
      </text>
    </Frame>
  );
}

function Spectrum({ d, p }: { d: DrawData | undefined; p: Params }) {
  const nm = n(d, "nm", p.nm ?? 550);
  const x = (v: number) => 20 + ((v - 300) / (1100 - 300)) * 320;
  return (
    <Frame label={`Longitud de onda ${fmt(nm, 0)} nm en el espectro de 300 a 1100 nm; el ojo ve de 380 a 750 nm.`} h={130}>
      <defs>
        <linearGradient id="ml-spec" x1="0" x2="1">
          <stop offset="0" stopColor="#7a3cff" />
          <stop offset="0.25" stopColor="#2f6bff" />
          <stop offset="0.45" stopColor="#1fae5a" />
          <stop offset="0.65" stopColor="#f2c200" />
          <stop offset="1" stopColor="#e0302b" />
        </linearGradient>
      </defs>
      <rect x={20} y={40} width={320} height={30} className={s.tank} />
      <rect x={x(380)} y={40} width={x(750) - x(380)} height={30} fill="url(#ml-spec)" />
      <text x={(x(750) + 340) / 2} y={60} textAnchor="middle" className={s.label}>
        infrarrojo
      </text>
      <text x={(20 + x(380)) / 2} y={60} textAnchor="middle" className={s.label}>
        UV
      </text>
      <line x1={x(nm)} x2={x(nm)} y1={28} y2={82} className={s.marker} />
      <text x={x(nm)} y={100} textAnchor="middle" className={s.label}>
        {fmt(nm, 0)} nm
      </text>
    </Frame>
  );
}

function IrSensor({ d }: { d: DrawData | undefined }) {
  const rho = Math.max(0, Math.min(1, n(d, "rho", 0.8)));
  const h = n(d, "h", 3);
  const light = Math.max(0, Math.min(1, n(d, "light", 0.5)));
  const y = 40 + Math.min(130, h * 9);
  const gray = Math.round(30 + rho * 200);
  return (
    <Frame label={`Sensor a ${fmt(h)} mm de una superficie que refleja ${fmt(rho * 100, 0)} %; el receptor recibe ${fmt(light * 100, 0)} % de la señal máxima.`}>
      <rect x={110} y={14} width={140} height={26} rx={4} className={s.part} />
      <circle cx={150} cy={40} r={8} className={s.partAlt} />
      <circle cx={210} cy={40} r={8} className={s.partAlt} />
      <rect x={40} y={y} width={280} height={190 - y} fill={`rgb(${gray},${gray},${gray})`} className={s.surfaceLine} />
      <line x1={150} y1={48} x2={180} y2={y} className={s.beamIr} />
      <line x1={180} y1={y} x2={210} y2={48} className={s.beamIr} style={{ opacity: 0.2 + light * 0.8 }} />
      <text x={258} y={32} className={s.label}>
        emisor · receptor
      </text>
    </Frame>
  );
}

function Lamp({ d }: { d: DrawData | undefined }) {
  const dist = n(d, "d", 50);
  const x = 40 + Math.min(280, dist * 2.8);
  return (
    <Frame label={`Sensor de luz a ${fmt(dist, 0)} cm de la lámpara.`}>
      <circle cx={40} cy={100} r={18} className={s.led} />
      <line x1={58} x2={x - 10} y1={100} y2={100} className={s.beamIr} />
      <rect x={x - 10} y={88} width={20} height={24} rx={3} className={s.part} />
      <text x={(40 + x) / 2} y={84} textAnchor="middle" className={s.label}>
        {fmt(dist, 0)} cm
      </text>
    </Frame>
  );
}

function Sound({ d }: { d: DrawData | undefined }) {
  const dist = n(d, "d", 50);
  const x = 60 + Math.min(270, dist * 1.3);
  return (
    <Frame label={`Pulso de ultrasonido hacia una pared a ${fmt(dist, 0)} cm y su eco.`}>
      <rect x={20} y={80} width={40} height={40} rx={4} className={s.part} />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${70 + i * 18} 80 q 10 20 0 40`} className={s.wave} />
      ))}
      <rect x={x} y={30} width={14} height={140} className={s.partAlt} />
      <line x1={60} x2={x} y1={150} y2={150} className={s.thin} />
      <text x={(60 + x) / 2} y={168} textAnchor="middle" className={s.label}>
        {fmt(dist, 0)} cm
      </text>
    </Frame>
  );
}

function Cone({ d }: { d: DrawData | undefined }) {
  const half = n(d, "half", 15);
  const dist = n(d, "d", 50);
  const off = n(d, "off", 0);
  const k = 2.6;
  const X = 30 + Math.min(300, dist * k);
  const t = Math.tan((half * Math.PI) / 180);
  const seen = Math.abs(off) <= dist * t;
  return (
    <Frame label={`Haz de ±${fmt(half, 0)}°; objeto a ${fmt(dist, 0)} cm y ${fmt(off, 0)} cm a un lado: ${seen ? "dentro del haz" : "fuera del haz"}.`}>
      <polygon points={`30,100 ${30 + 320},${100 - 320 * t} ${30 + 320},${100 + 320 * t}`} className={s.coneFill} />
      <rect x={14} y={90} width={16} height={20} className={s.part} />
      <circle cx={X} cy={100 - off * k} r={7} className={seen ? s.cog : s.partBad} />
    </Frame>
  );
}

function Camera({ d }: { d: DrawData | undefined }) {
  const h = n(d, "h", 10);
  const tilt = n(d, "tilt", 30);
  const fov = n(d, "fov", 60);
  const k = 6;
  const cy = 190 - Math.min(160, h * k);
  const a1 = ((tilt - fov / 2) * Math.PI) / 180;
  const a2 = ((tilt + fov / 2) * Math.PI) / 180;
  const reach = (a: number) => (a > 0.02 ? Math.min(330, 30 + (h * k) / Math.tan(a)) : 340);
  return (
    <Frame label={`Cámara a ${fmt(h)} cm de altura, inclinada ${fmt(tilt, 0)}° hacia abajo, con campo de visión de ${fmt(fov, 0)}°.`}>
      <line x1={10} x2={350} y1={190} y2={190} className={s.ground} />
      <polygon points={`30,${cy} ${reach(a2)},190 ${reach(a1)},${a1 > 0.02 ? 190 : cy + 340 * Math.tan(a1)}`} className={s.coneFill} />
      <rect x={18} y={cy - 8} width={24} height={16} rx={3} className={s.part} />
    </Frame>
  );
}

function Pose({ d }: { d: DrawData | undefined }) {
  const scale = n(d, "scale", 100);
  const k = 80 / Math.max(1e-6, scale);
  const X = (x: number) => 180 + x * k;
  const Y = (y: number) => 100 - y * k;
  const x = n(d, "x");
  const y = n(d, "y");
  const th = n(d, "th");
  const has = (key: string) => typeof d?.[key] === "number";
  return (
    <Frame label={`Marco de referencia: robot en (${fmt(x)}, ${fmt(y)}) con orientación ${fmt((th * 180) / Math.PI, 0)}°${has("px") ? `; punto en (${fmt(n(d, "px"))}, ${fmt(n(d, "py"))})` : ""}.`}>
      <Defs />
      <line x1={20} x2={340} y1={100} y2={100} className={s.grid} />
      <line x1={180} x2={180} y1={10} y2={190} className={s.grid} />
      <g transform={`translate(${X(x)} ${Y(y)}) rotate(${(-th * 180) / Math.PI})`}>
        <line x1={0} y1={0} x2={30} y2={0} className={s.arrowOk} markerEnd="url(#ml-arrow)" />
        <line x1={0} y1={0} x2={0} y2={-30} className={s.arrow} markerEnd="url(#ml-arrow)" />
        <rect x={-10} y={-10} width={20} height={20} rx={4} className={s.part} />
      </g>
      {has("mx") ? <line x1={X(x)} y1={Y(y)} x2={X(n(d, "mx"))} y2={Y(n(d, "my"))} className={s.plumb} /> : null}
      {has("px") ? <circle cx={X(n(d, "px"))} cy={Y(n(d, "py"))} r={5} className={s.cog} /> : null}
    </Frame>
  );
}

function Arm({ d }: { d: DrawData | undefined }) {
  const l1 = n(d, "l1", 12);
  const l2 = n(d, "l2", 10);
  const q1 = n(d, "q1");
  const q2 = n(d, "q2");
  const k = 150 / Math.max(1, (l1 + l2) * 1.1);
  const bx = 180;
  const by = 170;
  const ex = bx + l1 * k * Math.cos(q1);
  const ey = by - l1 * k * Math.sin(q1);
  const px = ex + l2 * k * Math.cos(q1 + q2);
  const py = ey - l2 * k * Math.sin(q1 + q2);
  const hasT = typeof d?.tx === "number";
  return (
    <Frame label={`Brazo de dos eslabones; la pinza está en (${fmt((px - bx) / k)}, ${fmt((by - py) / k)}) cm.`}>
      <circle cx={bx} cy={by} r={(l1 + l2) * k} className={s.reach} />
      <line x1={20} x2={340} y1={by} y2={by} className={s.ground} />
      <line x1={bx} y1={by} x2={ex} y2={ey} className={s.link} />
      <line x1={ex} y1={ey} x2={px} y2={py} className={s.link2} />
      <circle cx={bx} cy={by} r={6} className={s.dot} />
      <circle cx={ex} cy={ey} r={5} className={s.dot} />
      <circle cx={px} cy={py} r={5} className={s.cog} />
      {hasT ? <path d={`M${bx + n(d, "tx") * k - 7} ${by - n(d, "ty") * k}h14M${bx + n(d, "tx") * k} ${by - n(d, "ty") * k - 7}v14`} className={s.target} /> : null}
    </Frame>
  );
}

function Defs() {
  return (
    <defs>
      <marker id="ml-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" className={s.arrowHead} />
      </marker>
    </defs>
  );
}

// ---------------------------------------------------------------------------
// Cuadrícula, imagen, código, estructuras, clasificación y diagramas
// ---------------------------------------------------------------------------

const CELL_CLASS: Record<number, string | undefined> = {
  1: s.cWall,
  2: s.cVisited,
  3: s.cFrontier,
  4: s.cPath,
  5: s.cStart,
  6: s.cGoal,
  7: s.cCurrent,
  8: s.cUnknown,
  9: s.cHidden,
  10: s.cRobot,
};
const CELL_NAME: Record<number, string> = {
  1: "pared",
  2: "visitada",
  3: "frontera",
  4: "ruta",
  5: "inicio",
  6: "meta",
  7: "actual",
  8: "desconocida",
  9: "obstáculo descubierto",
  10: "robot",
};

function GridScene({ d }: { d: DrawData | undefined }) {
  const w = n(d, "w", 1);
  const h = n(d, "h", 1);
  const cells = arr(d, "cells");
  const costs = arr(d, "costs");
  const labels = arr(d, "labels");
  const size = Math.min(320 / w, 220 / h);
  const counts = new Map<number, number>();
  cells.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1));
  const legend = [...counts.keys()].filter((c) => CELL_NAME[c]).sort((a, b) => a - b);
  return (
    <figure className={s.chart}>
      <svg viewBox={`0 0 ${w * size} ${h * size}`} role="img" aria-label={`Cuadrícula de ${w} × ${h}: ${legend.map((c) => `${counts.get(c)} ${CELL_NAME[c]}`).join(", ")}.`} className={s.scene}>
        {cells.map((c, i) => {
          const x = (i % w) * size;
          const y = Math.floor(i / w) * size;
          const label = labels[i] !== undefined && labels[i]! >= 0 && c !== 1 ? String(labels[i]) : costs[i] !== undefined && costs[i]! > 1 && c !== 1 ? String(costs[i]) : "";
          return (
            <g key={i}>
              <rect x={x} y={y} width={size} height={size} className={`${s.cell} ${CELL_CLASS[c] ?? ""}`} />
              {c === 10 ? <circle cx={x + size / 2} cy={y + size / 2} r={size * 0.3} className={s.cog} /> : null}
              {label ? (
                <text x={x + size / 2} y={y + size / 2 + 4} textAnchor="middle" className={s.cellText}>
                  {label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <figcaption className={s.legend}>
        {legend.map((c) => (
          <span key={c}>
            <i className={`${s.keySquare} ${s.cellKey} ${CELL_CLASS[c] ?? ""}`} aria-hidden="true" />
            {CELL_NAME[c]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

function PixelCanvas({ w, h, data, channels, label }: { w: number; h: number; data: number[]; channels: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const [r, g, bl] = channels === 3 ? [data[3 * i] ?? 0, data[3 * i + 1] ?? 0, data[3 * i + 2] ?? 0] : [data[i] ?? 0, data[i] ?? 0, data[i] ?? 0];
      img.data.set([r, g, bl, 255], 4 * i);
    }
    ctx.putImageData(img, 0, 0);
  }, [w, h, data, channels]);
  return <canvas ref={ref} width={w} height={h} className={s.pixels} role="img" aria-label={label} />;
}

function Overlay({ d, w, h }: { d: DrawData | undefined; w: number; h: number }) {
  const pts = arr(d, "pts");
  const rect = arr(d, "rect");
  const lines = arr(d, "lines");
  const poly = arr(d, "poly");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={s.overlay} aria-hidden="true" preserveAspectRatio="none">
      {rect.length >= 4
        ? Array.from({ length: Math.floor(rect.length / 4) }, (_, i) => <rect key={i} x={rect[4 * i]} y={rect[4 * i + 1]} width={rect[4 * i + 2]} height={rect[4 * i + 3]} className={s.ovRect} />)
        : null}
      {lines.length >= 4 ? <line x1={lines[0]} y1={lines[1]} x2={lines[2]} y2={lines[3]} className={s.ovLine} /> : null}
      {poly.length >= 6 ? <polygon points={poly.join(" ")} className={s.ovRect} /> : null}
      {Array.from({ length: Math.floor(pts.length / 2) }, (_, i) => (
        <path key={i} d={`M${pts[2 * i]! - 1.6} ${pts[2 * i + 1]}h3.2M${pts[2 * i]} ${pts[2 * i + 1]! - 1.6}v3.2`} className={s.ovPoint} />
      ))}
    </svg>
  );
}

function ImageScene({ d }: { d: DrawData | undefined }) {
  const w = n(d, "w", 1);
  const h = n(d, "h", 1);
  const a = arr(d, "a");
  const b = arr(d, "b");
  return (
    <div className={s.images}>
      <figure>
        <div className={s.pixelBox}>
          <PixelCanvas w={w} h={h} data={a} channels={n(d, "ac", 3)} label={`Imagen original de ${w} × ${h} píxeles.`} />
          {b.length ? null : <Overlay d={d} w={w} h={h} />}
        </div>
        <figcaption>Original</figcaption>
      </figure>
      {b.length ? (
        <figure>
          <div className={s.pixelBox}>
            <PixelCanvas w={w} h={h} data={b} channels={n(d, "bc", 1)} label={`Resultado de la operación, ${w} × ${h} píxeles.`} />
            <Overlay d={d} w={w} h={h} />
          </div>
          <figcaption>Resultado</figcaption>
        </figure>
      ) : null}
    </div>
  );
}

function CodeScene({ d }: { d: DrawData | undefined }) {
  const code = typeof d?.code === "string" ? d.code.split("\n") : [];
  const line = n(d, "line", -1);
  const vars = typeof d?.vars === "string" && d.vars ? d.vars.split("|") : [];
  const consoleText = typeof d?.console === "string" ? d.console : "";
  const stack = typeof d?.stack === "string" && d.stack ? d.stack.split("|") : [];
  const lang = d?.lang === "python" ? "Python" : d?.lang === "git" ? "Git" : "Arduino C++";
  return (
    <div className={s.codeView}>
      {/* Región desplazable: se enfoca con Tab para recorrerla con las flechas. */}
      <pre className={s.code} role="region" tabIndex={0} aria-label={`Programa en ${lang}; línea activa ${line + 1}.`}>
        {code.map((l, i) => (
          <span key={i} className={i === line ? s.codeActive : undefined} aria-current={i === line ? "step" : undefined}>
            <span className={s.lineNo} aria-hidden="true">
              {i + 1}
            </span>
            {l || " "}
            {"\n"}
          </span>
        ))}
      </pre>
      <div className={s.memory}>
        <p className={s.memTitle}>Memoria</p>
        {vars.length ? (
          <table className={s.varTable}>
            <tbody>
              {vars.map((v) => {
                const [k, ...rest] = v.split("=");
                return (
                  <tr key={v}>
                    <th scope="row">{k}</th>
                    <td>{rest.join("=")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className={s.muted}>Sin variables todavía.</p>
        )}
        {stack.length ? (
          <>
            <p className={s.memTitle}>Pila de llamadas</p>
            <ol className={s.stack} reversed>
              {[...stack].reverse().map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ol>
          </>
        ) : null}
        {consoleText ? (
          <>
            <p className={s.memTitle}>Salida</p>
            <pre className={s.console}>{consoleText}</pre>
          </>
        ) : null}
      </div>
    </div>
  );
}

function ListScene({ d }: { d: DrawData | undefined }) {
  const items = typeof d?.items === "string" && d.items ? d.items.split("|") : [];
  const kind = n(d, "kind", 0);
  const names = ["Pila: entra y sale por arriba", "Cola: entra por la derecha, sale por la izquierda", "Cola de prioridad: sale el menor", "Conjunto: sin repetidos"];
  return (
    <figure className={s.chart}>
      <div className={kind === 0 ? s.stackBox : s.queueBox} role="img" aria-label={`${names[kind]}. Contenido: ${items.join(", ") || "vacía"}.`}>
        {(kind === 0 ? [...items].reverse() : items).map((it, i) => (
          <span key={`${it}-${i}`} className={s.item}>
            {it}
          </span>
        ))}
        {items.length === 0 ? <span className={s.muted}>vacía</span> : null}
      </div>
      <figcaption className={s.legend}>{names[kind]}</figcaption>
    </figure>
  );
}

function SorterScene({ d }: { d: DrawData | undefined }) {
  const cats = typeof d?.cats === "string" ? d.cats.split("|") : [];
  const placed = typeof d?.placed === "string" ? d.placed.split("|").map((x) => x.split("§") as [string, string]) : [];
  const why = typeof d?.why === "string" && d.why ? d.why.split("|") : [];
  return (
    <div className={s.sorter}>
      <div
        className={s.bins}
        style={{
          gridTemplateColumns: `repeat(${Math.min(cats.length, 3)}, minmax(0, 1fr))`,
        }}
      >
        {cats.map((c, ci) => (
          <section key={c} className={s.bin} aria-label={`Grupo ${c}`}>
            <h4>{c}</h4>
            <ul>
              {placed
                .filter(([, v]) => Number(v) === ci)
                .map(([label]) => (
                  <li key={label}>{label}</li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      {why.length ? (
        <details className={s.why}>
          <summary>Por qué va cada uno en su grupo</summary>
          <ul>
            {why.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

/**
 * Punto donde el segmento p→q sale del rectángulo que contiene a p (parámetro t de 0 a 1).
 * Sirve para que una flecha o su etiqueta no queden debajo de las cajas.
 */
function exitT(r: { x: number; y: number; w: number; h: number }, p: { x: number; y: number }, q: { x: number; y: number }): number {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const tx = dx > 0 ? (r.x + r.w - p.x) / dx : dx < 0 ? (r.x - p.x) / dx : Infinity;
  const ty = dy > 0 ? (r.y + r.h - p.y) / dy : dy < 0 ? (r.y - p.y) / dy : Infinity;
  return Math.max(0, Math.min(1, tx, ty));
}

function DiagramScene({ d, onParam }: { d: DrawData | undefined; onParam?: (id: string, v: number) => void }) {
  const parts = typeof d?.parts === "string" ? d.parts.split("|").map((p) => p.split("§")) : [];
  const links = typeof d?.links === "string" && d.links ? d.links.split("|").map((p) => p.split("§")) : [];
  const sel = n(d, "sel", -1);
  const box = (id: string) => {
    const p = parts.find((q) => q[0] === id);
    return p ? { x: Number(p[2]), y: Number(p[3]), w: Number(p[4]), h: Number(p[5]) } : null;
  };
  // Cada enlace va de borde a borde (no de centro a centro) con punta de flecha, y su etiqueta
  // se dibuja encima de las cajas, con un halo del color del fondo para que se lea completa.
  const segs = links.flatMap(([a, b2, label]) => {
    const ra = box(a!);
    const rb = box(b2!);
    if (!ra || !rb) return [];
    const p = { x: ra.x + ra.w / 2, y: ra.y + ra.h / 2 };
    const q = { x: rb.x + rb.w / 2, y: rb.y + rb.h / 2 };
    const t0 = exitT(ra, p, q);
    const t1 = 1 - exitT(rb, q, p);
    const at = (t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    return [{ from: at(t0), to: at(t1), mid: at((t0 + t1) / 2), label }];
  });
  return (
    <svg viewBox="0 0 360 220" className={s.scene} role="group" aria-label="Diagrama: toca una parte para ver qué hace">
      <Defs />
      {segs.map(({ from, to }, i) => (
        <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={s.wire} markerEnd="url(#ml-arrow)" />
      ))}
      {parts.map(([id, label, x, y, w, h, shape], i) => (
        <g
          key={id}
          role="button"
          tabIndex={0}
          aria-pressed={sel === i}
          aria-label={label}
          className={s.part2}
          onClick={() => onParam?.("part", i)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onParam?.("part", i);
            }
          }}
        >
          {shape === "diamond" ? (
            <polygon
              points={`${Number(x) + Number(w) / 2},${Number(y)} ${Number(x) + Number(w)},${Number(y) + Number(h) / 2} ${Number(x) + Number(w) / 2},${Number(y) + Number(h)} ${Number(x)},${Number(y) + Number(h) / 2}`}
              className={sel === i ? s.partSel : s.partBox}
            />
          ) : (
            <rect x={Number(x)} y={Number(y)} width={Number(w)} height={Number(h)} rx={shape === "oval" ? Number(h) / 2 : 6} className={sel === i ? s.partSel : s.partBox} />
          )}
          <text x={Number(x) + Number(w) / 2} y={Number(y) + Number(h) / 2 + 4} textAnchor="middle" className={s.partLabel}>
            {label}
          </text>
        </g>
      ))}
      {segs.map(({ mid, label }, i) =>
        label ? (
          <text key={i} x={mid.x} y={mid.y - 4} textAnchor="middle" className={`${s.label} ${s.linkLabel}`}>
            {label}
          </text>
        ) : null,
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Señales y sensores digitales: corto, niveles lógicos, umbral, calibración y contacto
// ---------------------------------------------------------------------------

/** Pila con lo que se le conecta; el cable se dibuja más grueso cuanto más corriente pasa. */
function ShortScene({ d }: { d: DrawData | undefined }) {
  const I = n(d, "I", 0);
  const short = b(d, "short");
  const kind = n(d, "kind", 2);
  const w = Math.max(1.5, Math.min(10, 1.5 + Math.log10(1 + I * 20) * 3.5));
  const what = kind === 0 ? "un cable directo" : kind === 1 ? "un motor" : "un LED con su resistencia";
  return (
    <Frame label={`Pila conectada a ${what}: pasan ${fmt(I, 2)} A.${short ? " Cortocircuito: la pila se calienta." : ""}`}>
      <path d="M70 62 V30 H280 V66 M280 134 V170 H70 V138" fill="none" className={s.thin} style={{ strokeWidth: w }} />
      <rect x={40} y={62} width={60} height={76} rx={6} className={short ? s.partBad : s.part} />
      <text x={70} y={92} textAnchor="middle" className={s.big}>
        +
      </text>
      <text x={70} y={124} textAnchor="middle" className={s.big}>
        −
      </text>
      {kind === 0 ? (
        <line x1={280} x2={280} y1={66} y2={134} className={s.thin} style={{ strokeWidth: w }} />
      ) : kind === 1 ? (
        <g>
          <circle cx={280} cy={100} r={30} className={s.partAlt} />
          <text x={280} y={106} textAnchor="middle" className={s.big}>
            M
          </text>
        </g>
      ) : (
        <g>
          <rect x={268} y={66} width={24} height={30} rx={3} className={s.partAlt} />
          <path d="M266 108 H294 L280 132 Z" className={s.led} />
        </g>
      )}
      <text x={175} y={22} textAnchor="middle" className={s.label}>
        {fmt(I, 2)} A
      </text>
      {short ? (
        <text x={175} y={106} textAnchor="middle" className={s.bad}>
          ¡La pila se calienta!
        </text>
      ) : null}
    </Frame>
  );
}

/** Escala de 0 a 5 V con las zonas LOW, indefinida y HIGH, y la aguja en el voltaje del pin. */
function LogicLevel({ d }: { d: DrawData | undefined }) {
  const Vin = n(d, "Vin", 0);
  const vil = n(d, "vil", 1.5);
  const vih = n(d, "vih", 3);
  const x = (v: number) => 30 + (Math.max(0, Math.min(5, v)) / 5) * 300;
  const state = Vin <= vil ? "LOW (0)" : Vin >= vih ? "HIGH (1)" : "indefinido";
  return (
    <Frame label={`${fmt(Vin)} V en el pin: la placa lee ${state}. LOW hasta ${fmt(vil)} V, HIGH desde ${fmt(vih)} V.`}>
      <rect x={x(0)} y={80} width={x(vil) - x(0)} height={40} className={s.partAlt} />
      <rect x={x(vil)} y={80} width={x(vih) - x(vil)} height={40} className={s.surface} />
      <rect x={x(vih)} y={80} width={x(5) - x(vih)} height={40} className={s.part} />
      <text x={(x(0) + x(vil)) / 2} y={105} textAnchor="middle" className={s.label}>
        LOW
      </text>
      <text x={(x(vil) + x(vih)) / 2} y={105} textAnchor="middle" className={s.label}>
        ?
      </text>
      <text x={(x(vih) + x(5)) / 2} y={105} textAnchor="middle" className={s.label}>
        HIGH
      </text>
      {[0, 1, 2, 3, 4, 5].map((v) => (
        <text key={v} x={x(v)} y={140} textAnchor="middle" className={s.tick}>
          {v} V
        </text>
      ))}
      <line x1={x(Vin)} x2={x(Vin)} y1={60} y2={124} className={s.marker} />
      <text x={x(Vin)} y={52} textAnchor="middle" className={s.label}>
        {fmt(Vin)} V
      </text>
      <text x={180} y={180} textAnchor="middle" className={state === "indefinido" ? s.bad : s.big}>
        La placa lee {state}
      </text>
    </Frame>
  );
}

/** Arriba, el sensor sobre el piso o sobre la cinta; abajo, la escala 0–1023 con blanco, negro, umbral y lectura. */
function LineScale({ d }: { d: DrawData | undefined }) {
  const white = n(d, "white", 180);
  const black = n(d, "black", 820);
  const thr = n(d, "thr", 500);
  const now = n(d, "now", 0);
  const onLine = b(d, "onLine");
  const x = (v: number) => 30 + (Math.max(0, Math.min(1023, v)) / 1023) * 300;
  return (
    <Frame label={`Lectura ${fmt(now, 0)} con umbral ${fmt(thr, 0)}: ${onLine ? "sobre la línea" : "sobre el piso"}. Blanco mide ${fmt(white, 0)} y negro ${fmt(black, 0)}.`}>
      <rect x={30} y={14} width={300} height={56} rx={6} className={s.surface} style={{ fill: "var(--surface)" }} />
      <rect x={200} y={14} width={40} height={56} className={s.cWall} />
      <circle cx={onLine ? 220 : 110} cy={42} r={11} className={s.partAlt} />
      <text x={onLine ? 220 : 110} y={88} textAnchor="middle" className={s.label}>
        {onLine ? "Sobre la línea" : "Sobre el piso"}
      </text>
      <line x1={30} x2={330} y1={140} y2={140} className={s.ground} />
      {[0, 512, 1023].map((v) => (
        <text key={v} x={x(v)} y={192} textAnchor="middle" className={s.tick}>
          {v}
        </text>
      ))}
      <line x1={x(thr)} x2={x(thr)} y1={112} y2={160} className={s.plumb} />
      <text x={x(thr)} y={108} textAnchor="middle" className={s.label}>
        umbral {fmt(thr, 0)}
      </text>
      <rect x={x(white) - 6} y={134} width={12} height={12} className={s.partAlt} />
      <text x={x(white)} y={176} textAnchor="middle" className={s.tick}>
        blanco
      </text>
      <rect x={x(black) - 6} y={134} width={12} height={12} className={s.cWall} />
      <text x={x(black)} y={176} textAnchor="middle" className={s.tick}>
        negro
      </text>
      <path d={`M${x(now)} 132 l-6 -10 h12 Z`} className={s.arrowHead} />
      <text x={x(now)} y={160} textAnchor="middle" className={s.tick}>
        ahora {fmt(now, 0)}
      </text>
    </Frame>
  );
}

/** Sensores sobre la cinta, el barrido de lado a lado y el contraste que vio cada uno (válido desde 200). */
function Calibration({ d }: { d: DrawData | undefined }) {
  const offs = arr(d, "offs");
  const spans = arr(d, "spans");
  const sweep = n(d, "sweep", 1);
  const px = 20;
  const valid = spans.filter((v) => v >= 200).length;
  return (
    <Frame label={`Barrido de ${fmt(sweep)} cm a cada lado: ${valid} de ${spans.length} sensores vieron blanco y negro.`}>
      <rect x={20} y={14} width={320} height={60} rx={6} className={s.surface} style={{ fill: "var(--surface)" }} />
      <rect x={180 - 0.95 * px} y={14} width={1.9 * px} height={60} className={s.cWall} />
      <line x1={180 - sweep * px} x2={180 + sweep * px} y1={88} y2={88} className={s.arrow} markerStart="url(#ml-arrow)" markerEnd="url(#ml-arrow)" />
      {offs.map((o, i) => {
        const cx = 180 + o * px;
        const span = spans[i] ?? 0;
        const ok = span >= 200;
        const h = Math.max(2, (span / 760) * 70);
        return (
          <g key={i}>
            <circle cx={cx} cy={44} r={7} className={s.partAlt} />
            <rect x={cx - 8} y={180 - h} width={16} height={h} className={ok ? s.part : s.partBad} />
          </g>
        );
      })}
      <line x1={20} x2={340} y1={180} y2={180} className={s.ground} />
      <line x1={20} x2={340} y1={180 - (200 / 760) * 70} y2={180 - (200 / 760) * 70} className={s.plumb} />
      <text x={24} y={174 - (200 / 760) * 70} className={s.tick}>
        mínimo
      </text>
      <Defs />
    </Frame>
  );
}

/** Pin con resistencia pull-up a 5 V y el botón del parachoques hacia GND. */
function Bumper({ d }: { d: DrawData | undefined }) {
  const pressed = b(d, "pressed");
  const pullup = b(d, "pullup");
  const level = typeof d?.level === "string" ? d.level : pressed ? "LOW" : "HIGH";
  return (
    <Frame label={`Botón ${pressed ? "presionado: une el pin con GND" : "suelto"}${pullup ? ", con pull-up a 5 V" : ", sin pull-up"}. digitalRead da ${level}.`}>
      <text x={120} y={22} textAnchor="middle" className={s.label}>
        5 V
      </text>
      {pullup ? (
        <g>
          <line x1={120} x2={120} y1={28} y2={44} className={s.thin} />
          <rect x={110} y={44} width={20} height={36} rx={3} className={s.partAlt} />
          <line x1={120} x2={120} y1={80} y2={100} className={s.thin} />
        </g>
      ) : null}
      <circle cx={120} cy={100} r={4} className={s.dot} />
      <line x1={120} x2={230} y1={100} y2={100} className={s.thin} />
      <rect x={230} y={84} width={90} height={32} rx={5} className={s.part} />
      <text x={275} y={105} textAnchor="middle" className={s.label}>
        pin: {level}
      </text>
      <line x1={120} x2={120} y1={100} y2={128} className={s.thin} />
      <line x1={120} x2={pressed ? 120 : 140} y1={128} y2={pressed ? 152 : 146} className={s.marker} />
      <line x1={120} x2={120} y1={152} y2={170} className={s.thin} />
      <line x1={104} x2={136} y1={170} y2={170} className={s.ground} />
      <text x={120} y={190} textAnchor="middle" className={s.label}>
        GND
      </text>
      <text x={160} y={144} className={s.label}>
        {pressed ? "botón presionado" : "botón suelto"}
      </text>
    </Frame>
  );
}

/** Escena + gráfica del modelo. Devuelve null si el modelo no tiene representación propia. */
export function ModelVisual({
  model,
  params,
  result,
  onParam,
  kids = false,
}: {
  model: Model;
  params: Params;
  result: ModelResult;
  onParam?: (id: string, v: number) => void;
  kids?: boolean;
}) {
  const d = result.draw;
  const series = (result.series ?? []).map((sp) => (kids && sp.kids ? { ...sp, ...sp.kids } : sp));
  let scene: React.ReactNode = null;
  switch (model.visual) {
    case "wheel":
      scene = <Wheel d={d} />;
      break;
    case "gears":
      scene = <Gears d={d} />;
      break;
    case "lever":
      scene = <Lever d={d} />;
      break;
    case "ramp":
      scene = <Ramp d={d} />;
      break;
    case "tip":
      scene = <Tip d={d} />;
      break;
    case "robot-path":
      scene = <RobotPath d={d} />;
      break;
    case "motor":
      scene = <Motor d={d} />;
      break;
    case "water":
      scene = <Water d={d} />;
      break;
    case "led":
      scene = <LedScene d={d} />;
      break;
    case "bulbs":
      scene = <Bulbs d={d} p={params} />;
      break;
    case "battery":
      scene = <BatteryScene d={d} />;
      break;
    case "spectrum":
      scene = <Spectrum d={d} p={params} />;
      break;
    case "ir-sensor":
      scene = <IrSensor d={d} />;
      break;
    case "lamp":
      scene = <Lamp d={d} />;
      break;
    case "sound":
      scene = <Sound d={d} />;
      break;
    case "cone":
      scene = <Cone d={d} />;
      break;
    case "camera":
      scene = <Camera d={d} />;
      break;
    case "pose":
      scene = <Pose d={d} />;
      break;
    case "arm":
      scene = <Arm d={d} />;
      break;
    case "grid":
      scene = <GridScene d={d} />;
      break;
    case "image":
      scene = <ImageScene d={d} />;
      break;
    case "code":
      scene = <CodeScene d={d} />;
      break;
    case "list":
      scene = <ListScene d={d} />;
      break;
    case "sorter":
      scene = <SorterScene d={d} />;
      break;
    case "diagram":
      scene = <DiagramScene d={d} onParam={onParam} />;
      break;
    case "short":
      scene = <ShortScene d={d} />;
      break;
    case "logic-level":
      scene = <LogicLevel d={d} />;
      break;
    case "line-scale":
      scene = <LineScale d={d} />;
      break;
    case "calibration":
      scene = <Calibration d={d} />;
      break;
    case "bumper":
      scene = <Bumper d={d} />;
      break;
    default:
      scene = null;
  }
  const chart = series.length ? <XYChart series={series} scatter={model.visual === "scatter"} title={model.title} /> : null;
  if (!scene && !chart) return null;
  return (
    <div className={s.visual}>
      {scene}
      {chart}
    </div>
  );
}
