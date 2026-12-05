/**
 * Visión por computadora con operaciones REALES sobre imágenes sintéticas pequeñas.
 *
 * Las escenas se generan con semilla fija (piso con línea y sombra, zona con pelotas,
 * letras en una pared, parches de color). Cada operación (gris, HSV, Lab, histograma, Otsu,
 * umbral adaptativo, convolución, gaussiano, morfología, Sobel, componentes, momentos,
 * Hough, homografía, plantillas) se calcula píxel por píxel aquí mismo, con las mismas
 * fórmulas que documenta OpenCV. No es OpenCV ni una cámara real: es su matemática.
 */
import { gaussian, mulberry32 } from "../random";
import { defineModel, flag, out, range, type ModelResult, type Point } from "./types";

export interface Img {
  w: number;
  h: number;
  /** RGB intercalado (3 canales) o un canal, 0–255. */
  c: 1 | 3;
  d: number[];
}

const W = 48;
const H = 36;
const clamp255 = (v: number) => Math.max(0, Math.min(255, v));

// ---------------------------------------------------------------------------
// Escenas
// ---------------------------------------------------------------------------

export interface SceneOpts {
  offset?: number;
  angle?: number;
  shadow?: number;
  noise?: number;
  marker?: boolean;
  seed?: number;
}

/** Piso blanco con línea negra (4 px), sombra opcional del lado izquierdo y ruido. */
export function lineScene(o: SceneOpts = {}): Img & { centerAt: (y: number) => number } {
  const rnd = mulberry32(o.seed ?? 3);
  const offset = o.offset ?? 0;
  const ang = ((o.angle ?? 0) * Math.PI) / 180;
  const centerAt = (y: number) => W / 2 + offset + Math.tan(ang) * (H - 1 - y);
  const d: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const light = 1 - (o.shadow ?? 0) * Math.max(0, (W * 0.45 - x) / (W * 0.45));
      const onLine = Math.abs(x + 0.5 - centerAt(y)) <= 2;
      const onMarker = o.marker && x >= W / 2 + 6 && x < W / 2 + 12 && y >= 10 && y < 16;
      const base: [number, number, number] = onLine ? [25, 25, 28] : onMarker ? [40, 170, 70] : [222, 220, 214];
      const n = gaussian(rnd, o.noise ?? 6);
      for (const v of base) d.push(clamp255(v * light + n));
    }
  return { w: W, h: H, c: 3, d, centerAt };
}

/** Zona de rescate: pelotas oscuras y una plateada sobre piso claro. */
export function zoneScene(seed = 5, noise = 6): Img {
  const rnd = mulberry32(seed);
  const balls = [
    { x: 12, y: 12, r: 5, kind: 0 },
    { x: 33, y: 22, r: 5, kind: 0 },
    { x: 22, y: 28, r: 4, kind: 1 },
  ];
  const d: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v: [number, number, number] = [205, 200, 192];
      if (x >= W - 9 && y < 9) v = [200, 40, 40];
      if (x < 8 && y >= H - 8) v = [40, 160, 60];
      for (const b of balls) {
        const r = Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y);
        if (r <= b.r) v = b.kind === 0 ? [20, 20, 22] : ([1, 1, 1].map(() => 150 + 100 * (1 - r / b.r)) as [number, number, number]);
      }
      const n = gaussian(rnd, noise);
      for (const c of v) d.push(clamp255(c + n));
    }
  return { w: W, h: H, c: 3, d };
}

/** Letras de 5×7 (mapa de bits propio) escaladas ×3. */
export const GLYPHS: Record<string, string[]> = {
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
};
export const LETTERS = ["H", "S", "U"] as const;

export function letterScene(letter: string, rotation = 0, noise = 10, seed = 9): Img {
  const rnd = mulberry32(seed);
  const g = GLYPHS[letter]!;
  const d: number[] = [];
  const s = 3;
  const gw = 5 * s;
  const gh = 7 * s;
  const ox = Math.floor((W - gw) / 2);
  const oy = Math.floor((H - gh) / 2);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      // Rotación de 0/90/180/270 alrededor del centro de la letra.
      let u = x - ox;
      let v = y - oy;
      const cx = gw / 2;
      const cy = gh / 2;
      const dx = u + 0.5 - cx;
      const dy = v + 0.5 - cy;
      const r = ((rotation % 360) + 360) % 360;
      const [rx, ry] = r === 90 ? [dy, -dx] : r === 180 ? [-dx, -dy] : r === 270 ? [-dy, dx] : [dx, dy];
      u = Math.floor(rx + cx);
      v = Math.floor(ry + cy);
      const ink = u >= 0 && v >= 0 && u < gw && v < gh && g[Math.floor(v / s)]![Math.floor(u / s)] === "1";
      const val = clamp255((ink ? 30 : 225) + gaussian(rnd, noise));
      d.push(val, val, val);
    }
  return { w: W, h: H, c: 3, d };
}

/** Parches de color sobre una pared clara (rojo, amarillo, verde). */
export function colorScene(seed = 11, tint: [number, number, number] = [1, 1, 1]): Img {
  const rnd = mulberry32(seed);
  const patches = [
    { x0: 4, x1: 15, rgb: [200, 35, 35] },
    { x0: 18, x1: 29, rgb: [225, 200, 40] },
    { x0: 32, x1: 43, rgb: [40, 160, 70] },
  ];
  const d: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y >= 10 && y < 26 ? patches.find((q) => x >= q.x0 && x < q.x1) : undefined;
      const base = p ? p.rgb : [215, 215, 212];
      const n = gaussian(rnd, 5);
      base.forEach((v, i) => d.push(clamp255(v * tint[i]! + n)));
    }
  return { w: W, h: H, c: 3, d };
}

// ---------------------------------------------------------------------------
// Operaciones
// ---------------------------------------------------------------------------

export function toGray(img: Img): Img {
  if (img.c === 1) return img;
  const d: number[] = [];
  for (let i = 0; i < img.w * img.h; i++) d.push(0.299 * img.d[3 * i]! + 0.587 * img.d[3 * i + 1]! + 0.114 * img.d[3 * i + 2]!);
  return { w: img.w, h: img.h, c: 1, d };
}

/** RGB → HSV con H en grados (0–360) y S, V en 0–1. */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const c = max - min;
  let h = 0;
  if (c > 0) h = max === R ? 60 * (((G - B) / c + 6) % 6) : max === G ? 60 * ((B - R) / c + 2) : 60 * ((R - G) / c + 4);
  return [h, max === 0 ? 0 : c / max, max];
}

/** sRGB (D65) → CIELAB. */
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

export function histogram(gray: Img, bins = 256): number[] {
  const hist = new Array<number>(bins).fill(0);
  for (const v of gray.d) hist[Math.min(bins - 1, Math.floor((v / 256) * bins))]! += 1;
  return hist;
}

/** Umbral de Otsu: maximiza la varianza entre clases. */
export function otsu(gray: Img): number {
  const hist = histogram(gray);
  const total = gray.d.length;
  let sum = 0;
  hist.forEach((c, i) => (sum += i * c));
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let thr = 0;
  for (let t = 0; t < 256; t++) {
    wB += hist[t]!;
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t]!;
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) {
      best = between;
      thr = t;
    }
  }
  return thr;
}

/** Máscara de lo OSCURO (1 = primer plano): gris < umbral (como THRESH_BINARY_INV). */
export function thresholdDark(gray: Img, t: number): Img {
  return { ...gray, c: 1, d: gray.d.map((v) => (v < t ? 1 : 0)) };
}

/** Umbral adaptativo por media local (bloque b×b) menos C. */
export function adaptiveDark(gray: Img, block: number, C: number): Img {
  const half = Math.floor(block / 2);
  const d: number[] = [];
  for (let y = 0; y < gray.h; y++)
    for (let x = 0; x < gray.w; x++) {
      let s = 0;
      let n = 0;
      for (let j = Math.max(0, y - half); j <= Math.min(gray.h - 1, y + half); j++)
        for (let i = Math.max(0, x - half); i <= Math.min(gray.w - 1, x + half); i++) {
          s += gray.d[j * gray.w + i]!;
          n++;
        }
      d.push(gray.d[y * gray.w + x]! < s / n - C ? 1 : 0);
    }
  return { w: gray.w, h: gray.h, c: 1, d };
}

export function convolve(gray: Img, k: number[], size: number): Img {
  const half = Math.floor(size / 2);
  const d: number[] = [];
  for (let y = 0; y < gray.h; y++)
    for (let x = 0; x < gray.w; x++) {
      let s = 0;
      for (let j = -half; j <= half; j++)
        for (let i = -half; i <= half; i++) {
          // Borde replicado (BORDER_REPLICATE).
          const yy = Math.min(gray.h - 1, Math.max(0, y + j));
          const xx = Math.min(gray.w - 1, Math.max(0, x + i));
          s += k[(j + half) * size + (i + half)]! * gray.d[yy * gray.w + xx]!;
        }
      d.push(s);
    }
  return { w: gray.w, h: gray.h, c: 1, d };
}

export function gaussianKernel(sigma: number): { k: number[]; size: number } {
  const half = Math.max(1, Math.ceil(3 * sigma));
  const size = 2 * half + 1;
  const k: number[] = [];
  let s = 0;
  for (let j = -half; j <= half; j++)
    for (let i = -half; i <= half; i++) {
      const v = Math.exp(-(i * i + j * j) / (2 * sigma * sigma));
      k.push(v);
      s += v;
    }
  return { k: k.map((v) => v / s), size };
}

export function morph(mask: Img, op: "erode" | "dilate", iterations = 1): Img {
  let cur = mask.d;
  for (let it = 0; it < iterations; it++) {
    const next: number[] = [];
    for (let y = 0; y < mask.h; y++)
      for (let x = 0; x < mask.w; x++) {
        let all = 1;
        let any = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const yy = y + j;
            const xx = x + i;
            if (yy < 0 || xx < 0 || yy >= mask.h || xx >= mask.w) continue; // el borde no erosiona
            const v = cur[yy * mask.w + xx]!;
            all &= v;
            any |= v;
          }
        next.push(op === "erode" ? all : any);
      }
    cur = next;
  }
  return { ...mask, d: cur };
}

export const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
export const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

export function sobelMagnitude(gray: Img): Img {
  const gx = convolve(gray, SOBEL_X, 3);
  const gy = convolve(gray, SOBEL_Y, 3);
  return { ...gray, d: gx.d.map((v, i) => Math.hypot(v, gy.d[i]!)) };
}

export interface Component {
  area: number;
  cx: number;
  cy: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  perimeter: number;
  /** Orientación del eje principal por momentos centrales (grados). */
  angle: number;
  pixels: number[];
}

/** Componentes conexas (8-vecindad) con momentos de imagen. */
export function components(mask: Img, minArea = 1): Component[] {
  const seen = new Uint8Array(mask.w * mask.h);
  const comps: Component[] = [];
  for (let s = 0; s < mask.d.length; s++) {
    if (!mask.d[s] || seen[s]) continue;
    const pixels: number[] = [];
    const q = [s];
    seen[s] = 1;
    while (q.length) {
      const p = q.pop()!;
      pixels.push(p);
      const x = p % mask.w;
      const y = Math.floor(p / mask.w);
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const xx = x + i;
          const yy = y + j;
          if (xx < 0 || yy < 0 || xx >= mask.w || yy >= mask.h) continue;
          const n = yy * mask.w + xx;
          if (mask.d[n] && !seen[n]) {
            seen[n] = 1;
            q.push(n);
          }
        }
    }
    if (pixels.length < minArea) continue;
    let m10 = 0;
    let m01 = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let perimeter = 0;
    for (const p of pixels) {
      const x = p % mask.w;
      const y = Math.floor(p / mask.w);
      m10 += x + 0.5;
      m01 += y + 0.5;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      const edge = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => {
        const xx = x + dx!;
        const yy = y + dy!;
        return xx < 0 || yy < 0 || xx >= mask.w || yy >= mask.h || !mask.d[yy * mask.w + xx];
      });
      if (edge) perimeter++;
    }
    const A = pixels.length;
    const cx = m10 / A;
    const cy = m01 / A;
    let mu20 = 0;
    let mu02 = 0;
    let mu11 = 0;
    for (const p of pixels) {
      const dx = (p % mask.w) + 0.5 - cx;
      const dy = Math.floor(p / mask.w) + 0.5 - cy;
      mu20 += dx * dx;
      mu02 += dy * dy;
      mu11 += dx * dy;
    }
    const angle = (0.5 * Math.atan2(2 * mu11, mu20 - mu02) * 180) / Math.PI;
    comps.push({
      area: A,
      cx,
      cy,
      minX,
      maxX,
      minY,
      maxY,
      perimeter,
      angle,
      pixels,
    });
  }
  return comps.sort((a, b) => b.area - a.area);
}

export function contourMask(mask: Img): Img {
  return {
    ...mask,
    d: mask.d.map((v, p) => {
      if (!v) return 0;
      const x = p % mask.w;
      const y = Math.floor(p / mask.w);
      return [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => {
        const xx = x + dx!;
        const yy = y + dy!;
        return xx < 0 || yy < 0 || xx >= mask.w || yy >= mask.h || !mask.d[yy * mask.w + xx];
      })
        ? 1
        : 0;
    }),
  };
}

/** Transformada de Hough de líneas: ρ = x·cosθ + y·senθ. Devuelve el pico. */
export function hough(mask: Img, thetaStep = 2): { rho: number; theta: number; votes: number } {
  const diag = Math.ceil(Math.hypot(mask.w, mask.h));
  const nT = Math.floor(180 / thetaStep);
  const acc = new Map<number, number>();
  let best = { rho: 0, theta: 0, votes: 0 };
  mask.d.forEach((v, p) => {
    if (!v) return;
    const x = (p % mask.w) + 0.5;
    const y = Math.floor(p / mask.w) + 0.5;
    for (let t = 0; t < nT; t++) {
      const th = (t * thetaStep * Math.PI) / 180;
      const rho = Math.round(x * Math.cos(th) + y * Math.sin(th));
      const key = (rho + diag) * nT + t;
      const c = (acc.get(key) ?? 0) + 1;
      acc.set(key, c);
      if (c > best.votes) best = { rho, theta: t * thetaStep, votes: c };
    }
  });
  return best;
}

/** Homografía 3×3 que lleva 4 puntos src a 4 puntos dst (sistema lineal 8×8). */
export function homography(src: Point[], dst: Point[]): number[] {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i]!;
    const { x: u, y: v } = dst[i]!;
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  // Eliminación gaussiana con pivoteo parcial.
  for (let c = 0; c < 8; c++) {
    let piv = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r]![c]!) > Math.abs(A[piv]![c]!)) piv = r;
    [A[c], A[piv]] = [A[piv]!, A[c]!];
    [b[c], b[piv]] = [b[piv]!, b[c]!];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r]![c]! / A[c]![c]!;
      for (let k = c; k < 8; k++) A[r]![k]! -= f * A[c]![k]!;
      b[r]! -= f * b[c]!;
    }
  }
  return [...b.map((v, i) => v / A[i]![i]!), 1];
}

export function applyH(Hm: number[], x: number, y: number): Point {
  const w = Hm[6]! * x + Hm[7]! * y + Hm[8]!;
  return {
    x: (Hm[0]! * x + Hm[1]! * y + Hm[2]!) / w,
    y: (Hm[3]! * x + Hm[4]! * y + Hm[5]!) / w,
  };
}

/** Correlación cruzada normalizada (NCC) de una plantilla en todas las posiciones. */
export function matchTemplate(gray: Img, tpl: Img): { x: number; y: number; score: number } {
  let best = { x: 0, y: 0, score: -1 };
  const tm = tpl.d.reduce((a, b) => a + b, 0) / tpl.d.length;
  const tv = Math.sqrt(tpl.d.reduce((a, v) => a + (v - tm) ** 2, 0));
  for (let y = 0; y + tpl.h <= gray.h; y++)
    for (let x = 0; x + tpl.w <= gray.w; x++) {
      let m = 0;
      for (let j = 0; j < tpl.h; j++) for (let i = 0; i < tpl.w; i++) m += gray.d[(y + j) * gray.w + x + i]!;
      m /= tpl.d.length;
      let num = 0;
      let iv = 0;
      for (let j = 0; j < tpl.h; j++)
        for (let i = 0; i < tpl.w; i++) {
          const a = gray.d[(y + j) * gray.w + x + i]! - m;
          num += a * (tpl.d[j * tpl.w + i]! - tm);
          iv += a * a;
        }
      const score = iv > 0 && tv > 0 ? num / (Math.sqrt(iv) * tv) : 0;
      if (score > best.score) best = { x, y, score };
    }
  return best;
}

export function glyphTemplate(letter: string): Img {
  const g = GLYPHS[letter]!;
  const d: number[] = [];
  for (let y = 0; y < 21; y++) for (let x = 0; x < 15; x++) d.push(g[Math.floor(y / 3)]![Math.floor(x / 3)] === "1" ? 30 : 225);
  return { w: 15, h: 21, c: 1, d };
}

// ---------------------------------------------------------------------------
// Utilidades de dibujo
// ---------------------------------------------------------------------------

const view = (img: Img) => (img.c === 3 ? img.d.map(Math.round) : img.d.map((v) => Math.round(clamp255(v))));
const maskView = (m: Img) => m.d.map((v) => (v ? 255 : 0));
const normView = (img: Img) => {
  const max = Math.max(1e-9, ...img.d.map(Math.abs));
  return img.d.map((v) => Math.round((255 * Math.abs(v)) / max));
};

function pair(a: Img, b: { d: number[]; c: 1 | 3 } | null, extra: Record<string, number[] | number> = {}): NonNullable<ModelResult["draw"]> {
  return {
    w: a.w,
    h: a.h,
    a: view(a),
    ac: a.c,
    ...(b ? { b: b.d, bc: b.c } : {}),
    ...extra,
  };
}

const SCENES = [
  { value: 0, label: "Pista con línea" },
  { value: 1, label: "Pista con sombra" },
  { value: 2, label: "Zona con pelotas" },
];
function scene(id: number): Img {
  return id === 2 ? zoneScene() : lineScene({ shadow: id === 1 ? 0.55 : 0, marker: true });
}

// ---------------------------------------------------------------------------
// Modelos
// ---------------------------------------------------------------------------

export const pixels = defineModel({
  id: "img-pixels",
  title: "Píxeles, resolución y la imagen como matriz",
  visual: "image",
  params: [
    {
      id: "scale",
      label: "Resolución",
      unit: "",
      min: 1,
      max: 8,
      step: 1,
      value: 1,
      choices: [
        { value: 1, label: "48 × 36" },
        { value: 2, label: "24 × 18" },
        { value: 4, label: "12 × 9" },
        { value: 8, label: "6 × 4" },
      ],
    },
    {
      id: "x",
      label: "Columna del píxel (x)",
      unit: "px",
      min: 0,
      max: 47,
      step: 1,
      value: 24,
    },
    {
      id: "y",
      label: "Fila del píxel (y)",
      unit: "px",
      min: 0,
      max: 35,
      step: 1,
      value: 30,
    },
  ],
  formula: ["imagen = matriz de alto × ancho × 3 canales (R, G, B), cada uno de 0 a 255", "memoria = ancho · alto · 3 bytes", "reducir resolución: cada píxel nuevo = promedio del bloque"],
  assumptions: "Imagen sintética de 48 × 36 píxeles (una cámara real entrega, por ejemplo, 640 × 480). Las coordenadas empiezan en (0, 0) arriba a la izquierda, como en OpenCV.",
  compute: ({ scale, x, y }) => {
    const src = lineScene({ marker: true });
    const w = Math.floor(W / scale);
    const h = Math.floor(H / scale);
    const d: number[] = [];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const bx = Math.min(w - 1, Math.floor(i / scale));
        const by = Math.min(h - 1, Math.floor(j / scale));
        for (let c = 0; c < 3; c++) {
          let s = 0;
          for (let jj = 0; jj < scale; jj++) for (let ii = 0; ii < scale; ii++) s += src.d[3 * ((by * scale + jj) * W + bx * scale + ii) + c]!;
          d.push(Math.round(s / (scale * scale)));
        }
      }
    const p = 3 * (y * W + x);
    const [r, g, b] = [d[p]!, d[p + 1]!, d[p + 2]!];
    return {
      outputs: [
        {
          id: "size",
          label: "Tamaño",
          unit: "",
          value: w * h,
          text: `${w} × ${h} = ${w * h} píxeles`,
        },
        out("bytes", "Memoria (RGB, 1 byte por canal)", "B", w * h * 3, 0),
        {
          id: "rgb",
          label: `Píxel (${x}, ${y})`,
          unit: "",
          value: r,
          text: `R ${r} · G ${g} · B ${b}`,
        },
        out("gray", "Su brillo en gris", "", Math.round(0.299 * r + 0.587 * g + 0.114 * b), 0),
      ],
      draw: { w: W, h: H, a: d, ac: 3, pts: [x + 0.5, y + 0.5] },
    };
  },
});

export const colorSpaces = defineModel({
  id: "img-color",
  title: "Espacios de color: RGB, HSV y CIELAB",
  visual: "image",
  params: [
    {
      id: "patch",
      label: "Parche",
      unit: "",
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Rojo" },
        { value: 1, label: "Amarillo" },
        { value: 2, label: "Verde" },
        { value: 3, label: "Pared" },
      ],
    },
    {
      id: "light",
      label: "Iluminación",
      unit: "%",
      min: 30,
      max: 130,
      step: 10,
      value: 100,
    },
    {
      id: "channel",
      label: "Ver canal",
      unit: "",
      min: 0,
      max: 5,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Color" },
        { value: 1, label: "R" },
        { value: 2, label: "G" },
        { value: 3, label: "B" },
        { value: 4, label: "H (tono)" },
        { value: 5, label: "L* (luminosidad)" },
      ],
    },
  ],
  formula: [
    "HSV: H = tono (°), S = saturación, V = valor = max(R,G,B)/255",
    "CIELAB: L* luminosidad; a* verde↔rojo; b* azul↔amarillo (sRGB D65)",
    "OpenCV guarda H de 0 a 179 (H/2) y S, V de 0 a 255",
  ],
  assumptions: "Escena sintética; «iluminación» multiplica los tres canales por igual. Por eso el tono H casi no cambia con la luz y L* sí: esa es la razón para segmentar por tono.",
  compute: ({ patch, light, channel }) => {
    const img = colorScene(11, [light / 100, light / 100, light / 100]);
    const px = [9, 23, 37, 24][patch]!;
    const py = patch === 3 ? 4 : 18;
    const p = 3 * (py * W + px);
    const [r, g, b] = [img.d[p]!, img.d[p + 1]!, img.d[p + 2]!];
    const [hh, s, v] = rgbToHsv(r, g, b);
    const [L, A, B] = rgbToLab(r, g, b);
    let shown: number[] = view(img);
    let c: 1 | 3 = 3;
    if (channel >= 1 && channel <= 3) {
      shown = Array.from({ length: W * H }, (_, i) => Math.round(img.d[3 * i + channel - 1]!));
      c = 1;
    }
    if (channel === 4) {
      shown = Array.from({ length: W * H }, (_, i) => Math.round((rgbToHsv(img.d[3 * i]!, img.d[3 * i + 1]!, img.d[3 * i + 2]!)[0] / 360) * 255));
      c = 1;
    }
    if (channel === 5) {
      shown = Array.from({ length: W * H }, (_, i) => Math.round(rgbToLab(img.d[3 * i]!, img.d[3 * i + 1]!, img.d[3 * i + 2]!)[0] * 2.55));
      c = 1;
    }
    return {
      outputs: [
        {
          id: "rgb",
          label: "RGB",
          unit: "",
          value: r,
          text: `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`,
        },
        {
          id: "bgr",
          label: "El mismo píxel en orden BGR (OpenCV)",
          unit: "",
          value: b,
          text: `${Math.round(b)}, ${Math.round(g)}, ${Math.round(r)}`,
        },
        out("H", "Tono H", "°", hh, 0),
        out("S", "Saturación S", "%", s * 100, 0),
        out("V", "Valor V", "%", v * 100, 0),
        out("L", "L*", "", L, 1),
        out("a", "a*", "", A, 1),
        out("b", "b*", "", B, 1),
      ],
      draw: {
        w: W,
        h: H,
        a: view(img),
        ac: 3,
        b: shown,
        bc: c,
        pts: [px + 0.5, py + 0.5],
      },
    };
  },
});

export const grayHist = defineModel({
  id: "img-histogram",
  title: "Escala de grises e histograma",
  visual: "image",
  params: [
    {
      id: "scene",
      label: "Escena",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: SCENES,
    },
    {
      id: "ev",
      label: "Exposición",
      unit: "EV",
      min: -2,
      max: 2,
      step: 0.5,
      value: 0,
    },
  ],
  formula: ["gris = 0.299·R + 0.587·G + 0.114·B", "exposición: cada valor × 2^EV, recortado a 0–255", "histograma: cuántos píxeles hay de cada brillo"],
  assumptions:
    "Los coeficientes son los de la recomendación ITU-R BT.601 que usa cv2.cvtColor. La exposición aquí es un multiplicador digital; en una cámara real cambia el tiempo de exposición o la ganancia del sensor.",
  compute: ({ scene: sc, ev }) => {
    const src = scene(sc);
    const k = Math.pow(2, ev);
    const img: Img = { ...src, d: src.d.map((v) => clamp255(v * k)) };
    const gray = toGray(img);
    const hist = histogram(gray, 32);
    const sat = gray.d.filter((v) => v >= 254.5).length;
    const black = gray.d.filter((v) => v < 8).length;
    return {
      outputs: [
        out("mean", "Brillo medio", "", gray.d.reduce((a, b) => a + b, 0) / gray.d.length, 0),
        out("sat", "Píxeles saturados (255)", "%", (100 * sat) / gray.d.length, 1),
        out("black", "Píxeles casi negros", "%", (100 * black) / gray.d.length, 1),
        out("otsu", "Umbral de Otsu sugerido", "", otsu(gray), 0),
      ],
      series: [
        {
          id: "h",
          label: "histograma",
          xLabel: "brillo",
          xUnit: "",
          yLabel: "píxeles",
          yUnit: "",
          points: hist.map((c, i) => ({ x: i * 8 + 4, y: c })),
        },
      ],
      draw: pair(img, { d: view(gray), c: 1 }),
    };
  },
});

export const binarize = defineModel({
  id: "img-threshold",
  title: "Binarización: global, Otsu y adaptativa",
  visual: "image",
  params: [
    {
      id: "scene",
      label: "Escena",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 1,
      choices: SCENES,
    },
    {
      id: "method",
      label: "Método",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Umbral fijo" },
        { value: 1, label: "Otsu" },
        { value: 2, label: "Adaptativo (media local)" },
      ],
    },
    {
      id: "t",
      label: "Umbral fijo",
      unit: "",
      min: 0,
      max: 255,
      step: 1,
      value: 120,
    },
    {
      id: "block",
      label: "Bloque adaptativo",
      unit: "px",
      min: 3,
      max: 21,
      step: 2,
      value: 11,
    },
    {
      id: "C",
      label: "Constante C",
      unit: "",
      min: 0,
      max: 40,
      step: 1,
      value: 15,
    },
  ],
  formula: ["fijo: oscuro si gris < T", "Otsu: T que maximiza la varianza entre clases", "adaptativo: oscuro si gris < media(bloque) − C"],
  assumptions: "La «verdad» es la línea dibujada en la escena; el error cuenta píxeles mal clasificados respecto a ella (solo en las escenas de pista).",
  compute: ({ scene: sc, method, t, block, C }) => {
    const src = sc === 2 ? zoneScene() : lineScene({ shadow: sc === 1 ? 0.55 : 0 });
    const gray = toGray(src);
    const T = method === 1 ? otsu(gray) : t;
    const mask = method === 2 ? adaptiveDark(gray, block, C) : thresholdDark(gray, T);
    let wrong = 0;
    if (sc !== 2) {
      const ls = lineScene({ shadow: sc === 1 ? 0.55 : 0 });
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((Math.abs(x + 0.5 - ls.centerAt(y)) <= 2 ? 1 : 0) !== mask.d[y * W + x]) wrong++;
    }
    const fg = mask.d.reduce((a, b) => a + b, 0);
    return {
      outputs: [
        out("T", "Umbral usado", "", method === 2 ? 0 : T, 0, method === 2 ? { text: "uno por píxel" } : {}),
        out("fg", "Píxeles de primer plano", "", fg, 0),
        out("wrong", "Píxeles mal clasificados", "", wrong, 0, sc === 2 ? { text: "sin referencia" } : {}),
        out("blobs", "Regiones separadas", "", components(mask, 3).length, 0),
      ],
      draw: pair(src, { d: maskView(mask), c: 1 }),
    };
  },
});

export const maskRoi = defineModel({
  id: "img-mask-roi",
  title: "Máscara de color y región de interés (ROI)",
  visual: "image",
  params: [
    {
      id: "hLo",
      label: "Tono mínimo",
      unit: "°",
      min: 0,
      max: 360,
      step: 5,
      value: 0,
    },
    {
      id: "hHi",
      label: "Tono máximo",
      unit: "°",
      min: 0,
      max: 360,
      step: 5,
      value: 360,
    },
    {
      id: "sMin",
      label: "Saturación mínima",
      unit: "%",
      min: 0,
      max: 100,
      step: 5,
      value: 0,
    },
    {
      id: "roi",
      label: "ROI: filas desde abajo",
      unit: "px",
      min: 6,
      max: 36,
      step: 2,
      value: 36,
    },
  ],
  formula: ["máscara(x, y) = 1 si Hmín ≤ H ≤ Hmáx y S ≥ Smín", "ROI: solo se analizan las últimas filas de la imagen"],
  assumptions: "Escena de pista con marcador verde. El tono de un gris es indefinido (H = 0): por eso se exige saturación mínima. En OpenCV el mismo filtro es cv2.inRange sobre la imagen HSV.",
  compute: ({ hLo, hHi, sMin, roi }) => {
    const img = lineScene({ marker: true });
    const mask: number[] = [];
    for (let i = 0; i < W * H; i++) {
      const [hh, s] = rgbToHsv(img.d[3 * i]!, img.d[3 * i + 1]!, img.d[3 * i + 2]!);
      const y = Math.floor(i / W);
      mask.push(y >= H - roi && hh >= hLo && hh <= hHi && s * 100 >= sMin ? 1 : 0);
    }
    let greenTrue = 0;
    let other = 0;
    mask.forEach((v, i) => {
      if (!v) return;
      const x = i % W;
      const y = Math.floor(i / W);
      if (x >= W / 2 + 6 && x < W / 2 + 12 && y >= 10 && y < 16) greenTrue++;
      else other++;
    });
    return {
      outputs: [
        out("green", "Píxeles del marcador verde en la máscara", "", greenTrue, 0),
        out("other", "Otros píxeles en la máscara", "", other, 0),
        out("roiPx", "Píxeles analizados (ROI)", "", roi * W, 0),
      ],
      draw: pair(img, { d: mask.map((v) => (v ? 255 : 0)), c: 1 }, { rect: [0, H - roi, W, roi] }),
    };
  },
});

const KERNELS: { label: string; k: number[] }[] = [
  { label: "Identidad", k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  { label: "Promedio 3×3", k: Array(9).fill(1 / 9) as number[] },
  { label: "Enfoque", k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  { label: "Sobel X (bordes verticales)", k: SOBEL_X },
  { label: "Sobel Y (bordes horizontales)", k: SOBEL_Y },
  { label: "Laplaciano", k: [0, 1, 0, 1, -4, 1, 0, 1, 0] },
];

export const convolution = defineModel({
  id: "img-convolution",
  title: "Convolución con un kernel 3×3",
  visual: "image",
  params: [
    {
      id: "kernel",
      label: "Kernel",
      unit: "",
      min: 0,
      max: KERNELS.length - 1,
      step: 1,
      value: 0,
      choices: KERNELS.map((k, i) => ({ value: i, label: k.label })),
    },
    {
      id: "x",
      label: "Píxel de ejemplo: x",
      unit: "px",
      min: 1,
      max: 46,
      step: 1,
      value: 22,
    },
    {
      id: "y",
      label: "Píxel de ejemplo: y",
      unit: "px",
      min: 1,
      max: 34,
      step: 1,
      value: 20,
    },
  ],
  formula: ["salida(x, y) = Σ kernel(i, j) · gris(x + i, y + j), con i, j ∈ {−1, 0, 1}", "bordes: se replica el píxel del borde"],
  assumptions: "Imagen de pista en gris. Los kernels con valores negativos (Sobel, Laplaciano) dan resultados negativos: aquí se muestra su valor absoluto escalado.",
  compute: ({ kernel, x, y }) => {
    const gray = toGray(lineScene({ marker: true }));
    const K = KERNELS[kernel]!.k;
    const res = convolve(gray, K, 3);
    const nb: number[] = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) nb.push(Math.round(gray.d[(y + j) * W + x + i]!));
    return {
      outputs: [
        {
          id: "nb",
          label: "Vecindario 3×3 en gris",
          unit: "",
          value: nb[4]!,
          text: [nb.slice(0, 3), nb.slice(3, 6), nb.slice(6)].map((r) => r.join(" ")).join(" / "),
        },
        {
          id: "k",
          label: "Kernel",
          unit: "",
          value: 0,
          text: [K.slice(0, 3), K.slice(3, 6), K.slice(6)].map((r) => r.map((v) => +v.toFixed(2)).join(" ")).join(" / "),
        },
        out("value", "Resultado en ese píxel", "", res.d[y * W + x]!, 1),
      ],
      draw: pair(
        gray,
        {
          d: kernel >= 3 ? normView(res) : res.d.map((v) => Math.round(clamp255(v))),
          c: 1,
        },
        { pts: [x + 0.5, y + 0.5] },
      ),
    };
  },
});

export const gaussianBlur = defineModel({
  id: "img-gaussian",
  title: "Filtro gaussiano: menos ruido, bordes más suaves",
  visual: "image",
  params: [
    {
      id: "sigma",
      label: "σ del filtro",
      unit: "px",
      min: 0.3,
      max: 3,
      step: 0.1,
      value: 0.3,
    },
    {
      id: "noise",
      label: "Ruido de la cámara",
      unit: "",
      min: 0,
      max: 40,
      step: 2,
      value: 24,
    },
  ],
  formula: ["G(i, j) = e^(−(i² + j²)/(2σ²)), normalizado para sumar 1", "tamaño del kernel = 2·⌈3σ⌉ + 1"],
  assumptions:
    "Ruido gaussiano sintético. «Ruido residual» = desviación estándar en una zona lisa del piso; «ancho del borde» = píxeles entre el 10 % y el 90 % del salto de brillo en el borde de la línea.",
  compute: ({ sigma, noise }) => {
    const gray = toGray(lineScene({ noise }));
    const { k, size } = gaussianKernel(sigma);
    const res = convolve(gray, k, size);
    const flat: number[] = [];
    for (let y = 4; y < 14; y++) for (let x = 2; x < 12; x++) flat.push(res.d[y * W + x]!);
    const m = flat.reduce((a, b) => a + b, 0) / flat.length;
    const sd = Math.sqrt(flat.reduce((a, v) => a + (v - m) ** 2, 0) / flat.length);
    // Ancho del borde: recorre la fila 30 desde el centro de la línea hacia la derecha.
    const row = Array.from({ length: 12 }, (_, i) => res.d[30 * W + W / 2 + i]!);
    const lo = Math.min(...row);
    const hi = Math.max(...row);
    const a10 = row.findIndex((v) => v > lo + 0.1 * (hi - lo));
    const a90 = row.findIndex((v) => v > lo + 0.9 * (hi - lo));
    return {
      outputs: [out("size", "Tamaño del kernel", "px", size, 0), out("sd", "Ruido residual", "niveles", sd, 1), out("edge", "Ancho del borde", "px", Math.max(0, a90 - a10), 0)],
      draw: pair(gray, { d: res.d.map((v) => Math.round(clamp255(v))), c: 1 }),
    };
  },
});

export const morphology = defineModel({
  id: "img-morphology",
  title: "Erosión, dilatación, apertura y cierre",
  visual: "image",
  params: [
    {
      id: "op",
      label: "Operación",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Ninguna" },
        { value: 1, label: "Erosión" },
        { value: 2, label: "Dilatación" },
        { value: 3, label: "Apertura (erosión → dilatación)" },
        { value: 4, label: "Cierre (dilatación → erosión)" },
      ],
    },
    {
      id: "it",
      label: "Repeticiones",
      unit: "",
      min: 1,
      max: 3,
      step: 1,
      value: 1,
    },
  ],
  formula: ["erosión: queda 1 solo si TODO el vecindario 3×3 es 1", "dilatación: queda 1 si ALGÚN vecino es 1", "apertura quita puntos sueltos; cierre tapa huecos"],
  assumptions:
    "Máscara obtenida con umbral fijo (150) sobre una pista con ruido fuerte, que deja puntos falsos. Elemento estructurante cuadrado 3×3; el borde de la imagen no erosiona (como OpenCV por defecto).",
  compute: ({ op, it }) => {
    const gray = toGray(lineScene({ noise: 38, seed: 21 }));
    const mask = thresholdDark(gray, 150);
    let res = mask;
    if (op === 1) res = morph(mask, "erode", it);
    if (op === 2) res = morph(mask, "dilate", it);
    if (op === 3) res = morph(morph(mask, "erode", it), "dilate", it);
    if (op === 4) res = morph(morph(mask, "dilate", it), "erode", it);
    const comps = components(res);
    const main = comps[0];
    return {
      outputs: [
        out(
          "fg",
          "Píxeles de primer plano",
          "",
          res.d.reduce((a, b) => a + b, 0),
          0,
        ),
        out("blobs", "Regiones (componentes)", "", comps.length, 0),
        out("main", "Área de la región principal", "px", main?.area ?? 0, 0),
        out("width", "Ancho medio de la línea", "px", main ? main.area / (main.maxY - main.minY + 1) : 0, 1),
      ],
      draw: pair(gray, { d: maskView(res), c: 1 }),
    };
  },
});

export const edges = defineModel({
  id: "img-edges",
  title: "Detección de bordes (Sobel) y contornos",
  visual: "image",
  params: [
    {
      id: "scene",
      label: "Escena",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 2,
      choices: SCENES,
    },
    {
      id: "mode",
      label: "Mostrar",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Bordes por gradiente (Sobel)" },
        { value: 1, label: "Contornos de regiones oscuras" },
      ],
    },
    {
      id: "t",
      label: "Umbral del gradiente",
      unit: "",
      min: 20,
      max: 600,
      step: 10,
      value: 40,
    },
  ],
  formula: ["Gx = Sobel X ∗ gris, Gy = Sobel Y ∗ gris", "magnitud = √(Gx² + Gy²); borde si magnitud > umbral", "contorno: píxel de la región con algún vecino fuera de ella"],
  assumptions: "Canny agrega supresión de no máximos e histéresis con dos umbrales para afinar los bordes a 1 píxel; aquí se muestra solo el paso de gradiente y umbral.",
  compute: ({ scene: sc, mode, t }) => {
    const gray = toGray(scene(sc));
    let res: Img;
    if (mode === 0) {
      const mag = sobelMagnitude(gray);
      res = { ...mag, d: mag.d.map((v) => (v > t ? 1 : 0)) };
    } else res = contourMask(thresholdDark(gray, otsu(gray)));
    const n = res.d.reduce((a, b) => a + b, 0);
    return {
      outputs: [out("n", mode === 0 ? "Píxeles de borde" : "Píxeles de contorno", "", n, 0), out("regions", "Regiones oscuras (Otsu)", "", components(thresholdDark(gray, otsu(gray)), 4).length, 0)],
      draw: pair(gray, { d: maskView(res), c: 1 }),
    };
  },
});

export const blobs = defineModel({
  id: "img-blobs",
  title: "Regiones: área, centroide, momentos y forma",
  visual: "image",
  params: [
    {
      id: "t",
      label: "Umbral (oscuro si gris <)",
      unit: "",
      min: 20,
      max: 200,
      step: 5,
      value: 60,
    },
    {
      id: "minArea",
      label: "Área mínima",
      unit: "px",
      min: 1,
      max: 60,
      step: 1,
      value: 1,
    },
    {
      id: "pick",
      label: "Región que se describe (por tamaño)",
      unit: "",
      min: 0,
      max: 5,
      step: 1,
      value: 0,
    },
  ],
  formula: [
    "área = m00 = número de píxeles",
    "centroide = (m10/m00, m01/m00)",
    "orientación = ½·atan2(2μ11, μ20 − μ02)",
    "extensión = área / área del rectángulo envolvente (círculo ≈ 0.79, cuadrado ≈ 1)",
  ],
  assumptions: "Zona sintética con dos pelotas oscuras, una plateada y dos esquinas de color. Una pelota plateada es brillante: con un umbral de «oscuro» no aparece, hace falta otra regla.",
  compute: ({ t, minArea, pick }) => {
    const img = zoneScene();
    const comps = components(thresholdDark(toGray(img), t), minArea);
    const c = comps[Math.min(pick, comps.length - 1)];
    const ext = c ? c.area / ((c.maxX - c.minX + 1) * (c.maxY - c.minY + 1)) : 0;
    const shape = !c ? "—" : ext > 0.9 ? "rectángulo" : ext > 0.65 ? "círculo" : "triángulo u otra";
    return {
      outputs: [
        out("count", "Regiones encontradas", "", comps.length, 0),
        out("area", "Área", "px", c?.area ?? 0, 0),
        {
          id: "c",
          label: "Centroide",
          unit: "",
          value: c?.cx ?? 0,
          text: c ? `(${c.cx.toFixed(1)}, ${c.cy.toFixed(1)})` : "—",
        },
        out("ext", "Extensión", "", ext, 2),
        {
          id: "shape",
          label: "Forma estimada",
          unit: "",
          value: ext,
          text: shape,
        },
        out("angle", "Orientación", "°", c?.angle ?? 0, 0),
      ],
      draw: pair(
        img,
        { d: maskView(thresholdDark(toGray(img), t)), c: 1 },
        c
          ? {
              pts: [c.cx, c.cy],
              rect: [c.minX, c.minY, c.maxX - c.minX + 1, c.maxY - c.minY + 1],
            }
          : {},
      ),
    };
  },
});

export const houghLines = defineModel({
  id: "img-hough",
  title: "Detección de líneas con la transformada de Hough",
  visual: "image",
  params: [
    {
      id: "angle",
      label: "Inclinación real de la línea",
      unit: "°",
      min: -40,
      max: 40,
      step: 5,
      value: 20,
    },
    {
      id: "step",
      label: "Resolución angular",
      unit: "°",
      min: 1,
      max: 10,
      step: 1,
      value: 2,
    },
  ],
  formula: ["cada píxel de borde vota por todas las rectas que pasan por él: ρ = x·cosθ + y·senθ", "la recta con más votos es la detectada"],
  assumptions: "Se usa la máscara de la línea (umbral de Otsu). θ se mide desde el eje x; una línea vertical tiene θ ≈ 0°.",
  compute: ({ angle, step }) => {
    const gray = toGray(lineScene({ angle }));
    const mask = thresholdDark(gray, otsu(gray));
    const hgh = hough(mask, step);
    const th = (hgh.theta * Math.PI) / 180;
    // Dos puntos de la recta detectada para dibujarla.
    const pts: number[] = [];
    if (Math.abs(Math.cos(th)) > 0.3) for (const y of [0, H]) pts.push((hgh.rho - y * Math.sin(th)) / Math.cos(th), y);
    else for (const x of [0, W]) pts.push(x, (hgh.rho - x * Math.cos(th)) / Math.sin(th));
    const tilt = hgh.theta > 90 ? 180 - hgh.theta : -hgh.theta;
    return {
      outputs: [
        out("theta", "θ detectado", "°", hgh.theta, 0),
        out("rho", "ρ detectado", "px", hgh.rho, 0),
        out("votes", "Votos del ganador", "", hgh.votes, 0),
        out("tilt", "Inclinación estimada", "°", tilt, 0),
      ],
      draw: pair(gray, { d: maskView(mask), c: 1 }, { lines: pts }),
    };
  },
});

export const lineErrors = defineModel({
  id: "img-line-error",
  title: "Error lateral y angular a partir de la imagen",
  visual: "image",
  params: [
    {
      id: "offset",
      label: "Desplazamiento real de la línea",
      unit: "px",
      min: -16,
      max: 16,
      step: 1,
      value: 8,
    },
    {
      id: "angle",
      label: "Inclinación real de la línea",
      unit: "°",
      min: -40,
      max: 40,
      step: 5,
      value: 15,
    },
    {
      id: "band",
      label: "Alto de cada franja (ROI)",
      unit: "px",
      min: 2,
      max: 12,
      step: 1,
      value: 6,
    },
  ],
  formula: ["e_lateral = x̄(franja inferior) − ancho/2", "e_angular = atan2(x̄(inferior) − x̄(superior), distancia entre franjas)"],
  assumptions:
    "Cámara fija mirando el piso, sin perspectiva (vista cenital). x̄ = centroide de los píxeles oscuros de cada franja. Signo: + = la línea está a la derecha / inclinada hacia la derecha arriba.",
  compute: ({ offset, angle, band }) => {
    const gray = toGray(lineScene({ offset, angle }));
    const mask = thresholdDark(gray, otsu(gray));
    const cx = (y0: number, y1: number) => {
      let s = 0;
      let n = 0;
      for (let y = y0; y < y1; y++)
        for (let x = 0; x < W; x++)
          if (mask.d[y * W + x]) {
            s += x + 0.5;
            n++;
          }
      return n ? s / n : NaN;
    };
    const bottom = cx(H - band, H);
    const top = cx(0, band);
    const lat = bottom - W / 2;
    const dist = H - band;
    const ang = (Math.atan2(top - bottom, dist) * 180) / Math.PI;
    return {
      outputs: [
        Number.isFinite(lat) ? out("lat", "Error lateral", "px", lat, 1) : { ...out("lat", "Error lateral", "px", 0, 1), text: "sin línea" },
        Number.isFinite(ang) ? out("ang", "Error angular", "°", ang, 1) : { ...out("ang", "Error angular", "°", 0, 1), text: "sin dato" },
        flag("seen", "Línea visible en ambas franjas", Number.isFinite(top) && Number.isFinite(bottom), "Sí", "No"),
      ],
      draw: pair(
        gray,
        { d: maskView(mask), c: 1 },
        {
          pts: Number.isFinite(top) && Number.isFinite(bottom) ? [bottom, H - band / 2, top, band / 2] : [],
          rect: [0, H - band, W, band, 0, 0, W, band],
        },
      ),
    };
  },
});

/** Escena vista en perspectiva: piso con dos rieles paralelos proyectado con una homografía. */
const PERSPECTIVE_TOP = 0.35;
function perspectiveScene(): Img {
  const src = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];
  const inset = (W * (1 - PERSPECTIVE_TOP)) / 2;
  const dst = [
    { x: inset, y: 0 },
    { x: W - inset, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];
  const Hinv = homography(dst, src); // de la imagen al piso
  // Supermuestreo 4 × 4 por píxel: arriba los rieles miden menos de 2 px y, con una sola muestra,
  // aparecían o desaparecían enteros y desplazaban su centro.
  const S = 4;
  const d: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let rail = 0;
      for (let j = 0; j < S; j++)
        for (let i = 0; i < S; i++) {
          const p = applyH(Hinv, x + (i + 0.5) / S, y + (j + 0.5) / S);
          if (p.x >= 0 && p.x <= W && (Math.abs(p.x - W * 0.3) < 2.5 || Math.abs(p.x - W * 0.7) < 2.5)) rail++;
        }
      const v = 220 - (190 * rail) / (S * S);
      d.push(v, v, v);
    }
  return { w: W, h: H, c: 3, d };
}

export const perspective = defineModel({
  id: "img-perspective",
  title: "Perspectiva y homografía: vista de pájaro",
  visual: "image",
  params: [
    {
      id: "top",
      label: "Ancho superior del trapecio de origen",
      unit: "%",
      min: 10,
      max: 100,
      step: 5,
      value: 100,
    },
  ],
  formula: ["[u, v, w]ᵀ = H · [x, y, 1]ᵀ; píxel = (u/w, v/w)", "H se obtiene de 4 pares de puntos (sistema lineal de 8 ecuaciones)"],
  assumptions: "La cámara ve dos rieles paralelos del piso; por la perspectiva convergen. Si el trapecio elegido coincide con el de la cámara (35 %), la vista corregida muestra rieles paralelos.",
  compute: ({ top }) => {
    const img = perspectiveScene();
    const inset = (W * (1 - top / 100)) / 2;
    const Hm = homography(
      [
        { x: 0, y: 0 },
        { x: W, y: 0 },
        { x: W, y: H },
        { x: 0, y: H },
      ],
      [
        { x: inset, y: 0 },
        { x: W - inset, y: 0 },
        { x: W, y: H },
        { x: 0, y: H },
      ],
    );
    // Interpolación bilineal (como cv2.warpPerspective con INTER_LINEAR); fuera de la imagen, gris.
    const at = (xi: number, yi: number) => img.d[3 * (Math.min(H - 1, Math.max(0, yi)) * W + Math.min(W - 1, Math.max(0, xi)))]!;
    const out1: number[] = [];
    const outside: boolean[] = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const p = applyH(Hm, x + 0.5, y + 0.5);
        outside.push(p.x < 0 || p.y < 0 || p.x > W || p.y > H);
        if (outside.at(-1)) {
          out1.push(128);
          continue;
        }
        const fx = p.x - 0.5;
        const fy = p.y - 0.5;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const ax = fx - x0;
        const ay = fy - y0;
        out1.push((1 - ay) * ((1 - ax) * at(x0, y0) + ax * at(x0 + 1, y0)) + ay * ((1 - ax) * at(x0, y0 + 1) + ax * at(x0 + 1, y0 + 1)));
      }
    // Centro de cada riel = centroide ponderado por lo oscuro (220 = piso, 30 = riel).
    const gap = (y: number) => {
      const centre = (from: number, to: number) => {
        let s = 0;
        let n = 0;
        for (let i = from; i < to; i++) {
          const w = outside[y * W + i] ? 0 : Math.max(0, 200 - out1[y * W + i]!);
          s += w * (i + 0.5);
          n += w;
        }
        return n > 0 ? s / n : NaN;
      };
      return centre(W / 2, W) - centre(0, W / 2);
    };
    const gTop = gap(3);
    const gBot = gap(H - 4);
    return {
      outputs: [
        Number.isFinite(gTop)
          ? out("gTop", "Separación de rieles arriba", "px", gTop, 1)
          : {
              ...out("gTop", "Separación de rieles arriba", "px", 0, 1),
              text: "un riel salió de la imagen",
            },
        Number.isFinite(gBot)
          ? out("gBot", "Separación de rieles abajo", "px", gBot, 1)
          : {
              ...out("gBot", "Separación de rieles abajo", "px", 0, 1),
              text: "un riel salió de la imagen",
            },
        Number.isFinite(gTop / gBot)
          ? out("ratio", "Arriba / abajo (1 = paralelos)", "", gTop / gBot, 2)
          : {
              ...out("ratio", "Arriba / abajo (1 = paralelos)", "", 0, 2),
              text: "sin dato",
            },
      ],
      draw: {
        w: W,
        h: H,
        a: view(img),
        ac: 3,
        b: out1,
        bc: 1,
        poly: [inset, 0, W - inset, 0, W, H, 0, H],
      },
    };
  },
});

export const pinhole = defineModel({
  id: "pinhole",
  title: "Modelo pinhole: tamaño en la imagen y distancia",
  visual: "plot",
  params: [
    {
      id: "f",
      label: "Distancia focal",
      unit: "px",
      min: 200,
      max: 1200,
      step: 10,
      value: 600,
    },
    {
      id: "Hobj",
      label: "Altura real del objeto",
      unit: "cm",
      min: 2,
      max: 20,
      step: 0.5,
      value: 5,
    },
    {
      id: "Z",
      label: "Distancia al objeto",
      unit: "cm",
      min: 10,
      max: 150,
      step: 1,
      value: 40,
    },
  ],
  formula: ["h_imagen = f · H / Z", "Z estimada = f · H / h_imagen"],
  assumptions: "Cámara ideal sin distorsión, objeto perpendicular al eje óptico. f en píxeles se obtiene al calibrar; un error de 1 px en h produce más error en Z cuanto más lejos está el objeto.",
  compute: ({ f, Hobj, Z }) => {
    const h = (f * Hobj) / Z;
    const zErr = (f * Hobj) / Math.max(1, h - 1) - Z;
    return {
      outputs: [out("h", "Altura en la imagen", "px", h, 1), out("zErr", "Error en Z si h se mide 1 px menor", "cm", zErr, 2)],
      series: [
        {
          id: "h",
          label: "h vs Z",
          xLabel: "Z",
          xUnit: "cm",
          yLabel: "h",
          yUnit: "px",
          points: range(10, 150, 40).map((z) => ({ x: z, y: (f * Hobj) / z })),
        },
      ],
    };
  },
});

export const distortion = defineModel({
  id: "img-distortion",
  title: "Calibración: corregir la distorsión radial",
  visual: "image",
  params: [
    {
      id: "k1",
      label: "Coeficiente k1 que propones",
      unit: "",
      min: -0.4,
      max: 0.2,
      step: 0.02,
      value: 0,
    },
  ],
  formula: ["punto distorsionado = punto · (1 + k1·r²), r = distancia normalizada al centro", "calibrar = encontrar los parámetros que dejan rectas las líneas rectas"],
  assumptions:
    "La «lente» simulada tiene k1 = −0.24 (barril). OpenCV estima f, centro óptico y varios coeficientes a partir de muchas fotos de un tablero (cv2.calibrateCamera); aquí se ajusta solo k1 a mano para entender la idea.",
  compute: ({ k1 }) => {
    const TRUE_K = -0.24;
    const cx = W / 2;
    const cy = H / 2;
    const norm = Math.hypot(cx, cy);
    const grid = (x: number, y: number) => x % 8 < 1 || y % 8 < 1;
    const sample = (k: number, x: number, y: number) => {
      const nx = (x - cx) / norm;
      const ny = (y - cy) / norm;
      const f = 1 + k * (nx * nx + ny * ny);
      return { x: cx + nx * f * norm, y: cy + ny * f * norm };
    };
    // Imagen capturada: el píxel distorsionado d viene del punto u del plano con d = u·(1 + k·|u|²);
    // se invierte numéricamente (iteración de punto fijo) para saber qué parte del plano ve cada píxel.
    const shot = (x: number, y: number) => {
      const dx = (x - cx) / norm;
      const dy = (y - cy) / norm;
      let ux = dx;
      let uy = dy;
      for (let it = 0; it < 8; it++) {
        const f = 1 + TRUE_K * (ux * ux + uy * uy);
        ux = dx / f;
        uy = dy / f;
      }
      return grid(Math.round(cx + ux * norm + 400), Math.round(cy + uy * norm + 400));
    };
    const a: number[] = [];
    const b: number[] = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        a.push(shot(x, y) ? 40 : 225);
        const q = sample(k1, x, y);
        b.push(shot(q.x, q.y) ? 40 : 225);
      }
    // Rectitud: posición de la primera línea vertical oscura (columnas 2–15) en cada fila,
    // saltando las filas que son líneas horizontales.
    const cols: number[] = [];
    for (let y = 2; y < H - 2; y++) {
      const row = b.slice(y * W + 2, y * W + 16);
      if (row.filter((v) => v < 100).length > 5) continue;
      const i = row.findIndex((v) => v < 100);
      if (i >= 0) cols.push(i);
    }
    const mean = cols.reduce((s2, v) => s2 + v, 0) / Math.max(1, cols.length);
    const bend = Math.sqrt(cols.reduce((s2, v) => s2 + (v - mean) ** 2, 0) / Math.max(1, cols.length));
    return {
      outputs: [out("bend", "Curvatura residual de una línea recta", "px", bend, 2), out("diff", "Diferencia con la lente", "", Math.abs(k1 - TRUE_K), 2)],
      draw: { w: W, h: H, a, ac: 1, b, bc: 1 },
    };
  },
});

export const whiteBalance = defineModel({
  id: "img-white-balance",
  title: "Exposición y balance de blancos",
  visual: "image",
  params: [
    {
      id: "lamp",
      label: "Iluminación",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 1,
      choices: [
        { value: 0, label: "Fría (azulada)" },
        { value: 1, label: "Cálida (amarillenta)" },
        { value: 2, label: "Neutra" },
      ],
    },
    {
      id: "wb",
      label: "Balance de blancos",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Sin corregir" },
        { value: 1, label: "Mundo gris (automático)" },
      ],
    },
    {
      id: "ev",
      label: "Exposición",
      unit: "EV",
      min: -2,
      max: 2,
      step: 0.5,
      value: 0,
    },
  ],
  formula: ["mundo gris: ganancia de cada canal = media global / media del canal", "exposición: valor × 2^EV, recortado a 255"],
  assumptions:
    "Las lámparas multiplican los canales por factores de ejemplo (fría 0.8/0.95/1.25; cálida 1.25/1.0/0.7). «Mundo gris» supone que, en promedio, la escena es gris: falla si domina un color.",
  compute: ({ lamp, wb, ev }) => {
    const tint: [number, number, number] = lamp === 0 ? [0.8, 0.95, 1.25] : lamp === 1 ? [1.25, 1, 0.7] : [1, 1, 1];
    const k = Math.pow(2, ev);
    const base = colorScene(11, tint);
    let d = base.d.map((v) => clamp255(v * k));
    if (wb === 1) {
      const means = [0, 1, 2].map((c) => d.filter((_, i) => i % 3 === c).reduce((a, b) => a + b, 0) / (W * H));
      const g = (means[0]! + means[1]! + means[2]!) / 3;
      d = d.map((v, i) => clamp255(v * (g / Math.max(1, means[i % 3]!))));
    }
    const wall = [0, 1, 2].map((c) => {
      let s = 0;
      for (let y = 1; y < 8; y++) for (let x = 2; x < 46; x++) s += d[3 * (y * W + x) + c]!;
      return s / (7 * 44);
    });
    const [hh] = rgbToHsv(d[3 * (18 * W + 37)]!, d[3 * (18 * W + 37) + 1]!, d[3 * (18 * W + 37) + 2]!);
    return {
      outputs: [
        {
          id: "wall",
          label: "Pared (debería ser gris)",
          unit: "",
          value: wall[0]!,
          text: wall.map((v) => Math.round(v)).join(" / "),
        },
        out("cast", "Dominante de color en la pared", "niveles", Math.max(...wall) - Math.min(...wall), 0),
        out("hue", "Tono del parche verde", "°", hh, 0),
        out("sat", "Píxeles saturados", "%", (100 * d.filter((v) => v >= 254.5).length) / d.length, 1),
      ],
      draw: {
        w: W,
        h: H,
        a: base.d.map(Math.round),
        ac: 3,
        b: d.map(Math.round),
        bc: 3,
      },
    };
  },
});

export const templateMatch = defineModel({
  id: "img-template",
  title: "Template matching y reconocimiento de letras",
  visual: "image",
  params: [
    {
      id: "letter",
      label: "Letra en la pared",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: LETTERS.map((l, i) => ({ value: i, label: l })),
    },
    {
      id: "rot",
      label: "Rotación de la letra",
      unit: "°",
      min: 0,
      max: 270,
      step: 90,
      value: 0,
      choices: [0, 90, 180, 270].map((v) => ({ value: v, label: `${v}°` })),
    },
    {
      id: "noise",
      label: "Ruido",
      unit: "",
      min: 0,
      max: 60,
      step: 5,
      value: 10,
    },
  ],
  formula: ["NCC(x, y) = Σ (I − Ī)(T − T̄) / √(Σ(I − Ī)² · Σ(T − T̄)²)", "letra reconocida = plantilla con mayor NCC"],
  assumptions:
    "Tres plantillas (H, S, U) en posición normal, de 15 × 21 px. Template matching no tolera rotaciones ni cambios de escala: para eso se prueban plantillas rotadas o se usan características invariantes.",
  compute: ({ letter, rot, noise }) => {
    const gray = toGray(letterScene(LETTERS[letter]!, rot, noise));
    const scores = LETTERS.map((l) => matchTemplate(gray, glyphTemplate(l)));
    let best = 0;
    scores.forEach((s, i) => (s.score > scores[best]!.score ? (best = i) : 0));
    const b = scores[best]!;
    return {
      outputs: [
        ...LETTERS.map((l, i) => out(`s${l}`, `Similitud con «${l}»`, "", scores[i]!.score, 2)),
        {
          id: "pred",
          label: "Letra reconocida",
          unit: "",
          value: best,
          text: LETTERS[best]!,
        },
        flag("ok", "¿Correcta?", best === letter, "Sí", "No"),
      ],
      draw: { w: W, h: H, a: view(gray), ac: 1, rect: [b.x, b.y, 15, 21] },
    };
  },
});

/** Marcadores educativos 4×4 (no son ArUco ni AprilTag oficiales). */
export const MARKERS = [0b1000_0110_0101_0011, 0b0110_1001_1100_0101, 0b1111_0001_1010_0100, 0b0011_1100_0110_1001];
function rot90(bits: number): number {
  let r = 0;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (bits & (1 << (15 - (y * 4 + x)))) r |= 1 << (15 - (x * 4 + (3 - y)));
  return r;
}
const popcount = (v: number) =>
  v
    .toString(2)
    .split("")
    .filter((c) => c === "1").length;

export const markers = defineModel({
  id: "img-marker",
  title: "Marcadores visuales: leer un código binario",
  visual: "image",
  params: [
    {
      id: "id",
      label: "Marcador colocado",
      unit: "",
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: MARKERS.map((_, i) => ({ value: i, label: `ID ${i}` })),
    },
    {
      id: "rot",
      label: "Rotación",
      unit: "°",
      min: 0,
      max: 270,
      step: 90,
      value: 90,
      choices: [0, 90, 180, 270].map((v) => ({ value: v, label: `${v}°` })),
    },
    {
      id: "noise",
      label: "Ruido",
      unit: "",
      min: 0,
      max: 120,
      step: 10,
      value: 20,
    },
    {
      id: "check",
      label: "Probar las 4 rotaciones",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "No" },
        { value: 1, label: "Sí" },
      ],
    },
  ],
  formula: ["muestrear el centro de cada celda 4×4 → bits (oscuro = 1)", "buscar el código del diccionario con menor distancia de Hamming, probando rotaciones"],
  assumptions:
    "Diccionario educativo de 4 códigos de 16 bits con borde negro. ArUco y AprilTag usan diccionarios diseñados para maximizar la distancia de Hamming y además estiman la pose 3D del marcador.",
  compute: ({ id, rot, noise, check }) => {
    const rnd = mulberry32(17);
    let bits = MARKERS[id]!;
    for (let r = 0; r < rot; r += 90) bits = rot90(bits);
    const cell = 5;
    const ox = Math.floor((W - 6 * cell) / 2);
    const oy = Math.floor((H - 6 * cell) / 2);
    const d: number[] = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const cx = Math.floor((x - ox) / cell);
        const cy = Math.floor((y - oy) / cell);
        let v = 225;
        if (cx >= 0 && cy >= 0 && cx < 6 && cy < 6) {
          const border = cx === 0 || cy === 0 || cx === 5 || cy === 5;
          v = border || bits & (1 << (15 - ((cy - 1) * 4 + (cx - 1)))) ? 25 : 225;
        }
        d.push(clamp255(v + gaussian(rnd, noise)));
      }
    let read = 0;
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) if (d[(oy + (cy + 1) * cell + 2) * W + ox + (cx + 1) * cell + 2]! < 125) read |= 1 << (15 - (cy * 4 + cx));
    let best = { id: -1, dist: 99, rot: 0 };
    MARKERS.forEach((m, i) => {
      let r = read;
      for (let k = 0; k < (check ? 4 : 1); k++) {
        const dist = popcount(r ^ m);
        if (dist < best.dist) best = { id: i, dist, rot: (360 - k * 90) % 360 };
        r = rot90(r);
      }
    });
    const ok = best.dist <= 2;
    return {
      outputs: [
        {
          id: "bits",
          label: "Bits leídos",
          unit: "",
          value: read,
          text: read
            .toString(2)
            .padStart(16, "0")
            .replace(/(.{4})/g, "$1 ")
            .trim(),
        },
        {
          id: "det",
          label: "ID detectado",
          unit: "",
          value: ok ? best.id : -1,
          text: ok ? `ID ${best.id}` : "ninguno (demasiados bits distintos)",
        },
        out("dist", "Bits distintos (Hamming)", "", best.dist, 0),
        flag("ok", "¿Correcto?", ok && best.id === id, "Sí", "No"),
      ],
      draw: { w: W, h: H, a: d.map(Math.round), ac: 1 },
    };
  },
});

export const colorClassify = defineModel({
  id: "img-color-classify",
  title: "Clasificación de colores por tono",
  visual: "image",
  params: [
    {
      id: "hLo",
      label: "Tono mínimo",
      unit: "°",
      min: 0,
      max: 360,
      step: 5,
      value: 0,
    },
    {
      id: "hHi",
      label: "Tono máximo",
      unit: "°",
      min: 0,
      max: 360,
      step: 5,
      value: 360,
    },
    {
      id: "sMin",
      label: "Saturación mínima",
      unit: "%",
      min: 0,
      max: 100,
      step: 5,
      value: 0,
    },
    {
      id: "lamp",
      label: "Iluminación",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Neutra" },
        { value: 1, label: "Cálida" },
      ],
    },
  ],
  formula: ["píxel ∈ clase si Hmín ≤ H ≤ Hmáx y S ≥ Smín", "rojo envuelve 0°/360°: requiere dos rangos"],
  assumptions: "Parches rojo, amarillo y verde de 11 × 16 px (176 px cada uno) sobre pared gris. Bajo luz cálida los tonos se desplazan: un rango ajustado con una luz puede fallar con otra.",
  compute: ({ hLo, hHi, sMin, lamp }) => {
    const img = colorScene(11, lamp ? [1.25, 1, 0.7] : [1, 1, 1]);
    const counts = [0, 0, 0, 0];
    const mask: number[] = [];
    for (let i = 0; i < W * H; i++) {
      const [hh, s] = rgbToHsv(img.d[3 * i]!, img.d[3 * i + 1]!, img.d[3 * i + 2]!);
      const on = hh >= hLo && hh <= hHi && s * 100 >= sMin ? 1 : 0;
      mask.push(on);
      if (!on) continue;
      const x = i % W;
      const y = Math.floor(i / W);
      const p = y >= 10 && y < 26 ? (x >= 4 && x < 15 ? 0 : x >= 18 && x < 29 ? 1 : x >= 32 && x < 43 ? 2 : 3) : 3;
      counts[p]!++;
    }
    return {
      outputs: [
        out("red", "Píxeles del parche rojo", "", counts[0]!, 0),
        out("yellow", "Píxeles del parche amarillo", "", counts[1]!, 0),
        out("green", "Píxeles del parche verde", "", counts[2]!, 0),
        out("wall", "Píxeles de pared (falsos)", "", counts[3]!, 0),
      ],
      draw: {
        w: W,
        h: H,
        a: img.d.map(Math.round),
        ac: 3,
        b: mask.map((v) => (v ? 255 : 0)),
        bc: 1,
      },
    };
  },
});

export const pipeline = defineModel({
  id: "img-pipeline",
  title: "Pipeline de visión para seguir la línea",
  visual: "image",
  params: [
    {
      id: "blur",
      label: "1. Suavizado gaussiano",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "No" },
        { value: 1, label: "Sí (σ = 1)" },
      ],
    },
    {
      id: "thr",
      label: "2. Binarización",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Umbral fijo 100" },
        { value: 1, label: "Otsu" },
        { value: 2, label: "Adaptativa (bloque 11, C = 20)" },
      ],
    },
    {
      id: "open",
      label: "3. Apertura morfológica",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "No" },
        { value: 1, label: "Sí" },
      ],
    },
    {
      id: "roi",
      label: "4. Región de interés",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Imagen completa" },
        { value: 1, label: "Franja inferior" },
      ],
    },
  ],
  formula: ["imagen → [suavizar] → binarizar → [apertura] → [ROI] → centroide → error lateral", "costo: número de operaciones por píxel que se ejecutan en cada cuadro"],
  assumptions:
    "Pista con sombra fuerte y ruido. La verdad conocida es el centro de la línea en la franja inferior; «error del pipeline» = diferencia con esa verdad. Costo relativo estimado contando operaciones por píxel (no tiempos medidos en una Raspberry Pi).",
  compute: ({ blur, thr, open, roi }) => {
    const sc = lineScene({ shadow: 0.6, noise: 22, offset: -6, seed: 33 });
    let gray = toGray(sc);
    let cost = 3;
    if (blur) {
      const g = gaussianKernel(1);
      gray = convolve(gray, g.k, g.size);
      cost += g.size * g.size;
    }
    let mask = thr === 0 ? thresholdDark(gray, 100) : thr === 1 ? thresholdDark(gray, otsu(gray)) : adaptiveDark(gray, 11, 20);
    cost += thr === 2 ? 121 : 1;
    if (open) {
      mask = morph(morph(mask, "erode"), "dilate");
      cost += 18;
    }
    const y0 = roi ? H - 8 : 0;
    let s = 0;
    let n = 0;
    for (let y = y0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (mask.d[y * W + x]) {
          s += x + 0.5;
          n++;
        }
    const est = n ? s / n : NaN;
    const truth = sc.centerAt(H - 4);
    const blobsN = components({ ...mask, d: mask.d.map((v, i) => (Math.floor(i / W) >= y0 ? v : 0)) }, 2).length;
    return {
      outputs: [
        out("err", "Error del pipeline", "px", Number.isFinite(est) ? Math.abs(est - truth) : 99, 1),
        out("blobs", "Regiones detectadas en la ROI", "", blobsN, 0),
        out("cost", "Costo relativo por píxel", "ops", cost, 0),
      ],
      draw: pair(
        sc,
        { d: maskView(mask), c: 1 },
        {
          rect: [0, y0, W, H - y0],
          pts: Number.isFinite(est) ? [est, H - 4] : [],
        },
      ),
    };
  },
});

export const cameraFollow = defineModel({
  id: "camera-follow",
  title: "Visión en tiempo real: FPS, latencia y seguimiento",
  visual: "plot",
  params: [
    {
      id: "fps",
      label: "Cuadros procesados por segundo",
      unit: "FPS",
      min: 2,
      max: 60,
      step: 1,
      value: 10,
    },
    {
      id: "lat",
      label: "Latencia de procesamiento",
      unit: "ms",
      min: 0,
      max: 300,
      step: 10,
      value: 120,
    },
    {
      id: "v",
      label: "Velocidad del robot",
      unit: "cm/s",
      min: 5,
      max: 60,
      step: 5,
      value: 30,
    },
    {
      id: "kp",
      label: "Ganancia de giro",
      unit: "(°/s)/cm",
      min: 2,
      max: 100,
      step: 2,
      value: 12,
    },
  ],
  formula: ["la cámara mide el error lateral cada 1/FPS s; el dato llega con la latencia", "dθ/dt = −kp·e_medido; de/dt = v·sen(θ − θ_pista)"],
  assumptions:
    "Curva de radio 40 cm a partir de t = 1 s, robot que gira sin derrapar. La pista es un escenario de aprendizaje; el modelo muestra el efecto de FPS y latencia, no el de un robot específico.",
  compute: ({ fps, lat, v, kp }) => {
    const dt = 0.005;
    let e = 0;
    let th = 0;
    let tTrack = 0;
    let last = 0;
    let lastFrame = -1;
    const queue: { t: number; e: number }[] = [];
    let maxE = 0;
    const pts: Point[] = [];
    for (let t = 0; t <= 4; t += dt) {
      if (t >= 1) tTrack += (v / 40) * dt;
      if (t - lastFrame >= 1 / fps - 1e-9) {
        lastFrame = t;
        queue.push({ t: t + lat / 1000, e });
      }
      while (queue.length && queue[0]!.t <= t) last = queue.shift()!.e;
      th += ((-kp * last * Math.PI) / 180) * dt;
      e += v * Math.sin(th - tTrack) * dt;
      maxE = Math.max(maxE, Math.abs(e));
      if (Math.round(t / dt) % 10 === 0) pts.push({ x: t, y: e });
    }
    return {
      outputs: [out("maxE", "Desviación máxima", "cm", maxE, 1), flag("on", "¿La línea sigue a la vista (±3 cm)?", maxE <= 3, "Sí", "No"), out("blind", "Avance entre cuadros", "cm", v / fps, 1)],
      series: [
        {
          id: "e",
          label: "error lateral",
          xLabel: "t",
          xUnit: "s",
          yLabel: "e",
          yUnit: "cm",
          points: pts,
        },
      ],
      status: maxE <= 3 ? "ok" : "bad",
    };
  },
});

export const VISION_MODELS = [
  pixels,
  colorSpaces,
  grayHist,
  binarize,
  maskRoi,
  convolution,
  gaussianBlur,
  morphology,
  edges,
  blobs,
  houghLines,
  lineErrors,
  perspective,
  pinhole,
  distortion,
  whiteBalance,
  templateMatch,
  markers,
  colorClassify,
  pipeline,
  cameraFollow,
];
