/**
 * Modelos del robot Kids (SCA-33): ruedas diferenciales y sensor de línea de reflectancia.
 * Antes vivían junto a la interfaz; ahora son módulos puros con pruebas propias
 * (tests/unit/kids-robot.test.ts) y el componente solo dibuja lo que calculan.
 *
 * Ruedas: robot diferencial ideal, sin patinaje (cinemática de simulators/diff-drive.ts).
 *   v = (vR + vL)/2, ω = (vR − vL)/b. El movimiento se nombra con v y ω, no con reglas de la
 *   interfaz. Supuestos: ruedas rígidas, velocidad constante desde t = 0 (sin aceleración),
 *   la rueda loca no aporta fuerza.
 *
 * Sensor: un punto de luz de radio `spot` sobre un tapete de franjas. La lectura es la mezcla
 * lineal de la «oscuridad» del fondo y la de la cinta según la fracción del punto que cubre la
 * cinta (simulators/line-follower.ts, `coverage`). Los valores 0–100 son de ejemplo para primaria;
 * no son mediciones de un TCRT5000 real (esas están en el laboratorio de reflectancia).
 */
import { bodyVelocity, integrate, turningRadius, type Pose } from "@/simulators/diff-drive";
import { coverage } from "@/simulators/line-follower";

const num = (config: Record<string, unknown>, k: string, d: number) =>
  typeof config[k] === "number" && Number.isFinite(config[k]) ? (config[k] as number) : d;

// ---------------------------------------------------------------------------
// Ruedas
// ---------------------------------------------------------------------------

/** Niveles de cada rueda: −2 atrás rápido … 0 quieta … 2 adelante rápido. */
export const KIDS_WHEEL_LEVELS = [-2, -1, 0, 1, 2] as const;
/** Velocidad lineal de la rueda por nivel (m/s). */
export const KIDS_WHEEL_STEP = 0.1;
/** Separación entre ruedas (m): la del chasis del taller «Mi robot». */
export const KIDS_WHEEL_BASE = 0.12;
/** Pose inicial: centro del tapete, mirando hacia +y. */
export const KIDS_START: Pose = { x: 0, y: 0, theta: Math.PI / 2 };

export const KIDS_MOTIONS = ["quieto", "recto", "atras", "gira-izquierda", "gira-derecha", "curva-izquierda", "curva-derecha", "curva-atras"] as const;
export type KidsMotion = (typeof KIDS_MOTIONS)[number];
/** Movimientos que una lección puede pedir. */
export const KIDS_MOTION_GOALS: readonly KidsMotion[] = ["recto", "gira-izquierda", "gira-derecha", "curva-izquierda", "curva-derecha"];

/** Velocidades del cuerpo para dos niveles de rueda. */
export function kidsBodyVelocity(levelL: number, levelR: number): { v: number; omega: number } {
  return bodyVelocity(levelL * KIDS_WHEEL_STEP, levelR * KIDS_WHEEL_STEP, KIDS_WHEEL_BASE);
}

/** Radio de giro (m) medido desde el centro del eje; Infinity si va recto, 0 si gira en su lugar. */
export function kidsTurningRadius(levelL: number, levelR: number): number {
  return turningRadius(levelL * KIDS_WHEEL_STEP, levelR * KIDS_WHEEL_STEP, KIDS_WHEEL_BASE);
}

/** Clasificación hecha con la cinemática del modelo (v y ω), no con reglas de la interfaz. */
export function classifyMotion(levelL: number, levelR: number): KidsMotion {
  const { v, omega } = kidsBodyVelocity(levelL, levelR);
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

/** Trayectoria durante `seconds` (pose inicial incluida): `samples + 1` poses. */
export function kidsWheelsPath(levelL: number, levelR: number, seconds = 3, samples = 60): Pose[] {
  const out: Pose[] = [KIDS_START];
  const dt = seconds / samples;
  for (let i = 0; i < samples; i++) out.push(integrate(out[i]!, levelL * KIDS_WHEEL_STEP, levelR * KIDS_WHEEL_STEP, KIDS_WHEEL_BASE, dt));
  return out;
}

// ---------------------------------------------------------------------------
// Sensor de línea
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

/** Superficie bajo el centro del punto de luz. */
export function kidsSurfaceAt(xCm: number): "blanco" | "gris" | "negro" {
  if (Math.abs(xCm - KIDS_MAT.tapeCenter) <= KIDS_MAT.tapeWidth / 2) return "negro";
  if (xCm >= KIDS_MAT.gray[0] && xCm <= KIDS_MAT.gray[1]) return "gris";
  return "blanco";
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
