/**
 * Ensamblaje del robot seguidor de línea de Kids (Mi robot 3D). Lógica pura: qué piezas hay,
 * en qué orden se pueden montar, qué cables conectan y qué pruebas se pueden correr. La vista 3D
 * (features/kids/robot3d) solo dibuja este estado.
 *
 * El robot se describe con el mismo `RobotDesign` del constructor de Ingeniería
 * (lib/builder/design.ts): los cables y las pruebas salen de `wiring()` y `checkDesign()`,
 * que citan hojas de datos. Aquí no se inventan pines: con ESP32 el cableado dice «GPIO de la
 * placa» y pide revisar el esquema de la placa concreta.
 */
import { checkDesign, DEFAULT_DESIGN, wiring, type ControllerId, type Issue, type RobotDesign, type WireRow } from "@/lib/builder/design";

export type PartId =
  | "chasis"
  | "motor-izq"
  | "motor-der"
  | "rueda-izq"
  | "rueda-der"
  | "rueda-loca"
  | "soportes"
  | "bateria"
  | "interruptor"
  | "controlador"
  | "driver"
  | "sensores";

export type WireStage = "energia" | "motores" | "linea";

export interface PartInfo {
  id: PartId;
  /** Nombre para el niño. */
  name: string;
  /** Nombre técnico (lo que dice la lista de materiales). */
  technical: string;
  /** Para qué sirve, en una frase. */
  role: string;
  /** Piezas que deben estar puestas antes. */
  needs: PartId[];
}

export const PARTS: readonly PartInfo[] = [
  { id: "chasis", name: "Chasis", technical: "Base de acrílico de 16 × 12 cm", role: "Es el esqueleto: todas las piezas se sujetan a él.", needs: [] },
  { id: "motor-izq", name: "Motor izquierdo", technical: "Motorreductor TT de 3–6 V", role: "Hace girar la rueda izquierda.", needs: ["chasis"] },
  { id: "motor-der", name: "Motor derecho", technical: "Motorreductor TT de 3–6 V", role: "Hace girar la rueda derecha.", needs: ["chasis"] },
  { id: "rueda-izq", name: "Rueda izquierda", technical: "Rueda de 65 mm para eje TT", role: "Empuja el robot; se monta en el eje del motor.", needs: ["motor-izq"] },
  { id: "rueda-der", name: "Rueda derecha", technical: "Rueda de 65 mm para eje TT", role: "Empuja el robot; se monta en el eje del motor.", needs: ["motor-der"] },
  { id: "rueda-loca", name: "Rueda loca", technical: "Rueda de bola (caster)", role: "Tercer apoyo: deja que el robot gire sin arrastrarse.", needs: ["chasis"] },
  { id: "soportes", name: "Separadores", technical: "Separadores M3 de 10 mm", role: "Levantan la placa para que no toque el chasis.", needs: ["chasis"] },
  { id: "bateria", name: "Portapilas", technical: "Portapilas de 6 pilas AA (9 V)", role: "Guarda la energía para motores y placa.", needs: ["chasis"] },
  { id: "interruptor", name: "Interruptor", technical: "Interruptor deslizable", role: "Enciende y apaga todo de una vez.", needs: ["chasis"] },
  { id: "controlador", name: "Cerebro", technical: "Placa controladora", role: "Lee los sensores y decide qué hacen los motores.", needs: ["soportes"] },
  { id: "driver", name: "Driver de motores", technical: "Módulo TB6612FNG", role: "Da a los motores la corriente que la placa no puede dar.", needs: ["chasis"] },
  { id: "sensores", name: "Sensores de línea", technical: "2 módulos TCRT5000", role: "Miran el piso: distinguen la línea negra del fondo blanco.", needs: ["chasis"] },
];

const PART_BY_ID = new Map(PARTS.map((p) => [p.id, p]));
export const partInfo = (id: PartId): PartInfo => PART_BY_ID.get(id)!;

/** Orden del modo guiado: primero lo que sostiene, luego lo que mueve, luego lo que piensa. */
export const GUIDED_ORDER: readonly PartId[] = [
  "chasis",
  "motor-izq",
  "motor-der",
  "rueda-izq",
  "rueda-der",
  "rueda-loca",
  "bateria",
  "interruptor",
  "soportes",
  "controlador",
  "driver",
  "sensores",
];

/** Piezas que cada etapa de cableado une: sin ellas no hay a qué conectar. */
export const WIRE_NEEDS: Record<WireStage, PartId[]> = {
  energia: ["bateria", "interruptor", "controlador", "driver"],
  motores: ["controlador", "driver", "motor-izq", "motor-der"],
  linea: ["controlador", "sensores"],
};

export const WIRE_TITLES: Record<WireStage, string> = {
  energia: "Cables de energía",
  motores: "Cables de los motores",
  linea: "Cables de los sensores",
};

export interface KidsRobot {
  /** Cerebro elegido: Arduino UNO R3 o una placa de desarrollo con ESP32-WROOM-32. */
  controller: ControllerId;
  placed: PartId[];
  wired: WireStage[];
}

export const EMPTY_ROBOT: KidsRobot = { controller: "arduino-uno-r3", placed: [], wired: [] };

/** El robot de Kids como diseño del constructor: misma fuente de verdad para cables y avisos. */
export function designOf(r: Pick<KidsRobot, "controller">): RobotDesign {
  const uno = r.controller === "arduino-uno-r3";
  return {
    ...DEFAULT_DESIGN,
    controller: r.controller,
    driver: "tb6612fng",
    driverVcc: uno ? "5" : "3.3",
    // Kids usa pilas AA: nada de LiPo sin un adulto (ver avisos de seguridad).
    battery: "aa6",
    logicPower: "bateria-motores",
    lineSensors: 2,
    colorSensors: 0,
    ultrasonic: false,
    echoDivider: false,
  };
}

export function isPlaced(r: KidsRobot, id: PartId): boolean {
  return r.placed.includes(id);
}

/** Lo que falta para poder colocar la pieza (vacío si ya se puede). */
export function missingFor(r: KidsRobot, id: PartId): PartId[] {
  return partInfo(id).needs.filter((n) => !isPlaced(r, n));
}

export function canPlace(r: KidsRobot, id: PartId): boolean {
  return !isPlaced(r, id) && missingFor(r, id).length === 0;
}

export function place(r: KidsRobot, id: PartId): KidsRobot {
  return canPlace(r, id) ? { ...r, placed: [...r.placed, id] } : r;
}

/** Quitar una pieza quita también lo que depende de ella y los cables que la usaban. */
export function remove(r: KidsRobot, id: PartId): KidsRobot {
  if (!isPlaced(r, id)) return r;
  const gone = new Set<PartId>([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of r.placed) {
      if (!gone.has(p) && partInfo(p).needs.some((n) => gone.has(n))) {
        gone.add(p);
        grew = true;
      }
    }
  }
  return {
    ...r,
    placed: r.placed.filter((p) => !gone.has(p)),
    wired: r.wired.filter((w) => !WIRE_NEEDS[w].some((n) => gone.has(n))),
  };
}

/** Siguiente pieza del modo guiado (o null si ya están todas). */
export function nextGuided(r: KidsRobot): PartId | null {
  return GUIDED_ORDER.find((id) => !isPlaced(r, id)) ?? null;
}

export function wireMissing(r: KidsRobot, stage: WireStage): PartId[] {
  return WIRE_NEEDS[stage].filter((n) => !isPlaced(r, n));
}

export function connect(r: KidsRobot, stage: WireStage): KidsRobot {
  return wireMissing(r, stage).length === 0 && !r.wired.includes(stage) ? { ...r, wired: [...r.wired, stage] } : r;
}

export function disconnect(r: KidsRobot, stage: WireStage): KidsRobot {
  return { ...r, wired: r.wired.filter((w) => w !== stage) };
}

/** Cambiar de cerebro desconecta sus cables: los pines y voltajes no son los mismos. */
export function setController(r: KidsRobot, controller: ControllerId): KidsRobot {
  if (controller === r.controller) return r;
  return { ...r, controller, wired: [] };
}

/** Cables reales de una etapa, del generador citado del constructor. */
export function wiresOf(r: KidsRobot, stage: WireStage): WireRow[] {
  return wiring(designOf(r)).filter((w) => w.stage === stage);
}

/** Avisos del verificador para el adulto (solo los del diseño, no del montaje). */
export function adultNotes(r: KidsRobot): Issue[] {
  return checkDesign(designOf(r));
}

/* ------------------------------------------------------------------ Pruebas */

export type TestId = "equilibrio" | "energia" | "motores" | "sensores" | "pista";

export interface TestResult {
  id: TestId;
  ok: boolean;
  /** Qué pasó, en palabras del niño. */
  message: string;
  /** Qué hacer si falló. */
  fix?: string;
}

export const TEST_TITLES: Record<TestId, string> = {
  equilibrio: "¿Se sostiene?",
  energia: "¿Enciende?",
  motores: "¿Giran las ruedas?",
  sensores: "¿Ve la línea?",
  pista: "¿Está listo para la pista?",
};

const NAMES = (ids: readonly PartId[]) => ids.map((i) => partInfo(i).name.toLowerCase()).join(", ");

function need(r: KidsRobot, parts: PartId[], wires: WireStage[]): { parts: PartId[]; wires: WireStage[] } {
  return { parts: parts.filter((p) => !isPlaced(r, p)), wires: wires.filter((w) => !r.wired.includes(w)) };
}

/**
 * Pruebas de mesa. Son comprobaciones del montaje (¿está la pieza?, ¿está el cable?), no una
 * simulación eléctrica: la física del robot se prueba después en la pista simulada.
 */
export function runTest(r: KidsRobot, id: TestId): TestResult {
  const req: Record<TestId, [PartId[], WireStage[]]> = {
    equilibrio: [["chasis", "rueda-izq", "rueda-der", "rueda-loca"], []],
    energia: [["bateria", "interruptor", "controlador", "driver"], ["energia"]],
    motores: [["motor-izq", "motor-der", "rueda-izq", "rueda-der", "driver", "controlador", "bateria", "interruptor"], ["energia", "motores"]],
    sensores: [["sensores", "controlador", "bateria", "interruptor"], ["energia", "linea"]],
    pista: [GUIDED_ORDER.slice(), ["energia", "motores", "linea"]],
  };
  const [parts, wires] = req[id];
  const miss = need(r, parts, wires);
  if (miss.parts.length) {
    return { id, ok: false, message: `Falta colocar: ${NAMES(miss.parts)}.`, fix: "Coloca esas piezas y vuelve a probar." };
  }
  if (miss.wires.length) {
    return {
      id,
      ok: false,
      message: `Las piezas están, pero faltan ${miss.wires.map((w) => WIRE_TITLES[w].toLowerCase()).join(" y ")}.`,
      fix: "Conecta los cables que faltan: sin cable, la energía y las señales no llegan.",
    };
  }
  const ok: Record<TestId, string> = {
    equilibrio: "Tres apoyos: las dos ruedas y la rueda loca. El robot no se ladea.",
    energia: "Con el interruptor encendido llega energía a la placa y al driver.",
    motores: "El driver recibe las órdenes de la placa y hace girar las dos ruedas.",
    sensores: "Los dos sensores mandan su lectura a la placa: ya puede distinguir negro de blanco.",
    pista: "Tu robot está completo y conectado. ¡Pruébalo en la pista!",
  };
  return { id, ok: true, message: ok[id] };
}

export function complete(r: KidsRobot): boolean {
  return runTest(r, "pista").ok;
}

/* ------------------------------------------------------------------ Guardado */

export const KIDS_ROBOT_KEY = "robotics-academy:kids-robot:v1";

const PART_IDS = new Set<string>(PARTS.map((p) => p.id));
const STAGES = new Set<string>(["energia", "motores", "linea"]);

/**
 * Lee un robot guardado. Descarta lo que no reconoce y vuelve a aplicar las reglas de montaje
 * (una pieza sin su base o un cable sin sus piezas no se aceptan aunque vengan guardados).
 */
export function readKidsRobot(x: unknown): KidsRobot | null {
  if (typeof x !== "object" || x === null) return null;
  const o = x as Record<string, unknown>;
  if (!Array.isArray(o.placed) || !Array.isArray(o.wired)) return null;
  const controller: ControllerId = o.controller === "esp32-wroom-32" ? "esp32-wroom-32" : "arduino-uno-r3";
  let r: KidsRobot = { controller, placed: [], wired: [] };
  const wanted = o.placed.filter((p): p is PartId => typeof p === "string" && PART_IDS.has(p));
  // Varias pasadas: el orden guardado podría no respetar las dependencias.
  for (let changed = true; changed; ) {
    changed = false;
    for (const p of wanted) {
      if (canPlace(r, p)) {
        r = place(r, p);
        changed = true;
      }
    }
  }
  for (const w of o.wired) if (typeof w === "string" && STAGES.has(w)) r = connect(r, w as WireStage);
  return r;
}

/* ------------------------------------------------------------- Modo guiado (primaria) */

/** Orden de los cables y de las pruebas en el modo guiado. */
export const WIRE_ORDER: readonly WireStage[] = ["energia", "motores", "linea"];
export const BENCH_TESTS: readonly TestId[] = ["equilibrio", "energia", "motores", "sensores", "pista"];

/** Para qué sirve cada grupo de cables, en palabras de primaria. */
export const WIRE_WHY: Record<WireStage, string> = {
  energia: "Llevan la energía de las pilas a la placa y al driver.",
  motores: "Llevan las órdenes de la placa al driver, y del driver a los dos motores.",
  linea: "Llevan lo que ven los sensores hasta la placa.",
};

export type GuidedStage =
  | { stage: "piezas"; part: PartId; step: number; of: number }
  | { stage: "cables"; wire: WireStage; step: number; of: number }
  | { stage: "pruebas"; test: TestId; step: number; of: number }
  | { stage: "listo" };

/**
 * Etapa del modo guiado: una sola cosa por hacer cada vez. Primero cada pieza en su orden, luego
 * cada grupo de cables y después cada prueba de mesa (las que ya pasaron se dan por hechas).
 */
export function guidedStage(r: KidsRobot, passed: readonly TestId[]): GuidedStage {
  const part = nextGuided(r);
  if (part) return { stage: "piezas", part, step: GUIDED_ORDER.indexOf(part) + 1, of: GUIDED_ORDER.length };
  const wire = WIRE_ORDER.find((w) => !r.wired.includes(w));
  if (wire) return { stage: "cables", wire, step: WIRE_ORDER.indexOf(wire) + 1, of: WIRE_ORDER.length };
  const test = BENCH_TESTS.find((t) => !passed.includes(t) || !runTest(r, t).ok);
  if (test) return { stage: "pruebas", test, step: BENCH_TESTS.indexOf(test) + 1, of: BENCH_TESTS.length };
  return { stage: "listo" };
}

/** Pruebas de mesa que ya pasaron en el modo guiado (por alumno; prefijo con alcance de perfil). */
export const KIDS_BENCH_KEY = "robotics-academy:kids-robot:pruebas:v1";

export function readBenchTests(data: unknown): TestId[] {
  if (!Array.isArray(data)) return [];
  return BENCH_TESTS.filter((t) => data.includes(t));
}
