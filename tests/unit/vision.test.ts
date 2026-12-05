// @vitest-environment node
/**
 * Vision Studio con OpenCV.js real (el mismo opencv.js que carga el navegador), no con un doble.
 * Cada escena sintética tiene una verdad conocida; las pruebas fijan qué etapa resuelve cada problema.
 */
import { createRequire } from "node:module";
import { beforeAll, describe, expect, it } from "vitest";
import { opencvJs, python } from "@/lib/vision/code";
import { DEFAULT_PARAMS, runPipeline, type Cv, type VisionParams } from "@/lib/vision/pipeline";
import { SCENE_H, SCENE_SPECS, SCENE_W, renderScene } from "@/lib/vision/scenes";

let cv: Cv;
beforeAll(async () => {
  const require = createRequire(import.meta.url);
  const mod = require("@techstark/opencv-js") as Cv | Promise<Cv>;
  cv = mod instanceof Promise ? await mod : mod;
}, 60_000);

const run = (scene: string, over: Partial<VisionParams> = {}) => runPipeline(cv, renderScene(scene), { ...DEFAULT_PARAMS, ...over });
const truth = (id: string) => SCENE_SPECS.find((s) => s.id === id)!;

describe("escenas sintéticas", () => {
  it("son reproducibles y del tamaño declarado", () => {
    for (const s of SCENE_SPECS) {
      const img = renderScene(s.id);
      expect(img.width).toBe(SCENE_W);
      expect(img.height).toBe(SCENE_H);
      expect(img.data.length).toBe(SCENE_W * SCENE_H * 4);
    }
  });
});

describe("pipeline con OpenCV.js", () => {
  it("encuentra el centro de la línea en las escenas limpias con el umbral fijo", () => {
    for (const id of ["recta", "curva", "verde"]) {
      const r = run(id);
      expect(r.line.found, id).toBe(true);
      expect(Math.abs(r.line.cx - truth(id).truthCx!), id).toBeLessThan(2.5);
    }
    // Recta a la derecha del centro: error positivo, del tamaño esperado.
    expect(run("recta").line.error).toBeCloseTo((98 - 80) / 80, 1);
  });

  it("sombra: el umbral fijo y Otsu toman la sombra por línea; el adaptativo no", () => {
    const fixed = run("sombra");
    const otsu = run("sombra", { threshold: "otsu" });
    const adaptive = run("sombra", { threshold: "adaptativo" });
    expect(Math.abs(fixed.line.cx - 60)).toBeGreaterThan(30);
    expect(Math.abs(otsu.line.cx - 60)).toBeGreaterThan(30);
    expect(otsu.thresholdUsed).toBeGreaterThan(fixed.thresholdUsed!);
    expect(Math.abs(adaptive.line.cx - 60)).toBeLessThan(2);
    expect(adaptive.thresholdUsed).toBeNull();
    expect(adaptive.blobs).toBe(1);
  });

  it("ruido: cientos de manchas sin filtrar; la apertura o el desenfoque dejan una", () => {
    expect(run("ruido").blobs).toBeGreaterThan(100);
    expect(run("ruido", { morph: "apertura" }).blobs).toBe(1);
    expect(run("ruido", { blur: 5 }).blobs).toBe(1);
    expect(Math.abs(run("ruido", { morph: "apertura" }).line.cx - 70)).toBeLessThan(2);
  });

  it("hueco: la franja inferior no ve la línea y la decisión lo dice", () => {
    const r = run("hueco");
    expect(r.line.found).toBe(false);
    expect(r.decision).toMatch(/Línea perdida/);
    // Con la franja hasta arriba, la parte de la línea que sí existe vuelve a aparecer.
    expect(run("hueco", { roi: 1 }).line.found).toBe(true);
  });

  it("verde: un marcador a la izquierda; si no se resta de la máscara, desvía el centro", () => {
    const r = run("verde");
    expect(r.markers).toHaveLength(1);
    expect(r.markers[0]!.side).toBe("izquierda");
    expect(r.decision).toMatch(/girar a la izquierda/);
    const mixed = run("verde", { excludeGreen: false });
    expect(r.line.cx - mixed.line.cx).toBeGreaterThan(4);
    expect(run("verde", { green: false }).markers).toEqual([]);
    // Las escenas sin verde no producen marcadores falsos.
    for (const id of ["recta", "curva", "sombra", "ruido"]) expect(run(id).markers, id).toEqual([]);
  });

  it("devuelve todas las etapas con imágenes del tamaño de la entrada", () => {
    const r = run("verde");
    expect(r.stages.map((s) => s.id)).toEqual(["original", "gris", "suavizada", "mascara", "verde", "resultado"]);
    for (const s of r.stages) expect(s.image.data.length).toBe(SCENE_W * SCENE_H * 4);
    expect(run("recta", { green: false }).stages.map((s) => s.id)).not.toContain("verde");
  });
});

describe("código generado", () => {
  it("el código de OpenCV.js y el de Python reflejan los parámetros y Python se declara no ejecutado", () => {
    const p: VisionParams = { ...DEFAULT_PARAMS, blur: 5, threshold: "adaptativo", morph: "apertura" };
    expect(opencvJs(p)).toMatch(/cv\.GaussianBlur\(gray, gray, new cv\.Size\(5, 5\)/);
    expect(opencvJs(p)).toMatch(/ADAPTIVE_THRESH_GAUSSIAN_C, cv\.THRESH_BINARY_INV, 31, 15/);
    expect(opencvJs(p)).toMatch(/MORPH_OPEN/);
    expect(python(p)).toMatch(/^# Python \+ OpenCV \(cv2\) — equivalente para una Raspberry Pi\. NO se ejecuta en esta página\./);
    expect(python(p)).toMatch(/cv2\.adaptiveThreshold\(gray, 255, cv2\.ADAPTIVE_THRESH_GAUSSIAN_C, cv2\.THRESH_BINARY_INV, 31, 15\)/);
    expect(python({ ...p, threshold: "otsu" })).toMatch(/THRESH_OTSU/);
  });
});
