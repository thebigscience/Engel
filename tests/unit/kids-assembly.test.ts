import { describe, expect, it } from "vitest";
import {
  EMPTY_ROBOT,
  GUIDED_ORDER,
  PARTS,
  adultNotes,
  canPlace,
  complete,
  connect,
  designOf,
  missingFor,
  nextGuided,
  place,
  readKidsRobot,
  remove,
  runTest,
  setController,
  wiresOf,
  type KidsRobot,
} from "@/lib/robot3d/kids-assembly";

const full = (): KidsRobot => {
  let r = EMPTY_ROBOT;
  for (const id of GUIDED_ORDER) r = place(r, id);
  for (const w of ["energia", "motores", "linea"] as const) r = connect(r, w);
  return r;
};

describe("ensamblaje del robot Kids", () => {
  it("el orden guiado incluye cada pieza una vez y respeta las dependencias", () => {
    expect(new Set(GUIDED_ORDER).size).toBe(PARTS.length);
    let r = EMPTY_ROBOT;
    for (const id of GUIDED_ORDER) {
      expect(missingFor(r, id), id).toEqual([]);
      r = place(r, id);
    }
    expect(nextGuided(r)).toBeNull();
  });

  it("no deja poner una rueda sin su motor ni la placa sin separadores", () => {
    const r = place(EMPTY_ROBOT, "chasis");
    expect(canPlace(r, "rueda-izq")).toBe(false);
    expect(missingFor(r, "rueda-izq")).toEqual(["motor-izq"]);
    expect(missingFor(r, "controlador")).toEqual(["soportes"]);
    expect(place(r, "rueda-izq")).toBe(r);
  });

  it("quitar una pieza quita lo que depende de ella y sus cables", () => {
    const r = remove(full(), "motor-izq");
    expect(r.placed).not.toContain("rueda-izq");
    expect(r.wired).not.toContain("motores");
    expect(r.wired).toContain("energia");
  });

  it("las pruebas explican qué falta: primero piezas, luego cables", () => {
    let r = EMPTY_ROBOT;
    for (const id of GUIDED_ORDER) r = place(r, id);
    const noWires = runTest(r, "motores");
    expect(noWires.ok).toBe(false);
    expect(noWires.message).toMatch(/cables de energía y cables de los motores/);
    expect(runTest(EMPTY_ROBOT, "equilibrio").message).toMatch(/^Falta colocar: chasis/);
    expect(runTest(full(), "pista").ok).toBe(true);
    expect(complete(full())).toBe(true);
  });

  it("los cables salen del generador citado: UNO con pines, ESP32 sin inventarlos", () => {
    const uno = wiresOf(full(), "motores").map((w) => `${w.from} → ${w.to}`);
    expect(uno.some((w) => /^D\d+ del UNO → PWMA del TB6612FNG$/.test(w))).toBe(true);
    const esp = setController(full(), "esp32-wroom-32");
    expect(esp.wired).toEqual([]);
    const espWires = wiresOf(esp, "motores").map((w) => w.from);
    expect(espWires.some((f) => /^D\d+/.test(f))).toBe(false);
    expect(espWires).toContain("GPIO de salida de la placa (PWM)");
    expect(designOf(esp).driverVcc).toBe("3.3");
  });

  it("el diseño Kids usa pilas AA, no LiPo, y no tiene errores en el verificador", () => {
    for (const controller of ["arduino-uno-r3", "esp32-wroom-32"] as const) {
      expect(designOf({ controller }).battery).toBe("aa6");
      expect(adultNotes({ ...EMPTY_ROBOT, controller }).filter((i) => i.severity === "error")).toEqual([]);
    }
  });

  it("lee lo guardado y vuelve a aplicar las reglas", () => {
    expect(readKidsRobot(null)).toBeNull();
    expect(readKidsRobot({ placed: "x", wired: [] })).toBeNull();
    // Orden invertido y piezas desconocidas: se acepta lo válido.
    const r = readKidsRobot({ controller: "esp32-wroom-32", placed: ["rueda-izq", "motor-izq", "chasis", "cohete"], wired: ["linea", "motores"] })!;
    expect(r.controller).toBe("esp32-wroom-32");
    expect(new Set(r.placed)).toEqual(new Set(["chasis", "motor-izq", "rueda-izq"]));
    expect(r.wired).toEqual([]);
  });
});

describe("modo guiado de Mi robot (primaria): una cosa por vez", () => {
  it("recorre piezas, luego cables, luego pruebas y termina listo", async () => {
    const { BENCH_TESTS, EMPTY_ROBOT, GUIDED_ORDER, WIRE_ORDER, connect, guidedStage, place, runTest } = await import("@/lib/robot3d/kids-assembly");
    let r = EMPTY_ROBOT;
    const seen: string[] = [];
    for (let i = 0; i < GUIDED_ORDER.length; i++) {
      const g = guidedStage(r, []);
      expect(g.stage).toBe("piezas");
      if (g.stage !== "piezas") return;
      expect(g.step).toBe(i + 1);
      seen.push(g.part);
      r = place(r, g.part);
    }
    expect(seen).toEqual([...GUIDED_ORDER]);
    for (const w of WIRE_ORDER) {
      const g = guidedStage(r, []);
      expect(g).toMatchObject({ stage: "cables", wire: w });
      r = connect(r, w);
    }
    const passed: (typeof BENCH_TESTS)[number][] = [];
    for (const t of BENCH_TESTS) {
      expect(guidedStage(r, passed)).toMatchObject({ stage: "pruebas", test: t });
      expect(runTest(r, t).ok).toBe(true);
      passed.push(t);
    }
    expect(guidedStage(r, passed)).toEqual({ stage: "listo" });
  });

  it("una prueba que ya pasó vuelve a pedirse si el robot cambió y ya no pasa", async () => {
    const { BENCH_TESTS, EMPTY_ROBOT, GUIDED_ORDER, WIRE_ORDER, connect, disconnect, guidedStage, place } = await import("@/lib/robot3d/kids-assembly");
    let r = EMPTY_ROBOT;
    for (const p of GUIDED_ORDER) r = place(r, p);
    for (const w of WIRE_ORDER) r = connect(r, w);
    expect(guidedStage(r, BENCH_TESTS)).toEqual({ stage: "listo" });
    r = disconnect(r, "linea");
    expect(guidedStage(r, BENCH_TESTS)).toMatchObject({ stage: "cables", wire: "linea" });
  });
});
