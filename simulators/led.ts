/**
 * Motor didáctico LED + resistencia (simulador `led-resistencia`, v1).
 *
 * Modelo (docs/SIMULATORS.md):
 *   I = max(0, (V − Vf) / R)
 *
 * Supuestos y limitaciones documentadas:
 * - Fuente ideal de 0 a 9 V, sin resistencia interna ni límite de corriente.
 * - LED modelado como caída de voltaje constante Vf (2 V por defecto, típico de un
 *   LED rojo). Un LED real sigue una curva exponencial; Vf varía por color y fabricante.
 * - Por debajo de Vf (o igual) la corriente es 0 y el LED se considera apagado.
 * - El aviso de sobrecorriente usa un límite supuesto de 20 mA. No es un valor universal:
 *   la corriente máxima real se consulta en la hoja de datos del LED.
 * - El "brillo" es una representación visual relativa (I / límite), no fotometría.
 *
 * Motor puro: sin dependencias de UI, determinista y testeable.
 */

export const LED_SIMULATOR_ID = "led-resistencia";
export const LED_SIMULATOR_VERSION = 1;

export const LED_LIMITS = {
  /** Voltaje mínimo de la fuente, en V. */
  voltageMin: 0,
  /** Voltaje máximo de la fuente, en V. */
  voltageMax: 9,
  /** Caída directa del LED supuesta, en V. */
  forwardVoltage: 2,
  /** Corriente a partir de la cual se advierte sobrecorriente, en mA (estrictamente mayor). */
  warningCurrentmA: 20,
} as const;

export type LedState = "off" | "on" | "overcurrent";

export type LedValidationError =
  | "voltage-not-number"
  | "voltage-out-of-range"
  | "resistance-not-number"
  | "resistance-not-positive"
  | "forward-voltage-invalid";

export interface LedInput {
  /** Voltaje de la fuente, en V (0–9). */
  voltage: number;
  /** Resistencia limitadora, en Ω (> 0). */
  resistance: number;
  /** Caída directa del LED, en V. Por defecto 2 V. */
  forwardVoltage?: number;
}

export interface LedResult {
  voltage: number;
  resistance: number;
  forwardVoltage: number;
  /** Corriente del circuito serie, en A. */
  currentA: number;
  /** Corriente del circuito serie, en mA. */
  currentmA: number;
  /** Voltaje sobre la resistencia (I·R), en V. */
  resistorVoltage: number;
  /** Potencia disipada en la resistencia (I²·R), en mW. */
  resistorPowermW: number;
  state: LedState;
  /** Brillo visual relativo 0–1 (I / límite de aviso, saturado). */
  brightness: number;
}

export type LedComputation =
  | { ok: true; result: LedResult }
  | { ok: false; errors: LedValidationError[] };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Valida entradas sin lanzar excepciones; devuelve lista vacía si son válidas. */
export function validateLedInput(input: LedInput): LedValidationError[] {
  const errors: LedValidationError[] = [];
  const { voltage, resistance } = input;
  const forwardVoltage = input.forwardVoltage ?? LED_LIMITS.forwardVoltage;

  if (!isFiniteNumber(voltage)) {
    errors.push("voltage-not-number");
  } else if (voltage < LED_LIMITS.voltageMin || voltage > LED_LIMITS.voltageMax) {
    errors.push("voltage-out-of-range");
  }

  if (!isFiniteNumber(resistance)) {
    errors.push("resistance-not-number");
  } else if (resistance <= 0) {
    errors.push("resistance-not-positive");
  }

  if (
    !isFiniteNumber(forwardVoltage) ||
    forwardVoltage <= 0 ||
    forwardVoltage > LED_LIMITS.voltageMax
  ) {
    errors.push("forward-voltage-invalid");
  }

  return errors;
}

/** Fórmula del modelo, sin validación: I = max(0, (V − Vf) / R), en A. */
export function ledCurrentA(voltage: number, resistance: number, forwardVoltage: number): number {
  return Math.max(0, (voltage - forwardVoltage) / resistance);
}

export function computeLed(input: LedInput): LedComputation {
  const errors = validateLedInput(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const { voltage, resistance } = input;
  const forwardVoltage = input.forwardVoltage ?? LED_LIMITS.forwardVoltage;
  const currentA = ledCurrentA(voltage, resistance, forwardVoltage);
  const currentmA = currentA * 1000;

  let state: LedState = "off";
  if (currentmA > LED_LIMITS.warningCurrentmA) {
    state = "overcurrent";
  } else if (currentmA > 0) {
    state = "on";
  }

  return {
    ok: true,
    result: {
      voltage,
      resistance,
      forwardVoltage,
      currentA,
      currentmA,
      resistorVoltage: currentA * resistance,
      resistorPowermW: currentA * currentA * resistance * 1000,
      state,
      brightness: Math.min(1, currentmA / LED_LIMITS.warningCurrentmA),
    },
  };
}

/**
 * Diseño inverso: R = (V − Vf) / I. Devuelve Ω, o null si no existe una R positiva
 * que produzca esa corriente (objetivo no positivo o V ≤ Vf).
 */
export function resistanceForCurrent(
  voltage: number,
  targetCurrentmA: number,
  forwardVoltage: number = LED_LIMITS.forwardVoltage,
): number | null {
  if (!isFiniteNumber(voltage) || !isFiniteNumber(targetCurrentmA) || !isFiniteNumber(forwardVoltage)) {
    return null;
  }
  const headroom = voltage - forwardVoltage;
  if (targetCurrentmA <= 0 || headroom <= 0) {
    return null;
  }
  return headroom / (targetCurrentmA / 1000);
}
