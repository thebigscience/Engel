/**
 * Pista de la portada: una baldosa de Rescue Line vista desde arriba con un robot que sigue la
 * cinta y cinco sensores de reflectancia. Modelo simplificado y determinista (sin DOM), para que
 * se pueda probar y dibujar igual en el servidor y en el navegador.
 *
 * Escala: 200 unidades = una baldosa de 30 cm, así que 1 unidad = 1.5 mm. La cinta negra mide
 * 1.9 cm (≈ 12.7 unidades); el hueco de la línea, 9 cm (60 unidades).
 */
export interface Point {
  x: number;
  y: number;
}

type Cubic = [Point, Point, Point, Point];

const p = (x: number, y: number): Point => ({ x, y });

/** Lazo cerrado de seis curvas de Bézier, con tangentes continuas en cada unión. */
const SEGMENTS: readonly Cubic[] = [
  [p(100, 340), p(220, 340), p(260, 300), p(340, 320)],
  [p(340, 320), p(420, 340), p(500, 350), p(520, 260)],
  [p(520, 260), p(540, 170), p(520, 70), p(420, 60)],
  [p(420, 60), p(330, 52), p(300, 130), p(220, 120)],
  [p(220, 120), p(130, 110), p(70, 70), p(60, 150)],
  [p(60, 150), p(52, 230), p(40, 340), p(100, 340)],
];

export const FIELD = { width: 600, height: 400, tile: 200 } as const;
export const TAPE_HALF_WIDTH = 6.35;
/** Radio de la zona que ve cada sensor. */
export const SENSOR_RADIUS = 5;
export const GAP = { start: 70, length: 60 } as const;
/** Escala del dibujo del robot; los sensores del modelo están donde se dibujan. */
export const ROBOT_SCALE = 1.3;
/**
 * Posición lateral de los cinco sensores y distancia al frente del eje. Separados ≈ 1.4 cm, menos
 * que el ancho de la cinta (1.9 cm): así la línea nunca cae entera entre dos sensores.
 */
export const SENSOR_SPACING = 7;
export const SENSOR_OFFSETS = [-2, -1, 0, 1, 2].map((k) => k * SENSOR_SPACING * ROBOT_SCALE);
export const SENSOR_AHEAD = 26 * ROBOT_SCALE;
const WHITE = 0.92;
const BLACK = 0.08;

function bezier([a, b, c, d]: Cubic, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
    y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
  };
}

/** Puntos del lazo a intervalos iguales de longitud (paso ≈ 2 unidades = 3 mm). */
function sample(step = 2): { points: Point[]; total: number } {
  const fine: Point[] = [];
  for (const seg of SEGMENTS) for (let i = 0; i < 400; i++) fine.push(bezier(seg, i / 400));
  fine.push(fine[0]!);
  const at = (i: number) => fine[i]!;
  const cum = [0];
  for (let i = 1; i < fine.length; i++) cum.push(cum[i - 1]! + Math.hypot(at(i).x - at(i - 1).x, at(i).y - at(i - 1).y));
  const total = cum[cum.length - 1]!;
  const points: Point[] = [];
  let j = 1;
  for (let s = 0; s < total; s += step) {
    while (cum[j]! < s) j++;
    const f = (s - cum[j - 1]!) / (cum[j]! - cum[j - 1]! || 1);
    points.push({ x: at(j - 1).x + (at(j).x - at(j - 1).x) * f, y: at(j - 1).y + (at(j).y - at(j - 1).y) * f });
  }
  return { points, total };
}

const SAMPLED = sample();
export const TRACK_LENGTH = SAMPLED.total;
const STEP = TRACK_LENGTH / SAMPLED.points.length;
const inGap = (s: number) => s >= GAP.start && s < GAP.start + GAP.length;
/** Solo los puntos con cinta: el hueco no refleja como la línea. */
const TAPE = SAMPLED.points.filter((_, i) => !inGap(i * STEP));

/** Trazo SVG de la cinta, interrumpido en el hueco. */
export const TAPE_PATH = (() => {
  let d = "";
  let pen = false;
  SAMPLED.points.forEach((pt, i) => {
    if (inGap(i * STEP)) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    pen = true;
  });
  const first = SAMPLED.points[0]!;
  return d + `L${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
})();

export function pointAt(s: number): Point {
  const n = SAMPLED.points.length;
  const k = ((s % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  const i = Math.floor(k / STEP) % n;
  const f = k / STEP - Math.floor(k / STEP);
  const a = SAMPLED.points[i]!;
  const b = SAMPLED.points[(i + 1) % n]!;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** Reflectancia (0–1) que lee un sensor en q: alta en el piso blanco, baja sobre la cinta. */
export function reflectanceAt(q: Point): number {
  let d = Infinity;
  for (const t of TAPE) {
    const dd = (t.x - q.x) ** 2 + (t.y - q.y) ** 2;
    if (dd < d) d = dd;
  }
  d = Math.sqrt(d);
  // Fracción de la zona del sensor que cae sobre la cinta (aproximación lineal).
  const covered = Math.min(1, Math.max(0, (TAPE_HALF_WIDTH + SENSOR_RADIUS - d) / (2 * SENSOR_RADIUS)));
  return WHITE - covered * (WHITE - BLACK);
}

export interface RobotState {
  center: Point;
  /** Rumbo en grados (0 = hacia +x). */
  heading: number;
  sensors: Point[];
  readings: number[];
}

/**
 * Estado del robot a la distancia s del inicio. Se desvía unos milímetros de la línea, como un
 * control proporcional que corrige, para que las lecturas de los lados cambien.
 */
export function robotAt(s: number): RobotState {
  const a = pointAt(s);
  const b = pointAt(s + 3);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const drift = 4 * Math.sin(s / 37);
  const center = { x: a.x + nx * drift, y: a.y + ny * drift };
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const sensors = SENSOR_OFFSETS.map((o) => ({ x: center.x + fx * SENSOR_AHEAD + nx * o, y: center.y + fy * SENSOR_AHEAD + ny * o }));
  return { center, heading: (angle * 180) / Math.PI, sensors, readings: sensors.map(reflectanceAt) };
}
