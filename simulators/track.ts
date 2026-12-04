/**
 * Pistas de línea para la Arena (escenarios de aprendizaje, NO pistas oficiales de
 * competencia). Cada pista es una polilínea muestreada cada ~1 cm, en metros.
 */
export interface Point {
  x: number;
  y: number;
}

export interface Track {
  id: string;
  name: string;
  points: Point[];
  closed: boolean;
  /** Ancho de la cinta (m). */
  tapeWidth: number;
  /** Longitud acumulada hasta cada punto. */
  cumulative: number[];
  length: number;
  start: { x: number; y: number; theta: number };
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

const DS = 0.01;

function finalize(id: string, name: string, points: Point[], closed: boolean, tapeWidth: number): Track {
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) {
    cumulative.push(cumulative[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
  }
  const closing = closed ? Math.hypot(points[0]!.x - points.at(-1)!.x, points[0]!.y - points.at(-1)!.y) : 0;
  const p0 = points[0]!;
  const p1 = points[1]!;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    id,
    name,
    points,
    closed,
    tapeWidth,
    cumulative,
    length: cumulative.at(-1)! + closing,
    start: { x: p0.x, y: p0.y, theta: Math.atan2(p1.y - p0.y, p1.x - p0.x) },
    bounds: { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) },
  };
}

/** Recorre segmentos rectos y arcos, muestreando cada DS. */
type Piece = { kind: "line"; length: number } | { kind: "arc"; radius: number; angle: number };

function build(pieces: Piece[], start = { x: 0, y: 0, theta: 0 }): Point[] {
  const pts: Point[] = [{ x: start.x, y: start.y }];
  let { x, y, theta } = start;
  for (const piece of pieces) {
    const len = piece.kind === "line" ? piece.length : Math.abs(piece.angle) * piece.radius;
    const n = Math.max(1, Math.round(len / DS));
    for (let i = 0; i < n; i++) {
      if (piece.kind === "line") {
        x += (piece.length / n) * Math.cos(theta);
        y += (piece.length / n) * Math.sin(theta);
      } else {
        const dTheta = piece.angle / n;
        const r = piece.radius * Math.sign(piece.angle);
        const nt = theta + dTheta;
        x += r * (Math.sin(nt) - Math.sin(theta));
        y -= r * (Math.cos(nt) - Math.cos(theta));
        theta = nt;
      }
      pts.push({ x, y });
    }
  }
  return pts;
}

export function ovalTrack(straight = 1.2, radius = 0.4): Track {
  const pts = build([
    { kind: "line", length: straight },
    { kind: "arc", radius, angle: Math.PI },
    { kind: "line", length: straight },
    { kind: "arc", radius, angle: Math.PI },
  ]);
  pts.pop(); // el último punto coincide con el primero
  return finalize("ovalo", "Óvalo", pts, true, 0.02);
}

export function sCurveTrack(): Track {
  const pts = build([
    { kind: "line", length: 0.5 },
    { kind: "arc", radius: 0.35, angle: Math.PI / 2 },
    { kind: "arc", radius: 0.35, angle: -Math.PI },
    { kind: "arc", radius: 0.35, angle: Math.PI / 2 },
    { kind: "line", length: 0.5 },
  ]);
  return finalize("curva-s", "Curva en S", pts, false, 0.02);
}

export function tightTrack(): Track {
  const pts = build([
    { kind: "line", length: 0.8 },
    { kind: "arc", radius: 0.15, angle: Math.PI / 2 },
    { kind: "line", length: 0.4 },
    { kind: "arc", radius: 0.15, angle: Math.PI / 2 },
    { kind: "line", length: 0.3 },
    { kind: "arc", radius: 0.12, angle: -Math.PI / 2 },
    { kind: "line", length: 0.3 },
    { kind: "arc", radius: 0.15, angle: Math.PI / 2 },
    { kind: "line", length: 0.7 },
    { kind: "arc", radius: 0.2, angle: Math.PI / 2 },
    { kind: "line", length: 0.36 },
  ]);
  return finalize("curvas-cerradas", "Curvas cerradas", pts, false, 0.02);
}

export const TRACKS = { ovalo: ovalTrack, "curva-s": sCurveTrack, "curvas-cerradas": tightTrack } as const;
export type TrackId = keyof typeof TRACKS;

/** Distancia del punto p a la polilínea en torno al índice `near` (±window). */
export function nearestOnTrack(track: Track, p: Point, near: number, window = 60): { index: number; distance: number; signed: number } {
  const n = track.points.length;
  let best = { index: near, distance: Infinity, signed: 0 };
  for (let k = -window; k <= window; k++) {
    let i = near + k;
    if (track.closed) i = ((i % n) + n) % n;
    else if (i < 0 || i >= n - 1) continue;
    const a = track.points[i]!;
    const b = track.points[(i + 1) % n]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    const qx = a.x + t * dx;
    const qy = a.y + t * dy;
    const d = Math.hypot(p.x - qx, p.y - qy);
    if (d < best.distance) {
      // Signo: + si el punto está a la izquierda de la dirección de la pista.
      const cross = dx * (p.y - a.y) - dy * (p.x - a.x);
      best = { index: i, distance: d, signed: cross >= 0 ? d : -d };
    }
  }
  return best;
}

/** Distancia mínima global (sin ventana): para sensores que pueden ver otro tramo. */
export function distanceToTrack(track: Track, p: Point): number {
  let best = Infinity;
  const n = track.points.length;
  const last = track.closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = track.points[i]!;
    const b = track.points[(i + 1) % n]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1e-12;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
    const d = Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
    if (d < best) best = d;
  }
  return best;
}
