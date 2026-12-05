/**
 * Barra de sensores de reflectancia infrarroja y su calibración (simulador `reflectance`, v1).
 *
 * Cada sensor es un emisor IR y un fototransistor (como el TCRT5000). La luz que llega al
 * fototransistor crece con la reflectancia de la superficie bajo la mancha de lectura, y cada
 * detector tiene su propia sensibilidad s (variación de fabricación y de su resistencia):
 *   luz = clamp(s · (k·ρ + ambiente), 0, 1),   k = 0.9 (acoplamiento a la altura nominal)
 * donde ρ = c·ρcinta + (1 − c)·ρpiso, y c es la fracción de la mancha sobre la cinta
 * (misma cobertura geométrica que simulators/line-follower.ts).
 * La placa lo lee con un ADC de 10 bits (0–1023, como analogRead en un Arduino Uno). El
 * sentido depende del cableado: con el fototransistor hacia GND y resistencia a Vcc, más
 * luz da MENOS voltaje (el negro lee alto); con la resistencia hacia GND, más luz da MÁS
 * voltaje. No hay polaridad universal: por eso se calibra midiendo blanco y negro.
 *
 * Calibración: n = (lectura − blanco) / (negro − blanco), recortada a 0–1. Así 0 es piso y
 * 1 es cinta en cualquier cableado y con sensores de ganancia distinta.
 *
 * Hipótesis/limitaciones: respuesta lineal hasta saturar; sensibilidad de cada sensor fija
 * (variación con semilla); altura constante (k fijo); ruido gaussiano en
 * cuentas del ADC. Las reflectancias por omisión (piso 0.85, cinta 0.08) son de ejemplo:
 * cada pista se mide. No reproduce la curva de ningún sensor comercial.
 */
import { coverage, sensorOffsets } from "./line-follower";
import { gaussian, mulberry32 } from "./random";

export const ADC_MAX = 1023;

export type Wiring = "negro-alto" | "blanco-alto";

export interface SensorUnit {
  /** Sensibilidad del detector: multiplica toda la luz que le llega (1 = nominal). */
  sensitivity: number;
}

/** Fracción de la luz emitida que vuelve al detector desde una superficie ideal (ρ = 1). */
export const COUPLING = 0.9;

export interface ReflectanceSetup {
  count: number;
  /** Separación entre sensores (m). */
  spacing: number;
  /** Radio de la mancha de lectura (m). */
  spot: number;
  /** Ancho de la cinta (m). */
  tapeWidth: number;
  floorReflectance: number;
  tapeReflectance: number;
  wiring: Wiring;
  /** Luz infrarroja ambiental que llega al detector, 0–1. */
  ambient: number;
  /** Ruido del ADC (σ, en cuentas). */
  noise: number;
}

export const DEFAULT_REFLECTANCE: ReflectanceSetup = {
  count: 5,
  spacing: 0.012,
  spot: 0.004,
  tapeWidth: 0.019,
  floorReflectance: 0.85,
  tapeReflectance: 0.08,
  wiring: "negro-alto",
  ambient: 0.05,
  noise: 6,
};

/** Sensores con sensibilidad 1 ± variación (uniforme), reproducibles por semilla. */
export function makeSensors(count: number, variation: number, seed: number): SensorUnit[] {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => ({ sensitivity: 1 + variation * (2 * rand() - 1) }));
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Luz en el detector (0–1) para una reflectancia dada. */
export function detectorLight(unit: SensorUnit, reflectance: number, ambient: number): number {
  return clamp01(unit.sensitivity * (COUPLING * reflectance + ambient));
}

/** Cuentas ideales del ADC (sin ruido) para una luz en el detector. */
export function adcCounts(light: number, wiring: Wiring): number {
  return ADC_MAX * (wiring === "negro-alto" ? 1 - light : light);
}

/** Reflectancia efectiva bajo cada sensor con la línea desplazada `lineOffset` m (+ = izquierda). */
export function reflectanceUnder(setup: ReflectanceSetup, lineOffset: number): number[] {
  return sensorOffsets(setup.count, setup.spacing).map((y) => {
    const c = coverage(Math.abs(y - lineOffset), setup.tapeWidth, setup.spot);
    return c * setup.tapeReflectance + (1 - c) * setup.floorReflectance;
  });
}

/** Una lectura de toda la barra (cuentas enteras 0–1023). `lineOffset` null = todo piso. */
export function readBar(setup: ReflectanceSetup, units: readonly SensorUnit[], lineOffset: number | null, rand: () => number): number[] {
  const rho = lineOffset === null ? units.map(() => setup.floorReflectance) : reflectanceUnder(setup, lineOffset);
  return units.map((u, i) => {
    const ideal = adcCounts(detectorLight(u, rho[i]!, setup.ambient), setup.wiring);
    return Math.round(Math.min(ADC_MAX, Math.max(0, ideal + gaussian(rand, setup.noise))));
  });
}

/** Superficie uniforme bajo toda la barra: piso o cinta. */
export function readUniform(setup: ReflectanceSetup, units: readonly SensorUnit[], surface: "piso" | "cinta", rand: () => number): number[] {
  const rho = surface === "piso" ? setup.floorReflectance : setup.tapeReflectance;
  return units.map((u) => {
    const ideal = adcCounts(detectorLight(u, rho, setup.ambient), setup.wiring);
    return Math.round(Math.min(ADC_MAX, Math.max(0, ideal + gaussian(rand, setup.noise))));
  });
}

/** Promedio de `samples` lecturas sobre una superficie uniforme (paso de calibración). */
export function captureSurface(setup: ReflectanceSetup, units: readonly SensorUnit[], surface: "piso" | "cinta", seed: number, samples = 20): number[] {
  const rand = mulberry32(seed);
  const sums = units.map(() => 0);
  for (let k = 0; k < samples; k++) readUniform(setup, units, surface, rand).forEach((v, i) => (sums[i]! += v));
  return sums.map((s) => s / samples);
}

export interface Calibration {
  white: number[];
  black: number[];
}

/** Contraste mínimo (cuentas) para que la calibración tenga sentido. */
export const MIN_CONTRAST = 40;

/** Lectura normalizada: 0 = piso, 1 = cinta; NaN si ese sensor no tiene contraste suficiente. */
export function normalize(raw: number, white: number, black: number): number {
  if (Math.abs(black - white) < MIN_CONTRAST) return NaN;
  return clamp01((raw - white) / (black - white));
}

export type Decision = "linea" | "piso" | "sin-contraste";

/**
 * Decisión con un único umbral en cuentas crudas. El programa debe saber en qué sentido
 * comparar: `lineIsAbove` = «una lectura mayor que el umbral es línea».
 */
export function decideRaw(raw: number, threshold: number, lineIsAbove: boolean): Decision {
  return (lineIsAbove ? raw > threshold : raw < threshold) ? "linea" : "piso";
}

/** Decisión calibrada: cada sensor con su blanco y su negro, umbral en la mitad (0.5). */
export function decideCalibrated(raw: number, white: number, black: number): Decision {
  const n = normalize(raw, white, black);
  if (Number.isNaN(n)) return "sin-contraste";
  return n > 0.5 ? "linea" : "piso";
}

/** Verdad del modelo: el sensor está sobre la cinta si más de la mitad de su mancha la cubre. */
export function truthUnder(setup: ReflectanceSetup, lineOffset: number): Decision[] {
  return sensorOffsets(setup.count, setup.spacing).map((y) => (coverage(Math.abs(y - lineOffset), setup.tapeWidth, setup.spot) > 0.5 ? "linea" : "piso"));
}

/**
 * Posición estimada de la línea (cm, + = izquierda) con las lecturas normalizadas:
 * e = Σ nᵢ·yᵢ / Σ nᵢ. null si ningún sensor ve la cinta.
 */
export function lineEstimateCm(normalized: readonly number[], setup: ReflectanceSetup): number | null {
  const ys = sensorOffsets(setup.count, setup.spacing);
  let sw = 0;
  let s = 0;
  normalized.forEach((n, i) => {
    if (!Number.isFinite(n)) return;
    sw += n;
    s += n * ys[i]! * 100;
  });
  return sw < 0.2 ? null : s / sw;
}
