/**
 * Banco PID: lazo de velocidad de un motor con un PID discreto como el que se programa en un
 * Arduino, con las decisiones de implementación que cambian el resultado en la pista:
 *
 * - derivada sobre el error o sobre la medición (evita el «golpe» al cambiar el setpoint);
 * - filtro pasa-bajas de primer orden en la derivada (constante de tiempo Tf);
 * - saturación del actuador y anti-windup por integración condicional;
 * - ruido de medición con semilla fija y retardo de medición.
 *
 * Planta: motor de primer orden τ·ẏ = −y + K·u − carga (τ = 0.3 s, K = 1 (rad/s)/%), la misma
 * del laboratorio pid-lab, integrada con Euler (Δt = 5 ms). El setpoint salta de 0 a 40 rad/s
 * en t = 0.1 s y a los 2 s aparece una carga constante. Es un modelo lineal de enseñanza: no
 * incluye fricción seca, zona muerta del driver ni cuantización del encoder.
 */
import { gaussian, mulberry32 } from "../random";

export const PID_DT = 0.005;
export const PID_T = 4;
export const PID_SP = 40;
export const STEP_AT = 0.1;
export const LOAD_AT = 2;
const TAU = 0.3;
const GAIN = 1;

export interface PidOptions {
  kp: number;
  ki: number;
  kd: number;
  /** Constante de tiempo del filtro de la derivada (s); 0 = sin filtro. */
  tf: number;
  /** 1 = derivada sobre la medición; 0 = sobre el error. */
  dOnMeas: number;
  /** 1 = anti-windup por integración condicional; 0 = sin protección. */
  antiWindup: number;
  /** Límite simétrico del actuador (%). */
  uMax: number;
  /** Desviación estándar del ruido de medición (rad/s). */
  noise: number;
  /** Retardo de medición (s). */
  delay: number;
  /** Carga que aparece a los 2 s (rad/s equivalentes). */
  load: number;
  seed?: number;
}

export interface PidRun {
  t: number[];
  sp: number[];
  y: number[];
  meas: number[];
  u: number[];
  p: number[];
  i: number[];
  d: number[];
  /** Sobrepaso tras el escalón (%). */
  overshoot: number;
  /** Tiempo de establecimiento a ±5 % medido desde el escalón (s); NaN si no se establece antes de la carga. */
  settle: number;
  /** Error medio en los 0.2 s previos a la carga (rad/s). */
  sse: number;
  /** Mayor caída de velocidad tras la carga (rad/s). */
  dip: number;
  /** Integral del error absoluto en todo el ensayo (rad). */
  iae: number;
  /** Mayor |D| en los 50 ms posteriores al escalón (%). */
  kick: number;
  /** Porcentaje del tiempo con el actuador saturado. */
  saturated: number;
  /** Desviación estándar de u en el último segundo (%): cuánto «tiembla» el motor. */
  uRms: number;
}

export function runPid(o: PidOptions): PidRun {
  const dt = PID_DT;
  const n = Math.round(PID_T / dt);
  const delaySteps = Math.round(o.delay / dt);
  const rnd = mulberry32(o.seed ?? 11);
  const r: PidRun = { t: [], sp: [], y: [], meas: [], u: [], p: [], i: [], d: [], overshoot: 0, settle: NaN, sse: 0, dip: 0, iae: 0, kick: 0, saturated: 0, uRms: 0 };
  let y = 0;
  let integ = 0;
  let dFilt = 0;
  let prevE = 0;
  let prevMeas = 0;
  let sat = 0;
  const hist: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k * dt;
    const sp = t >= STEP_AT ? PID_SP : 0;
    hist.push(y);
    const meas = hist[Math.max(0, hist.length - 1 - delaySteps)]! + gaussian(rnd, o.noise);
    const e = sp - meas;
    const rawD = k === 0 ? 0 : o.dOnMeas ? -(meas - prevMeas) / dt : (e - prevE) / dt;
    // Filtro de primer orden discretizado: dF ← dF + Δt/(Tf+Δt)·(d − dF)
    dFilt = o.tf > 0 ? dFilt + (dt / (o.tf + dt)) * (rawD - dFilt) : rawD;
    const P = o.kp * e;
    const D = o.kd * dFilt;
    const tentative = integ + e * dt;
    const uFree = P + o.ki * tentative + D;
    const saturating = Math.abs(uFree) > o.uMax;
    // Integración condicional: no acumular si el actuador está saturado y el error empuja hacia afuera.
    if (!(o.antiWindup && saturating && Math.sign(e) === Math.sign(uFree))) integ = tentative;
    const I = o.ki * integ;
    const uRaw = P + I + D;
    const u = Math.max(-o.uMax, Math.min(o.uMax, uRaw));
    if (u !== uRaw) sat++;
    prevE = e;
    prevMeas = meas;
    const load = t >= LOAD_AT ? o.load : 0;
    y += (dt / TAU) * (-y + GAIN * u - load);
    r.t.push(t);
    r.sp.push(sp);
    r.y.push(y);
    r.meas.push(meas);
    r.u.push(u);
    r.p.push(P);
    r.i.push(I);
    r.d.push(D);
  }
  const at = (time: number) => Math.round(time / dt);
  const kStep = at(STEP_AT);
  const kLoad = at(LOAD_AT);
  let peak = -Infinity;
  for (let k = kStep; k < kLoad; k++) peak = Math.max(peak, r.y[k]!);
  r.overshoot = Math.max(0, ((peak - PID_SP) / PID_SP) * 100);
  const band = 0.05 * PID_SP;
  let last = -1;
  for (let k = kLoad - 1; k >= kStep; k--) {
    if (Math.abs(r.y[k]! - PID_SP) > band) {
      last = k;
      break;
    }
  }
  r.settle = last < 0 ? 0 : last + 1 < kLoad - at(0.2) ? r.t[last + 1]! - STEP_AT : NaN;
  let sum = 0;
  for (let k = kLoad - at(0.2); k < kLoad; k++) sum += PID_SP - r.y[k]!;
  r.sse = sum / at(0.2);
  let low = Infinity;
  for (let k = kLoad; k <= n; k++) low = Math.min(low, r.y[k]!);
  r.dip = Math.max(0, r.y[kLoad - 1]! - low);
  r.iae = r.t.reduce((acc, _, k) => acc + Math.abs(r.sp[k]! - r.y[k]!) * dt, 0);
  for (let k = kStep; k <= kStep + at(0.05); k++) r.kick = Math.max(r.kick, Math.abs(r.d[k]!));
  r.saturated = (100 * sat) / (n + 1);
  // Variación de u alrededor de su media en el último segundo: lo que el motor «tiembla».
  const tail = r.u.slice(n - at(1));
  const mean = tail.reduce((a, b) => a + b, 0) / tail.length;
  r.uRms = Math.sqrt(tail.reduce((a, b) => a + (b - mean) ** 2, 0) / tail.length);
  return r;
}
