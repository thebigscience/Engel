/**
 * Pipeline de visión para seguimiento de línea, ejecutado con OpenCV.js (OpenCV compilado a
 * WebAssembly). Recibe el objeto `cv` ya inicializado, así que corre igual en el navegador y en
 * las pruebas con Node. No es Python: `code.ts` genera el equivalente en Python con cv2 como
 * referencia para la Raspberry Pi, pero ese código no se ejecuta aquí.
 *
 * Etapas: gris → desenfoque gaussiano → umbral (fijo, Otsu o adaptativo, invertido porque la
 * línea es oscura) → máscara de verde en HSV (opcional, y se puede restar de la máscara negra) →
 * morfología → momentos en la franja inferior (centro de la línea) → contornos verdes.
 * Todas las Mat se liberan en `finally`: OpenCV.js no tiene recolector de basura para ellas.
 */
import type * as CV from "@techstark/opencv-js";
import type { Rgba } from "./scenes";

export type Cv = typeof CV;

export type ThresholdMode = "fijo" | "otsu" | "adaptativo";
export type MorphOp = "ninguna" | "apertura" | "cierre";

export interface VisionParams {
  /** Tamaño del kernel gaussiano (0 = sin desenfoque). */
  blur: 0 | 3 | 5 | 7;
  threshold: ThresholdMode;
  /** Umbral fijo 0–255: los píxeles más oscuros que esto se consideran línea. */
  thresholdValue: number;
  /** Bloque y constante C del umbral adaptativo (media gaussiana local − C). */
  adaptiveBlock: number;
  adaptiveC: number;
  morph: MorphOp;
  morphK: 3 | 5 | 7;
  /** Fracción inferior de la imagen donde se busca la línea (0.1–1). */
  roi: number;
  green: boolean;
  /** Rango de tono H de OpenCV (0–180) y mínimos de saturación y valor. */
  hueLo: number;
  hueHi: number;
  satMin: number;
  valMin: number;
  /** Restar el verde de la máscara de la línea (el verde también es oscuro en gris). */
  excludeGreen: boolean;
  /** Área mínima de un contorno verde para contarlo como marcador, en píxeles. */
  minGreenArea: number;
}

export const DEFAULT_PARAMS: VisionParams = {
  blur: 0,
  threshold: "fijo",
  thresholdValue: 90,
  adaptiveBlock: 31,
  adaptiveC: 15,
  morph: "ninguna",
  morphK: 5,
  roi: 0.33,
  green: true,
  hueLo: 40,
  hueHi: 85,
  satMin: 80,
  valMin: 50,
  excludeGreen: true,
  minGreenArea: 60,
};

export interface Stage {
  id: "original" | "gris" | "suavizada" | "mascara" | "verde" | "resultado";
  label: string;
  image: Rgba;
}

export interface GreenMarker {
  x: number;
  y: number;
  w: number;
  h: number;
  area: number;
  side: "izquierda" | "derecha";
}

export interface VisionResult {
  stages: Stage[];
  /** Umbral usado (Otsu lo calcula). null en adaptativo, donde cambia por píxel. */
  thresholdUsed: number | null;
  line: { found: boolean; cx: number; cy: number; area: number; error: number };
  /** Píxeles de línea en toda la máscara, para detectar sombras tomadas como línea. */
  maskPixels: number;
  /** Componentes conectados en la máscara: con ruido aparecen muchos. */
  blobs: number;
  markers: GreenMarker[];
  decision: string;
  ms: number;
}

const ROI_MIN_AREA = 40;

function toRgba(cv: Cv, mat: CV.Mat): Rgba {
  const out = new cv.Mat();
  try {
    const ch = mat.channels();
    if (ch === 1) cv.cvtColor(mat, out, cv.COLOR_GRAY2RGBA);
    else if (ch === 3) cv.cvtColor(mat, out, cv.COLOR_RGB2RGBA);
    else mat.copyTo(out);
    return { width: out.cols, height: out.rows, data: new Uint8ClampedArray(out.data) };
  } finally {
    out.delete();
  }
}

function oddAtLeast3(n: number): number {
  const k = Math.max(3, Math.round(n));
  return k % 2 ? k : k + 1;
}

export function runPipeline(cv: Cv, image: Rgba, p: VisionParams): VisionResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const mats: { delete(): void }[] = [];
  const keep = <T extends { delete(): void }>(m: T): T => (mats.push(m), m);
  try {
    const src = keep(new cv.Mat(image.height, image.width, cv.CV_8UC4));
    src.data.set(image.data);
    const W = image.width;
    const H = image.height;

    const gray = keep(new cv.Mat());
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    const smooth = keep(new cv.Mat());
    if (p.blur) cv.GaussianBlur(gray, smooth, new cv.Size(p.blur, p.blur), 0, 0, cv.BORDER_DEFAULT);
    else gray.copyTo(smooth);

    const mask = keep(new cv.Mat());
    let thresholdUsed: number | null = null;
    if (p.threshold === "fijo") thresholdUsed = cv.threshold(smooth, mask, p.thresholdValue, 255, cv.THRESH_BINARY_INV);
    else if (p.threshold === "otsu") thresholdUsed = cv.threshold(smooth, mask, 0, 255, cv.THRESH_BINARY_INV + cv.THRESH_OTSU);
    else cv.adaptiveThreshold(smooth, mask, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, oddAtLeast3(p.adaptiveBlock), p.adaptiveC);

    // Verde en HSV: el tono separa el color de la iluminación mejor que RGB.
    const green = keep(new cv.Mat(H, W, cv.CV_8UC1, new cv.Scalar(0)));
    if (p.green) {
      const rgb = keep(new cv.Mat());
      cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
      const hsv = keep(new cv.Mat());
      cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
      const lo = keep(new cv.Mat(H, W, cv.CV_8UC3, new cv.Scalar(p.hueLo, p.satMin, p.valMin)));
      const hi = keep(new cv.Mat(H, W, cv.CV_8UC3, new cv.Scalar(p.hueHi, 255, 255)));
      cv.inRange(hsv, lo, hi, green);
      const k = keep(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3)));
      cv.morphologyEx(green, green, cv.MORPH_OPEN, k);
      if (p.excludeGreen) {
        const notGreen = keep(new cv.Mat());
        cv.bitwise_not(green, notGreen);
        cv.bitwise_and(mask, notGreen, mask);
      }
    }

    if (p.morph !== "ninguna") {
      const k = keep(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(p.morphK, p.morphK)));
      cv.morphologyEx(mask, mask, p.morph === "apertura" ? cv.MORPH_OPEN : cv.MORPH_CLOSE, k);
    }

    // Componentes conectados de la máscara completa (cuántas «manchas» ve el robot).
    const blobContours = keep(new cv.MatVector());
    const blobHier = keep(new cv.Mat());
    cv.findContours(mask, blobContours, blobHier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    const blobs = blobContours.size();
    const maskPixels = cv.countNonZero(mask);

    // Centro de la línea con momentos en la franja inferior: cx = m10 / m00.
    const roiH = Math.max(1, Math.min(H, Math.round(H * p.roi)));
    const roiY = H - roiH;
    const band = keep(mask.roi(new cv.Rect(0, roiY, W, roiH)));
    const m = cv.moments(band, true);
    const found = m.m00 >= ROI_MIN_AREA;
    const cx = found ? m.m10 / m.m00 : W / 2;
    const cy = found ? roiY + m.m01 / m.m00 : roiY + roiH / 2;
    const error = found ? (cx - W / 2) / (W / 2) : 0;

    const markers: GreenMarker[] = [];
    if (p.green) {
      const contours = keep(new cv.MatVector());
      const hier = keep(new cv.Mat());
      cv.findContours(green, contours, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
      for (let i = 0; i < contours.size(); i++) {
        const c = contours.get(i);
        const area = cv.contourArea(c);
        const r = cv.boundingRect(c);
        c.delete();
        if (area < p.minGreenArea) continue;
        const mx = r.x + r.width / 2;
        markers.push({ x: r.x, y: r.y, w: r.width, h: r.height, area, side: mx < cx ? "izquierda" : "derecha" });
      }
    }

    const sides = new Set(markers.map((g) => g.side));
    const decision =
      sides.size === 2
        ? "Verde a ambos lados: media vuelta en la intersección."
        : sides.has("izquierda")
          ? "Verde a la izquierda de la línea: girar a la izquierda en la intersección."
          : sides.has("derecha")
            ? "Verde a la derecha de la línea: girar a la derecha en la intersección."
            : found
              ? `Seguir la línea: error ${error >= 0 ? "+" : ""}${error.toFixed(2)} (${error > 0.05 ? "corregir a la derecha" : error < -0.05 ? "corregir a la izquierda" : "centrada"}).`
              : "Línea perdida en la franja inferior: avanzar despacio o buscar.";

    // Imagen de resultado: original con la máscara teñida, la franja, el centro y los marcadores.
    const result = keep(src.clone());
    const tint = keep(new cv.Mat(H, W, cv.CV_8UC4, new cv.Scalar(0, 120, 255, 255)));
    tint.copyTo(result, mask);
    cv.rectangle(result, new cv.Point(0, roiY), new cv.Point(W - 1, H - 1), new cv.Scalar(255, 170, 0, 255), 1);
    cv.line(result, new cv.Point(W / 2, roiY), new cv.Point(W / 2, H - 1), new cv.Scalar(120, 120, 120, 255), 1);
    if (found) cv.circle(result, new cv.Point(Math.round(cx), Math.round(cy)), 4, new cv.Scalar(220, 30, 30, 255), -1);
    for (const g of markers) cv.rectangle(result, new cv.Point(g.x, g.y), new cv.Point(g.x + g.w - 1, g.y + g.h - 1), new cv.Scalar(0, 200, 60, 255), 2);

    const stages: Stage[] = [
      { id: "original", label: "Original", image },
      { id: "gris", label: "Escala de grises", image: toRgba(cv, gray) },
      { id: "suavizada", label: p.blur ? `Desenfoque gaussiano ${p.blur}×${p.blur}` : "Sin desenfoque", image: toRgba(cv, smooth) },
      { id: "mascara", label: "Máscara de la línea", image: toRgba(cv, mask) },
      ...(p.green ? [{ id: "verde" as const, label: "Máscara de verde (HSV)", image: toRgba(cv, green) }] : []),
      { id: "resultado", label: "Resultado", image: toRgba(cv, result) },
    ];
    const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
    return { stages, thresholdUsed, line: { found, cx, cy, area: m.m00, error }, maskPixels, blobs, markers, decision, ms: t1 - t0 };
  } finally {
    for (const mat of mats.reverse()) mat.delete();
  }
}
