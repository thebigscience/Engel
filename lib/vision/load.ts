/**
 * Carga OpenCV.js en el navegador bajo demanda (13 MB, se descarga una vez y queda en caché).
 * El archivo sale de node_modules y se sirve desde /vendor/opencv/ (scripts/copy-vendor.mjs):
 * ningún recurso externo ni CDN.
 */
import type { Cv } from "./pipeline";

export const OPENCV_URL = "/vendor/opencv/opencv.js";
export const OPENCV_MEGABYTES = 13;

let pending: Promise<Cv> | null = null;

declare global {
  interface Window {
    cv?: Cv | Promise<Cv>;
  }
}

export function loadOpenCv(): Promise<Cv> {
  if (pending) return pending;
  pending = new Promise<Cv>((resolve, reject) => {
    const settle = async () => {
      const g = window.cv;
      if (!g) return reject(new Error("OpenCV.js no se registró en la página."));
      try {
        const cv = g instanceof Promise ? await g : g;
        if (!cv.Mat) {
          await new Promise<void>((done) => ((cv as unknown as { onRuntimeInitialized: () => void }).onRuntimeInitialized = done));
        }
        resolve(cv);
      } catch (e) {
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    };
    if (window.cv) return void settle();
    const script = document.createElement("script");
    script.src = OPENCV_URL;
    script.async = true;
    script.onload = () => void settle();
    script.onerror = () => reject(new Error(`No se pudo descargar ${OPENCV_URL}.`));
    document.head.appendChild(script);
  });
  pending.catch(() => (pending = null));
  return pending;
}

/** Versión de OpenCV que reporta la propia biblioteca («5.0.0»), o null. */
export function openCvVersion(cv: Cv): string | null {
  const m = /Version control:\s*([^\s]+)/.exec(cv.getBuildInformation());
  return m ? m[1]! : null;
}
