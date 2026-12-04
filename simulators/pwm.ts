/**
 * Modulación por ancho de pulso ideal (simulador `pwm`, v1).
 *
 * Una salida digital alterna entre 0 V y VH. Con ciclo de trabajo D (0–1):
 *   periodo T = 1 / f;  tiempo en alto = D·T
 *   valor medio  V̄ = D · VH          (lo que "siente" un motor por su inercia)
 *   valor eficaz Vrms = VH · √D
 * Hipótesis: transiciones instantáneas, sin carga. El valor medio solo representa al motor
 * si su constante de tiempo es mucho mayor que T. Un LED no "se atenúa" físicamente: se
 * enciende y apaga más rápido de lo que el ojo distingue.
 * Arduino Uno con analogWrite usa 8 bits (0–255), por eso D = valor / 255.
 */
export interface PwmInput {
  duty: number;
  frequencyHz: number;
  vHigh: number;
}

export function pwmAverage({ duty, vHigh }: PwmInput): number {
  return clamp01(duty) * vHigh;
}

export function pwmRms({ duty, vHigh }: PwmInput): number {
  return vHigh * Math.sqrt(clamp01(duty));
}

export function dutyFromAnalogWrite(value: number, bits = 8): number {
  const max = 2 ** bits - 1;
  return Math.min(max, Math.max(0, Math.round(value))) / max;
}

/** Valor instantáneo de la señal en el tiempo t (s). */
export function pwmAt(input: PwmInput, t: number): number {
  const T = 1 / input.frequencyHz;
  const phase = ((t % T) + T) % T;
  return phase < clamp01(input.duty) * T ? input.vHigh : 0;
}

/** Muestras para graficar `periods` periodos con `perPeriod` muestras cada uno. */
export function pwmSamples(input: PwmInput, periods = 3, perPeriod = 100): { t: number; v: number }[] {
  const T = 1 / input.frequencyHz;
  const n = periods * perPeriod;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * periods * T;
    return { t, v: pwmAt(input, t) };
  });
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}
