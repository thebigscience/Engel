/**
 * Sensor ultrasónico de tiempo de vuelo (simulador `ultrasonic`, v1).
 *
 *   c(T) ≈ 331.3 + 0.606 · T   [m/s, T en °C]   (aproximación lineal del aire seco, válida
 *                                                  aprox. entre −20 y 40 °C)
 *   d = c · t / 2   (el pulso va y vuelve: se divide entre 2)
 *
 * Rango por defecto 2–400 cm: el declarado en la hoja de datos de los módulos HC-SR04;
 * fuera de él el módulo no entrega una medición fiable. El modelo NO incluye: ángulo del
 * cono, superficies blandas o inclinadas que no devuelven eco, ni interferencia entre
 * sensores. El ruido es gaussiano con semilla (reproducible).
 */
import { gaussian, mulberry32 } from "./random";

export const HCSR04_RANGE_CM = { min: 2, max: 400 } as const;

export function speedOfSound(tempC: number): number {
  return 331.3 + 0.606 * tempC;
}

/** Tiempo de eco (µs) para un objeto a `distanceCm`. */
export function echoMicros(distanceCm: number, tempC = 20): number {
  return ((2 * distanceCm) / 100 / speedOfSound(tempC)) * 1e6;
}

/** Distancia (cm) a partir del tiempo de eco (µs). */
export function distanceFromEcho(micros: number, tempC = 20): number {
  return ((speedOfSound(tempC) * (micros / 1e6)) / 2) * 100;
}

export interface UltrasonicReading {
  echoUs: number | null;
  measuredCm: number | null;
  inRange: boolean;
}

/**
 * Lecturas simuladas: el ruido se aplica al tiempo de eco (σ en µs). `assumedTempC` es la
 * temperatura que usa el programa para convertir; si difiere de la real hay error sistemático.
 */
export function simulateReadings(
  trueCm: number,
  opts: { tempC?: number; assumedTempC?: number; noiseUs?: number; seed?: number; samples?: number } = {},
): UltrasonicReading[] {
  const { tempC = 20, assumedTempC = 20, noiseUs = 0, seed = 1, samples = 1 } = opts;
  const rand = mulberry32(seed);
  const inRange = trueCm >= HCSR04_RANGE_CM.min && trueCm <= HCSR04_RANGE_CM.max;
  return Array.from({ length: samples }, () => {
    if (!inRange) return { echoUs: null, measuredCm: null, inRange };
    const echo = echoMicros(trueCm, tempC) + gaussian(rand, noiseUs);
    return { echoUs: echo, measuredCm: distanceFromEcho(echo, assumedTempC), inRange };
  });
}

/** Mediana: filtro robusto frente a lecturas aisladas erróneas. */
export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
