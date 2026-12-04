/**
 * Ley de Ohm para un resistor ideal (simulador `ohm-explorer`, v1).
 *
 *   I = V / R        P = V · I = I² · R = V² / R
 *
 * Hipótesis: resistor óhmico ideal (R constante, sin efecto de temperatura), fuente ideal
 * de voltaje sin resistencia interna, cables de resistencia nula. La ley de Ohm NO se
 * aplica directamente a LEDs, diodos ni motores (no son óhmicos); para el LED se usa el
 * modelo de `simulators/led.ts`.
 *
 * La potencia nominal por defecto (0.25 W) corresponde a resistores de orificio pasante
 * comunes de 1/4 W; la potencia real admisible se consulta en la hoja de datos.
 */

export const OHM_LIMITS = {
  voltageMin: 0,
  voltageMax: 12,
  resistanceMin: 10,
  resistanceMax: 100_000,
  defaultRatingW: 0.25,
} as const;

export interface OhmInput {
  voltage: number;
  resistance: number;
  ratingW?: number;
}

export interface OhmResult {
  voltage: number;
  resistance: number;
  currentA: number;
  currentmA: number;
  powerW: number;
  powermW: number;
  ratingW: number;
  /** Fracción de la potencia nominal usada (1 = al límite). */
  ratingUse: number;
  overRating: boolean;
}

export type OhmError = "voltage-invalid" | "resistance-invalid" | "rating-invalid";

export type OhmComputation = { ok: true; result: OhmResult } | { ok: false; errors: OhmError[] };

export function computeOhm(input: OhmInput): OhmComputation {
  const errors: OhmError[] = [];
  const ratingW = input.ratingW ?? OHM_LIMITS.defaultRatingW;
  if (!Number.isFinite(input.voltage) || input.voltage < OHM_LIMITS.voltageMin || input.voltage > OHM_LIMITS.voltageMax) {
    errors.push("voltage-invalid");
  }
  if (
    !Number.isFinite(input.resistance) ||
    input.resistance < OHM_LIMITS.resistanceMin ||
    input.resistance > OHM_LIMITS.resistanceMax
  ) {
    errors.push("resistance-invalid");
  }
  if (!Number.isFinite(ratingW) || ratingW <= 0) errors.push("rating-invalid");
  if (errors.length) return { ok: false, errors };

  const currentA = input.voltage / input.resistance;
  const powerW = input.voltage * currentA;
  return {
    ok: true,
    result: {
      voltage: input.voltage,
      resistance: input.resistance,
      currentA,
      currentmA: currentA * 1000,
      powerW,
      powermW: powerW * 1000,
      ratingW,
      ratingUse: powerW / ratingW,
      overRating: powerW > ratingW,
    },
  };
}

/** Puntos de la recta I–V para una R dada (V en volts, I en mA), de 0 a vMax. */
export function ivLine(resistance: number, vMax: number = OHM_LIMITS.voltageMax, samples = 13): { v: number; imA: number }[] {
  if (!(resistance > 0) || !(vMax > 0) || samples < 2) return [];
  return Array.from({ length: samples }, (_, i) => {
    const v = (vMax * i) / (samples - 1);
    return { v, imA: (v / resistance) * 1000 };
  });
}

/** Valores comerciales de la serie E12 en una década (multiplicar por potencias de 10). */
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2] as const;

/** Valor E12 más pequeño que sea ≥ ohms (para no superar una corriente objetivo). */
export function nextE12AtLeast(ohms: number): number | null {
  if (!(ohms > 0) || !Number.isFinite(ohms)) return null;
  const decade = 10 ** Math.floor(Math.log10(ohms));
  for (const mult of [decade, decade * 10]) {
    for (const base of E12) {
      const value = Number((base * mult).toPrecision(3));
      if (value >= ohms * (1 - 1e-9)) return value;
    }
  }
  return null;
}
