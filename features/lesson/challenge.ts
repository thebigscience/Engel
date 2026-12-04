import { computeLed, LED_LIMITS } from "@/simulators/led";

export interface ChallengeSpec {
  /** Voltaje de la fuente, en V. */
  voltage: number;
  /** Caída del LED, en V. */
  forwardVoltage: number;
  /** Corriente mínima aceptada, en mA (inclusive). */
  minmA: number;
  /** Corriente máxima aceptada, en mA (inclusive). Nunca mayor que el límite de aviso. */
  maxmA: number;
}

export type ChallengeVerdict =
  | { kind: "invalid" }
  | { kind: "off"; currentmA: number }
  | { kind: "too-low"; currentmA: number }
  | { kind: "too-high"; currentmA: number }
  | { kind: "overcurrent"; currentmA: number }
  | { kind: "pass"; currentmA: number };

/** Evalúa una resistencia propuesta (Ω) usando el mismo motor del simulador. */
export function evaluateChallenge(spec: ChallengeSpec, resistance: number): ChallengeVerdict {
  const computation = computeLed({
    voltage: spec.voltage,
    resistance,
    forwardVoltage: spec.forwardVoltage,
  });
  if (!computation.ok) return { kind: "invalid" };

  const { currentmA, state } = computation.result;
  if (state === "off") return { kind: "off", currentmA };
  if (currentmA > LED_LIMITS.warningCurrentmA) return { kind: "overcurrent", currentmA };
  if (currentmA > spec.maxmA) return { kind: "too-high", currentmA };
  if (currentmA < spec.minmA) return { kind: "too-low", currentmA };
  return { kind: "pass", currentmA };
}
