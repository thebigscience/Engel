/**
 * Constructor de robots (FR-13): el diseño de un robot diferencial para seguir línea, sus
 * comprobaciones de compatibilidad, el plan de pines, el cableado, la lista de materiales y la
 * guía de pruebas por etapas. Todo es lógica pura: la interfaz solo la muestra.
 *
 * Regla: cada límite numérico de una comprobación sale de una ficha de la biblioteca
 * (content/components.ts) y se cita con el componente y la etiqueta del dato; una prueba
 * verifica que la cita existe y contiene el número. Lo que la biblioteca no afirma (pines del
 * ESP32, entrada de una placa de desarrollo) se informa como «dato por revisar», no se inventa.
 */

export type ControllerId = "arduino-uno-r3" | "esp32-wroom-32";
export type DriverId = "tb6612fng" | "ninguno";
export type BatteryId = "aa4" | "aa6" | "lipo2s" | "lipo3s" | "lipo4s";
export type LogicPower = "usb" | "bateria-motores" | "bateria-aparte";
export type DriverVcc = "5" | "3.3";

export interface RobotDesign {
  controller: ControllerId;
  driver: DriverId;
  /** Voltaje con que se alimenta la lógica (Vcc) del driver. */
  driverVcc: DriverVcc;
  battery: BatteryId;
  logicPower: LogicPower;
  /** Resistencia del bobinado medida con el multímetro (Ω). */
  motorOhms: number;
  lineSensors: number;
  colorSensors: number;
  /** El alumno confirmó que su módulo TCS34725 trae regulador y adaptación de nivel en I²C. */
  colorModuleAdapted: boolean;
  ultrasonic: boolean;
  /** Divisor de voltaje en Echo (necesario con placas de 3.3 V). */
  echoDivider: boolean;
}

export const LINE_SENSOR_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 8] as const;
export const COLOR_SENSOR_MAX = 2;
export const MOTOR_OHMS_MIN = 0.5;
export const MOTOR_OHMS_MAX = 100;

export const DEFAULT_DESIGN: RobotDesign = {
  controller: "arduino-uno-r3",
  driver: "tb6612fng",
  driverVcc: "5",
  battery: "lipo2s",
  logicPower: "bateria-aparte",
  motorOhms: 8,
  lineSensors: 5,
  colorSensors: 0,
  colorModuleAdapted: false,
  ultrasonic: false,
  echoDivider: false,
};

/* ------------------------------------------------------------------ Datos citados */

/** Cita de un dato de la biblioteca: componente y etiqueta exacta de la especificación. */
export interface Cite {
  component: string;
  spec: string;
}

interface Limit {
  value: number;
  cite: Cite;
}

/** Límites usados en las comprobaciones. Las pruebas exigen que `cite` exista y contenga `value`. */
export const LIMITS = {
  vmMax: { value: 15, cite: { component: "tb6612fng", spec: "Voltaje de motor" } },
  peakAmps: { value: 3.2, cite: { component: "tb6612fng", spec: "Corriente de salida" } },
  averageAmps: { value: 1.2, cite: { component: "tb6612fng", spec: "Corriente de salida" } },
  vihFraction: { value: 0.7, cite: { component: "tb6612fng", spec: "Entradas lógicas" } },
  unoPinMilliamps: { value: 20, cite: { component: "arduino-uno-r3", spec: "Corriente DC por pin de E/S" } },
  unoVinMin: { value: 7, cite: { component: "arduino-uno-r3", spec: "Voltaje de entrada (nominal)" } },
  unoVinMax: { value: 12, cite: { component: "arduino-uno-r3", spec: "Voltaje de entrada (nominal)" } },
  unoLogic: { value: 5, cite: { component: "arduino-uno-r3", spec: "Voltaje de E/S" } },
  unoAnalogInputs: { value: 6, cite: { component: "arduino-uno-r3", spec: "Entradas analógicas" } },
  esp32VihMargin: { value: 0.3, cite: { component: "esp32-wroom-32", spec: "Nivel alto de entrada (VIH) máximo" } },
  esp32SupplyMax: { value: 3.6, cite: { component: "esp32-wroom-32", spec: "Alimentación del módulo" } },
  tcsVddMax: { value: 3.3, cite: { component: "tcs34725", spec: "Alimentación" } },
  hcsr04Supply: { value: 5, cite: { component: "hc-sr04", spec: "Alimentación" } },
} as const satisfies Record<string, Limit>;

export const UNO_PWM_PINS = [3, 5, 6, 9, 10, 11] as const;
export const UNO_PWM_CITE: Cite = { component: "arduino-uno-r3", spec: "Pines con PWM" };
export const UNO_I2C_CITE: Cite = { component: "arduino-uno-r3", spec: "Bus I²C" };
export const UNO_SERIAL_CITE: Cite = { component: "arduino-uno-r3", spec: "Puerto serie (USB)" };
export const TCS_ADDRESS_CITE: Cite = { component: "tcs34725", spec: "Dirección I²C" };
export const TCS_BUS_CITE: Cite = { component: "tcs34725", spec: "Nivel del bus I²C" };
export const TCS_ID_CITE: Cite = { component: "tcs34725", spec: "ID del chip" };
export const TCRT_EMITTER_CITE: Cite = { component: "tcrt5000", spec: "Emisor: corriente directa máx." };
export const UNO_LED_CITE: Cite = { component: "arduino-uno-r3", spec: "LED integrado" };

export interface ControllerInfo {
  id: ControllerId;
  name: string;
  /** Nivel lógico de sus pines (V). */
  logicVolts: number;
  /** Nombre del pin de alimentación lógica que sale de la placa. */
  logicPin: string;
}

export const CONTROLLERS: Record<ControllerId, ControllerInfo> = {
  "arduino-uno-r3": { id: "arduino-uno-r3", name: "Arduino UNO R3", logicVolts: LIMITS.unoLogic.value, logicPin: "5V" },
  "esp32-wroom-32": { id: "esp32-wroom-32", name: "ESP32-WROOM-32", logicVolts: 3.3, logicPin: "3V3" },
};

/**
 * Baterías: voltajes típicos de cada química por celda (no de un producto). La interfaz pide
 * confirmar en la etiqueta. Para alcalinas se usa el nominal también como voltaje «lleno».
 */
export interface BatteryOption {
  id: BatteryId;
  label: string;
  cells: number;
  chemistry: "alcalina" | "lipo";
  nominal: number;
  full: number;
}

const CELL = { alcalina: { nominal: 1.5, full: 1.5 }, lipo: { nominal: 3.7, full: 4.2 } } as const;

function battery(id: BatteryId, label: string, chemistry: BatteryOption["chemistry"], cells: number): BatteryOption {
  return {
    id,
    label,
    cells,
    chemistry,
    nominal: round(CELL[chemistry].nominal * cells, 2),
    full: round(CELL[chemistry].full * cells, 2),
  };
}

export const BATTERIES: Record<BatteryId, BatteryOption> = {
  aa4: battery("aa4", "4 pilas AA alcalinas", "alcalina", 4),
  aa6: battery("aa6", "6 pilas AA alcalinas", "alcalina", 6),
  lipo2s: battery("lipo2s", "LiPo 2S (2 celdas)", "lipo", 2),
  lipo3s: battery("lipo3s", "LiPo 3S (3 celdas)", "lipo", 3),
  lipo4s: battery("lipo4s", "LiPo 4S (4 celdas)", "lipo", 4),
};

function round(v: number, d: number): number {
  const k = 10 ** d;
  return Math.round(v * k) / k;
}

/** Corriente de arranque por motor con la batería llena (peor caso; ignora los 0,5 Ω del driver). */
export function startCurrent(d: RobotDesign): number {
  return BATTERIES[d.battery].full / d.motorOhms;
}

/* ------------------------------------------------------------------ Comprobaciones */

export type Severity = "error" | "aviso" | "dato";
export type ModuleId = "controlador" | "driver" | "bateria" | "motores" | "linea" | "color" | "ultrasonico";

export interface Issue {
  id: string;
  severity: Severity;
  module: ModuleId;
  title: string;
  detail: string;
  cites: Cite[];
  link?: { label: string; href: string };
}

const SEVERITY_ORDER: Record<Severity, number> = { error: 0, aviso: 1, dato: 2 };

const v = (x: number, d = 1) => x.toLocaleString("es-MX", { maximumFractionDigits: d });

export function checkDesign(d: RobotDesign): Issue[] {
  const issues: Issue[] = [];
  const ctrl = CONTROLLERS[d.controller];
  const bat = BATTERIES[d.battery];
  const uno = d.controller === "arduino-uno-r3";

  // Potencia: driver, voltaje del motor y corriente de arranque.
  if (d.driver === "ninguno") {
    issues.push({
      id: "sin-driver",
      severity: "error",
      module: "driver",
      title: "Los motores no pueden ir directo a la placa",
      detail: uno
        ? `Un pin del UNO da ${LIMITS.unoPinMilliamps.value} mA; un motor pide amperes al arrancar. Necesitas un driver con puente H entre la placa y los motores.`
        : "Un motor pide amperes al arrancar y un GPIO no está hecho para eso (la hoja del ESP32 que consultamos ni siquiera da su corriente máxima). Necesitas un driver con puente H.",
      cites: uno ? [LIMITS.unoPinMilliamps.cite] : [],
      link: { label: "Lección: motores y puente H", href: "/lecciones/eng-motores" },
    });
  } else {
    if (bat.full > LIMITS.vmMax.value) {
      issues.push({
        id: "vm-maximo",
        severity: "error",
        module: "bateria",
        title: "La batería supera el voltaje máximo del driver",
        detail: `Cargada da ${v(bat.full)} V y el TB6612FNG admite VM = ${LIMITS.vmMax.value} V como máximo. Usa menos celdas.`,
        cites: [LIMITS.vmMax.cite],
      });
    }
    const amps = startCurrent(d);
    if (amps > LIMITS.peakAmps.value) {
      issues.push({
        id: "arranque-pico",
        severity: "error",
        module: "motores",
        title: "La corriente de arranque supera el pico del driver",
        detail: `Al arrancar, cada motor pide ${v(bat.full)} V / ${v(d.motorOhms)} Ω ≈ ${v(amps, 2)} A, más que los ${LIMITS.peakAmps.value} A de pico del TB6612FNG. Usa una batería de menos voltaje o motores de mayor resistencia.`,
        cites: [LIMITS.peakAmps.cite],
        link: { label: "Lección: corriente de arranque", href: "/lecciones/eng-motores" },
      });
    } else if (amps > LIMITS.averageAmps.value) {
      issues.push({
        id: "arranque-promedio",
        severity: "aviso",
        module: "motores",
        title: "Arranque por encima de la corriente promedio",
        detail: `Al arrancar cada motor pide ≈ ${v(amps, 2)} A: cabe en el pico de ${LIMITS.peakAmps.value} A porque dura poco, pero si una rueda se atasca la corriente se queda arriba de los ${LIMITS.averageAmps.value} A promedio. Arranca con PWM bajo y no dejes el motor trabado.`,
        cites: [LIMITS.averageAmps.cite],
        link: { label: "Lección: corriente de arranque", href: "/lecciones/eng-motores" },
      });
    }
    // Niveles lógicos entre la placa y el driver: VIH ≥ 0,7·Vcc.
    const vcc = Number(d.driverVcc);
    const vih = LIMITS.vihFraction.value * vcc;
    if (ctrl.logicVolts < vih) {
      issues.push({
        id: "driver-nivel",
        severity: "error",
        module: "driver",
        title: "El driver no reconoce el alto de la placa",
        detail: `Con Vcc = ${v(vcc)} V, el TB6612FNG necesita al menos 0.7 · ${v(vcc)} = ${v(vih, 2)} V para leer un alto, y el ${ctrl.name} da ${v(ctrl.logicVolts)} V. Alimenta la lógica del driver con ${ctrl.logicPin}.`,
        cites: [LIMITS.vihFraction.cite],
      });
    } else if (uno && vcc < ctrl.logicVolts) {
      issues.push({
        id: "driver-vcc-bajo",
        severity: "aviso",
        module: "driver",
        title: "Alimenta la lógica del driver a 5 V con el UNO",
        detail:
          "Con Vcc = 3.3 V el UNO mete señales de 5 V a un chip alimentado a 3.3 V. La copia de la hoja que consultamos no muestra legibles los rangos de las entradas, así que no podemos asegurar que sea seguro: usa Vcc = 5 V.",
        cites: [],
      });
    }
  }

  // Alimentación de la placa.
  if (d.logicPower === "usb") {
    issues.push({
      id: "logica-usb",
      severity: "aviso",
      module: "controlador",
      title: "Con USB el robot queda atado al computador",
      detail: "Sirve para las pruebas en la mesa. Para la pista, alimenta la placa desde una batería.",
      cites: [],
    });
  } else if (uno) {
    const source = d.logicPower === "bateria-motores" ? bat : null;
    if (source && (source.nominal < LIMITS.unoVinMin.value || source.nominal > LIMITS.unoVinMax.value)) {
      issues.push({
        id: "uno-vin",
        severity: source.nominal > LIMITS.unoVinMax.value ? "error" : "aviso",
        module: "controlador",
        title: "La batería de motores no está en el rango de entrada del UNO",
        detail: `El UNO recomienda ${LIMITS.unoVinMin.value}–${LIMITS.unoVinMax.value} V en su entrada y la batería da ${v(source.nominal)} V nominales. Usa una batería aparte para la placa.`,
        cites: [LIMITS.unoVinMin.cite],
      });
    } else if (source) {
      issues.push({
        id: "logica-compartida",
        severity: "aviso",
        module: "controlador",
        title: "Placa y motores comparten batería",
        detail:
          "Los picos de arranque de los motores bajan el voltaje de la batería y pueden reiniciar la placa. Si pasa, separa las baterías (con GND común).",
        cites: [],
        link: { label: "Lección: fallas frecuentes", href: "/lecciones/eng-motores" },
      });
    }
  } else {
    issues.push({
      id: "esp32-entrada",
      severity: "dato",
      module: "controlador",
      title: "Revisa la entrada de tu placa de desarrollo",
      detail: `El módulo ESP32-WROOM-32 trabaja a 3.0–${LIMITS.esp32SupplyMax.value} V; qué voltaje acepta tu placa de desarrollo depende de su regulador, que no está en la biblioteca. Consulta el esquema de tu placa antes de conectar la batería.`,
      cites: [LIMITS.esp32SupplyMax.cite],
    });
  }

  // Sensores de línea.
  if (d.lineSensors === 0) {
    issues.push({
      id: "sin-linea",
      severity: "error",
      module: "linea",
      title: "Sin sensores de línea el robot no ve la pista",
      detail: "Un seguidor de línea necesita al menos dos sensores para saber hacia qué lado se salió.",
      cites: [],
      link: { label: "Lección: seguir la línea", href: "/lecciones/eng-control-linea" },
    });
  } else if (d.lineSensors === 1) {
    issues.push({
      id: "un-sensor",
      severity: "aviso",
      module: "linea",
      title: "Con un solo sensor no sabes hacia qué lado te saliste",
      detail: "Solo puede seguir un borde de la línea, zigzagueando. Con dos o más, el error tiene signo y el control proporcional funciona.",
      cites: [],
      link: { label: "Lección: seguir la línea", href: "/lecciones/eng-control-linea" },
    });
  }

  // Pines analógicos del UNO (A4 y A5 se van al I²C si hay sensor de color).
  if (uno) {
    const plan = pinPlan(d);
    if (plan && plan.missingAnalog > 0) {
      issues.push({
        id: "pines-analogicos",
        severity: "error",
        module: "linea",
        title: "No alcanzan las entradas analógicas",
        detail:
          d.colorSensors > 0
            ? `El UNO tiene ${LIMITS.unoAnalogInputs.value} entradas analógicas y el sensor de color ocupa A4 y A5 (I²C): quedan ${LIMITS.unoAnalogInputs.value - 2} para ${d.lineSensors} sensores de línea. Usa menos sensores de línea.`
            : `El UNO tiene ${LIMITS.unoAnalogInputs.value} entradas analógicas y pediste ${d.lineSensors} sensores de línea. Usa menos sensores.`,
        cites: d.colorSensors > 0 ? [LIMITS.unoAnalogInputs.cite, UNO_I2C_CITE] : [LIMITS.unoAnalogInputs.cite],
      });
    }
  } else {
    issues.push({
      id: "esp32-pines",
      severity: "dato",
      module: "controlador",
      title: "Asigna los pines con el esquema de tu placa",
      detail:
        "El constructor no numera pines del ESP32: el orden cambia con cada placa de desarrollo y la biblioteca no verificó sus pines de arranque. Recuerda que GPIO34–GPIO39 solo leen: no los uses para el driver ni para Trig.",
      cites: [{ component: "esp32-wroom-32", spec: "Pines solo de entrada" }],
    });
  }

  // Sensores de color.
  if (d.colorSensors > 0 && uno && !d.colorModuleAdapted) {
    issues.push({
      id: "color-nivel",
      severity: "error",
      module: "color",
      title: "El TCS34725 no trabaja a 5 V",
      detail: `El chip se alimenta con ${LIMITS.tcsVddMax.value} V como máximo recomendado y su bus I²C trabaja a ese mismo voltaje; el UNO trabaja a 5 V. Revisa que tu módulo traiga regulador y adaptación de nivel en I²C y márcalo, o usa una placa de 3.3 V.`,
      cites: [LIMITS.tcsVddMax.cite, TCS_BUS_CITE],
      link: { label: "Ficha del TCS34725", href: "/biblioteca/tcs34725" },
    });
  }
  if (d.colorSensors >= 2) {
    issues.push({
      id: "color-direccion",
      severity: "aviso",
      module: "color",
      title: "Dos sensores de color con la misma dirección I²C",
      detail:
        "Los dos responden en 0x29: en un mismo bus no se pueden leer por separado. Necesitas un segundo bus o un multiplexor I²C; este constructor todavía no los modela.",
      cites: [TCS_ADDRESS_CITE],
    });
  }

  // Ultrasónico.
  if (d.ultrasonic && ctrl.logicVolts < LIMITS.hcsr04Supply.value && !d.echoDivider) {
    const limit = ctrl.logicVolts + LIMITS.esp32VihMargin.value;
    issues.push({
      id: "echo-nivel",
      severity: "error",
      module: "ultrasonico",
      title: "Echo sale a 5 V y la placa admite menos",
      detail: `El HC-SR04 se alimenta con ${LIMITS.hcsr04Supply.value} V y su Echo sale a ese nivel; el ESP32 admite como máximo VDD + 0.3 = ${v(limit, 2)} V en una entrada. Pon un divisor de voltaje en Echo.`,
      cites: [LIMITS.hcsr04Supply.cite, LIMITS.esp32VihMargin.cite],
      link: { label: "Laboratorio: divisor de voltaje", href: "/labs/ohm-divisor" },
    });
  }

  return issues.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

export type Verdict = "listo" | "con-avisos" | "con-errores";

export function verdictOf(issues: readonly Issue[]): Verdict {
  if (issues.some((i) => i.severity === "error")) return "con-errores";
  if (issues.some((i) => i.severity === "aviso")) return "con-avisos";
  return "listo";
}

/* ------------------------------------------------------------------ Pines (UNO) */

export interface PinAssignment {
  signal: string;
  pin: string;
  module: ModuleId;
}

export interface PinPlan {
  assignments: PinAssignment[];
  /** Sensores de línea que no tienen entrada analógica. */
  missingAnalog: number;
}

/** PWM preferidos: 9 y 10 antes que 5 y 6, que comparten temporizador con millis() (ficha del UNO). */
const PWM_PREFERENCE = [9, 10, 3, 11, 5, 6] as const;
/** Digitales para señales sin PWM; D0 y D1 quedan libres para el puerto serie. */
const DIGITAL_PREFERENCE = [2, 4, 7, 8, 12, 13] as const;

/** Asignación de pines del UNO, o null con el ESP32 (sus pines dependen de la placa). */
export function pinPlan(d: RobotDesign): PinPlan | null {
  if (d.controller !== "arduino-uno-r3") return null;
  const usedPwm: number[] = [];
  const assignments: PinAssignment[] = [];
  const pwm = (signal: string, module: ModuleId) => {
    const pin = PWM_PREFERENCE.find((p) => !usedPwm.includes(p))!;
    usedPwm.push(pin);
    assignments.push({ signal, pin: `D${pin}`, module });
  };
  const digitalPool: number[] = [...DIGITAL_PREFERENCE];
  const digital = (signal: string, module: ModuleId) => {
    // Si se acaban los digitales simples, se usan PWM libres como digitales.
    const pin = digitalPool.shift() ?? PWM_PREFERENCE.find((p) => !usedPwm.includes(p))!;
    if (!DIGITAL_PREFERENCE.includes(pin as (typeof DIGITAL_PREFERENCE)[number])) usedPwm.push(pin);
    assignments.push({ signal, pin: `D${pin}`, module });
  };

  if (d.driver === "tb6612fng") {
    pwm("PWMA", "driver");
    pwm("PWMB", "driver");
    digital("STBY", "driver");
    digital("AIN1", "driver");
    digital("AIN2", "driver");
    digital("BIN1", "driver");
    digital("BIN2", "driver");
  }
  if (d.ultrasonic) {
    digital("Trig", "ultrasonico");
    digital("Echo", "ultrasonico");
  }
  const analog = ["A0", "A1", "A2", "A3", "A4", "A5"].slice(0, LIMITS.unoAnalogInputs.value);
  if (d.colorSensors > 0) {
    assignments.push({ signal: "SDA", pin: "A4", module: "color" }, { signal: "SCL", pin: "A5", module: "color" });
  }
  const free = d.colorSensors > 0 ? analog.filter((a) => a !== "A4" && a !== "A5") : analog;
  for (let i = 0; i < Math.min(d.lineSensors, free.length); i++) {
    assignments.push({ signal: `Sensor de línea ${i + 1}`, pin: free[i]!, module: "linea" });
  }
  return { assignments, missingAnalog: Math.max(0, d.lineSensors - free.length) };
}

/* ------------------------------------------------------------------ Etapas, cableado, materiales */

export type StageId = "energia" | "motores" | "linea" | "color" | "ultrasonico" | "pista";

export const STAGE_TITLES: Record<StageId, string> = {
  energia: "Energía y placa",
  motores: "Driver y motores",
  linea: "Sensores de línea",
  color: "Sensores de color",
  ultrasonico: "Sensor ultrasónico",
  pista: "Prueba en la pista",
};

export function stagesFor(d: RobotDesign): StageId[] {
  const out: StageId[] = ["energia"];
  if (d.driver === "tb6612fng") out.push("motores");
  if (d.lineSensors > 0) out.push("linea");
  if (d.colorSensors > 0) out.push("color");
  if (d.ultrasonic) out.push("ultrasonico");
  out.push("pista");
  return out;
}

export interface WireRow {
  stage: StageId;
  from: string;
  to: string;
  note?: string;
}

export function wiring(d: RobotDesign): WireRow[] {
  const ctrl = CONTROLLERS[d.controller];
  const uno = d.controller === "arduino-uno-r3";
  const plan = pinPlan(d);
  const pinOf = (signal: string, fallback: string) => plan?.assignments.find((a) => a.signal === signal)?.pin ?? fallback;
  const ofBoard = uno ? "del UNO" : "de la placa ESP32";
  const rows: WireRow[] = [];

  // Energía.
  rows.push(
    { stage: "energia", from: "Batería de motores (+)", to: "Interruptor general", note: "Así cortas todo con un solo movimiento." },
    { stage: "energia", from: "Batería de motores (−)", to: "GND común", note: "Aquí se unen el GND de la placa, del driver y de los sensores." },
  );
  if (d.driver === "tb6612fng") rows.push({ stage: "energia", from: "Interruptor general", to: "VM del TB6612FNG" });
  if (d.logicPower === "usb") {
    rows.push({ stage: "energia", from: "Cable USB del computador", to: `Puerto USB ${ofBoard}`, note: "Solo para pruebas en la mesa." });
  } else {
    const input = uno ? "VIN del UNO" : "Entrada de batería de tu placa (revisa su regulador)";
    if (d.logicPower === "bateria-motores") rows.push({ stage: "energia", from: "Interruptor general", to: input });
    else
      rows.push(
        { stage: "energia", from: "Batería de la placa (+)", to: input },
        { stage: "energia", from: "Batería de la placa (−)", to: "GND común" },
      );
  }
  rows.push({ stage: "energia", from: `GND ${ofBoard}`, to: "GND común" });

  // Driver y motores.
  if (d.driver === "tb6612fng") {
    const vccPin = d.driverVcc === "5" ? "5V" : "3V3";
    rows.push({ stage: "motores", from: `${vccPin} ${ofBoard}`, to: "Vcc del TB6612FNG" }, { stage: "motores", from: "GND del TB6612FNG", to: "GND común" });
    for (const s of ["STBY", "AIN1", "AIN2", "PWMA", "BIN1", "BIN2", "PWMB"]) {
      rows.push({
        stage: "motores",
        from: uno ? `${pinOf(s, "—")} del UNO` : `GPIO de salida de la placa${s.startsWith("PWM") ? " (PWM)" : ""}`,
        to: `${s} del TB6612FNG`,
      });
    }
    rows.push(
      { stage: "motores", from: "AO1 y AO2 del TB6612FNG", to: "Motor izquierdo", note: "Si gira al revés, intercambia estos dos cables." },
      { stage: "motores", from: "BO1 y BO2 del TB6612FNG", to: "Motor derecho" },
    );
  }

  // Sensores de línea.
  if (d.lineSensors > 0) {
    rows.push({
      stage: "linea",
      from: `${ctrl.logicPin} ${ofBoard}`,
      to: `Emisores IR de los ${d.lineSensors} TCRT5000`,
      note: "Cada emisor con su resistencia en serie: sin ella supera los 60 mA.",
    });
    for (let i = 1; i <= d.lineSensors; i++) {
      const pin = uno ? pinOf(`Sensor de línea ${i}`, "sin entrada libre") : "entrada ADC de la placa";
      rows.push({ stage: "linea", from: `Colector del TCRT5000 ${i} (con su resistencia de carga)`, to: uno ? `${pin} del UNO` : pin });
    }
  }

  // Color.
  if (d.colorSensors > 0) {
    rows.push(
      { stage: "color", from: uno ? "5V del UNO" : "3V3 de la placa", to: `VIN o VDD del módulo TCS34725`, note: uno ? "Solo si tu módulo trae regulador de 3.3 V." : undefined },
      { stage: "color", from: uno ? "A4 (SDA) del UNO" : "GPIO SDA de la placa", to: "SDA del TCS34725" },
      { stage: "color", from: uno ? "A5 (SCL) del UNO" : "GPIO SCL de la placa", to: "SCL del TCS34725" },
      { stage: "color", from: "GND del TCS34725", to: "GND común" },
    );
  }

  // Ultrasónico.
  if (d.ultrasonic) {
    rows.push(
      { stage: "ultrasonico", from: uno ? "5V del UNO" : "Salida de 5 V (revisa si tu placa la tiene)", to: "Vcc del HC-SR04" },
      { stage: "ultrasonico", from: uno ? `${pinOf("Trig", "—")} del UNO` : "GPIO de salida de la placa", to: "Trig del HC-SR04" },
      {
        stage: "ultrasonico",
        from: "Echo del HC-SR04",
        to: uno ? `${pinOf("Echo", "—")} del UNO` : d.echoDivider ? "Divisor de voltaje → GPIO de entrada" : "GPIO de entrada (falta el divisor)",
      },
      { stage: "ultrasonico", from: "GND del HC-SR04", to: "GND común", note: "Conecta GND primero si el circuito está energizado." },
    );
  }
  return rows;
}

export interface BomRow {
  qty: number;
  item: string;
  purpose: string;
  /** id de la ficha de la biblioteca, si la hay. */
  library?: string;
}

export function billOfMaterials(d: RobotDesign): BomRow[] {
  const bat = BATTERIES[d.battery];
  const rows: BomRow[] = [
    { qty: 1, item: CONTROLLERS[d.controller].name, purpose: "Cerebro: lee sensores y decide", library: d.controller },
  ];
  if (d.driver === "tb6612fng") rows.push({ qty: 1, item: "Módulo con TB6612FNG", purpose: "Puente H doble para los dos motores", library: "tb6612fng" });
  rows.push(
    { qty: 2, item: "Motor DC con caja reductora", purpose: `Tracción diferencial; resistencia medida: ${v(d.motorOhms)} Ω` },
    { qty: 2, item: "Rueda para el eje del motor", purpose: "Tracción" },
    { qty: 1, item: "Rueda loca o apoyo deslizante", purpose: "Tercer punto de apoyo" },
    { qty: 1, item: "Chasis", purpose: "Base donde se fija todo" },
    { qty: 1, item: `Batería: ${bat.label}`, purpose: `Motores: ${v(bat.nominal)} V nominales, ${v(bat.full)} V llena` },
    { qty: 1, item: "Interruptor general", purpose: "Cortar la energía de un solo movimiento" },
  );
  if (d.logicPower === "bateria-aparte") rows.push({ qty: 1, item: "Batería para la placa", purpose: "Alimentación separada de la lógica (revisa el rango de entrada de tu placa)" });
  if (d.lineSensors > 0) {
    rows.push(
      { qty: d.lineSensors, item: "TCRT5000", purpose: "Sensor de reflectancia para la línea", library: "tcrt5000" },
      { qty: d.lineSensors, item: "Resistencia para el emisor IR", purpose: "Limitar la corriente del LED (calcúlala: IF máx. 60 mA)" },
      { qty: d.lineSensors, item: "Resistencia de carga del fototransistor", purpose: "Convertir la corriente en voltaje para el ADC" },
    );
  }
  if (d.colorSensors > 0) rows.push({ qty: d.colorSensors, item: "Módulo TCS34725", purpose: "Distinguir colores en la pista", library: "tcs34725" });
  if (d.ultrasonic) {
    rows.push({ qty: 1, item: "HC-SR04", purpose: "Detectar obstáculos al frente", library: "hc-sr04" });
    if (d.controller === "esp32-wroom-32" && d.echoDivider) rows.push({ qty: 2, item: "Resistencia para el divisor de Echo", purpose: "Bajar 5 V a un nivel seguro para la placa" });
  }
  rows.push({ qty: 1, item: "Cables y protoboard o regleta", purpose: "Conexiones" });
  return rows;
}

function csvCell(text: string | number): string {
  const s = String(text);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function bomCsv(rows: readonly BomRow[]): string {
  const lines = [["Cantidad", "Pieza", "Para qué", "Ficha de la biblioteca"]];
  for (const r of rows) lines.push([String(r.qty), r.item, r.purpose, r.library ? `/biblioteca/${r.library}` : ""]);
  return lines.map((l) => l.map(csvCell).join(",")).join("\n") + "\n";
}

export interface TestStage {
  id: StageId;
  title: string;
  steps: string[];
  expect: string;
  links: { label: string; href: string }[];
  cites: Cite[];
}

export function testStages(d: RobotDesign): TestStage[] {
  const uno = d.controller === "arduino-uno-r3";
  const all: Record<StageId, TestStage> = {
    energia: {
      id: "energia",
      title: STAGE_TITLES.energia,
      steps: [
        "Mide con el multímetro el voltaje de cada batería y compáralo con su etiqueta.",
        "Conecta solo la placa, sin driver ni sensores.",
        uno ? "Carga el ejemplo Blink." : "Carga un programa que escriba un mensaje por el monitor serie.",
      ],
      expect: uno ? "El LED integrado (pin 13) parpadea." : "El mensaje aparece en el monitor serie.",
      links: [],
      cites: uno ? [UNO_LED_CITE] : [],
    },
    motores: {
      id: "motores",
      title: STAGE_TITLES.motores,
      steps: [
        "Levanta el robot para que las ruedas no toquen la mesa.",
        "Revisa con el multímetro que los GND estén unidos.",
        "Pon STBY en alto y prueba cada motor en un sentido con PWM bajo, luego en el otro.",
      ],
      expect: "Cada rueda gira en el sentido que pediste; si una va al revés, intercambia sus dos cables.",
      links: [
        { label: "Lección: motores y diagnóstico", href: "/lecciones/eng-motores" },
        { label: "Laboratorio de puente H", href: "/labs/puente-h" },
      ],
      cites: [],
    },
    linea: {
      id: "linea",
      title: STAGE_TITLES.linea,
      steps: [
        "Comprueba con la cámara del teléfono que los emisores IR encienden.",
        "Imprime las lecturas crudas con el sensor sobre el piso blanco y sobre la línea negra.",
        "Anota el mínimo y el máximo de cada sensor: son tu calibración.",
      ],
      expect: "Cada sensor da lecturas claramente distintas en blanco y en negro.",
      links: [{ label: "Laboratorio de reflectancia y calibración", href: "/labs/reflectancia" }],
      cites: [],
    },
    color: {
      id: "color",
      title: STAGE_TITLES.color,
      steps: ["Lee el registro ID del sensor por I²C.", "Lee R, G y B sobre blanco, negro y la marca verde, a la altura de montaje."],
      expect: "El ID vale 0x44 y la marca verde se distingue del blanco y del negro.",
      links: [{ label: "Ficha del TCS34725", href: "/biblioteca/tcs34725" }],
      cites: [TCS_ID_CITE],
    },
    ultrasonico: {
      id: "ultrasonico",
      title: STAGE_TITLES.ultrasonico,
      steps: ["Pon una caja a 20 cm del sensor, medidos con regla.", "Imprime la distancia calculada con t_eco / 58."],
      expect: "La lectura queda cerca de 20 cm y no salta entre mediciones.",
      links: [{ label: "Laboratorio de ultrasonido", href: "/labs/ultrasonido" }],
      cites: [],
    },
    pista: {
      id: "pista",
      title: STAGE_TITLES.pista,
      steps: [
        "Ajusta el controlador primero en la Arena Line.",
        "Prueba en una pista impresa con velocidad baja y alguien listo para levantar el robot.",
        "Sube la velocidad poco a poco y anota cada ajuste.",
      ],
      expect: "El robot completa la vuelta sin perder la línea.",
      links: [{ label: "Arena: seguidor de línea", href: "/arena/linea" }],
      cites: [],
    },
  };
  return stagesFor(d).map((s) => all[s]);
}

/* ------------------------------------------------------------------ Validación de datos guardados */

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;

/** Convierte datos guardados (quizá de otra versión o dañados) en un diseño válido, o null. */
export function readDesign(x: unknown): RobotDesign | null {
  if (!isObj(x)) return null;
  const pick = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
    options.includes(value as T) ? (value as T) : fallback;
  const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
  const ohms = num(x.motorOhms);
  const line = num(x.lineSensors);
  const color = num(x.colorSensors);
  if (ohms === null || line === null || color === null) return null;
  return {
    controller: pick(x.controller, ["arduino-uno-r3", "esp32-wroom-32"], DEFAULT_DESIGN.controller),
    driver: pick(x.driver, ["tb6612fng", "ninguno"], DEFAULT_DESIGN.driver),
    driverVcc: pick(x.driverVcc, ["5", "3.3"], DEFAULT_DESIGN.driverVcc),
    battery: pick(x.battery, Object.keys(BATTERIES) as BatteryId[], DEFAULT_DESIGN.battery),
    logicPower: pick(x.logicPower, ["usb", "bateria-motores", "bateria-aparte"], DEFAULT_DESIGN.logicPower),
    motorOhms: Math.min(MOTOR_OHMS_MAX, Math.max(MOTOR_OHMS_MIN, ohms)),
    lineSensors: (LINE_SENSOR_OPTIONS as readonly number[]).includes(line) ? line : DEFAULT_DESIGN.lineSensors,
    colorSensors: Math.min(COLOR_SENSOR_MAX, Math.max(0, Math.round(color))),
    colorModuleAdapted: x.colorModuleAdapted === true,
    ultrasonic: x.ultrasonic === true,
    echoDivider: x.echoDivider === true,
  };
}
