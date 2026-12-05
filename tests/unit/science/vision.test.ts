/**
 * Referencia de los modelos de visión (simulators/models/vision.ts).
 *
 * Las operaciones se prueban con imágenes construidas a mano cuyo resultado se conoce sin
 * ejecutar el código: un escalón para Sobel, una recta vertical para Hough, cuadrados para los
 * momentos, cuatro esquinas para la homografía. Los colores se contrastan con valores publicados
 * de sRGB D65 → CIELAB (los tres primarios) y con la definición de HSV.
 */
import { describe, expect, it } from "vitest";
import {
  applyH,
  components,
  contourMask,
  convolve,
  gaussianKernel,
  homography,
  hough,
  otsu,
  rgbToHsv,
  rgbToLab,
  sobelMagnitude,
  thresholdDark,
  toGray,
  zoneScene,
  type Img,
} from "@/simulators/models/vision";
import { run, txt, val } from "./ref";

const gray = (w: number, h: number, f: (x: number, y: number) => number): Img => ({
  w,
  h,
  c: 1,
  d: Array.from({ length: w * h }, (_, i) => f(i % w, Math.floor(i / w))),
});

describe("conversión de color", () => {
  it("sRGB D65 → CIELAB de los primarios y del blanco (valores publicados)", () => {
    const close = (got: number[], want: number[]) => want.forEach((w, i) => expect(Math.abs(got[i]! - w)).toBeLessThan(0.3));
    close(rgbToLab(255, 0, 0), [53.24, 80.09, 67.2]);
    close(rgbToLab(0, 255, 0), [87.73, -86.18, 83.18]);
    close(rgbToLab(0, 0, 255), [32.3, 79.19, -107.86]);
    close(rgbToLab(255, 255, 255), [100, 0, 0]);
    close(rgbToLab(128, 128, 128), [53.59, 0, 0]);
  });
  it("HSV: tonos de los primarios y secundarios", () => {
    expect(rgbToHsv(255, 0, 0)).toEqual([0, 1, 1]);
    expect(rgbToHsv(0, 255, 0)[0]).toBeCloseTo(120, 9);
    expect(rgbToHsv(0, 0, 255)[0]).toBeCloseTo(240, 9);
    expect(rgbToHsv(255, 255, 0)[0]).toBeCloseTo(60, 9);
    expect(rgbToHsv(128, 128, 128)[1]).toBe(0);
  });
  it("gris BT.601: 0.299R + 0.587G + 0.114B", () => {
    expect(toGray({ w: 1, h: 1, c: 3, d: [100, 150, 200] }).d[0]).toBeCloseTo(140.75, 9);
  });
});

describe("filtros y bordes", () => {
  it("el kernel gaussiano mide 2⌈3σ⌉ + 1, suma 1 y decae como e^(−r²/2σ²)", () => {
    const { k, size } = gaussianKernel(1);
    expect(size).toBe(7);
    expect(k.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const c = Math.floor(size / 2);
    expect(k[c * size + c + 1]! / k[c * size + c]!).toBeCloseTo(Math.exp(-0.5), 12);
  });
  it("convolucionar con el impulso deja la imagen igual", () => {
    const img = gray(5, 4, (x, y) => 10 * x + y);
    expect(convolve(img, [0, 0, 0, 0, 1, 0, 0, 0, 0], 3).d).toEqual(img.d);
  });
  it("Sobel ante un escalón vertical de altura Δ da 4Δ junto al borde y 0 lejos", () => {
    const img = gray(10, 6, (x) => (x < 5 ? 20 : 120));
    const mag = sobelMagnitude(img);
    expect(mag.d[3 * 10 + 4]).toBeCloseTo(400, 9);
    expect(mag.d[3 * 10 + 5]).toBeCloseTo(400, 9);
    expect(mag.d[3 * 10 + 1]).toBeCloseTo(0, 9);
  });
  it("Otsu separa dos poblaciones: el umbral queda entre ambas", () => {
    const t = otsu(gray(20, 10, (x) => (x < 8 ? 40 : 210)));
    expect(t).toBeGreaterThanOrEqual(40);
    expect(t).toBeLessThan(210);
  });
});

describe("momentos y Hough", () => {
  it("componentes: área, centroide, extensión de un cuadrado y orientación de una barra", () => {
    const img = gray(30, 20, (x, y) => ((x >= 2 && x < 6 && y >= 2 && y < 6) || (x >= 10 && x < 25 && y >= 10 && y < 13) ? 1 : 0));
    const [bar, sq] = components(img);
    expect(bar!.area).toBe(45);
    expect(sq!.area).toBe(16);
    expect(sq!.cx).toBeCloseTo(4, 12); // píxeles 2..5 → centro 4.0 con el +0.5
    expect(sq!.cy).toBeCloseTo(4, 12);
    expect(sq!.area / ((sq!.maxX - sq!.minX + 1) * (sq!.maxY - sq!.minY + 1))).toBe(1);
    expect(bar!.angle).toBeCloseTo(0, 9); // barra horizontal
  });
  it("Hough: una recta vertical en x = 10 tiene θ = 0°, ρ ≈ 10.5 y un voto por fila", () => {
    const img = gray(24, 18, (x) => (x === 10 ? 1 : 0));
    const h = hough(img, 2);
    expect(h.theta).toBe(0);
    expect(Math.abs(h.rho - 10.5)).toBeLessThanOrEqual(0.5);
    expect(h.votes).toBe(18);
  });
  it("homografía: lleva las cuatro esquinas a su destino", () => {
    const src = [{ x: 0, y: 0 }, { x: 48, y: 0 }, { x: 48, y: 36 }, { x: 0, y: 36 }];
    const dst = [{ x: 12, y: 0 }, { x: 36, y: 0 }, { x: 48, y: 36 }, { x: 0, y: 36 }];
    const Hm = homography(src, dst);
    src.forEach((p, i) => {
      const q = applyH(Hm, p.x, p.y);
      expect(q.x).toBeCloseTo(dst[i]!.x, 6);
      expect(q.y).toBeCloseTo(dst[i]!.y, 6);
    });
  });
});

describe("pinhole · modelo de cámara estenopeica", () => {
  it("h = f·H/Z y el error de 1 px crece con la distancia", () => {
    expect(val("pinhole", { f: 600, Hobj: 5, Z: 40 }, "h")).toBeCloseTo(75, 9);
    expect(val("pinhole", { f: 600, Hobj: 5, Z: 40 }, "zErr")).toBeCloseTo(0.540541, 5); // 3000/74 − 40
    expect(val("pinhole", { f: 600, Hobj: 5, Z: 120 }, "zErr")).toBeGreaterThan(val("pinhole", { f: 600, Hobj: 5, Z: 40 }, "zErr"));
  });
});

describe("img-pixels · resolución y memoria", () => {
  it("tamaño y bytes en RGB", () => {
    expect(txt("img-pixels", { scale: 1 }, "size")).toBe("48 × 36 = 1728 píxeles");
    expect(val("img-pixels", { scale: 2 }, "bytes")).toBe(24 * 18 * 3);
    expect(val("img-pixels", { scale: 8 }, "size")).toBe(6 * 4);
  });
  it("el gris del píxel sigue BT.601", () => {
    const [r, g, b] = txt("img-pixels", { scale: 1, x: 5, y: 5 }, "rgb")!.match(/\d+/g)!.map(Number);
    expect(val("img-pixels", { scale: 1, x: 5, y: 5 }, "gray")).toBe(Math.round(0.299 * r! + 0.587 * g! + 0.114 * b!));
  });
});

describe("img-histogram · exposición", () => {
  it("sobreexponer satura y subexponer oscurece", () => {
    expect(val("img-histogram", { scene: 0, ev: 2 }, "sat")).toBeGreaterThan(val("img-histogram", { scene: 0, ev: 0 }, "sat"));
    expect(val("img-histogram", { scene: 0, ev: -2 }, "mean")).toBeLessThan(val("img-histogram", { scene: 0, ev: 0 }, "mean"));
  });
});

describe("img-white-balance · mundo gris", () => {
  it("corrige la dominante de la luz cálida", () => {
    expect(val("img-white-balance", { lamp: 1, wb: 1, ev: 0 }, "cast")).toBeLessThan(val("img-white-balance", { lamp: 1, wb: 0, ev: 0 }, "cast"));
    expect(val("img-white-balance", { lamp: 2, wb: 0, ev: 0 }, "cast")).toBeLessThan(10);
  });
});

describe("img-color · el tono no depende de la iluminación", () => {
  it("escalar los tres canales por igual conserva H y cambia L*", () => {
    // Verde (40, 160, 70): H = 60·((70 − 40)/120 + 2) = 135°
    expect(val("img-color", { patch: 2, light: 100 }, "H")).toBeCloseTo(135, 0);
    expect(val("img-color", { patch: 2, light: 50 }, "H")).toBeCloseTo(val("img-color", { patch: 2, light: 100 }, "H"), 0);
    expect(val("img-color", { patch: 2, light: 50 }, "L")).toBeLessThan(val("img-color", { patch: 2, light: 100 }, "L"));
  });
  it("OpenCV guarda el mismo píxel en orden BGR", () => {
    const rgb = txt("img-color", { patch: 0 }, "rgb")!.split(", ");
    expect(txt("img-color", { patch: 0 }, "bgr")).toBe([...rgb].reverse().join(", "));
  });
});

describe("img-color-classify · segmentar por tono", () => {
  it("sin restricciones todo entra: 176 px por parche y 1200 de pared", () => {
    expect(val("img-color-classify", { hLo: 0, hHi: 360, sMin: 0, lamp: 0 }, "green")).toBe(176);
    expect(val("img-color-classify", { hLo: 0, hHi: 360, sMin: 0, lamp: 0 }, "wall")).toBe(48 * 36 - 3 * 176);
  });
  it("un rango de tono de 125–145° con saturación mínima aísla el verde (135°) con luz neutra", () => {
    // El ruido suma lo mismo a los tres canales: no cambia B − R ni max − min, así que H no cambia.
    const p = { hLo: 125, hHi: 145, sMin: 30 };
    expect(val("img-color-classify", { ...p, lamp: 0 }, "green")).toBe(176);
    expect(val("img-color-classify", { ...p, lamp: 0 }, "wall")).toBe(0);
    // Con luz cálida (×1.25, ×1, ×0.7) el verde pasa a ≈ 119.5°: el mismo rango falla
    expect(val("img-color-classify", { ...p, lamp: 1 }, "green")).toBe(0);
  });
});

describe("img-mask-roi · región de interés", () => {
  it("solo se analizan las filas de la ROI", () => {
    expect(val("img-mask-roi", { roi: 12 }, "roiPx")).toBe(12 * 48);
    // El marcador está en las filas 10–15: una ROI de las 12 filas de abajo no lo incluye
    expect(val("img-mask-roi", { hLo: 100, hHi: 170, sMin: 30, roi: 12 }, "green")).toBe(0);
    expect(val("img-mask-roi", { hLo: 100, hHi: 170, sMin: 30, roi: 36 }, "green")).toBe(36);
  });
});

describe("img-gaussian · suavizado", () => {
  it("más σ, menos ruido y bordes más anchos", () => {
    expect(val("img-gaussian", { sigma: 2, noise: 20 }, "sd")).toBeLessThan(val("img-gaussian", { sigma: 0.5, noise: 20 }, "sd"));
    expect(val("img-gaussian", { sigma: 2, noise: 0 }, "edge")).toBeGreaterThan(val("img-gaussian", { sigma: 0.5, noise: 0 }, "edge"));
    expect(val("img-gaussian", { sigma: 1 }, "size")).toBe(7);
  });
});

describe("img-line-error · error lateral y angular", () => {
  it("línea centrada y recta: errores cercanos a cero", () => {
    expect(Math.abs(val("img-line-error", { offset: 0, angle: 0, band: 6 }, "lat"))).toBeLessThan(0.6);
    expect(Math.abs(val("img-line-error", { offset: 0, angle: 0, band: 6 }, "ang"))).toBeLessThan(2);
  });
  it("desplazada 6 px, el error lateral es ≈ 6 px", () => {
    expect(val("img-line-error", { offset: 6, angle: 0, band: 6 }, "lat")).toBeCloseTo(6, 0);
  });
});

describe("img-hough · inclinación de la línea", () => {
  it("una línea recta vertical se detecta con θ ≈ 0°", () => {
    expect(Math.abs(val("img-hough", { angle: 0, step: 2 }, "tilt"))).toBeLessThanOrEqual(2);
  });
});

describe("img-perspective · vista cenital", () => {
  it("con el trapecio de la cámara (35 %) los rieles quedan paralelos", () => {
    expect(val("img-perspective", { top: 35 }, "ratio")).toBeCloseTo(1, 1);
  });
});

describe("camera-follow · FPS y latencia", () => {
  it("avance entre cuadros = v/FPS", () => {
    expect(val("camera-follow", { v: 30, fps: 15 }, "blind")).toBeCloseTo(2, 12);
  });
  it("más latencia, más desviación", () => {
    expect(val("camera-follow", { fps: 30, lat: 200, v: 30, kp: 20 }, "maxE")).toBeGreaterThan(val("camera-follow", { fps: 30, lat: 20, v: 30, kp: 20 }, "maxE"));
  });
  it("el modelo es coherente con su serie", () => {
    const r = run("camera-follow", { fps: 30, lat: 50, v: 30, kp: 20 });
    const maxSeries = Math.max(...r.series![0]!.points.map((p) => Math.abs(p.y)));
    expect(r.outputs.find((o) => o.id === "maxE")!.value).toBeGreaterThanOrEqual(maxSeries - 1e-9);
  });
});

describe("img-blobs e img-edges · regiones y contornos en la zona con pelotas", () => {
  // Pelotas negras de radio 5 centradas en (12, 12) y (33, 22) (esquinas de píxel). Píxeles cuyo
  // centro (x + ½, y + ½) cae en el disco: por columna |a| = ½, 1½, 2½, 3½, 4½ caben 10, 10, 8, 8
  // y 4 → 2·40 = 80 (π·25 = 78.5). Interiores (sus 4 vecinos también en el disco): 8 + 8 + 6 + 4
  // por lado → 52; contorno 80 − 52 = 28. Gris de la pelota ≈ 20 y ruido σ = 6; el siguiente gris
  // más oscuro es la esquina roja ≈ 88.9: con umbral 60 solo aparecen las dos pelotas.
  it("umbral 60: dos regiones de 80 px con centroide en el centro de cada pelota", () => {
    expect(val("img-blobs", { t: 60, minArea: 1, pick: 0 }, "count")).toBe(2);
    expect(val("img-blobs", { t: 60, pick: 0 }, "area")).toBe(80);
    expect(txt("img-blobs", { t: 60, pick: 0 }, "c")).toBe("(12.0, 12.0)");
    expect(txt("img-blobs", { t: 60, pick: 1 }, "c")).toBe("(33.0, 22.0)");
  });
  it("extensión de un disco digital: 80/(10·10) = 0.80 → se clasifica como círculo (π/4 ≈ 0.785)", () => {
    expect(val("img-blobs", { t: 60, pick: 0 }, "ext")).toBeCloseTo(0.8, 12);
    expect(txt("img-blobs", { t: 60, pick: 0 }, "shape")).toBe("círculo");
    // simetría: μ11 = 0 y μ20 = μ02
    expect(val("img-blobs", { t: 60, pick: 0 }, "angle")).toBeCloseTo(0, 9);
  });
  it("la pelota plateada (gris ≥ 150 − ruido) nunca es «oscura» con umbral 60", () => {
    // si apareciera habría una tercera región de unos 50 px
    expect(val("img-blobs", { t: 60, minArea: 20 }, "count")).toBe(2);
  });
  it("contorno de cada pelota: 28 píxeles; el de un cuadrado 5×5 son 25 − 9 = 16", () => {
    const mask = thresholdDark(toGray(zoneScene()), 60);
    const comps = components(mask);
    expect(comps.map((c) => c.perimeter)).toEqual([28, 28]);
    expect(contourMask(mask).d.reduce((a, b) => a + b, 0)).toBe(56);
    const sq = gray(9, 9, (x, y) => (x >= 2 && x < 7 && y >= 2 && y < 7 ? 1 : 0));
    expect(contourMask(sq).d.reduce((a, b) => a + b, 0)).toBe(16);
  });
  it("img-edges: subir el umbral del gradiente nunca agrega píxeles de borde", () => {
    for (const scene of [0, 1, 2]) {
      let prev = Infinity;
      for (const t of [20, 40, 100, 200, 400, 600]) {
        const n = val("img-edges", { scene, mode: 0, t }, "n");
        expect(n).toBeLessThanOrEqual(prev);
        prev = n;
      }
    }
  });
  it("img-edges: el borde de una pelota (Δ ≈ 180, Sobel ≈ 4Δ = 720) supera el umbral máximo de 600", () => {
    // un umbral de 600 aún deja bordes; uno de 4·255·√2 ≈ 1442 no dejaría ninguno
    expect(val("img-edges", { scene: 2, mode: 0, t: 600 }, "n")).toBeGreaterThan(0);
  });
});
