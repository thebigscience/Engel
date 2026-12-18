/**
 * Reúne la evidencia externa al contenido para la matriz de calidad (solo Node: lee archivos).
 *
 * - Verificación científica: un modelo cuenta como verificado si una prueba de simuladores lo
 *   nombra (model-lab) o importa su módulo (motores propios). Las pruebas de contenido no
 *   cuentan: comprueban textos, no física.
 * - Accesibilidad: lecciones registradas por tests/e2e/a11y-lessons.spec.ts en
 *   docs/evidencia/a11y-lecciones.json, solo si axe no encontró violaciones.
 * - Compilación: siempre false aquí; arduino-cli no está instalado en este entorno.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CURRICULUM_LESSONS } from "@/content/curriculum";
import { HUMAN_REVIEWS, LESSON_REVIEWS } from "@/content/curriculum/reviews";
import { conceptReviews } from "@/lib/content-review";
import type { QualityEvidence } from "./quality";

/** Pruebas que contrastan modelos con valores de referencia (física, matemáticas, algoritmos). */
export const SCIENCE_TEST_FILES = [
  "tests/unit/models.test.ts",
  "tests/unit/workbenches.test.ts",
  "tests/unit/simulators-phase4.test.ts",
  "tests/unit/simulators-phase11.test.ts",
  "tests/unit/simulators-arena.test.ts",
  "tests/unit/traffic-light.test.ts",
  "tests/unit/hbridge.test.ts",
  "tests/unit/eng-motores.test.ts",
  "tests/unit/led.test.ts",
  "tests/unit/sensor-labs.test.ts",
  "tests/unit/breadboard.test.ts",
  "tests/unit/vision.test.ts",
  "tests/unit/kids-robot.test.ts",
  "tests/unit/mechanics-models.test.ts",
  // Pruebas de referencia por archivo de modelos: esperados calculados a mano (ver science/ref.ts).
  "tests/unit/science/electricity.test.ts",
  "tests/unit/science/mechanics.test.ts",
  "tests/unit/science/sensors.test.ts",
  "tests/unit/science/line.test.ts",
  "tests/unit/science/control.test.ts",
  "tests/unit/science/spatial-grid-comms.test.ts",
  "tests/unit/science/vision.test.ts",
  "tests/unit/science/advanced.test.ts",
  "tests/unit/science/programs.test.ts",
  // Datos de hojas de datos y propiedades de materiales que citan las actividades.
  "tests/unit/science/activities.test.ts",
] as const;

/** Motores interactivos propios y el módulo de simulación que usan (features/lesson-engine). */
export const ENGINE_MODULES: Readonly<Record<string, string>> = {
  "kids-circuit": "@/simulators/kids-circuit",
  "sense-think-act": "@/simulators/sense-think-act",
  "kids-blocks": "@/simulators/blocks",
  "kids-traffic-light": "@/simulators/traffic-light",
  "hbridge-designer": "@/simulators/hbridge",
  "ohm-explorer": "@/simulators/ohm",
  "divider-designer": "@/simulators/divider",
  "pwm-designer": "@/simulators/pwm",
  "ultrasonic-calibrator": "@/simulators/ultrasonic",
  "gear-designer": "@/simulators/gears",
  "diff-drive-designer": "@/simulators/diff-drive",
  "line-tuner": "@/simulators/line-follower",
  "maze-explorer": "@/simulators/maze",
  // Bancos de trabajo: sus pruebas importan el motor en vez de nombrar el id del modelo.
  "conv-bench": "@/simulators/workbench/convolution",
  "kalman-bench": "@/simulators/workbench/kalman",
  // Modelos Kids extraídos de la interfaz (SCA-33).
  "kids-wheels": "@/simulators/kids-robot",
  "kids-line-sensor": "@/simulators/kids-robot",
};

export const A11Y_RESULTS = "docs/evidencia/a11y-lecciones.json";

export function scienceTests(root: string, ids: Iterable<string>): Map<string, string[]> {
  const texts = SCIENCE_TEST_FILES.filter((f) => existsSync(join(root, f))).map((f) => [f, readFileSync(join(root, f), "utf8")] as const);
  const out = new Map<string, string[]>();
  for (const id of ids) {
    const engineModule = ENGINE_MODULES[id];
    const files = texts.filter(([, t]) => (engineModule ? t.includes(`"${engineModule}"`) : t.includes(`"${id}"`))).map(([f]) => f);
    if (files.length) out.set(id, files);
  }
  return out;
}

export function accessibilityChecked(root: string): Set<string> {
  const file = join(root, A11Y_RESULTS);
  if (!existsSync(file)) return new Set();
  const data = JSON.parse(readFileSync(file, "utf8")) as { lessons?: { id: string; violations: number }[] };
  return new Set((data.lessons ?? []).filter((l) => l.violations === 0).map((l) => l.id));
}

export function collectEvidence(root: string, interactiveIds: Iterable<string>): QualityEvidence {
  return {
    scienceTests: scienceTests(root, interactiveIds),
    accessibilityChecked: accessibilityChecked(root),
    humanReviews: [...HUMAN_REVIEWS, ...conceptReviews(LESSON_REVIEWS, CURRICULUM_LESSONS)],
    compilerVerified: false,
  };
}
