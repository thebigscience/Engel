/**
 * Metas del interactivo `hbridge-designer` (Line 4 · Motores). Lo evalúa
 * simulators/hbridge.ts, no la interfaz.
 *
 * Dos fuentes:
 * - «interruptores»: el alumno cierra los cuatro interruptores de un puente armado a mano.
 * - «tb6612»: el alumno fija AIN1, AIN2, STBY y el ciclo de trabajo de PWMA.
 *
 * Objetivos: girar en un sentido, frenar o dejar libre. En el TB6612FNG se puede pedir además
 * un voltaje promedio en el motor (±D·VM) con una tolerancia.
 */
import { analyzeBridge, averageMotorVolts, switchesFor, tb6612, type BridgeMode, type Level, type Switches } from "@/simulators/hbridge";

export type HBridgeSource = "interruptores" | "tb6612";
export type HBridgeTarget = "giro-horario" | "giro-antihorario" | "freno" | "libre";

export interface HBridgeGoal {
  source: HBridgeSource;
  target: HBridgeTarget;
  vm: number;
  /** Solo TB6612FNG: voltaje promedio pedido en el motor (V, con signo). */
  averageVolts: number | null;
  /** Tolerancia relativa del promedio. */
  tolerance: number;
}

/** Paso del ciclo de trabajo en el deslizador (%). */
export const HBRIDGE_DUTY_STEP = 5;

const TARGETS: readonly HBridgeTarget[] = ["giro-horario", "giro-antihorario", "freno", "libre"];

export function readHBridgeGoal(config: Record<string, unknown>): HBridgeGoal | null {
  const source = config.source === "tb6612" ? "tb6612" : config.source === "interruptores" ? "interruptores" : null;
  const target = TARGETS.find((t) => t === config.target) ?? null;
  if (!source || !target) return null;
  const vm = typeof config.vm === "number" && config.vm > 0 ? config.vm : 6;
  const averageVolts = source === "tb6612" && typeof config.averageVolts === "number" ? config.averageVolts : null;
  const tolerance = typeof config.tolerance === "number" && config.tolerance > 0 ? config.tolerance : 0.05;
  return { source, target, vm, averageVolts, tolerance };
}

export type HBridgeAttempt =
  | { source: "interruptores"; switches: Switches }
  | { source: "tb6612"; in1: Level; in2: Level; stby: Level; dutyPct: number };

export type HBridgeReason =
  | "corto"
  | "no-listada"
  | "standby"
  | "sin-energia"
  | "sentido-contrario"
  | "no-frena"
  | "no-libre"
  | "promedio";

export interface HBridgeResult {
  ok: boolean;
  reason: HBridgeReason | null;
  /** Modo del puente en el instante con PWMA en alto (o el único, con interruptores). */
  mode: BridgeMode | null;
  /** Voltaje promedio en el motor; null si no está definido. */
  average: number | null;
}

const isTurn = (m: BridgeMode | null) => m === "giro-horario" || m === "giro-antihorario";
const isBrake = (m: BridgeMode | null) => m === "freno-bajo" || m === "freno-alto";

export function hbridgeCheck(goal: HBridgeGoal, attempt: HBridgeAttempt): HBridgeResult {
  if (attempt.source === "interruptores") {
    const st = analyzeBridge(attempt.switches, goal.vm);
    const base = { mode: st.mode, average: st.motorVolts };
    if (st.mode === "corto") return { ok: false, reason: "corto", ...base };
    return { ...judge(goal, st.mode), ...base };
  }
  const { in1, in2, stby } = attempt;
  const duty = Math.min(100, Math.max(0, attempt.dutyPct)) / 100;
  // Con 0 % la entrada PWM está siempre en bajo; en otro caso se juzga el instante en alto.
  const chip = tb6612(in1, in2, duty > 0 ? "H" : "L", stby);
  const listedLow = duty < 1 ? tb6612(in1, in2, "L", stby) : chip;
  if (!chip || !listedLow) return { ok: false, reason: "no-listada", mode: null, average: null };
  const st = analyzeBridge(switchesFor(chip.out1, chip.out2), goal.vm);
  const average = averageMotorVolts(in1, in2, stby, duty, goal.vm);
  const base = { mode: st.mode, average };
  if (chip.mode === "standby" && goal.target !== "libre") return { ok: false, reason: "standby", ...base };
  const verdict = judge(goal, st.mode);
  if (!verdict.ok) return { ...verdict, ...base };
  if (isTurn(st.mode) && duty === 0) return { ok: false, reason: "sin-energia", ...base };
  if (goal.averageVolts !== null && isTurn(st.mode)) {
    const within = average !== null && Math.abs(average - goal.averageVolts) <= goal.tolerance * Math.abs(goal.averageVolts);
    if (!within) return { ok: false, reason: "promedio", ...base };
  }
  return { ok: true, reason: null, ...base };
}

function judge(goal: HBridgeGoal, mode: BridgeMode | null): { ok: boolean; reason: HBridgeReason | null } {
  switch (goal.target) {
    case "giro-horario":
    case "giro-antihorario":
      if (mode === goal.target) return { ok: true, reason: null };
      return { ok: false, reason: isTurn(mode) ? "sentido-contrario" : "sin-energia" };
    case "freno":
      return isBrake(mode) ? { ok: true, reason: null } : { ok: false, reason: "no-frena" };
    case "libre":
      return mode === "libre" ? { ok: true, reason: null } : { ok: false, reason: "no-libre" };
  }
}

/** Un intento que cumple la meta (para el validador y las pruebas), o null si no existe. */
export function hbridgeReference(goal: HBridgeGoal): HBridgeAttempt | null {
  const candidates: HBridgeAttempt[] = [];
  if (goal.source === "interruptores") {
    for (let i = 0; i < 16; i++) {
      candidates.push({ source: "interruptores", switches: { highA: !!(i & 1), lowA: !!(i & 2), highB: !!(i & 4), lowB: !!(i & 8) } });
    }
  } else {
    const levels: Level[] = ["H", "L"];
    for (const in1 of levels)
      for (const in2 of levels)
        for (const stby of levels)
          for (let d = 0; d <= 100; d += HBRIDGE_DUTY_STEP) candidates.push({ source: "tb6612", in1, in2, stby, dutyPct: d });
  }
  return candidates.find((c) => hbridgeCheck(goal, c).ok) ?? null;
}
