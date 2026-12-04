/**
 * Divisor de voltaje con carga opcional (simulador `voltage-divider`, v1).
 *
 *   Sin carga:  Vout = Vin · R2 / (R1 + R2)
 *   Con carga:  R2' = R2 ∥ RL = R2·RL / (R2 + RL);  Vout = Vin · R2' / (R1 + R2')
 *
 * Origen: ley de Ohm + ley de corrientes de Kirchhoff (la misma corriente atraviesa R1 y
 * el paralelo R2∥RL). Hipótesis: fuente ideal, resistores ideales, cables sin resistencia.
 * Muestra por qué un divisor NO sirve para alimentar cargas (motores, servos): el voltaje
 * cae cuando la carga consume corriente.
 */
export interface DividerInput {
  vin: number;
  r1: number;
  r2: number;
  /** Resistencia de carga; Infinity o undefined = sin carga. */
  rl?: number;
}

export interface DividerResult {
  vout: number;
  /** Corriente que entrega la fuente (por R1), en A. */
  current: number;
  /** Corriente en la carga, en A. */
  loadCurrent: number;
  /** Vout sin carga, para comparar. */
  voutUnloaded: number;
  /** Caída relativa por la carga (0 = ninguna). */
  loadingError: number;
  powerR1: number;
  powerR2: number;
}

export function parallel(a: number, b: number): number {
  if (!Number.isFinite(b)) return a;
  if (!Number.isFinite(a)) return b;
  return (a * b) / (a + b);
}

export function computeDivider({ vin, r1, r2, rl }: DividerInput): DividerResult | { error: string } {
  if (!(vin >= 0 && vin <= 24)) return { error: "Vin debe estar entre 0 y 24 V" };
  if (!(r1 > 0) || !(r2 > 0)) return { error: "R1 y R2 deben ser mayores que 0 Ω" };
  if (rl !== undefined && !(rl > 0)) return { error: "La carga debe ser mayor que 0 Ω" };
  const load = rl ?? Infinity;
  const r2eff = parallel(r2, load);
  const current = vin / (r1 + r2eff);
  const vout = current * r2eff;
  const voutUnloaded = (vin * r2) / (r1 + r2);
  return {
    vout,
    current,
    loadCurrent: Number.isFinite(load) ? vout / load : 0,
    voutUnloaded,
    loadingError: voutUnloaded > 0 ? (voutUnloaded - vout) / voutUnloaded : 0,
    powerR1: current * current * r1,
    powerR2: (vout * vout) / r2,
  };
}
