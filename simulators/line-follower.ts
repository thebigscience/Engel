/**
 * Seguidor de línea en 2D (simulador `line-follower`, v1) — núcleo de la Arena Line.
 *
 * Bucle de control discreto con periodo dt (por defecto 10 ms = 100 Hz):
 *   1. Sensores: n sensores de reflectancia en una barra perpendicular al robot, a `ahead`
 *      metros delante del eje. Cada uno mide "oscuridad" 0–1 según qué fracción de su
 *      mancha de lectura (radio `spot`) cae sobre la cinta, más ruido gaussiano con semilla.
 *   2. Error: posición de la línea = promedio ponderado de las posiciones laterales de los
 *      sensores, e = Σ dᵢ·yᵢ / Σ dᵢ  [cm, + = línea a la izquierda]. Si Σd es casi 0 la
 *      línea se perdió: se usa el último error con su signo, saturado (memoria de lado).
 *   3. Controlador: binario, P, PD o PID con saturación y anti-windup:
 *        u = Kp·e + Ki·∫e dt + Kd·de/dt          [m/s]
 *      vL = base − u,  vR = base + u, saturadas a ±vmax.
 *   4. Motores: respuesta de primer orden (constante de tiempo τ): la rueda no alcanza la
 *      velocidad ordenada instantáneamente.
 *   5. Cinemática diferencial exacta (diff-drive.ts), con límite de adherencia: la
 *      aceleración lateral v·ω no puede superar μ·g; si la orden la supera, el robot derrapa
 *      y gira menos de lo ordenado (subviraje simplificado, sin modelo de neumático).
 * Hipótesis/limitaciones: suelo plano, sin deslizamiento, sin latencia de comunicación,
 * sensores sin saturación por luz ambiental. Es un escenario de aprendizaje, no una
 * réplica de una pista oficial.
 */
import { integrate, type Pose } from "./diff-drive";
import { gaussian, mulberry32 } from "./random";
import { nearestOnTrack, type Track } from "./track";

export type ControllerKind = "binario" | "P" | "PD" | "PID";

export interface ControllerParams {
  kind: ControllerKind;
  /** (m/s)/cm */
  kp: number;
  /** (m/s)/(cm·s) */
  ki: number;
  /** (m/s)/(cm/s) */
  kd: number;
  /** Corrección fija del controlador binario (m/s). */
  bangSpeed: number;
}

export interface RobotParams {
  wheelBase: number;
  baseSpeed: number;
  maxSpeed: number;
  motorTau: number;
  sensorCount: number;
  sensorSpacing: number;
  ahead: number;
  spot: number;
  noise: number;
  /** Coeficiente de fricción lateral rueda-pista (adimensional). */
  grip: number;
}

export interface SimParams {
  dt: number;
  maxTime: number;
  seed: number;
  /** Distancia al centro de la pista a partir de la cual el robot "se sale" (m). */
  offTrack: number;
  /** Tiempo continuo sin ver la línea que se considera perdida (s). */
  lostLimit: number;
}

export const DEFAULT_ROBOT: RobotParams = {
  wheelBase: 0.12,
  baseSpeed: 0.4,
  maxSpeed: 1.0,
  motorTau: 0.12,
  sensorCount: 5,
  sensorSpacing: 0.012,
  ahead: 0.07,
  spot: 0.004,
  noise: 0.03,
  grip: 0.7,
};

export const DEFAULT_SIM: SimParams = { dt: 0.01, maxTime: 60, seed: 7, offTrack: 0.2, lostLimit: 1.5 };

export const DEFAULT_CONTROLLER: ControllerParams = { kind: "PD", kp: 0.1, ki: 0, kd: 0.005, bangSpeed: 0.3 };

export interface Frame {
  t: number;
  pose: Pose;
  sensors: number[];
  /** Error de posición de la línea respecto al centro de la barra (cm). */
  error: number;
  correction: number;
  vL: number;
  vR: number;
  lost: boolean;
  /** Desviación del eje respecto al centro de la cinta (cm). */
  deviation: number;
  progress: number;
}

export type Outcome = "en-curso" | "completado" | "fuera-de-pista" | "linea-perdida" | "tiempo-agotado";

export interface Metrics {
  time: number;
  meanAbsDeviationCm: number;
  maxAbsDeviationCm: number;
  lostTime: number;
  /** Tiempo con derrape por exceso de aceleración lateral (s). */
  slipTime: number;
  progress: number;
}

/** Posiciones laterales (m) de los sensores, centradas; + = izquierda. */
export function sensorOffsets(count: number, spacing: number): number[] {
  return Array.from({ length: count }, (_, i) => ((count - 1) / 2 - i) * spacing);
}

/** Fracción de una mancha de radio `spot` que cae sobre una cinta de ancho w, a distancia d del centro. */
export function coverage(distance: number, tapeWidth: number, spot: number): number {
  const half = tapeWidth / 2;
  if (spot <= 0) return distance <= half ? 1 : 0;
  return Math.min(1, Math.max(0, (half + spot - distance) / (2 * spot)));
}

/** Posición ponderada de la línea (cm) o null si no hay suficiente señal. */
export function lineError(readings: readonly number[], offsets: readonly number[], minSignal = 0.25): number | null {
  let sum = 0;
  let weighted = 0;
  readings.forEach((d, i) => {
    sum += d;
    weighted += d * offsets[i]!;
  });
  if (sum < minSignal) return null;
  return (weighted / sum) * 100;
}

export interface LineSim {
  step(): Frame;
  readonly frame: Frame;
  readonly outcome: Outcome;
  metrics(): Metrics;
}

export function createLineSim(
  track: Track,
  controller: ControllerParams = DEFAULT_CONTROLLER,
  robot: RobotParams = DEFAULT_ROBOT,
  sim: SimParams = DEFAULT_SIM,
): LineSim {
  const rand = mulberry32(sim.seed);
  const offsets = sensorOffsets(robot.sensorCount, robot.sensorSpacing);
  const maxError = (offsets[0] ?? 0) * 100 + 1;
  let pose: Pose = { ...track.start };
  let vL = 0;
  let vR = 0;
  let integral = 0;
  let prevError = 0;
  let lastSeenError = 0;
  let lostFor = 0;
  let totalLost = 0;
  let index = 0;
  let progress = 0;
  let sumAbsDev = 0;
  let maxAbsDev = 0;
  let steps = 0;
  let slipping = 0;
  let outcome: Outcome = "en-curso";
  let frame: Frame = {
    t: 0,
    pose,
    sensors: offsets.map(() => 0),
    error: 0,
    correction: 0,
    vL: 0,
    vR: 0,
    lost: false,
    deviation: 0,
    progress: 0,
  };

  function readSensors(p: Pose): number[] {
    const cx = p.x + robot.ahead * Math.cos(p.theta);
    const cy = p.y + robot.ahead * Math.sin(p.theta);
    return offsets.map((o) => {
      const sx = cx - o * Math.sin(p.theta);
      const sy = cy + o * Math.cos(p.theta);
      const near = nearestOnTrack(track, { x: sx, y: sy }, index, 40);
      const d = coverage(near.distance, track.tapeWidth, robot.spot) + gaussian(rand, robot.noise);
      return Math.min(1, Math.max(0, d));
    });
  }

  function control(error: number, dt: number): number {
    const sat = robot.maxSpeed;
    switch (controller.kind) {
      case "binario":
        return Math.abs(error) < 0.2 ? 0 : Math.sign(error) * controller.bangSpeed;
      case "P":
        return clamp(controller.kp * error, -sat, sat);
      case "PD": {
        const d = (error - prevError) / dt;
        return clamp(controller.kp * error + controller.kd * d, -sat, sat);
      }
      case "PID": {
        const d = (error - prevError) / dt;
        const candidate = integral + error * dt;
        const u = controller.kp * error + controller.ki * candidate + controller.kd * d;
        // Anti-windup: solo se integra si la salida no está saturada.
        if (Math.abs(u) < sat) integral = candidate;
        return clamp(controller.kp * error + controller.ki * integral + controller.kd * d, -sat, sat);
      }
    }
  }

  function step(): Frame {
    if (outcome !== "en-curso") return frame;
    const dt = sim.dt;
    const readings = readSensors(pose);
    const measured = lineError(readings, offsets);
    const lost = measured === null;
    const error = lost ? Math.sign(lastSeenError || 1) * maxError : measured;
    if (!lost) lastSeenError = measured;
    const u = control(error, dt);
    prevError = error;
    const cmdL = clamp(robot.baseSpeed - u, -robot.maxSpeed, robot.maxSpeed);
    const cmdR = clamp(robot.baseSpeed + u, -robot.maxSpeed, robot.maxSpeed);
    const alpha = robot.motorTau > 0 ? Math.min(1, dt / robot.motorTau) : 1;
    vL += (cmdL - vL) * alpha;
    vR += (cmdR - vR) * alpha;
    // Adherencia: si v·ω > μ·g, se reduce el giro efectivo (derrape).
    const v = (vL + vR) / 2;
    const omega = (vR - vL) / robot.wheelBase;
    const maxOmega = Math.abs(v) > 1e-6 ? (robot.grip * G) / Math.abs(v) : Infinity;
    const effOmega = clamp(omega, -maxOmega, maxOmega);
    if (effOmega !== omega) slipping += dt;
    const half = (effOmega * robot.wheelBase) / 2;
    pose = integrate(pose, v - half, v + half, robot.wheelBase, dt);

    const near = nearestOnTrack(track, pose, index, 60);
    let delta = track.cumulative[near.index]! - track.cumulative[index]!;
    if (track.closed && delta < -track.length / 2) delta += track.length;
    if (track.closed && delta > track.length / 2) delta -= track.length;
    progress += delta;
    index = near.index;

    steps += 1;
    const t = steps * dt;
    const devCm = near.signed * 100;
    sumAbsDev += Math.abs(devCm);
    maxAbsDev = Math.max(maxAbsDev, Math.abs(devCm));
    lostFor = lost ? lostFor + dt : 0;
    if (lost) totalLost += dt;

    const goal = track.closed ? track.length : track.cumulative.at(-1)! - 0.02;
    if (progress >= goal) outcome = "completado";
    else if (near.distance > sim.offTrack) outcome = "fuera-de-pista";
    else if (lostFor >= sim.lostLimit) outcome = "linea-perdida";
    else if (t >= sim.maxTime) outcome = "tiempo-agotado";

    frame = { t, pose, sensors: readings, error, correction: u, vL, vR, lost, deviation: devCm, progress: Math.max(0, progress) / goal };
    return frame;
  }

  return {
    step,
    get frame() {
      return frame;
    },
    get outcome() {
      return outcome;
    },
    metrics() {
      return {
        time: steps * sim.dt,
        meanAbsDeviationCm: steps ? sumAbsDev / steps : 0,
        maxAbsDeviationCm: maxAbsDev,
        lostTime: totalLost,
        slipTime: slipping,
        progress: frame.progress,
      };
    },
  };
}

/** Ejecuta hasta terminar; devuelve resultado y telemetría submuestreada. */
export function runLineSim(
  track: Track,
  controller?: ControllerParams,
  robot?: RobotParams,
  sim?: SimParams,
  sampleEvery = 5,
): { outcome: Outcome; metrics: Metrics; telemetry: Frame[] } {
  const s = createLineSim(track, controller, robot, sim);
  const telemetry: Frame[] = [];
  let i = 0;
  while (s.outcome === "en-curso") {
    const f = s.step();
    if (i++ % sampleEvery === 0) telemetry.push(f);
  }
  return { outcome: s.outcome, metrics: s.metrics(), telemetry };
}

const G = 9.81;

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}
