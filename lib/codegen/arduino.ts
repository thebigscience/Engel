/**
 * Bloques → C++ de Arduino para el robot del constructor (Arduino UNO R3 + TB6612FNG).
 *
 * Los pines no se inventan: salen de pinPlan(DEFAULT_DESIGN) (lib/builder/design.ts), la misma
 * asignación que muestra el constructor de robots. Los niveles de IN1/IN2 siguen la tabla de verdad
 * del TB6612FNG publicada en el Atlas (content/components.ts): H/L = horario, L/H = antihorario,
 * L/L = paro en alta impedancia, H/H = freno corto.
 *
 * El generador produce texto. Que ese texto compile solo se afirma si arduino-cli lo compiló
 * (app/api/compilar/route.ts); si no hay compilador disponible, la interfaz lo dice.
 */
import { DEFAULT_DESIGN, pinPlan } from "@/lib/builder/design";

export type Comparator = "<" | ">";

export type ArduinoBlock =
  | { op: "motores"; izquierdo: number; derecho: number }
  | { op: "detener" }
  | { op: "frenar" }
  | { op: "esperar"; ms: number }
  | { op: "led"; encendido: boolean }
  | { op: "imprimir"; texto: string }
  | { op: "imprimir-sensor"; sensor: number }
  | { op: "si-sensor"; sensor: number; comparador: Comparator; umbral: number; entonces: ArduinoBlock[]; sino: ArduinoBlock[] }
  | { op: "repetir"; veces: number; cuerpo: ArduinoBlock[] };

export type ArduinoOp = ArduinoBlock["op"];

export interface ArduinoProgram {
  setup: ArduinoBlock[];
  loop: ArduinoBlock[];
}

export const BLOCK_LABELS: Record<ArduinoOp, string> = {
  motores: "Motores (izquierdo, derecho)",
  detener: "Detener motores (paro libre)",
  frenar: "Frenar (freno corto)",
  esperar: "Esperar",
  led: "LED de la placa",
  imprimir: "Escribir texto en el monitor serie",
  "imprimir-sensor": "Escribir la lectura de un sensor de línea",
  "si-sensor": "Si un sensor de línea…",
  repetir: "Repetir N veces",
};

export const MAX_DEPTH = 4;
export const MAX_BLOCKS = 80;
export const MAX_TEXT = 60;

const plan = pinPlan(DEFAULT_DESIGN)!;
const pin = (signal: string) => {
  const a = plan.assignments.find((x) => x.signal === signal);
  if (!a) throw new Error(`El diseño por defecto no asigna ${signal}`);
  return a.pin;
};
/** «D9» → «9»; «A0» se queda «A0» (constante de Arduino). */
const arduinoPin = (p: string) => (p.startsWith("D") ? p.slice(1) : p);

export const PINS = {
  PWMA: arduinoPin(pin("PWMA")),
  AIN1: arduinoPin(pin("AIN1")),
  AIN2: arduinoPin(pin("AIN2")),
  PWMB: arduinoPin(pin("PWMB")),
  BIN1: arduinoPin(pin("BIN1")),
  BIN2: arduinoPin(pin("BIN2")),
  STBY: arduinoPin(pin("STBY")),
};
export const LINE_SENSORS = plan.assignments.filter((a) => a.module === "linea").map((a) => a.pin);

const clampInt = (n: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0)));

/** Literal de cadena de C++ seguro: solo caracteres imprimibles, con \ y " escapados. */
export function cppString(text: string): string {
  const clean = [...text.slice(0, MAX_TEXT)]
    .filter((ch) => ch >= " " && ch !== "\u007f")
    .join("")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    // Evita trigrafos (??=) aunque el compilador en modo GNU no los procese.
    .replace(/\?\?/g, "?\\?");
  return `"${clean}"`;
}

export function countBlocks(blocks: readonly ArduinoBlock[]): number {
  return blocks.reduce((n, b) => n + 1 + (b.op === "si-sensor" ? countBlocks(b.entonces) + countBlocks(b.sino) : b.op === "repetir" ? countBlocks(b.cuerpo) : 0), 0);
}

export function validateProgram(p: ArduinoProgram): string[] {
  const errors: string[] = [];
  const total = countBlocks(p.setup) + countBlocks(p.loop);
  if (total > MAX_BLOCKS) errors.push(`El programa tiene ${total} bloques; el máximo es ${MAX_BLOCKS}.`);
  const walk = (blocks: readonly ArduinoBlock[], depth: number) => {
    for (const b of blocks) {
      if ((b.op === "si-sensor" || b.op === "imprimir-sensor") && !(b.sensor >= 1 && b.sensor <= LINE_SENSORS.length)) {
        errors.push(`El sensor ${b.sensor} no existe: el robot tiene ${LINE_SENSORS.length}.`);
      }
      if (b.op === "si-sensor" || b.op === "repetir") {
        if (depth >= MAX_DEPTH) errors.push(`Hay bloques anidados más de ${MAX_DEPTH} niveles.`);
        if (b.op === "si-sensor") {
          walk(b.entonces, depth + 1);
          walk(b.sino, depth + 1);
        } else walk(b.cuerpo, depth + 1);
      }
    }
  };
  walk(p.setup, 0);
  walk(p.loop, 0);
  return [...new Set(errors)];
}

function emit(blocks: readonly ArduinoBlock[], indent: number, out: string[], counter: { n: number }) {
  const pad = "  ".repeat(indent);
  for (const b of blocks) {
    switch (b.op) {
      case "motores":
        out.push(`${pad}motores(${clampInt(b.izquierdo, -255, 255)}, ${clampInt(b.derecho, -255, 255)});`);
        break;
      case "detener":
        out.push(`${pad}motores(0, 0);`);
        break;
      case "frenar":
        out.push(`${pad}frenar();`);
        break;
      case "esperar":
        out.push(`${pad}delay(${clampInt(b.ms, 0, 60_000)});`);
        break;
      case "led":
        out.push(`${pad}digitalWrite(LED_BUILTIN, ${b.encendido ? "HIGH" : "LOW"});`);
        break;
      case "imprimir":
        out.push(`${pad}Serial.println(${cppString(b.texto)});`);
        break;
      case "imprimir-sensor":
        out.push(`${pad}Serial.println(leerLinea(${clampInt(b.sensor, 1, LINE_SENSORS.length)}));`);
        break;
      case "si-sensor":
        out.push(`${pad}if (leerLinea(${clampInt(b.sensor, 1, LINE_SENSORS.length)}) ${b.comparador === "<" ? "<" : ">"} ${clampInt(b.umbral, 0, 1023)}) {`);
        emit(b.entonces, indent + 1, out, counter);
        if (b.sino.length) {
          out.push(`${pad}} else {`);
          emit(b.sino, indent + 1, out, counter);
        }
        out.push(`${pad}}`);
        break;
      case "repetir": {
        const v = `i${counter.n++}`;
        out.push(`${pad}for (int ${v} = 0; ${v} < ${clampInt(b.veces, 1, 1000)}; ${v}++) {`);
        emit(b.cuerpo, indent + 1, out, counter);
        out.push(`${pad}}`);
        break;
      }
    }
  }
}

export function generateSketch(p: ArduinoProgram): string {
  const L: string[] = [];
  L.push("// Programa generado por Robotics Academy a partir de bloques.");
  L.push("// Placa: Arduino UNO R3. Driver de motores: TB6612FNG.");
  L.push("// Pines: asignación por defecto del constructor de robots (Mis proyectos).");
  L.push("// Si una rueda gira al revés, intercambia los dos cables de ese motor.");
  L.push("");
  L.push(`const int PWMA = ${PINS.PWMA};  // velocidad del motor A (izquierdo)`);
  L.push(`const int AIN1 = ${PINS.AIN1};`);
  L.push(`const int AIN2 = ${PINS.AIN2};`);
  L.push(`const int PWMB = ${PINS.PWMB};  // velocidad del motor B (derecho)`);
  L.push(`const int BIN1 = ${PINS.BIN1};`);
  L.push(`const int BIN2 = ${PINS.BIN2};`);
  L.push(`const int STBY = ${PINS.STBY};  // en LOW el driver queda en standby`);
  L.push(`const int SENSOR_LINEA[${LINE_SENSORS.length}] = {${LINE_SENSORS.join(", ")}};`);
  L.push("");
  L.push("// Tabla de verdad del TB6612FNG: IN1/IN2 = H/L horario, L/H antihorario, L/L paro, H/H freno corto.");
  L.push("void motor(int pwm, int in1, int in2, int velocidad) {");
  L.push("  velocidad = constrain(velocidad, -255, 255);");
  L.push("  if (velocidad > 0) {");
  L.push("    digitalWrite(in1, HIGH);");
  L.push("    digitalWrite(in2, LOW);");
  L.push("  } else if (velocidad < 0) {");
  L.push("    digitalWrite(in1, LOW);");
  L.push("    digitalWrite(in2, HIGH);");
  L.push("  } else {");
  L.push("    digitalWrite(in1, LOW);");
  L.push("    digitalWrite(in2, LOW);");
  L.push("  }");
  L.push("  analogWrite(pwm, abs(velocidad));");
  L.push("}");
  L.push("");
  L.push("void motores(int izquierdo, int derecho) {");
  L.push("  motor(PWMA, AIN1, AIN2, izquierdo);");
  L.push("  motor(PWMB, BIN1, BIN2, derecho);");
  L.push("}");
  L.push("");
  L.push("void frenar() {");
  L.push("  digitalWrite(AIN1, HIGH);");
  L.push("  digitalWrite(AIN2, HIGH);");
  L.push("  digitalWrite(BIN1, HIGH);");
  L.push("  digitalWrite(BIN2, HIGH);");
  L.push("}");
  L.push("");
  L.push("int leerLinea(int n) {  // n = 1 … " + LINE_SENSORS.length);
  L.push("  return analogRead(SENSOR_LINEA[n - 1]);");
  L.push("}");
  L.push("");
  L.push("void setup() {");
  L.push("  pinMode(PWMA, OUTPUT);");
  L.push("  pinMode(AIN1, OUTPUT);");
  L.push("  pinMode(AIN2, OUTPUT);");
  L.push("  pinMode(PWMB, OUTPUT);");
  L.push("  pinMode(BIN1, OUTPUT);");
  L.push("  pinMode(BIN2, OUTPUT);");
  L.push("  pinMode(STBY, OUTPUT);");
  L.push("  pinMode(LED_BUILTIN, OUTPUT);");
  L.push("  digitalWrite(STBY, HIGH);");
  L.push("  Serial.begin(9600);");
  const counter = { n: 0 };
  emit(p.setup, 1, L, counter);
  L.push("}");
  L.push("");
  L.push("void loop() {");
  emit(p.loop, 1, L, counter);
  L.push("}");
  return L.join("\n") + "\n";
}

export const EXAMPLE_PROGRAMS: { id: string; label: string; program: ArduinoProgram }[] = [
  {
    id: "parpadeo",
    label: "Parpadeo y prueba de motores",
    program: {
      setup: [{ op: "imprimir", texto: "Robot listo" }],
      loop: [
        { op: "led", encendido: true },
        { op: "motores", izquierdo: 150, derecho: 150 },
        { op: "esperar", ms: 1000 },
        { op: "led", encendido: false },
        { op: "detener" },
        { op: "esperar", ms: 1000 },
      ],
    },
  },
  {
    id: "seguidor",
    label: "Seguidor de línea con dos sensores",
    program: {
      setup: [{ op: "imprimir", texto: "Seguidor de linea" }],
      loop: [
        {
          op: "si-sensor",
          sensor: 2,
          comparador: ">",
          umbral: 600,
          entonces: [{ op: "motores", izquierdo: 60, derecho: 160 }],
          sino: [
            {
              op: "si-sensor",
              sensor: 4,
              comparador: ">",
              umbral: 600,
              entonces: [{ op: "motores", izquierdo: 160, derecho: 60 }],
              sino: [{ op: "motores", izquierdo: 140, derecho: 140 }],
            },
          ],
        },
        { op: "esperar", ms: 5 },
      ],
    },
  },
  {
    id: "calibrar",
    label: "Leer sensores para calibrar",
    program: {
      setup: [{ op: "imprimir", texto: "Lecturas del sensor 3 (centro)" }],
      loop: [
        { op: "imprimir-sensor", sensor: 3 },
        { op: "esperar", ms: 200 },
      ],
    },
  },
];
