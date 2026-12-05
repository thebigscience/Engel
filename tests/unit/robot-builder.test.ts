import { describe, expect, it } from "vitest";
import { getComponent } from "@/content/components";
import { LAB_PAGES } from "@/content/lab-pages";
import { LESSONS } from "@/content/lessons";
import {
  BATTERIES,
  DEFAULT_DESIGN,
  LIMITS,
  TCS_ADDRESS_CITE,
  TCS_BUS_CITE,
  TCS_ID_CITE,
  UNO_I2C_CITE,
  UNO_LED_CITE,
  UNO_PWM_CITE,
  UNO_PWM_PINS,
  UNO_SERIAL_CITE,
  billOfMaterials,
  bomCsv,
  checkDesign,
  pinPlan,
  readDesign,
  startCurrent,
  stagesFor,
  testStages,
  verdictOf,
  wiring,
  type Cite,
  type RobotDesign,
} from "@/lib/builder/design";
import {
  INITIAL_STATE,
  MAX_ROBOTS,
  ROBOTS_KEY,
  activeRobot,
  addRobot,
  createRobotStore,
  nextName,
  parseState,
  removeActive,
  selectRobot,
  updateActive,
} from "@/lib/builder/robots";

const design = (o: Partial<RobotDesign>): RobotDesign => ({ ...DEFAULT_DESIGN, ...o });
const ids = (d: RobotDesign) => checkDesign(d).map((i) => i.id);
const specValue = (c: Cite) => getComponent(c.component)?.specs.find((s) => s.label === c.spec)?.value;

describe("Datos citados del constructor", () => {
  it("cada límite cita un dato que existe en la biblioteca y contiene el número", () => {
    for (const [key, limit] of Object.entries(LIMITS)) {
      const text = specValue(limit.cite);
      expect(text, `${key}: ${limit.cite.component} / ${limit.cite.spec}`).toBeDefined();
      expect(text!.replace(/,/g, "."), key).toContain(String(limit.value));
    }
  });

  it("las demás citas existen y los pines PWM coinciden con la ficha del UNO", () => {
    for (const c of [UNO_PWM_CITE, UNO_I2C_CITE, UNO_SERIAL_CITE, TCS_ADDRESS_CITE, TCS_BUS_CITE, TCS_ID_CITE, UNO_LED_CITE]) {
      expect(specValue(c), `${c.component} / ${c.spec}`).toBeDefined();
    }
    const pwm = specValue(UNO_PWM_CITE)!;
    for (const p of UNO_PWM_PINS) expect(pwm).toContain(`D${p}`);
    expect(specValue(UNO_I2C_CITE)).toMatch(/SDA en A4.*SCL en A5/);
    expect(specValue(TCS_ID_CITE)).toContain("0x44");
  });

  it("cada comprobación cita datos que existen y enlaza a páginas que existen", () => {
    const pages = new Set([...LAB_PAGES.map((p) => `/labs/${p.id}`), ...LESSONS.map((l) => `/lecciones/${l.id}`), "/biblioteca/tcs34725", "/arena/linea"]);
    const designs: RobotDesign[] = [
      DEFAULT_DESIGN,
      design({ driver: "ninguno" }),
      design({ battery: "lipo4s", motorOhms: 2 }),
      design({ controller: "esp32-wroom-32", ultrasonic: true, colorSensors: 2, lineSensors: 0 }),
      design({ colorSensors: 1, lineSensors: 8, logicPower: "bateria-motores", battery: "aa4" }),
    ];
    for (const d of designs) {
      for (const issue of checkDesign(d)) {
        for (const c of issue.cites) expect(specValue(c), `${issue.id}: ${c.spec}`).toBeDefined();
        if (issue.link) expect(pages.has(issue.link.href), `${issue.id} → ${issue.link.href}`).toBe(true);
      }
      for (const stage of testStages(d)) for (const l of stage.links) expect(pages.has(l.href), `${stage.id} → ${l.href}`).toBe(true);
    }
  });
});

describe("Comprobaciones de compatibilidad", () => {
  it("el diseño inicial está listo para armar", () => {
    expect(checkDesign(DEFAULT_DESIGN)).toEqual([]);
    expect(verdictOf(checkDesign(DEFAULT_DESIGN))).toBe("listo");
  });

  it("baterías: nominal y llena por química; 4S supera VM máximo", () => {
    expect(BATTERIES.lipo2s).toMatchObject({ nominal: 7.4, full: 8.4 });
    expect(BATTERIES.lipo4s.full).toBeCloseTo(16.8, 9);
    expect(BATTERIES.aa4).toMatchObject({ nominal: 6, full: 6 });
    expect(ids(design({ battery: "lipo4s", motorOhms: 20 }))).toContain("vm-maximo");
    expect(ids(design({ battery: "lipo3s", motorOhms: 20 }))).not.toContain("vm-maximo");
  });

  it("corriente de arranque: aviso sobre el promedio y error sobre el pico", () => {
    expect(startCurrent(design({ motorOhms: 4 }))).toBeCloseTo(2.1, 9);
    expect(ids(design({ motorOhms: 4 }))).toContain("arranque-promedio");
    expect(ids(design({ motorOhms: 2 }))).toContain("arranque-pico");
    expect(verdictOf(checkDesign(design({ motorOhms: 2 })))).toBe("con-errores");
    // Sin driver no se evalúa la corriente del driver: el error es otro.
    expect(ids(design({ driver: "ninguno", motorOhms: 2 }))).toEqual(["sin-driver"]);
  });

  it("niveles lógicos: ESP32 con Vcc del driver a 5 V no da el alto", () => {
    expect(ids(design({ controller: "esp32-wroom-32", driverVcc: "5" }))).toContain("driver-nivel");
    expect(ids(design({ controller: "esp32-wroom-32", driverVcc: "3.3" }))).not.toContain("driver-nivel");
    expect(ids(design({ driverVcc: "3.3" }))).toContain("driver-vcc-bajo");
  });

  it("alimentación de la placa: USB, batería compartida y rango del UNO", () => {
    expect(ids(design({ logicPower: "usb" }))).toEqual(["logica-usb"]);
    expect(ids(design({ logicPower: "bateria-motores" }))).toEqual(["logica-compartida"]);
    expect(ids(design({ logicPower: "bateria-motores", battery: "aa4", motorOhms: 20 }))).toEqual(["uno-vin"]);
    expect(checkDesign(design({ logicPower: "bateria-motores", battery: "aa4", motorOhms: 20 }))[0]!.severity).toBe("aviso");
  });

  it("sensores: sin línea, uno solo, entradas analógicas y color con el UNO", () => {
    expect(ids(design({ lineSensors: 0 }))).toContain("sin-linea");
    expect(ids(design({ lineSensors: 1 }))).toContain("un-sensor");
    expect(ids(design({ lineSensors: 6 }))).not.toContain("pines-analogicos");
    expect(ids(design({ lineSensors: 8 }))).toContain("pines-analogicos");
    expect(ids(design({ lineSensors: 5, colorSensors: 1, colorModuleAdapted: true }))).toContain("pines-analogicos");
    expect(ids(design({ lineSensors: 4, colorSensors: 1, colorModuleAdapted: true }))).toEqual([]);
    expect(ids(design({ lineSensors: 4, colorSensors: 1 }))).toContain("color-nivel");
    expect(ids(design({ lineSensors: 4, colorSensors: 2, colorModuleAdapted: true }))).toEqual(["color-direccion"]);
  });

  it("ultrasónico: el ESP32 necesita divisor en Echo; el UNO no", () => {
    const esp = design({ controller: "esp32-wroom-32", driverVcc: "3.3", ultrasonic: true });
    expect(ids(esp)).toContain("echo-nivel");
    expect(ids({ ...esp, echoDivider: true })).not.toContain("echo-nivel");
    expect(ids(design({ ultrasonic: true }))).toEqual([]);
  });

  it("los errores van primero", () => {
    const severities = checkDesign(design({ controller: "esp32-wroom-32", lineSensors: 1, colorSensors: 2, ultrasonic: true })).map((i) => i.severity);
    expect(severities).toEqual([...severities].sort((a, b) => ["error", "aviso", "dato"].indexOf(a) - ["error", "aviso", "dato"].indexOf(b)));
  });
});

describe("Pines, cableado, materiales y pruebas", () => {
  it("el plan de pines del UNO no repite pines, deja D0 y D1 libres y pone PWMA/PWMB en pines con PWM", () => {
    const plan = pinPlan(design({ ultrasonic: true, colorSensors: 1, colorModuleAdapted: true, lineSensors: 4 }))!;
    const pins = plan.assignments.map((a) => a.pin);
    expect(new Set(pins).size).toBe(pins.length);
    expect(pins).not.toContain("D0");
    expect(pins).not.toContain("D1");
    for (const s of ["PWMA", "PWMB"]) {
      const pin = Number(plan.assignments.find((a) => a.signal === s)!.pin.slice(1));
      expect((UNO_PWM_PINS as readonly number[]).includes(pin), s).toBe(true);
    }
    expect(plan.assignments.filter((a) => a.signal === "SDA" || a.signal === "SCL").map((a) => a.pin)).toEqual(["A4", "A5"]);
    expect(plan.missingAnalog).toBe(0);
    expect(pinPlan(design({ controller: "esp32-wroom-32" }))).toBeNull();
  });

  it("el cableado usa los pines del plan y une todos los GND", () => {
    const d = design({ ultrasonic: true });
    const rows = wiring(d);
    const plan = pinPlan(d)!;
    const pwma = plan.assignments.find((a) => a.signal === "PWMA")!.pin;
    expect(rows).toContainEqual(expect.objectContaining({ from: `${pwma} del UNO`, to: "PWMA del TB6612FNG" }));
    expect(rows.filter((r) => r.to === "GND común").length).toBeGreaterThanOrEqual(3);
    expect(new Set(rows.map((r) => r.stage))).toEqual(new Set(["energia", "motores", "linea", "ultrasonico"]));
  });

  it("materiales: cantidades según el diseño y CSV con comillas cuando hace falta", () => {
    const bom = billOfMaterials(design({ lineSensors: 3, ultrasonic: true, controller: "esp32-wroom-32", echoDivider: true }));
    expect(bom.find((r) => r.item === "TCRT5000")?.qty).toBe(3);
    expect(bom.some((r) => r.item === "Resistencia para el divisor de Echo")).toBe(true);
    expect(bom.find((r) => r.library === "esp32-wroom-32")).toBeDefined();
    for (const r of bom) if (r.library) expect(getComponent(r.library), r.library).toBeDefined();
    const csv = bomCsv([{ qty: 1, item: 'Cable "rojo"', purpose: "a, b" }]);
    expect(csv).toBe('Cantidad,Pieza,Para qué,Ficha de la biblioteca\n1,"Cable ""rojo""","a, b",\n');
  });

  it("las etapas de prueba siguen al diseño", () => {
    expect(stagesFor(DEFAULT_DESIGN)).toEqual(["energia", "motores", "linea", "pista"]);
    expect(stagesFor(design({ colorSensors: 1, ultrasonic: true }))).toEqual(["energia", "motores", "linea", "color", "ultrasonico", "pista"]);
    expect(testStages(design({ colorSensors: 1 })).find((s) => s.id === "color")!.expect).toContain("0x44");
  });

  it("los datos guardados se leen con límites y se rechazan si faltan números", () => {
    expect(readDesign({ ...DEFAULT_DESIGN, motorOhms: 1000, colorSensors: 7, lineSensors: 7, battery: "nuclear" })).toMatchObject({
      motorOhms: 100,
      colorSensors: 2,
      lineSensors: DEFAULT_DESIGN.lineSensors,
      battery: DEFAULT_DESIGN.battery,
    });
    expect(readDesign({ controller: "arduino-uno-r3" })).toBeNull();
    expect(readDesign("x")).toBeNull();
  });
});

describe("Mis robots (almacenamiento local)", () => {
  function memoryStorage(initial: string | null = null) {
    const data = new Map<string, string>();
    if (initial !== null) data.set(ROBOTS_KEY, initial);
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data };
  }

  it("sin datos empieza con un robot; con datos dañados avisa", () => {
    expect(parseState(null)).toEqual(INITIAL_STATE);
    expect(parseState("{no json").damaged).toBe(true);
    const mixed = parseState(JSON.stringify({ robots: [{ id: "a", name: "A", updatedAt: "x", design: DEFAULT_DESIGN, testsDone: ["energia", "volar"] }, { id: 3 }], activeId: "zz" }));
    expect(mixed.robots.map((r) => r.id)).toEqual(["a"]);
    expect(mixed.robots[0]!.testsDone).toEqual(["energia"]);
    expect(mixed.activeId).toBe("a");
    expect(mixed.damaged).toBe(true);
  });

  it("crear, editar, seleccionar y eliminar robots", () => {
    let s = addRobot(INITIAL_STATE, nextName(INITIAL_STATE), "b", new Date(1));
    expect(s.activeId).toBe("b");
    expect(activeRobot(s).name).toBe("Robot 2");
    s = updateActive(s, { name: "Rayo", design: { ...DEFAULT_DESIGN, ultrasonic: true } });
    expect(activeRobot(s)).toMatchObject({ name: "Rayo", design: { ultrasonic: true } });
    s = selectRobot(s, "inicial");
    expect(activeRobot(s).name).toBe("Mi primer robot");
    s = removeActive(s);
    expect(s.robots.map((r) => r.id)).toEqual(["b"]);
    expect(removeActive(s).robots).toHaveLength(1);
    let full = INITIAL_STATE;
    for (let i = 0; i < MAX_ROBOTS + 3; i++) full = addRobot(full, "x", `id${i}`);
    expect(full.robots).toHaveLength(MAX_ROBOTS);
  });

  it("el almacén guarda, avisa a los suscriptores y sobrevive a un almacenamiento bloqueado", () => {
    const storage = memoryStorage();
    const store = createRobotStore(() => storage);
    let calls = 0;
    const off = store.subscribe(() => calls++);
    store.set(updateActive(store.snapshot(), { name: "Guardado" }));
    expect(calls).toBe(1);
    expect(parseState(storage.data.get(ROBOTS_KEY)!).robots[0]!.name).toBe("Guardado");
    expect(createRobotStore(() => storage).snapshot().robots[0]!.name).toBe("Guardado");
    off();

    const blocked = createRobotStore(() => ({
      getItem: () => null,
      setItem: () => {
        throw new Error("cuota");
      },
    }));
    blocked.set(updateActive(blocked.snapshot(), { name: "Solo en memoria" }));
    expect(blocked.persisted()).toBe(false);
    expect(blocked.snapshot().robots[0]!.name).toBe("Solo en memoria");
  });
});
