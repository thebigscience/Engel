/**
 * Código que corresponde a los parámetros actuales de Vision Studio.
 * - `opencvJs`: las llamadas de OpenCV.js que runPipeline ejecuta en el navegador.
 * - `python`: traducción a Python con cv2 para una Raspberry Pi. Es una referencia de estudio:
 *   aquí no se ejecuta Python ni OpenCV para Python, y la interfaz lo dice.
 */
import type { VisionParams } from "./pipeline";

export function opencvJs(p: VisionParams): string {
  const L: string[] = [];
  L.push("// OpenCV.js (WebAssembly) — se ejecuta en tu navegador");
  L.push("const src = new cv.Mat(imageData.height, imageData.width, cv.CV_8UC4);");
  L.push("src.data.set(imageData.data);");
  L.push("const gray = new cv.Mat();");
  L.push("cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);");
  if (p.blur) L.push(`cv.GaussianBlur(gray, gray, new cv.Size(${p.blur}, ${p.blur}), 0, 0, cv.BORDER_DEFAULT);`);
  L.push("const mask = new cv.Mat();");
  if (p.threshold === "fijo") L.push(`cv.threshold(gray, mask, ${p.thresholdValue}, 255, cv.THRESH_BINARY_INV);`);
  else if (p.threshold === "otsu") L.push("const t = cv.threshold(gray, mask, 0, 255, cv.THRESH_BINARY_INV + cv.THRESH_OTSU);");
  else L.push(`cv.adaptiveThreshold(gray, mask, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, ${p.adaptiveBlock | 1}, ${p.adaptiveC});`);
  if (p.green) {
    L.push("const rgb = new cv.Mat(), hsv = new cv.Mat(), green = new cv.Mat();");
    L.push("cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);");
    L.push("cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);");
    L.push(`const lo = new cv.Mat(hsv.rows, hsv.cols, cv.CV_8UC3, new cv.Scalar(${p.hueLo}, ${p.satMin}, ${p.valMin}));`);
    L.push(`const hi = new cv.Mat(hsv.rows, hsv.cols, cv.CV_8UC3, new cv.Scalar(${p.hueHi}, 255, 255));`);
    L.push("cv.inRange(hsv, lo, hi, green);");
    L.push("cv.morphologyEx(green, green, cv.MORPH_OPEN, cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3)));");
    if (p.excludeGreen) {
      L.push("const notGreen = new cv.Mat();");
      L.push("cv.bitwise_not(green, notGreen);");
      L.push("cv.bitwise_and(mask, notGreen, mask);");
    }
  }
  if (p.morph !== "ninguna") {
    L.push(`const k = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(${p.morphK}, ${p.morphK}));`);
    L.push(`cv.morphologyEx(mask, mask, cv.${p.morph === "apertura" ? "MORPH_OPEN" : "MORPH_CLOSE"}, k);`);
  }
  L.push(`const y0 = Math.round(mask.rows * ${(1 - p.roi).toFixed(2)});`);
  L.push("const band = mask.roi(new cv.Rect(0, y0, mask.cols, mask.rows - y0));");
  L.push("const m = cv.moments(band, true);");
  L.push("const cx = m.m10 / m.m00;              // centro de la línea");
  L.push("const error = (cx - mask.cols / 2) / (mask.cols / 2);");
  L.push("// ...y liberar cada Mat con .delete()");
  return L.join("\n");
}

export function python(p: VisionParams): string {
  const L: string[] = [];
  L.push("# Python + OpenCV (cv2) — equivalente para una Raspberry Pi. NO se ejecuta en esta página.");
  L.push("import cv2");
  L.push("import numpy as np");
  L.push("");
  L.push("frame = cv2.imread('pista.png')            # o un cuadro de la cámara (BGR)");
  L.push("gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)");
  if (p.blur) L.push(`gray = cv2.GaussianBlur(gray, (${p.blur}, ${p.blur}), 0)`);
  if (p.threshold === "fijo") L.push(`_, mask = cv2.threshold(gray, ${p.thresholdValue}, 255, cv2.THRESH_BINARY_INV)`);
  else if (p.threshold === "otsu") L.push("t, mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)");
  else L.push(`mask = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, ${p.adaptiveBlock | 1}, ${p.adaptiveC})`);
  if (p.green) {
    L.push("hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)");
    L.push(`green = cv2.inRange(hsv, np.array([${p.hueLo}, ${p.satMin}, ${p.valMin}]), np.array([${p.hueHi}, 255, 255]))`);
    L.push("green = cv2.morphologyEx(green, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))");
    if (p.excludeGreen) L.push("mask = cv2.bitwise_and(mask, cv2.bitwise_not(green))");
  }
  if (p.morph !== "ninguna") {
    L.push(`k = cv2.getStructuringElement(cv2.MORPH_RECT, (${p.morphK}, ${p.morphK}))`);
    L.push(`mask = cv2.morphologyEx(mask, cv2.${p.morph === "apertura" ? "MORPH_OPEN" : "MORPH_CLOSE"}, k)`);
  }
  L.push(`y0 = int(mask.shape[0] * ${(1 - p.roi).toFixed(2)})`);
  L.push("m = cv2.moments(mask[y0:, :], binaryImage=True)");
  L.push("if m['m00'] > 0:");
  L.push("    cx = m['m10'] / m['m00']");
  L.push("    error = (cx - mask.shape[1] / 2) / (mask.shape[1] / 2)");
  return L.join("\n");
}
