/**
 * Ciclo sentir → pensar → actuar en una dimensión (simulador `sense-think-act`, v1).
 *
 * Un robot avanza en línea recta hacia una pared. En cada paso de tiempo:
 *   1. SENTIR: si tiene sensor de distancia, mide la distancia al frente.
 *   2. PENSAR: si la distancia es menor que el umbral, aplica la regla elegida.
 *   3. ACTUAR: los motores avanzan, se detienen o giran.
 *
 * Hipótesis (modelo didáctico): velocidad constante, sensor ideal sin ruido ni retardo,
 * frenado y giro instantáneos, la pared es plana y perpendicular. Un sensor real
 * (p. ej. ultrasónico) tiene ruido, alcance mínimo y ángulo de detección limitado.
 * Determinista: mismas opciones, mismo resultado.
 */

export type Rule = "seguir" | "detenerse" | "girar";

export interface SenseConfig {
  hasSensor: boolean;
  rule: Rule;
  /** Umbral de decisión en cm. */
  thresholdCm: number;
  /** Distancia inicial del frente del robot a la pared, en cm. */
  startCm?: number;
  /** Avance por paso, en cm. */
  stepCm?: number;
  maxSteps?: number;
}

export type Outcome = "choque" | "detenido" | "giro";

export interface Frame {
  t: number;
  /** Distancia real del frente del robot a la pared (cm). */
  distanceCm: number;
  /** Lectura del sensor (null si no tiene). */
  readingCm: number | null;
  decision: "avanzar" | Rule;
  heading: "pared" | "girado";
}

export interface SenseResult {
  frames: Frame[];
  outcome: Outcome;
}

export const SENSE_DEFAULTS = { startCm: 100, stepCm: 10, maxSteps: 40 } as const;

export function simulateSenseThinkAct(config: SenseConfig): SenseResult {
  const startCm = config.startCm ?? SENSE_DEFAULTS.startCm;
  const stepCm = config.stepCm ?? SENSE_DEFAULTS.stepCm;
  const maxSteps = config.maxSteps ?? SENSE_DEFAULTS.maxSteps;
  if (!(stepCm > 0) || !(startCm > 0) || !(config.thresholdCm >= 0)) {
    throw new RangeError("Parámetros inválidos para sense-think-act");
  }

  const frames: Frame[] = [];
  let distance = startCm;
  for (let t = 0; t < maxSteps; t++) {
    const reading = config.hasSensor ? distance : null;
    const near = reading !== null && reading <= config.thresholdCm;
    const decision: Frame["decision"] = near ? config.rule : "avanzar";

    if (decision === "detenerse") {
      frames.push({ t, distanceCm: distance, readingCm: reading, decision, heading: "pared" });
      return { frames, outcome: "detenido" };
    }
    if (decision === "girar") {
      frames.push({ t, distanceCm: distance, readingCm: reading, decision, heading: "girado" });
      return { frames, outcome: "giro" };
    }
    frames.push({ t, distanceCm: distance, readingCm: reading, decision, heading: "pared" });
    distance = Math.max(0, distance - stepCm);
    if (distance === 0) {
      frames.push({ t: t + 1, distanceCm: 0, readingCm: config.hasSensor ? 0 : null, decision: "avanzar", heading: "pared" });
      return { frames, outcome: "choque" };
    }
  }
  return { frames, outcome: "choque" };
}
