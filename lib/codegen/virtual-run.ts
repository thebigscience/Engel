/**
 * Robot virtual para el monitor serie (F4-SERIAL). Interpreta los BLOQUES del editor con la misma
 * semántica que el C++ que genera lib/codegen/arduino.ts: setup() una vez, loop() sin fin, «si»
 * compara la lectura analógica (0–1023) con el umbral, «repetir» es un for.
 *
 * Qué no es: no ejecuta el C++ ni emula el ATmega328P. Modelo declarado:
 * - Las lecturas de los sensores de línea son fijas durante la corrida; las elige el alumno.
 * - El tiempo solo avanza con «Esperar». En la placa cada instrucción tarda microsegundos y cada
 *   carácter enviado a 9600 baudios tarda unos 1.04 ms (10 bits por carácter); eso no se modela.
 * - Un loop() sin esperas se repetiría miles de veces por segundo en la placa; aquí se detiene
 *   tras MAX_ZERO_TIME_LOOPS vueltas y se avisa.
 */
import { LINE_SENSORS, MAX_TEXT, type ArduinoBlock, type ArduinoProgram } from "./arduino";

export const MAX_SERIAL_LINES = 300;
export const MAX_ZERO_TIME_LOOPS = 50;
/** Tope de bloques ejecutados por corrida, para que un programa válido nunca congele la página. */
export const MAX_STEPS = 200_000;
export const BAUD = 9600;

export interface SerialLine {
  /** Milisegundos desde el arranque. */
  t: number;
  text: string;
}

export interface MotorChange {
  t: number;
  izquierdo: number;
  derecho: number;
  /** «marcha» con velocidad, «libre» con IN1/IN2 = L/L, «freno» con IN1/IN2 = H/H. */
  modo: "marcha" | "libre" | "freno";
}

export interface LedChange {
  t: number;
  on: boolean;
}

export type StopReason = "tiempo" | "sin-espera" | "lineas" | "pasos";

export interface VirtualRun {
  serial: SerialLine[];
  motors: MotorChange[];
  led: LedChange[];
  /** Vueltas de loop() completadas. */
  loops: number;
  endedAt: number;
  stop: StopReason;
}

/** Lo que Serial.println imprime para el texto del bloque: los mismos caracteres que deja cppString. */
export function serialText(texto: string): string {
  return [...texto.slice(0, MAX_TEXT)].filter((ch) => ch >= " " && ch !== "\u007f").join("");
}

const clamp = (n: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0)));

class Stop extends Error {
  constructor(readonly reason: StopReason) {
    super(reason);
  }
}

export function runVirtual(program: ArduinoProgram, readings: readonly number[], durationMs: number): VirtualRun {
  const sensors = LINE_SENSORS.map((_, i) => clamp(readings[i] ?? 0, 0, 1023));
  const duration = clamp(durationMs, 0, 600_000);
  const out: VirtualRun = { serial: [], motors: [], led: [], loops: 0, endedAt: 0, stop: "tiempo" };
  let t = 0;
  let steps = 0;
  let motor: MotorChange = { t: 0, izquierdo: 0, derecho: 0, modo: "libre" };
  let led = false;

  const print = (text: string) => {
    if (out.serial.length >= MAX_SERIAL_LINES) throw new Stop("lineas");
    out.serial.push({ t, text });
  };
  const setMotors = (izquierdo: number, derecho: number, modo: MotorChange["modo"]) => {
    if (motor.izquierdo === izquierdo && motor.derecho === derecho && motor.modo === modo) return;
    motor = { t, izquierdo, derecho, modo };
    out.motors.push(motor);
  };

  const exec = (blocks: readonly ArduinoBlock[]) => {
    for (const b of blocks) {
      if (++steps > MAX_STEPS) throw new Stop("pasos");
      switch (b.op) {
        case "motores": {
          const l = clamp(b.izquierdo, -255, 255);
          const r = clamp(b.derecho, -255, 255);
          setMotors(l, r, l === 0 && r === 0 ? "libre" : "marcha");
          break;
        }
        case "detener":
          setMotors(0, 0, "libre");
          break;
        case "frenar":
          setMotors(0, 0, "freno");
          break;
        case "esperar": {
          const ms = clamp(b.ms, 0, 60_000);
          if (t + ms >= duration) {
            t = duration;
            throw new Stop("tiempo");
          }
          t += ms;
          break;
        }
        case "led": {
          if (led !== b.encendido) out.led.push({ t, on: b.encendido });
          led = b.encendido;
          break;
        }
        case "imprimir":
          print(serialText(b.texto));
          break;
        case "imprimir-sensor":
          print(String(sensors[clamp(b.sensor, 1, sensors.length) - 1]));
          break;
        case "si-sensor": {
          const v = sensors[clamp(b.sensor, 1, sensors.length) - 1]!;
          const u = clamp(b.umbral, 0, 1023);
          exec(b.comparador === "<" ? (v < u ? b.entonces : b.sino) : v > u ? b.entonces : b.sino);
          break;
        }
        case "repetir":
          for (let i = 0; i < clamp(b.veces, 1, 1000); i++) exec(b.cuerpo);
          break;
      }
    }
  };

  try {
    exec(program.setup);
    let zeroTime = 0;
    for (;;) {
      const before = t;
      exec(program.loop);
      out.loops++;
      zeroTime = t === before ? zeroTime + 1 : 0;
      if (zeroTime >= MAX_ZERO_TIME_LOOPS) throw new Stop("sin-espera");
    }
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    out.stop = e.reason;
  }
  out.endedAt = t;
  return out;
}

/** Marca de tiempo como la del monitor serie del Arduino IDE: hh:mm:ss.mmm desde el arranque. */
export function stamp(ms: number): string {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)}.${p(r, 3)}`;
}

/** Tiempo que tarda en salir una línea por el puerto serie: (caracteres + \r\n) × 10 bits / baudios. */
export function lineTransmitMs(text: string, baud = BAUD): number {
  return ((text.length + 2) * 10 * 1000) / baud;
}
