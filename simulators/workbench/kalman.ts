/**
 * Banco de Kalman: posición de un robot que avanza por un pasillo, estimada con un filtro de
 * Kalman escalar a partir de la odometría (predicción) y de un sensor de distancia ruidoso
 * (corrección).
 *
 * Mundo real (lo que el robot no conoce):
 *   xₖ₊₁ = xₖ + v·Δt + wₖ,  wₖ ~ N(0, Q_real)
 *   zₖ   = xₖ + nₖ,         nₖ ~ N(0, R_real)
 * Filtro (con los Q y R que el estudiante supone, que pueden no coincidir con los reales):
 *   predicción   x⁻ = x + v·Δt ;  P⁻ = P + Q
 *   ganancia     K  = P⁻ / (P⁻ + R)
 *   corrección   x  = x⁻ + K·(z − x⁻) ;  P = (1 − K)·P⁻
 * El ruido es gaussiano con semilla fija, así que cada ensayo se puede repetir.
 */
import { gaussian, mulberry32 } from "../random";

export const KF_STEPS = 60;
export const KF_DT = 0.1;
/** Velocidad ordenada (cm/s). */
export const KF_V = 30;

export interface KalmanOptions {
  qTrue: number;
  rTrue: number;
  q: number;
  r: number;
  /** Incertidumbre inicial del filtro (cm²). */
  p0: number;
  /** Error de la posición inicial supuesta (cm). */
  x0Err: number;
  seed: number;
}

export interface KalmanRun {
  truth: number[];
  z: number[];
  /** Solo odometría: integrar v·Δt desde la posición inicial supuesta. */
  dead: number[];
  xPrior: number[];
  pPrior: number[];
  k: number[];
  innov: number[];
  x: number[];
  p: number[];
  rmseKf: number;
  rmseZ: number;
  rmseDead: number;
  /** Porcentaje de pasos con la posición real dentro de ±2σ del filtro. */
  cover: number;
  kFinal: number;
  /** Ganancia estacionaria teórica con los Q y R del filtro. */
  kInf: number;
}

/** Solución estacionaria de la ecuación de Riccati escalar: P⁻∞ = (Q + √(Q² + 4QR))/2. */
export function steadyGain(q: number, r: number): number {
  if (q <= 0) return 0;
  const pPrior = (q + Math.sqrt(q * q + 4 * q * r)) / 2;
  return pPrior / (pPrior + r);
}

const rmse = (a: readonly number[], b: readonly number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]!) ** 2, 0) / a.length);

export function runKalman(o: KalmanOptions): KalmanRun {
  const rnd = mulberry32(o.seed);
  const run: KalmanRun = { truth: [], z: [], dead: [], xPrior: [], pPrior: [], k: [], innov: [], x: [], p: [], rmseKf: 0, rmseZ: 0, rmseDead: 0, cover: 0, kFinal: 0, kInf: 0 };
  let xt = 0;
  let x = o.x0Err;
  let p = o.p0;
  let dead = o.x0Err;
  let inside = 0;
  for (let k = 0; k < KF_STEPS; k++) {
    xt += KF_V * KF_DT + gaussian(rnd, Math.sqrt(o.qTrue));
    const z = xt + gaussian(rnd, Math.sqrt(o.rTrue));
    dead += KF_V * KF_DT;
    const xp = x + KF_V * KF_DT;
    const pp = p + o.q;
    const K = pp / (pp + o.r);
    const nu = z - xp;
    x = xp + K * nu;
    p = (1 - K) * pp;
    if (Math.abs(xt - x) <= 2 * Math.sqrt(p)) inside++;
    run.truth.push(xt);
    run.z.push(z);
    run.dead.push(dead);
    run.xPrior.push(xp);
    run.pPrior.push(pp);
    run.k.push(K);
    run.innov.push(nu);
    run.x.push(x);
    run.p.push(p);
  }
  run.rmseKf = rmse(run.x, run.truth);
  run.rmseZ = rmse(run.z, run.truth);
  run.rmseDead = rmse(run.dead, run.truth);
  run.cover = (100 * inside) / KF_STEPS;
  run.kFinal = run.k.at(-1)!;
  run.kInf = steadyGain(o.q, o.r);
  return run;
}
