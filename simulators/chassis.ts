/**
 * Tracción y chasis: un robot de tracción trasera con rueda loca adelante subiendo una rampa.
 *
 * Reúne modelos que ya tienen pruebas de referencia (tests/unit/mechanics-models.test.ts):
 * - torque-sizing: fuerza y torque por motor necesarios (incluye Crr = 0.02).
 * - traction: si la rueda motriz patina (Coulomb).
 * - tip-over: ángulo crítico de vuelco estático, arctan(x/h).
 *
 * Lo único nuevo es el reparto del peso entre ejes. Momentos respecto del apoyo trasero, con el
 * robot subiendo de frente (eje motriz abajo de la pendiente) y acelerando:
 *   N_del · L = m·g·cos θ · x − m·g·sen θ · h − m·a·h
 *   N_tras = m·g·cos θ − N_del
 * Con a = 0, N_del = 0 justo cuando tan θ = x/h: el mismo ángulo crítico que tip-over.
 *
 * Supuestos: cuerpo rígido, rampa recta, sin suspensión, la rueda loca no aporta tracción ni
 * frena, el motor entrega su torque en todo el rango de velocidad, μ ilustrativo.
 */
import { G } from "./models/types";
import { tipOver, torqueSizing, traction } from "./models/mechanics";

export interface ChassisInput {
  /** Masa total, kg. */
  m: number;
  /** Distancia entre el eje motriz (atrás) y la rueda loca (adelante), cm. */
  L: number;
  /** Distancia horizontal del centro de masa al eje trasero, cm. */
  x: number;
  /** Altura del centro de masa sobre el suelo, cm. */
  h: number;
  /** Radio de la rueda motriz, cm. */
  r: number;
  /** Motores con tracción (uno por rueda motriz). */
  n: number;
  /** Coeficiente de fricción rueda–pista. */
  mu: number;
  /** Torque disponible por motor, N·cm. */
  avail: number;
  /** Pendiente, grados. */
  angle: number;
  /** Aceleración deseada, m/s². */
  a: number;
}

export type ChassisVerdict = "sube" | "patina" | "sin-torque" | "vuelca";

export interface ChassisResult {
  /** Peso sobre el eje motriz y sobre la rueda loca, N (perpendicular a la rampa). */
  rearN: number;
  frontN: number;
  /** Fracción del peso sobre las ruedas motrices, 0–1. */
  rearShare: number;
  /** Fuerza necesaria para subir acelerando, N (torque-sizing). */
  needF: number;
  /** Torque necesario por motor, N·cm (torque-sizing). */
  needTau: number;
  /** Agarre máximo de todas las ruedas motrices, N. */
  gripF: number;
  /** Fuerza que los motores pueden empujar, N. */
  motorF: number;
  /** Ángulo crítico de vuelco estático, grados (tip-over). */
  tipAngle: number;
  /** Pendiente máxima por agarre con el reparto actual, grados (a = 0, búsqueda numérica). */
  gripAngle: number;
  verdict: ChassisVerdict;
}

const val = (outputs: { id: string; value: number }[], id: string) => outputs.find((o) => o.id === id)!.value;
const rad = (d: number) => (d * Math.PI) / 180;

/** Reparto del peso entre ejes en la rampa (N). */
export function axleLoads(m: number, L: number, x: number, h: number, angle: number, a: number): { rear: number; front: number } {
  const th = rad(angle);
  const front = (m * (G * (x * Math.cos(th) - h * Math.sin(th)) - a * h)) / L;
  const total = m * G * Math.cos(th);
  return { front, rear: total - front };
}

export function analyzeChassis(p: ChassisInput): ChassisResult {
  const { rear, front } = axleLoads(p.m, p.L, p.x, p.h, p.angle, p.a);
  const sizing = torqueSizing.compute({ m: p.m, r: p.r, angle: p.angle, a: p.a, n: p.n, avail: p.avail }).outputs;
  const needF = val(sizing, "F");
  const needTau = val(sizing, "tau");
  const perWheelN = Math.max(0, rear) / p.n;
  const grip = traction.compute({ tau: needTau, r: p.r, N: perWheelN, mu: p.mu }).outputs;
  const gripF = val(grip, "Fmax") * p.n;
  const slips = val(grip, "slips") === 0;
  const tipAngle = val(tipOver.compute({ x: p.x, h: p.h, angle: p.angle }).outputs, "crit");
  const motorF = (p.n * p.avail) / p.r;

  const verdict: ChassisVerdict = front < 0 ? "vuelca" : needTau > p.avail ? "sin-torque" : slips ? "patina" : "sube";

  return { rearN: rear, frontN: front, rearShare: rear / (p.m * G * Math.cos(rad(p.angle))), needF, needTau, gripF, motorF, tipAngle, gripAngle: gripLimit(p), verdict };
}

/**
 * Pendiente máxima sin patinar a velocidad constante, con este chasis: el mayor θ en que
 * μ·N_tras(θ) ≥ F(θ). Bisección entre 0° y el ángulo de vuelco (más allá ya no importa).
 */
export function gripLimit(p: ChassisInput): number {
  const margin = (deg: number) => {
    const { rear } = axleLoads(p.m, p.L, p.x, p.h, deg, 0);
    const F = val(torqueSizing.compute({ m: p.m, r: p.r, angle: deg, a: 0, n: p.n, avail: p.avail }).outputs, "F");
    return p.mu * Math.max(0, rear) - F;
  };
  const hi0 = Math.min(89, (Math.atan(p.x / p.h) * 180) / Math.PI);
  if (margin(0) < 0) return 0;
  if (margin(hi0) >= 0) return hi0;
  let lo = 0;
  let hi = hi0;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (margin(mid) >= 0) lo = mid;
    else hi = mid;
  }
  return lo;
}
