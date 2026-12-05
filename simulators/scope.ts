/**
 * Osciloscopio didáctico (simulador `scope`, v1): fuentes de señal, disparo y mediciones.
 *
 * Señales (sin ruido, en voltios):
 * - PWM: rectangular 0/Valto con ciclo de trabajo D.
 * - PWM filtrado por RC (pasa-bajas de primer orden, τ = R·C): solución exacta en régimen
 *   permanente. En alto, v = Valto + (Vmín − Valto)·e^(−t/τ); en bajo, v = Vmáx·e^(−t/τ), con
 *     Vmáx = Valto·(1 − e^(−D·T/τ)) / (1 − e^(−T/τ)),   Vmín = Vmáx·e^(−(1−D)·T/τ).
 *   El promedio es D·Valto (el capacitor no acumula carga neta en un periodo).
 * - Senoidal: offset + A·sen(2πft).
 * - Eco del HC-SR04: pulso de 5 V cuya duración es el tiempo de ida y vuelta del sonido
 *   (simulators/ultrasonic.ts), repetido cada 60 ms (ciclo de medición recomendado en las
 *   hojas de datos del módulo).
 *
 * Disparo: busca el primer cruce del nivel en el flanco elegido (interpolado) y coloca ese
 * instante a 1 división del borde izquierdo. Sin cruce, la pantalla empieza donde cayó la
 * adquisición (por eso la imagen «corre» sin disparo). Mediciones sobre las muestras de la
 * pantalla, como un osciloscopio real: el promedio depende de cuántos periodos se ven.
 *
 * Hipótesis/limitaciones: flancos ideales en la fuente; sin ancho de banda finito ni
 * impedancia de la punta; el disparo se busca en la señal sin ruido; el retardo de las
 * 8 ráfagas del HC-SR04 antes del eco no se modela.
 */
import { gaussian, mulberry32 } from "./random";
import { echoMicros } from "./ultrasonic";

export type SignalKind = "pwm" | "rc" | "seno" | "eco";

export interface SignalParams {
  kind: SignalKind;
  freqHz: number;
  /** Ciclo de trabajo 0–1 (PWM y RC). */
  duty: number;
  vHigh: number;
  rOhm: number;
  cFarad: number;
  amplitude: number;
  offset: number;
  distanceCm: number;
  tempC: number;
  /** Ruido gaussiano añadido en pantalla (σ, V). */
  noise: number;
}

export const DEFAULT_SIGNAL: SignalParams = {
  kind: "pwm",
  freqHz: 490,
  duty: 0.25,
  vHigh: 5,
  rOhm: 10_000,
  cFarad: 1e-6,
  amplitude: 1,
  offset: 2.5,
  distanceCm: 50,
  tempC: 20,
  noise: 0,
};

/** Ciclo de medición del HC-SR04 (s). */
export const ECHO_CYCLE_S = 0.06;

export function signalPeriod(p: SignalParams): number {
  return p.kind === "eco" ? ECHO_CYCLE_S : 1 / p.freqHz;
}

/** Extremos del PWM filtrado en régimen permanente. */
export function rcSteadyState(p: Pick<SignalParams, "freqHz" | "duty" | "vHigh" | "rOhm" | "cFarad">): { vMin: number; vMax: number; tau: number } {
  const T = 1 / p.freqHz;
  const tau = p.rOhm * p.cFarad;
  const vMax = (p.vHigh * (1 - Math.exp((-p.duty * T) / tau))) / (1 - Math.exp(-T / tau));
  const vMin = vMax * Math.exp((-(1 - p.duty) * T) / tau);
  return { vMin, vMax, tau };
}

const phaseOf = (t: number, period: number) => ((t % period) + period) % period;

/** Valor de la señal (sin ruido) en el instante t (s). */
export function signalAt(p: SignalParams, t: number): number {
  switch (p.kind) {
    case "pwm": {
      const T = 1 / p.freqHz;
      return phaseOf(t, T) < p.duty * T ? p.vHigh : 0;
    }
    case "rc": {
      const T = 1 / p.freqHz;
      const { vMin, vMax, tau } = rcSteadyState(p);
      const ph = phaseOf(t, T);
      const tHigh = p.duty * T;
      return ph < tHigh ? p.vHigh + (vMin - p.vHigh) * Math.exp(-ph / tau) : vMax * Math.exp(-(ph - tHigh) / tau);
    }
    case "seno":
      return p.offset + p.amplitude * Math.sin(2 * Math.PI * p.freqHz * t);
    case "eco": {
      const width = echoMicros(p.distanceCm, p.tempC) / 1e6;
      return phaseOf(t, ECHO_CYCLE_S) < width ? 5 : 0;
    }
  }
}

export type Edge = "subida" | "bajada";

export interface ScopeSettings {
  /** Segundos por división horizontal. */
  timePerDiv: number;
  trigger: { level: number; edge: Edge };
}

export const DIVS_X = 10;
export const DIVS_Y = 8;

export interface Capture {
  /** Instante absoluto del borde izquierdo de la pantalla (s). */
  t0: number;
  triggered: boolean;
  /** Muestras con t relativo al borde izquierdo (s). */
  samples: { t: number; v: number }[];
}

/**
 * Una adquisición: busca el disparo desde `searchFrom` y toma `points` muestras de la
 * pantalla, con ruido de semilla `seed`.
 */
export function acquire(p: SignalParams, settings: ScopeSettings, opts: { searchFrom?: number; points?: number; seed?: number } = {}): Capture {
  const points = opts.points ?? 600;
  const searchFrom = opts.searchFrom ?? 0;
  const window = settings.timePerDiv * DIVS_X;
  const period = signalPeriod(p);
  // Búsqueda gruesa (fina respecto al periodo y al pulso) y refinamiento por bisección.
  const width = p.kind === "eco" ? echoMicros(p.distanceCm, p.tempC) / 1e6 : period;
  const dt = Math.min(period / 1000, width / 50);
  const searchEnd = searchFrom + 2 * period;
  const { level, edge } = settings.trigger;
  const above = (t: number) => signalAt(p, t) >= level;
  const isCross = (a: boolean, b: boolean) => (edge === "subida" ? !a && b : a && !b);
  let tc: number | null = null;
  let prev = above(searchFrom);
  for (let t = searchFrom + dt; t <= searchEnd; t += dt) {
    const cur = above(t);
    if (isCross(prev, cur)) {
      let lo = t - dt;
      let hi = t;
      for (let k = 0; k < 40; k++) {
        const m = (lo + hi) / 2;
        if (above(m) === prev) lo = m;
        else hi = m;
      }
      tc = hi;
      break;
    }
    prev = cur;
  }
  const t0 = tc === null ? searchFrom : tc - settings.timePerDiv;
  const rand = mulberry32(opts.seed ?? 1);
  const samples = Array.from({ length: points + 1 }, (_, i) => {
    const t = (i / points) * window;
    return { t, v: signalAt(p, t0 + t) + gaussian(rand, p.noise) };
  });
  return { t0, triggered: tc !== null, samples };
}

export interface Measurements {
  vMax: number;
  vMin: number;
  vpp: number;
  /** Promedio de las muestras en pantalla. */
  vMean: number;
  /** Periodo medio entre flancos de subida (s), o null con menos de dos flancos. */
  period: number | null;
  /** Tiempo medio en alto (s), o null. */
  highTime: number | null;
}

/** Mediciones automáticas sobre las muestras, con cruces del nivel medio e histéresis del 10 % de Vpp. */
export function measure(samples: readonly { t: number; v: number }[]): Measurements {
  const vs = samples.map((s) => s.v);
  const vMax = Math.max(...vs);
  const vMin = Math.min(...vs);
  const vpp = vMax - vMin;
  const vMean = vs.reduce((a, b) => a + b, 0) / vs.length;
  if (vpp < 1e-6) return { vMax, vMin, vpp, vMean, period: null, highTime: null };
  const mid = (vMax + vMin) / 2;
  const hyst = 0.1 * vpp;
  const rises: number[] = [];
  const falls: number[] = [];
  let state: "alto" | "bajo" | null = null;
  for (const s of samples) {
    if (s.v > mid + hyst) {
      if (state === "bajo") rises.push(s.t);
      state = "alto";
    } else if (s.v < mid - hyst) {
      if (state === "alto") falls.push(s.t);
      state = "bajo";
    }
  }
  const period = rises.length >= 2 ? (rises.at(-1)! - rises[0]!) / (rises.length - 1) : null;
  const highs: number[] = [];
  for (const r of rises) {
    const f = falls.find((x) => x > r);
    if (f !== undefined) highs.push(f - r);
  }
  const highTime = highs.length ? highs.reduce((a, b) => a + b, 0) / highs.length : null;
  return { vMax, vMin, vpp, vMean, period, highTime };
}

/** Escalas 1-2-5 como en un osciloscopio de banco. */
export const TIME_PER_DIV = [10e-6, 20e-6, 50e-6, 100e-6, 200e-6, 500e-6, 1e-3, 2e-3, 5e-3, 10e-3] as const;
export const VOLTS_PER_DIV = [0.1, 0.2, 0.5, 1, 2] as const;
