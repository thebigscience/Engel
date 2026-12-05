/**
 * Objetivos de interactivos evaluados con modelos puros (sin React), para que el motor,
 * el validador de contenido y las pruebas usen exactamente la misma regla.
 */
import { KIDS_LEVELS } from "@/simulators/blocks";
import { bodyVelocity, integrate, type Pose } from "@/simulators/diff-drive";
import { computeDivider } from "@/simulators/divider";
import { transmit, wheelSpeed, type GearStage } from "@/simulators/gears";
import { coverage } from "@/simulators/line-follower";
import { dutyFromAnalogWrite, pwmAverage } from "@/simulators/pwm";
import { echoMicros } from "@/simulators/ultrasonic";

/** Valores normalizados E12 (tolerancia típica ±10 %): IEC 60063. */
export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2] as const;
/** E12 de 100 Ω a 82 kΩ. */
export const E12_VALUES: readonly number[] = [100, 1000, 10_000].flatMap((d) => E12.map((m) => Math.round(m * d)));

export interface DividerGoal {
  vin: number;
  target: number;
  /** Tolerancia relativa aceptada (0.03 = ±3 %). */
  tolerance: number;
  /** Carga conectada a la salida (Ω); ausente = sin carga. */
  load?: number;
}

export function readDividerGoal(config: Record<string, unknown>): DividerGoal {
  const num = (k: string, d: number) => (typeof config[k] === "number" && Number.isFinite(config[k]) ? (config[k] as number) : d);
  const load = typeof config.load === "number" && config.load > 0 ? config.load : undefined;
  return { vin: num("vin", 5), target: num("target", 3.3), tolerance: num("tolerance", 0.03), ...(load ? { load } : {}) };
}

export function dividerMeetsGoal(goal: DividerGoal, r1: number, r2: number): { ok: boolean; vout: number } {
  const r = computeDivider({ vin: goal.vin, r1, r2, rl: goal.load });
  if ("error" in r) return { ok: false, vout: NaN };
  return { ok: Math.abs(r.vout - goal.target) <= goal.tolerance * goal.target, vout: r.vout };
}

/** Pares E12 que cumplen el objetivo: el validador exige al menos uno (reto posible). */
export function dividerSolutions(goal: DividerGoal): { r1: number; r2: number; vout: number }[] {
  const out: { r1: number; r2: number; vout: number }[] = [];
  for (const r1 of E12_VALUES)
    for (const r2 of E12_VALUES) {
      const res = dividerMeetsGoal(goal, r1, r2);
      if (res.ok) out.push({ r1, r2, vout: res.vout });
    }
  return out;
}

const num = (config: Record<string, unknown>, k: string, d: number) =>
  typeof config[k] === "number" && Number.isFinite(config[k]) ? (config[k] as number) : d;

// ---------------------------------------------------------------------------
// PWM: elegir el valor de analogWrite para obtener un voltaje medio.
// ---------------------------------------------------------------------------

export interface PwmGoal {
  vHigh: number;
  target: number;
  tolerance: number;
  bits: number;
  frequencyHz: number;
}

export function readPwmGoal(config: Record<string, unknown>): PwmGoal {
  return {
    vHigh: num(config, "vHigh", 5),
    target: num(config, "target", 2.5),
    tolerance: num(config, "tolerance", 0.02),
    bits: num(config, "bits", 8),
    frequencyHz: num(config, "frequencyHz", 490),
  };
}

export function pwmMeetsGoal(goal: PwmGoal, value: number): { ok: boolean; duty: number; average: number } {
  const duty = dutyFromAnalogWrite(value, goal.bits);
  const average = pwmAverage({ duty, vHigh: goal.vHigh, frequencyHz: goal.frequencyHz });
  return { ok: Math.abs(average - goal.target) <= goal.tolerance * goal.target, duty, average };
}

export function pwmSolutions(goal: PwmGoal): number[] {
  const max = 2 ** goal.bits - 1;
  return Array.from({ length: max + 1 }, (_, v) => v).filter((v) => pwmMeetsGoal(goal, v).ok);
}

// ---------------------------------------------------------------------------
// Ultrasonido: calibrar la constante K de «distancia = eco / K» para una temperatura.
// ---------------------------------------------------------------------------

export interface UltrasonicGoal {
  /** Temperatura real del aire (°C). */
  tempC: number;
  /** Error relativo máximo aceptado. */
  tolerance: number;
  /** Distancias de prueba (cm) para mostrar el efecto del error. */
  distancesCm: number[];
}

/** Rango del deslizador de K (µs por cm de distancia, ida y vuelta). */
export const ULTRASONIC_K = { min: 50, max: 65, step: 0.05 } as const;

export function readUltrasonicGoal(config: Record<string, unknown>): UltrasonicGoal {
  const d = Array.isArray(config.distancesCm) ? config.distancesCm.filter((x): x is number => typeof x === "number" && x > 0) : [];
  return { tempC: num(config, "tempC", 20), tolerance: num(config, "tolerance", 0.005), distancesCm: d.length ? d : [20, 100, 300] };
}

/** K exacta: microsegundos de eco por cada centímetro de distancia a esa temperatura. */
export function idealK(tempC: number): number {
  return echoMicros(1, tempC);
}

export function ultrasonicMeasure(goal: UltrasonicGoal, k: number) {
  const rows = goal.distancesCm.map((trueCm) => {
    const echoUs = echoMicros(trueCm, goal.tempC);
    const measuredCm = echoUs / k;
    return { trueCm, echoUs, measuredCm, errorCm: measuredCm - trueCm };
  });
  const relError = idealK(goal.tempC) / k - 1;
  return { rows, relError, ok: Math.abs(relError) <= goal.tolerance };
}

export function ultrasonicSolutions(goal: UltrasonicGoal): number[] {
  const out: number[] = [];
  for (let k = ULTRASONIC_K.min; k <= ULTRASONIC_K.max + 1e-9; k += ULTRASONIC_K.step) {
    const kk = Math.round(k * 100) / 100;
    if (ultrasonicMeasure(goal, kk).ok) out.push(kk);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Engranajes: elegir un tren de 1 o 2 etapas que dé la velocidad y el par pedidos.
// ---------------------------------------------------------------------------

/** Engranes disponibles en el «cajón» del ejercicio (número de dientes). */
export const GEAR_TEETH = [10, 12, 15, 20, 24, 30, 36, 40, 48, 60] as const;

export interface GearGoal {
  motorRpm: number;
  motorTorqueNm: number;
  efficiency: number;
  wheelDiameterMm: number;
  vMin: number;
  vMax: number;
  minTorqueNm: number;
  maxStages: number;
}

export function readGearGoal(config: Record<string, unknown>): GearGoal {
  return {
    motorRpm: num(config, "motorRpm", 3000),
    motorTorqueNm: num(config, "motorTorqueNm", 0.01),
    efficiency: num(config, "efficiency", 0.9),
    wheelDiameterMm: num(config, "wheelDiameterMm", 65),
    vMin: num(config, "vMin", 0.3),
    vMax: num(config, "vMax", 0.5),
    minTorqueNm: num(config, "minTorqueNm", 0.15),
    maxStages: num(config, "maxStages", 2),
  };
}

export function gearMeetsGoal(goal: GearGoal, stages: readonly GearStage[]) {
  const t = transmit(stages, goal.motorRpm, goal.motorTorqueNm, goal.efficiency);
  const speed = wheelSpeed(t.outputRpm, goal.wheelDiameterMm / 1000);
  const speedOk = speed >= goal.vMin && speed <= goal.vMax;
  const torqueOk = t.outputTorqueNm >= goal.minTorqueNm;
  return { ok: speedOk && torqueOk && stages.length <= goal.maxStages, speed, speedOk, torqueOk, ratio: t.ratio, torque: t.outputTorqueNm, outputRpm: t.outputRpm };
}

export function gearSolutions(goal: GearGoal): GearStage[][] {
  const out: GearStage[][] = [];
  const pairs = GEAR_TEETH.flatMap((driver) => GEAR_TEETH.map((driven) => ({ driver, driven })));
  for (const a of pairs) {
    if (gearMeetsGoal(goal, [a]).ok) out.push([a]);
    if (goal.maxStages >= 2) for (const b of pairs) if (gearMeetsGoal(goal, [a, b]).ok) out.push([a, b]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Robot diferencial: elegir vL y vR para llegar a una pose en un tiempo dado.
// ---------------------------------------------------------------------------

export interface DiffGoal {
  wheelBase: number;
  seconds: number;
  /** Posición final (m) y giro neto con signo (°; + antihorario). El giro neto distingue 90° de 450°. */
  target: { x: number; y: number; turnDeg: number };
  posTol: number;
  angTolDeg: number;
}

/** Pose inicial: en el origen, mirando hacia +y (90°). */
export const DIFF_START: Pose = { x: 0, y: 0, theta: Math.PI / 2 };
export const DIFF_SPEED = { min: -0.5, max: 0.5, step: 0.01 } as const;

export function readDiffGoal(config: Record<string, unknown>): DiffGoal {
  const t = (config.target ?? {}) as Record<string, unknown>;
  return {
    wheelBase: num(config, "wheelBase", 0.12),
    seconds: num(config, "seconds", 2),
    target: { x: num(t, "x", 0), y: num(t, "y", 0), turnDeg: num(t, "turnDeg", 90) },
    posTol: num(config, "posTol", 0.03),
    angTolDeg: num(config, "angTolDeg", 5),
  };
}

/** El modelo integra arcos exactos: con vL, vR constantes basta un paso del tiempo total. */
export function diffMeetsGoal(goal: DiffGoal, vL: number, vR: number) {
  const end = integrate(DIFF_START, vL, vR, goal.wheelBase, goal.seconds);
  const dPos = Math.hypot(end.x - goal.target.x, end.y - goal.target.y);
  const turnDeg = (bodyVelocity(vL, vR, goal.wheelBase).omega * goal.seconds * 180) / Math.PI;
  const dAngDeg = Math.abs(turnDeg - goal.target.turnDeg);
  return { ok: dPos <= goal.posTol && dAngDeg <= goal.angTolDeg, end, dPos, dAngDeg, turnDeg };
}

export function diffPath(goal: DiffGoal, vL: number, vR: number, samples = 60): Pose[] {
  const dt = goal.seconds / samples;
  const out: Pose[] = [DIFF_START];
  for (let i = 0; i < samples; i++) out.push(integrate(out[i]!, vL, vR, goal.wheelBase, dt));
  return out;
}

export function diffSolutions(goal: DiffGoal): { vL: number; vR: number }[] {
  const out: { vL: number; vR: number }[] = [];
  const n = Math.round((DIFF_SPEED.max - DIFF_SPEED.min) / DIFF_SPEED.step);
  const at = (i: number) => Math.round((DIFF_SPEED.min + i * DIFF_SPEED.step) * 100) / 100;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (diffMeetsGoal(goal, at(i), at(j)).ok) out.push({ vL: at(i), vR: at(j) });
  return out;
}

// ---------------------------------------------------------------------------
// Kids · ruedas: elegir la velocidad de cada rueda y nombrar el movimiento que resulta.
// ---------------------------------------------------------------------------

/** Niveles de cada rueda: −2 atrás rápido … 0 quieta … 2 adelante rápido. */
export const KIDS_WHEEL_LEVELS = [-2, -1, 0, 1, 2] as const;
export const KIDS_WHEEL_STEP = 0.1; // m/s por nivel
export const KIDS_WHEEL_BASE = 0.12; // m
export const KIDS_MOTIONS = ["quieto", "recto", "atras", "gira-izquierda", "gira-derecha", "curva-izquierda", "curva-derecha", "curva-atras"] as const;
export type KidsMotion = (typeof KIDS_MOTIONS)[number];
/** Movimientos que una lección puede pedir. */
export const KIDS_MOTION_GOALS: readonly KidsMotion[] = ["recto", "gira-izquierda", "gira-derecha", "curva-izquierda", "curva-derecha"];

/** Clasificación hecha con la cinemática del modelo (v y ω), no con reglas de la interfaz. */
export function classifyMotion(levelL: number, levelR: number): KidsMotion {
  const { v, omega } = bodyVelocity(levelL * KIDS_WHEEL_STEP, levelR * KIDS_WHEEL_STEP, KIDS_WHEEL_BASE);
  const eps = 1e-9;
  if (Math.abs(v) < eps && Math.abs(omega) < eps) return "quieto";
  if (Math.abs(v) < eps) return omega > 0 ? "gira-izquierda" : "gira-derecha";
  if (Math.abs(omega) < eps) return v > 0 ? "recto" : "atras";
  if (v < 0) return "curva-atras";
  return omega > 0 ? "curva-izquierda" : "curva-derecha";
}

export function readKidsWheelsGoal(config: Record<string, unknown>): KidsMotion | null {
  const g = config.goal;
  return typeof g === "string" && (KIDS_MOTION_GOALS as readonly string[]).includes(g) ? (g as KidsMotion) : null;
}

export function kidsWheelsSolutions(goal: KidsMotion): { left: number; right: number }[] {
  return KIDS_WHEEL_LEVELS.flatMap((left) => KIDS_WHEEL_LEVELS.map((right) => ({ left, right }))).filter((p) => classifyMotion(p.left, p.right) === goal);
}

export function kidsWheelsPath(levelL: number, levelR: number, seconds = 3, samples = 60): Pose[] {
  const out: Pose[] = [DIFF_START];
  const dt = seconds / samples;
  for (let i = 0; i < samples; i++) out.push(integrate(out[i]!, levelL * KIDS_WHEEL_STEP, levelR * KIDS_WHEEL_STEP, KIDS_WHEEL_BASE, dt));
  return out;
}

// ---------------------------------------------------------------------------
// Kids · sensor de línea: medir piso blanco, mancha gris y cinta negra; elegir el umbral.
// ---------------------------------------------------------------------------

export interface KidsSensorGoal {
  /** «Oscuridad» que lee el sensor (0–100) sobre cada superficie: valores de ejemplo, no medidos. */
  white: number;
  gray: number;
  black: number;
}

/** Tapete del ejercicio (cm): blanco, mancha gris, blanco, cinta negra de 2 cm, blanco. */
export const KIDS_MAT = { length: 24, gray: [5, 10] as const, tapeCenter: 16, tapeWidth: 2, spot: 0.5 } as const;
export const KIDS_THRESHOLD = { min: 0, max: 100, step: 5 } as const;

export function readKidsSensorGoal(config: Record<string, unknown>): KidsSensorGoal {
  return { white: num(config, "white", 15), gray: num(config, "gray", 45), black: num(config, "black", 85) };
}

/** Lectura en una posición: la cinta se mezcla con el fondo según la fracción de la mancha que cubre (modelo del seguidor). */
export function kidsSensorReading(goal: KidsSensorGoal, xCm: number): number {
  const base = xCm >= KIDS_MAT.gray[0] && xCm <= KIDS_MAT.gray[1] ? goal.gray : goal.white;
  const c = coverage(Math.abs(xCm - KIDS_MAT.tapeCenter), KIDS_MAT.tapeWidth, KIDS_MAT.spot);
  return base + (goal.black - base) * c;
}

/** Con el umbral T el robot dice «línea» si la lectura es mayor que T. */
export function kidsThresholdCheck(goal: KidsSensorGoal, threshold: number) {
  const cases = [
    { surface: "blanco", reading: goal.white, expected: false },
    { surface: "gris", reading: goal.gray, expected: false },
    { surface: "negro", reading: goal.black, expected: true },
  ].map((c) => ({ ...c, saysLine: c.reading > threshold, right: c.reading > threshold === c.expected }));
  return { ok: cases.every((c) => c.right), cases };
}

export function kidsThresholdSolutions(goal: KidsSensorGoal): number[] {
  const out: number[] = [];
  for (let t = KIDS_THRESHOLD.min; t <= KIDS_THRESHOLD.max; t += KIDS_THRESHOLD.step) if (kidsThresholdCheck(goal, t).ok) out.push(t);
  return out;
}

export function isKidsLevel(id: unknown): boolean {
  return typeof id === "string" && KIDS_LEVELS.some((l) => l.id === id);
}
