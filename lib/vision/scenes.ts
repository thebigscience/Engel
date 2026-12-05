/**
 * Escenas sintéticas para Vision Studio: lo que vería una cámara apuntando al piso de una pista
 * de seguimiento de línea, con los problemas típicos (sombra, ruido, hueco, marcadores verdes).
 * Se generan píxel a píxel con una semilla: son reproducibles y no dependen de fotos externas.
 * No son fotografías: no modelan lente, desenfoque de movimiento ni balance de blancos.
 */
export const SCENE_W = 160;
export const SCENE_H = 120;

export interface Rgba {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

type Pt = [number, number];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px: number, py: number, [ax, ay]: Pt, [bx, by]: Pt): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToPolyline(x: number, y: number, pts: Pt[]): number {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, distToSegment(x, y, pts[i - 1]!, pts[i]!));
  return d;
}

export interface SceneSpec {
  id: string;
  label: string;
  description: string;
  /** Centro real de la línea en la franja inferior (x en píxeles) o null si no hay línea ahí. */
  truthCx: number | null;
  /** Lado de los marcadores verdes respecto a la línea, si los hay. */
  truthGreen: ("izquierda" | "derecha")[];
}

interface Drawing {
  lines: Pt[][];
  halfWidth: number;
  green: { x: number; y: number; s: number }[];
  /** Luz: factor multiplicativo por píxel (1 = sin cambio). */
  light?: (x: number, y: number) => number;
  saltPepper?: number;
  gapRows?: [number, number];
}

const FLOOR: [number, number, number] = [236, 236, 230];
const INK: [number, number, number] = [28, 28, 30];
const GREEN: [number, number, number] = [10, 120, 45];

function render(d: Drawing, seed: number): Rgba {
  const rnd = mulberry32(seed);
  const data = new Uint8ClampedArray(SCENE_W * SCENE_H * 4);
  for (let y = 0; y < SCENE_H; y++) {
    for (let x = 0; x < SCENE_W; x++) {
      let c: [number, number, number] = FLOOR;
      const inGap = d.gapRows && y >= d.gapRows[0] && y < d.gapRows[1];
      if (!inGap && d.lines.some((l) => distToPolyline(x + 0.5, y + 0.5, l) <= d.halfWidth)) c = INK;
      for (const g of d.green) if (Math.abs(x + 0.5 - g.x) <= g.s / 2 && Math.abs(y + 0.5 - g.y) <= g.s / 2) c = GREEN;
      const k = d.light ? d.light(x, y) : 1;
      const n = (rnd() - 0.5) * 10;
      let r = c[0] * k + n;
      let gg = c[1] * k + n;
      let b = c[2] * k + n;
      if (d.saltPepper && rnd() < d.saltPepper) r = gg = b = rnd() < 0.5 ? 0 : 255;
      const i = (y * SCENE_W + x) * 4;
      data[i] = r;
      data[i + 1] = gg;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { width: SCENE_W, height: SCENE_H, data };
}

const SCENES: { spec: SceneSpec; draw: Drawing; seed: number }[] = [
  {
    spec: { id: "recta", label: "Recta desplazada", description: "Línea recta a la derecha del centro: el error debe ser positivo.", truthCx: 98, truthGreen: [] },
    draw: { lines: [[[98, -5], [98, 125]]], halfWidth: 7, green: [] },
    seed: 1,
  },
  {
    spec: { id: "curva", label: "Curva", description: "La línea entra por abajo cerca del centro y se curva hacia la izquierda.", truthCx: 84, truthGreen: [] },
    draw: {
      lines: [
        [
          [84, 125],
          [83, 95],
          [78, 70],
          [64, 45],
          [40, 25],
          [10, 12],
          [-5, 8],
        ],
      ],
      halfWidth: 7,
      green: [],
    },
    seed: 2,
  },
  {
    spec: { id: "sombra", label: "Sombra del robot", description: "Una sombra oscurece la mitad derecha del piso: un umbral fijo la confunde con la línea.", truthCx: 60, truthGreen: [] },
    draw: { lines: [[[60, -5], [60, 125]]], halfWidth: 7, green: [], light: (x) => 1 - 0.67 * smoothstep(80, 120, x) },
    seed: 3,
  },
  {
    spec: {
      id: "verde",
      label: "Intersección con verde",
      description: "Cruce con un marcador verde abajo a la izquierda: en Rescue Line indica girar a la izquierda.",
      truthCx: 80,
      truthGreen: ["izquierda"],
    },
    draw: {
      lines: [
        [
          [80, -5],
          [80, 125],
        ],
        [
          [-5, 66],
          [165, 66],
        ],
      ],
      halfWidth: 6,
      green: [{ x: 62, y: 86, s: 18 }],
    },
    seed: 4,
  },
  {
    spec: { id: "hueco", label: "Hueco en la línea", description: "La línea se interrumpe justo frente al robot: la franja inferior no la ve.", truthCx: null, truthGreen: [] },
    draw: { lines: [[[76, -5], [76, 125]]], halfWidth: 7, green: [], gapRows: [72, 125] },
    seed: 5,
  },
  {
    spec: { id: "ruido", label: "Ruido de sensor", description: "Píxeles sueltos blancos y negros (ruido de sal y pimienta). La apertura morfológica los limpia.", truthCx: 70, truthGreen: [] },
    draw: { lines: [[[70, -5], [70, 125]]], halfWidth: 7, green: [], saltPepper: 0.06 },
    seed: 6,
  },
];

export const SCENE_SPECS: SceneSpec[] = SCENES.map((s) => s.spec);

const cache = new Map<string, Rgba>();
export function renderScene(id: string): Rgba {
  const hit = cache.get(id);
  if (hit) return hit;
  const s = SCENES.find((x) => x.spec.id === id);
  if (!s) throw new Error(`Escena desconocida: ${id}`);
  const img = render(s.draw, s.seed);
  cache.set(id, img);
  return img;
}
