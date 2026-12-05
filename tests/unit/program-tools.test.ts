/**
 * F4-EXPORT (archivos de programa) y F4-SERIAL (monitor serie del robot virtual).
 * Los valores esperados se escriben a mano a partir de la semántica del C++ generado.
 */
import { describe, expect, it } from "vitest";
import { EXAMPLE_PROGRAMS, LINE_SENSORS, MAX_BLOCKS, generateSketch, type ArduinoProgram } from "@/lib/codegen/arduino";
import { PROGRAM_FORMAT, parseProgramFile, programSlug, programToFile } from "@/lib/codegen/program-file";
import { MAX_SERIAL_LINES, MAX_ZERO_TIME_LOOPS, lineTransmitMs, runVirtual, serialText, stamp } from "@/lib/codegen/virtual-run";

const example = (id: string) => EXAMPLE_PROGRAMS.find((e) => e.id === id)!.program;
const file = (program: unknown, extra: Record<string, unknown> = {}) => JSON.stringify({ format: PROGRAM_FORMAT, version: 1, program, ...extra });

describe("archivos de programa", () => {
  it("guardar y abrir devuelve el mismo programa y el mismo C++", () => {
    for (const e of EXAMPLE_PROGRAMS) {
      const back = parseProgramFile(programToFile(e.program, e.label));
      expect(back.ok).toBe(true);
      if (!back.ok) continue;
      expect(back.program).toEqual(e.program);
      expect(back.name).toBe(e.label);
      expect(generateSketch(back.program)).toBe(generateSketch(e.program));
    }
  });

  it("el nombre de archivo es apto para el Arduino IDE", () => {
    expect(programSlug("Seguidor de línea con dos sensores")).toBe("seguidor_de_linea_con_dos_sensores");
    expect(programSlug("../../etc/passwd")).toBe("etc_passwd");
    expect(programSlug("¿?")).toBe("programa");
  });

  it("rechaza otro formato, otra versión y JSON roto", () => {
    expect(parseProgramFile("{").ok).toBe(false);
    expect(parseProgramFile(JSON.stringify({ format: "otra", version: 1, program: { setup: [], loop: [] } })).ok).toBe(false);
    expect(parseProgramFile(file({ setup: [], loop: [] }, { version: 9 })).ok).toBe(false);
  });

  it("rechaza bloques desconocidos, tipos y rangos fuera del editor", () => {
    const bad: unknown[] = [
      { op: "digitalWrite", pin: 13 },
      { op: "motores", izquierdo: 300, derecho: 0 },
      { op: "motores", izquierdo: "100", derecho: 0 },
      { op: "esperar", ms: 1.5 },
      { op: "led", encendido: "sí" },
      { op: "imprimir", texto: "x".repeat(61) },
      { op: "imprimir-sensor", sensor: LINE_SENSORS.length + 1 },
      { op: "si-sensor", sensor: 1, comparador: "==", umbral: 10, entonces: [], sino: [] },
      { op: "repetir", veces: 0, cuerpo: [] },
    ];
    for (const b of bad) expect(parseProgramFile(file({ setup: [], loop: [b] })).ok, JSON.stringify(b)).toBe(false);
  });

  it("no copia propiedades extra de un bloque", () => {
    const r = parseProgramFile(file({ setup: [], loop: [{ op: "detener", __proto__x: 1, codigo: "system()" }] }));
    expect(r.ok && r.program.loop[0]).toEqual({ op: "detener" });
  });

  it("rechaza anidamiento excesivo y demasiados bloques", () => {
    let deep: unknown = { op: "detener" };
    for (let i = 0; i < 6; i++) deep = { op: "repetir", veces: 1, cuerpo: [deep] };
    expect(parseProgramFile(file({ setup: [], loop: [deep] })).ok).toBe(false);
    const many = Array.from({ length: MAX_BLOCKS + 1 }, () => ({ op: "detener" }));
    expect(parseProgramFile(file({ setup: [], loop: many })).ok).toBe(false);
  });
});

describe("monitor serie del robot virtual", () => {
  const all = (v: number) => LINE_SENSORS.map(() => v);

  it("parpadeo: setup imprime una vez; el LED y los motores cambian cada segundo", () => {
    const r = runVirtual(example("parpadeo"), all(0), 3500);
    expect(r.serial).toEqual([{ t: 0, text: "Robot listo" }]);
    expect(r.led).toEqual([
      { t: 0, on: true },
      { t: 1000, on: false },
      { t: 2000, on: true },
      { t: 3000, on: false },
    ]);
    expect(r.motors.map((m) => [m.t, m.izquierdo, m.derecho, m.modo])).toEqual([
      [0, 150, 150, "marcha"],
      [1000, 0, 0, "libre"],
      [2000, 150, 150, "marcha"],
      [3000, 0, 0, "libre"],
    ]);
    expect(r.loops).toBe(1);
    expect(r.endedAt).toBe(3500);
    expect(r.stop).toBe("tiempo");
  });

  it("calibrar: una lectura del sensor 3 cada 200 ms", () => {
    const readings = [100, 200, 873, 400, 500];
    const r = runVirtual(example("calibrar"), readings, 1000);
    expect(r.serial.map((l) => [l.t, l.text])).toEqual([
      [0, "Lecturas del sensor 3 (centro)"],
      [0, "873"],
      [200, "873"],
      [400, "873"],
      [600, "873"],
      [800, "873"],
    ]);
  });

  it("seguidor: la rama depende de las lecturas, igual que el if del C++", () => {
    const run = (s2: number, s4: number) => runVirtual(example("seguidor"), [0, s2, 0, s4, 0], 100).motors.at(-1)!;
    expect(run(700, 0)).toMatchObject({ izquierdo: 60, derecho: 160 }); // sensor 2 sobre la línea: gira a la izquierda
    expect(run(0, 700)).toMatchObject({ izquierdo: 160, derecho: 60 });
    expect(run(0, 0)).toMatchObject({ izquierdo: 140, derecho: 140 });
    expect(run(600, 0)).toMatchObject({ izquierdo: 140, derecho: 140 }); // 600 > 600 es falso
  });

  it("un loop sin esperas se detiene y lo dice", () => {
    const p: ArduinoProgram = { setup: [], loop: [{ op: "motores", izquierdo: 100, derecho: 100 }] };
    const r = runVirtual(p, all(0), 5000);
    expect(r.stop).toBe("sin-espera");
    expect(r.loops).toBe(MAX_ZERO_TIME_LOOPS);
    expect(r.endedAt).toBe(0);
  });

  it("la salida serie está acotada", () => {
    const p: ArduinoProgram = { setup: [], loop: [{ op: "imprimir", texto: "x" }, { op: "esperar", ms: 1 }] };
    const r = runVirtual(p, all(0), 60_000);
    expect(r.stop).toBe("lineas");
    expect(r.serial).toHaveLength(MAX_SERIAL_LINES);
  });

  it("repetir anidado enorme no congela: tope de pasos", () => {
    const nest = (body: ArduinoProgram["loop"]): ArduinoProgram["loop"] => [{ op: "repetir", veces: 1000, cuerpo: body }];
    const p: ArduinoProgram = { setup: nest(nest(nest([{ op: "led", encendido: true }]))), loop: [] };
    expect(runVirtual(p, all(0), 1000).stop).toBe("pasos");
  });

  it("frenar es freno corto, distinto del paro libre", () => {
    const p: ArduinoProgram = { setup: [{ op: "motores", izquierdo: 80, derecho: 80 }, { op: "esperar", ms: 10 }, { op: "frenar" }], loop: [{ op: "esperar", ms: 100 }] };
    expect(runVirtual(p, all(0), 50).motors.at(-1)).toEqual({ t: 10, izquierdo: 0, derecho: 0, modo: "freno" });
  });

  it("el texto impreso es el mismo que deja el literal de C++ (sin caracteres de control)", () => {
    expect(serialText('Hola\n"mundo"')).toBe('Hola"mundo"');
  });

  it("marca de tiempo y tiempo de transmisión a 9600 baudios", () => {
    expect(stamp(0)).toBe("00:00:00.000");
    expect(stamp(3_723_045)).toBe("01:02:03.045");
    // «Robot listo» = 11 caracteres + \r\n = 13 caracteres × 10 bits / 9600 = 13.54 ms
    expect(lineTransmitMs("Robot listo")).toBeCloseTo(13.5417, 3);
  });
});
