// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN, pinPlan } from "@/lib/builder/design";
import { EXAMPLE_PROGRAMS, LINE_SENSORS, PINS, cppString, generateSketch, validateProgram, type ArduinoProgram } from "@/lib/codegen/arduino";
import { CompileError, compileSketch, compilerAvailability } from "@/lib/codegen/compile-server";
import { checkSketch, sanitizeCompilerOutput, stripCommentsAndStrings } from "@/lib/codegen/sketch-guard";
import { TB6612_TRUTH_TABLE } from "@/content/components";

const balanced = (s: string) => {
  let depth = 0;
  for (const ch of stripCommentsAndStrings(s)) {
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (depth < 0) return false;
  }
  return depth === 0;
};

describe("bloques → C++ de Arduino", () => {
  it("usa exactamente los pines del constructor de robots", () => {
    const plan = pinPlan(DEFAULT_DESIGN)!;
    for (const [signal, value] of Object.entries(PINS)) {
      expect(`D${value}`).toBe(plan.assignments.find((a) => a.signal === signal)!.pin);
    }
    expect(LINE_SENSORS).toEqual(plan.assignments.filter((a) => a.module === "linea").map((a) => a.pin));
    const sketch = generateSketch({ setup: [], loop: [] });
    expect(sketch).toContain(`const int PWMA = ${PINS.PWMA};`);
    expect(sketch).toContain(`const int SENSOR_LINEA[${LINE_SENSORS.length}] = {${LINE_SENSORS.join(", ")}};`);
  });

  it("los niveles de IN1/IN2 coinciden con la tabla de verdad del TB6612FNG", () => {
    const row = (mode: string) => TB6612_TRUTH_TABLE.find((r) => r.mode.startsWith(mode) && r.pwm !== "L")!;
    const sketch = generateSketch({ setup: [], loop: [] });
    expect(row("Horario")).toMatchObject({ in1: "H", in2: "L" });
    expect(row("Antihorario")).toMatchObject({ in1: "L", in2: "H" });
    expect(row("Paro")).toMatchObject({ in1: "L", in2: "L" });
    expect(row("Freno corto")).toMatchObject({ in1: "H", in2: "H" });
    expect(sketch).toMatch(/if \(velocidad > 0\) \{\n {4}digitalWrite\(in1, HIGH\);\n {4}digitalWrite\(in2, LOW\);/);
    expect(sketch).toMatch(/else if \(velocidad < 0\) \{\n {4}digitalWrite\(in1, LOW\);\n {4}digitalWrite\(in2, HIGH\);/);
    expect(sketch).toMatch(/void frenar\(\) \{\n {2}digitalWrite\(AIN1, HIGH\);\n {2}digitalWrite\(AIN2, HIGH\);/);
    expect(sketch).toContain("digitalWrite(STBY, HIGH);");
  });

  it("genera bloques anidados, limita valores y produce llaves balanceadas", () => {
    const p: ArduinoProgram = {
      setup: [{ op: "imprimir", texto: 'Hola "robot" \\ ??=' }],
      loop: [
        { op: "repetir", veces: 3, cuerpo: [{ op: "repetir", veces: 2, cuerpo: [{ op: "led", encendido: true }] }] },
        { op: "si-sensor", sensor: 1, comparador: "<", umbral: 5000, entonces: [{ op: "motores", izquierdo: 999, derecho: -999 }], sino: [] },
        { op: "esperar", ms: -5 },
      ],
    };
    const s = generateSketch(p);
    expect(s).toContain('Serial.println("Hola \\"robot\\" \\\\ ?\\?=");');
    expect(s).toContain("for (int i0 = 0; i0 < 3; i0++) {");
    expect(s).toContain("for (int i1 = 0; i1 < 2; i1++) {");
    expect(s).toContain("if (leerLinea(1) < 1023) {");
    expect(s).toContain("motores(255, -255);");
    expect(s).toContain("delay(0);");
    expect(s).not.toContain("} else {\n  }");
    expect(balanced(s)).toBe(true);
    expect(checkSketch(s)).toEqual({ ok: true, problems: [] });
  });

  it("los programas de ejemplo son válidos y pasan el filtro del compilador", () => {
    for (const ex of EXAMPLE_PROGRAMS) {
      expect(validateProgram(ex.program), ex.id).toEqual([]);
      const s = generateSketch(ex.program);
      expect(balanced(s), ex.id).toBe(true);
      expect(checkSketch(s).ok, ex.id).toBe(true);
    }
  });

  it("valida sensores inexistentes y anidamiento excesivo", () => {
    const deep = (n: number): ArduinoProgram["loop"] => (n === 0 ? [] : [{ op: "repetir", veces: 2, cuerpo: deep(n - 1) }]);
    expect(validateProgram({ setup: [], loop: [{ op: "imprimir-sensor", sensor: 9 }] })[0]).toMatch(/El sensor 9 no existe/);
    expect(validateProgram({ setup: [], loop: deep(6) }).join(" ")).toMatch(/anidados más de 4 niveles/);
  });

  it("las cadenas de C++ no admiten saltos de línea ni caracteres de control", () => {
    expect(cppString("a\nb\u0000c")).toBe('"abc"');
    expect(cppString("x".repeat(100))).toHaveLength(62);
  });
});

describe("filtro del sketch antes de compilar", () => {
  const bad: [string, RegExp][] = [
    ['#include "/etc/passwd"\nvoid setup(){} void loop(){}', /solo se permite #include/],
    ["#include </etc/passwd>\nvoid setup(){} void loop(){}", /solo se permite #include/],
    ["#include <EEPROM.h>\nvoid setup(){} void loop(){}", /solo se permite #include/],
    ['#define F "/etc/hosts"\n#include F\nvoid setup(){} void loop(){}', /solo se permite #include/],
    ['#\\\ninclude "x"\nvoid setup(){} void loop(){}', /solo se permite #include/],
    ['# /* c */ include "x"\nvoid setup(){}', /solo se permite #include/],
    ['%:include "x"\nvoid setup(){}', /dígrafo/],
    ['??=include "x"\nvoid setup(){}', /trigrafos/],
    ['#pragma GCC dependency "/etc/passwd"\nvoid setup(){}', /#pragma no está permitida/],
    ['void setup(){ asm(".incbin \\"/etc/passwd\\""); }', /«asm»/],
    ['void setup(){ __asm__ volatile("nop"); }', /«__asm__»/],
    ['_Pragma("GCC dependency \\"/etc/passwd\\"")\nvoid setup(){}', /«_Pragma»/],
    ['#if __has_include("/etc/passwd")\n#endif', /«__has_include»/],
    ["#define P(a,b) a##b\nvoid setup(){}", /##/],
    ['const char* s = R"(x)";', /crudos/],
    ["#line 1 \"x\"\nvoid setup(){}", /#line no está permitida/],
    ["void setup(){ Serial.println(__FILE__); }", /«__FILE__»/],
  ];
  it.each(bad)("rechaza %j", (src, why) => {
    const r = checkSketch(src);
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toMatch(why);
  });

  it("acepta includes de la lista y menciones inofensivas en cadenas y comentarios", () => {
    const ok = [
      "#include <Servo.h>",
      "#include <Wire.h> // bus I2C",
      "#define VEL 120",
      "#ifdef VEL",
      "#endif",
      '// asm y #pragma en un comentario no cuentan',
      'void setup() { Serial.println("#include <x> asm ##"); }',
      "void loop() { char c = '#'; }",
    ].join("\n");
    expect(checkSketch(ok)).toEqual({ ok: true, problems: [] });
  });

  it("limita el tamaño", () => {
    expect(checkSketch("// x\n".repeat(700)).problems.join(" ")).toMatch(/máximo es 600/);
    expect(checkSketch("x".repeat(20_001)).problems.join(" ")).toMatch(/máximo es 20000/);
  });

  it("quita las rutas del servidor de la salida del compilador", () => {
    const tmp = "C:\\Users\\alguien\\AppData\\Local\\Temp\\ra-sketch-abc";
    const out = sanitizeCompilerOutput(`${tmp}\\sketch\\sketch.ino:3:1: error: x\nC:/Users/alguien/AppData/Local/Arduino15/packages/arduino/hardware/avr/1.8.6/cores/arduino/main.cpp:43: note`, tmp);
    expect(out).not.toMatch(/alguien/);
    expect(out).toContain("sketch.ino:3:1: error: x");
    expect(out).toContain("…/main.cpp:43: note");
  });
});

describe("servicio de compilación", () => {
  it("sin ARDUINO_CLI_ENABLE=1 se declara no disponible y no compila", async () => {
    const prev = process.env.ARDUINO_CLI_ENABLE;
    delete process.env.ARDUINO_CLI_ENABLE;
    try {
      expect(compilerAvailability()).toMatchObject({ available: false });
      await expect(compileSketch(generateSketch(EXAMPLE_PROGRAMS[0]!.program), "arduino:avr:uno")).rejects.toMatchObject({ status: 503 });
      await expect(compileSketch("", "arduino:avr:uno")).rejects.toBeInstanceOf(CompileError);
    } finally {
      if (prev !== undefined) process.env.ARDUINO_CLI_ENABLE = prev;
    }
  });

  // Prueba de integración real: solo corre donde arduino-cli y el núcleo arduino:avr están
  // instalados y ARDUINO_CLI_ENABLE=1. Si no, se reporta como omitida (no como aprobada).
  const enabled = process.env.ARDUINO_CLI_ENABLE === "1" && compilerAvailability().available;
  it.skipIf(!enabled)("compila de verdad los programas de ejemplo con arduino-cli", async () => {
    for (const ex of EXAMPLE_PROGRAMS) {
      const r = await compileSketch(generateSketch(ex.program), "arduino:avr:uno");
      expect(r.ok, `${ex.id}\n${r.output}`).toBe(true);
      expect(r.summary).toMatch(/Sketch uses \d+ bytes/);
    }
  }, 600_000);
});
