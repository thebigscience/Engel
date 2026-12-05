/**
 * Semáforo con Arduino (simulador `traffic-light`, v1) para Kids, unidad 3.
 *
 * El programa es la función loop() de un Arduino: una lista de bloques que se repite.
 * Cada LED está en un pin de salida (encender/apagar) y el botón del peatón en un pin de
 * entrada («esperar al botón»). El tiempo solo avanza con «esperar»: encender o apagar un
 * LED toma 0 s (en un Arduino real, microsegundos).
 *
 * Hipótesis/limitaciones: sin rebote del botón, un solo peatón que aprieta una vez en un
 * instante fijo, LEDs ideales (encendido = visible). Escenario de aprendizaje, no un
 * controlador de tráfico real.
 */
export type Light = "verde" | "amarillo" | "rojo";
export const LIGHTS: readonly Light[] = ["verde", "amarillo", "rojo"];

export type TrafficBlock =
  | { op: "encender"; light: Light }
  | { op: "apagar"; light: Light }
  | { op: "esperar"; seconds: number }
  | { op: "esperar-boton" };

export interface Segment {
  start: number;
  end: number;
  /** Luces encendidas durante el tramo, en el orden de LIGHTS. */
  on: Light[];
}

export interface TrafficRun {
  segments: Segment[];
  /** El programa se quedó esperando al botón y nadie lo apretó. */
  stuck: boolean;
  /** Instante en que el programa leyó el botón apretado, o null. */
  buttonReadAt: number | null;
  /** Duración de una vuelta completa de loop() (la primera). */
  loopSeconds: number;
}

export interface TrafficOptions {
  /** Vueltas de loop() que se simulan. */
  loops?: number;
  /** Instante (s) en que el peatón aprieta el botón; sin valor, nadie lo aprieta. */
  pressAt?: number;
}

/** Ejecuta el programa y devuelve la línea de tiempo de las luces. */
export function runTrafficProgram(program: readonly TrafficBlock[], opts: TrafficOptions = {}): TrafficRun {
  const loops = Math.max(1, Math.floor(opts.loops ?? 1));
  const on = new Set<Light>();
  const segments: Segment[] = [];
  let t = 0;
  let pressed = false;
  let buttonReadAt: number | null = null;
  let stuck = false;
  let loopSeconds = 0;

  // El tiempo solo avanza al esperar: cada espera es un tramo con las luces de ese momento.
  const hold = (until: number) => {
    if (until > t) segments.push({ start: t, end: until, on: LIGHTS.filter((l) => on.has(l)) });
    t = Math.max(t, until);
  };

  outer: for (let k = 0; k < loops; k++) {
    for (const b of program) {
      if (b.op === "encender") on.add(b.light);
      else if (b.op === "apagar") on.delete(b.light);
      else if (b.op === "esperar") hold(t + Math.max(0, b.seconds));
      else {
        // Esperar al botón: el peatón aprieta una sola vez.
        if (pressed || opts.pressAt === undefined) {
          stuck = true;
          break outer;
        }
        hold(opts.pressAt);
        pressed = true;
        buttonReadAt = t;
      }
    }
    if (k === 0) loopSeconds = t;
  }
  return { segments: merge(segments), stuck, buttonReadAt, loopSeconds };
}

/** Une tramos contiguos con las mismas luces. */
function merge(segments: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    const last = out.at(-1);
    if (last && last.end === s.start && last.on.join() === s.on.join()) last.end = s.end;
    else out.push({ ...s, on: [...s.on] });
  }
  return out;
}

/** Luces encendidas en el instante t (para animar). */
export function lightsAt(run: TrafficRun, t: number): Light[] {
  const s = run.segments.find((x) => t >= x.start && t < x.end) ?? run.segments.at(-1);
  return s ? s.on : [];
}

/** Programa equivalente en Arduino (C++), para el paso «para curiosos». */
export const TRAFFIC_PINS: Record<Light, number> = { verde: 2, amarillo: 3, rojo: 4 };
export const BUTTON_PIN = 7;

export function toArduino(program: readonly TrafficBlock[]): string {
  const name: Record<Light, string> = { verde: "VERDE", amarillo: "AMARILLO", rojo: "ROJO" };
  const usesButton = program.some((b) => b.op === "esperar-boton");
  const lines = [
    ...LIGHTS.map((l) => `const int ${name[l]} = ${TRAFFIC_PINS[l]};`),
    ...(usesButton ? [`const int BOTON = ${BUTTON_PIN};`] : []),
    "",
    "void setup() {",
    ...LIGHTS.map((l) => `  pinMode(${name[l]}, OUTPUT);`),
    ...(usesButton ? ["  pinMode(BOTON, INPUT_PULLUP);  // apretado = LOW"] : []),
    "}",
    "",
    "void loop() {",
    ...program.map((b) => {
      switch (b.op) {
        case "encender":
          return `  digitalWrite(${name[b.light]}, HIGH);`;
        case "apagar":
          return `  digitalWrite(${name[b.light]}, LOW);`;
        case "esperar":
          return `  delay(${Math.round(b.seconds * 1000)});`;
        case "esperar-boton":
          return "  while (digitalRead(BOTON) == HIGH) { }  // espera al botón";
      }
    }),
    "}",
  ];
  return lines.join("\n");
}
