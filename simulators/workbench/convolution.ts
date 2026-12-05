/**
 * Banco de convolución: filtrado lineal 3×3 sobre una imagen sintética en escala de grises.
 *
 * Se calcula lo mismo que cv2.filter2D con ddepth de punto flotante: la correlación
 * g(x, y) = Σᵢ Σⱼ k(i, j)·f(x+i, y+j) / divisor (para kernels simétricos coincide con la
 * convolución). Los bordes se rellenan como en OpenCV (BORDER_REPLICATE, BORDER_CONSTANT con 0
 * y BORDER_REFLECT_101, que es el valor por omisión de OpenCV). La salida se puede mostrar
 * como uint8 recortado (lo que pasa si el destino es CV_8U), como valor absoluto recortado o
 * con signo, para ver por qué un filtro de bordes «sale negro».
 *
 * La imagen es sintética (piso claro con una línea oscura inclinada y ruido de semilla fija):
 * no es una foto de la pista.
 */
import { mulberry32 } from "../random";

export const IMG_W = 12;
export const IMG_H = 12;

export const BORDERS = [
  { value: 0, label: "Replicar el borde", cv: "BORDER_REPLICATE" },
  { value: 1, label: "Ceros", cv: "BORDER_CONSTANT (0)" },
  { value: 2, label: "Reflejar", cv: "BORDER_REFLECT_101" },
] as const;

export const OUT_MODES = [
  { value: 0, label: "uint8 recortado (0–255)" },
  { value: 1, label: "Valor absoluto, recortado" },
  { value: 2, label: "Con signo (sin recortar)" },
] as const;

export interface KernelPreset {
  value: number;
  id: string;
  label: string;
  /** Pesos enteros por renglón, de arriba abajo. */
  k: readonly number[];
  div: number;
  what: string;
}

/** value 0 queda reservado para «personalizado». */
export const PRESETS: readonly KernelPreset[] = [
  { value: 1, id: "identity", label: "Identidad", k: [0, 0, 0, 0, 1, 0, 0, 0, 0], div: 1, what: "Deja cada píxel igual." },
  { value: 2, id: "box", label: "Promedio 3×3", k: [1, 1, 1, 1, 1, 1, 1, 1, 1], div: 9, what: "Media de los 9 vecinos: suaviza y reduce el ruido." },
  { value: 3, id: "gauss", label: "Gaussiano 3×3", k: [1, 2, 1, 2, 4, 2, 1, 2, 1], div: 16, what: "Promedio con más peso al centro: suaviza borrando menos el borde." },
  { value: 4, id: "sobel-x", label: "Sobel x", k: [-1, 0, 1, -2, 0, 2, -1, 0, 1], div: 1, what: "Derivada horizontal: responde a bordes verticales." },
  { value: 5, id: "sobel-y", label: "Sobel y", k: [-1, -2, -1, 0, 0, 0, 1, 2, 1], div: 1, what: "Derivada vertical: responde a bordes horizontales." },
  { value: 6, id: "laplace", label: "Laplaciano", k: [0, 1, 0, 1, -4, 1, 0, 1, 0], div: 1, what: "Segunda derivada: responde a cambios en cualquier dirección." },
  { value: 7, id: "sharpen", label: "Realce", k: [0, -1, 0, -1, 5, -1, 0, -1, 0], div: 1, what: "Identidad menos el laplaciano: acentúa los bordes." },
];

export const DIVISORS = [1, 2, 4, 8, 9, 16] as const;

export function presetByValue(v: number): KernelPreset | undefined {
  return PRESETS.find((p) => p.value === v);
}

/** Imagen sintética: piso claro (≈200) y una línea oscura (≈40) de 3 píxeles, inclinada. */
export function syntheticTrack(seed = 7): number[] {
  const rnd = mulberry32(seed);
  const img: number[] = [];
  for (let y = 0; y < IMG_H; y++) {
    // El centro de la línea se corre un píxel cada cuatro renglones.
    const c = 4 + Math.floor(y / 4);
    for (let x = 0; x < IMG_W; x++) {
      const base = Math.abs(x - c) <= 1 ? 40 : 200;
      const noise = Math.round((rnd() - 0.5) * 6);
      img.push(Math.min(255, Math.max(0, base + noise)));
    }
  }
  return img;
}

function index(v: number, n: number, border: number): number | null {
  if (v >= 0 && v < n) return v;
  if (border === 1) return null;
  if (border === 0) return v < 0 ? 0 : n - 1;
  // BORDER_REFLECT_101: gfedcb|abcdefgh|gfedcba
  if (n === 1) return 0;
  let r = v;
  while (r < 0 || r >= n) r = r < 0 ? -r : 2 * (n - 1) - r;
  return r;
}

export function pixelAt(img: readonly number[], w: number, h: number, x: number, y: number, border: number): number {
  const xi = index(x, w, border);
  const yi = index(y, h, border);
  if (xi === null || yi === null) return 0;
  return img[yi * w + xi]!;
}

/** Los 9 vecinos de (x, y), por renglón de arriba abajo, con el relleno elegido. */
export function neighborhood(img: readonly number[], w: number, h: number, x: number, y: number, border: number): number[] {
  const out: number[] = [];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) out.push(pixelAt(img, w, h, x + i, y + j, border));
  return out;
}

export function correlateAt(img: readonly number[], w: number, h: number, x: number, y: number, k: readonly number[], div: number, border: number): number {
  const nb = neighborhood(img, w, h, x, y, border);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += k[i]! * nb[i]!;
  return sum / div;
}

export function filter2D(img: readonly number[], w: number, h: number, k: readonly number[], div: number, border: number): number[] {
  const out = new Array<number>(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = correlateAt(img, w, h, x, y, k, div, border);
  return out;
}

/** Cómo se guarda el resultado según el tipo de la imagen destino. */
export function toOutput(v: number, mode: number): number {
  if (mode === 2) return v;
  const a = mode === 1 ? Math.abs(v) : v;
  return Math.min(255, Math.max(0, Math.round(a)));
}

/** Kernel efectivo: el de un preajuste o los pesos personalizados. */
export function kernelOf(p: Readonly<Record<string, number>>): { k: number[]; div: number; preset: KernelPreset | undefined } {
  const preset = presetByValue(p.preset ?? 0);
  if (preset) return { k: [...preset.k], div: preset.div, preset };
  const k = Array.from({ length: 9 }, (_, i) => p[`k${i}`] ?? 0);
  return { k, div: p.div && p.div > 0 ? p.div : 1, preset: undefined };
}

/** Puntos de prueba fijos para objetivos: un píxel en el borde izquierdo de la línea y uno de piso liso. */
export const PROBE_EDGE = { x: 2, y: 2 } as const;
export const PROBE_FLAT = { x: 9, y: 9 } as const;

export interface ConvolutionRun {
  img: number[];
  raw: number[];
  shown: number[];
  k: number[];
  div: number;
  preset: KernelPreset | undefined;
  neighbors: number[];
  value: number;
  rawValue: number;
  gain: number;
  clipped: number;
  edge: number;
  flat: number;
}

export function runConvolution(p: Readonly<Record<string, number>>): ConvolutionRun {
  const img = syntheticTrack();
  const { k, div, preset } = kernelOf(p);
  const border = p.border ?? 0;
  const mode = p.mode ?? 0;
  const x = Math.round(p.x ?? 0);
  const y = Math.round(p.y ?? 0);
  const raw = filter2D(img, IMG_W, IMG_H, k, div, border);
  const shown = raw.map((v) => toOutput(v, mode));
  const clipped = mode === 2 ? 0 : raw.filter((v) => (mode === 1 ? Math.abs(v) : v) < -0.5 || (mode === 1 ? Math.abs(v) : v) > 255.5).length;
  const at = (q: { x: number; y: number }) => toOutput(raw[q.y * IMG_W + q.x]!, mode);
  return {
    img,
    raw,
    shown,
    k,
    div,
    preset,
    neighbors: neighborhood(img, IMG_W, IMG_H, x, y, border),
    value: shown[y * IMG_W + x]!,
    rawValue: raw[y * IMG_W + x]!,
    gain: k.reduce((a, b) => a + b, 0) / div,
    clipped: (100 * clipped) / raw.length,
    edge: at(PROBE_EDGE),
    flat: at(PROBE_FLAT),
  };
}
