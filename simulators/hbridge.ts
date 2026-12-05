/**
 * Puente H (simulador `hbridge`, v1): cuatro interruptores ideales y el driver TB6612FNG.
 *
 * Un puente H son dos medios puentes. Cada medio puente une su salida (OUT1 u OUT2) a VM con
 * su interruptor alto, a GND con el bajo, o la deja libre si ambos están abiertos. El motor
 * va entre OUT1 y OUT2, así que ve V(OUT1) − V(OUT2):
 *   OUT1 = H, OUT2 = L → +VM (giro en un sentido)      OUT1 = L, OUT2 = H → −VM (el otro)
 *   OUT1 = OUT2 (los dos L o los dos H) → 0 V con las terminales unidas: freno
 *   alguna salida libre → sin camino para la corriente de la fuente: el motor gira libre
 *   alto y bajo del mismo lado cerrados → VM unido a GND: corto (shoot-through)
 *
 * TB6612FNG (Toshiba, 2007-06-30, «H-SW control function»): la lógica por canal se escribe aquí
 * a partir de la hoja y las pruebas la contrastan fila por fila con la tabla publicada en la
 * biblioteca (content/components.ts). La hoja no lista IN1 = IN2 = L con PWM = L: el
 * simulador devuelve `null` y no inventa una salida.
 *
 * PWM: con IN1 ≠ IN2, PWM alterna marcha (PWM = H) y freno corto (PWM = L). Con interruptores
 * ideales y corriente continua en el motor, el voltaje promedio en el motor es ±D·VM.
 *
 * Hipótesis/limitaciones: interruptores ideales (la resistencia de encendido de 0,5 Ω típica
 * del TB6612FNG no se resta); sin inductancia ni fuerza contraelectromotriz; los diodos que
 * conducen al girar libre no se modelan; el tiempo muerto interno del TB6612FNG no se dibuja.
 */

export type Level = "H" | "L";
export type LegOutput = "H" | "L" | "OFF" | "CORTO";

export interface Switches {
  /** Interruptor alto del lado de OUT1 (a VM). */
  highA: boolean;
  /** Interruptor bajo del lado de OUT1 (a GND). */
  lowA: boolean;
  highB: boolean;
  lowB: boolean;
}

export type BridgeMode = "giro-horario" | "giro-antihorario" | "freno-bajo" | "freno-alto" | "libre" | "corto";

export const OPEN: Switches = { highA: false, lowA: false, highB: false, lowB: false };

/** Estado de una salida según sus dos interruptores. */
export function legOutput(high: boolean, low: boolean): LegOutput {
  if (high && low) return "CORTO";
  if (high) return "H";
  if (low) return "L";
  return "OFF";
}

export interface BridgeState {
  out1: LegOutput;
  out2: LegOutput;
  mode: BridgeMode;
  /** V(OUT1) − V(OUT2) en V; null si una salida está libre o en corto. */
  motorVolts: number | null;
  /** Lados en corto entre VM y GND. */
  shorted: ("A" | "B")[];
}

export function analyzeBridge(sw: Switches, vm: number): BridgeState {
  const out1 = legOutput(sw.highA, sw.lowA);
  const out2 = legOutput(sw.highB, sw.lowB);
  const shorted: ("A" | "B")[] = [];
  if (out1 === "CORTO") shorted.push("A");
  if (out2 === "CORTO") shorted.push("B");
  if (shorted.length) return { out1, out2, mode: "corto", motorVolts: null, shorted };
  if (out1 === "OFF" || out2 === "OFF") return { out1, out2, mode: "libre", motorVolts: null, shorted };
  const v = (o: LegOutput) => (o === "H" ? vm : 0);
  const motorVolts = v(out1) - v(out2);
  const mode: BridgeMode =
    out1 === "H" && out2 === "L" ? "giro-horario" : out1 === "L" && out2 === "H" ? "giro-antihorario" : out1 === "L" ? "freno-bajo" : "freno-alto";
  return { out1, out2, mode, motorVolts, shorted };
}

/** Interruptores que cierra el driver para cada salida (OFF = ambos abiertos). */
export function switchesFor(out1: "H" | "L" | "OFF", out2: "H" | "L" | "OFF"): Switches {
  return { highA: out1 === "H", lowA: out1 === "L", highB: out2 === "H", lowB: out2 === "L" };
}

export type Tb6612Mode = "cw" | "ccw" | "freno" | "paro" | "standby";

export interface Tb6612Output {
  out1: "H" | "L" | "OFF";
  out2: "H" | "L" | "OFF";
  mode: Tb6612Mode;
}

/** Salidas de un canal del TB6612FNG según su hoja; null si la hoja no lista la combinación. */
export function tb6612(in1: Level, in2: Level, pwm: Level, stby: Level): Tb6612Output | null {
  if (stby === "L") return { out1: "OFF", out2: "OFF", mode: "standby" };
  if (in1 === "H" && in2 === "H") return { out1: "L", out2: "L", mode: "freno" };
  if (in1 === "L" && in2 === "L") return pwm === "H" ? { out1: "OFF", out2: "OFF", mode: "paro" } : null;
  if (pwm === "L") return { out1: "L", out2: "L", mode: "freno" };
  return in1 === "H" ? { out1: "H", out2: "L", mode: "cw" } : { out1: "L", out2: "H", mode: "ccw" };
}

/**
 * Voltaje promedio en el motor con PWM de ciclo de trabajo D (0–1) en la entrada PWM.
 * Si PWM no cambia nada (freno, paro, standby), el promedio es el del estado fijo.
 */
export function averageMotorVolts(in1: Level, in2: Level, stby: Level, duty: number, vm: number): number | null {
  const d = Math.min(1, Math.max(0, duty));
  const volts = (pwm: Level) => {
    const o = tb6612(in1, in2, pwm, stby);
    if (!o) return null;
    return analyzeBridge(switchesFor(o.out1, o.out2), vm).motorVolts;
  };
  const on = d > 0 ? volts("H") : 0;
  const off = d < 1 ? volts("L") : 0;
  if (on === null || off === null) return null;
  return d * on + (1 - d) * off;
}

/** Forma de onda de V(OUT1) − V(OUT2) en `periods` periodos (para dibujar). null = salida libre. */
export function motorWaveform(in1: Level, in2: Level, stby: Level, duty: number, vm: number, periods = 2): { t: number; v: number | null }[] {
  const d = Math.min(1, Math.max(0, duty));
  const at = (pwm: Level) => {
    const o = tb6612(in1, in2, pwm, stby);
    return o ? analyzeBridge(switchesFor(o.out1, o.out2), vm).motorVolts : null;
  };
  const pts: { t: number; v: number | null }[] = [];
  for (let k = 0; k < periods; k++) {
    if (d > 0) pts.push({ t: k, v: at("H") }, { t: k + d, v: at("H") });
    if (d < 1) pts.push({ t: k + d, v: at("L") }, { t: k + 1, v: at("L") });
  }
  return pts;
}
