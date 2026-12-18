/**
 * Unidades Line 0 (diagnóstico), Line 10 (competición) y Maze 4 (Raspberry Pi): cada respuesta
 * numérica se recalcula aquí con su fórmula, y las lecciones pasan el validador y ocupan su unidad.
 */
import { describe, expect, it } from "vitest";
import { getLesson, LESSONS, lessonsForUnit, unitStatus } from "@/content/lessons";
import { ROUTES } from "@/content/routes";
import { validateLesson } from "@/lib/lessons/validate";
import type { NumericBlock } from "@/lib/lessons/types";

const IDS = ["eng-diagnostico-fundamentos", "eng-competicion", "eng-raspberry-pi"] as const;

function numeric(lessonId: string, blockId: string): NumericBlock {
  const block = getLesson(lessonId)!.steps.flatMap((s) => s.blocks).find((b) => b.id === blockId);
  if (block?.kind !== "numeric") throw new Error(`${lessonId}/${blockId} no es numérico`);
  return block;
}

const close = (a: number, b: number, rel = 1e-3) => Math.abs(a - b) <= rel * Math.abs(b);

describe("unidades nuevas", () => {
  it("pasan el validador sin errores ni avisos", () => {
    const known = new Set(LESSONS.map((l) => l.id));
    for (const id of IDS) expect(validateLesson(getLesson(id)!, known)).toEqual([]);
  });

  it("dejan de estar «próximamente» en el mapa", () => {
    for (const [route, code, id] of [
      ["line", "0", "eng-diagnostico-fundamentos"],
      ["line", "10", "eng-competicion"],
      ["maze", "4", "eng-raspberry-pi"],
    ] as const) {
      expect(lessonsForUnit(route, code).map((l) => l.id)).toContain(id);
      expect(unitStatus(route, ROUTES[route].units.find((u) => u.code === code)!)).toBe("disponible");
    }
  });
});

describe("Line 0 · diagnóstico de fundamentos", () => {
  const L = "eng-diagnostico-fundamentos";
  it("unidades", () => {
    expect(close(numeric(L, "n-mm-m").answer, 1500 / 1000)).toBe(true);
    expect(close(numeric(L, "n-cms").answer, 30 / 100)).toBe(true);
  });
  it("peso y energía", () => {
    expect(close(numeric(L, "n-peso").answer, 1.2 * 9.81)).toBe(true);
    expect(close(numeric(L, "n-energia").answer, 7.4 * (2200 / 1000))).toBe(true);
  });
  it("geometría de la rueda", () => {
    const c = Math.PI * 65;
    expect(close(numeric(L, "n-perimetro").answer, c)).toBe(true);
    expect(close(numeric(L, "n-vueltas").answer, 1000 / c)).toBe(true);
    // Los errores típicos corresponden a lo que dice su mensaje.
    expect(numeric(L, "n-perimetro").misconceptions!.map((m) => m.value)).toEqual([Math.round(Math.PI * 32.5 * 10) / 10, Math.round(Math.PI * 32.5 ** 2 * 10) / 10]);
  });
});

describe("Line 10 · competición", () => {
  const L = "eng-competicion";
  const tiempos = [42.1, 40.8, 41.5, 43.0, 41.6];
  it("promedio, rango y tasa de éxito", () => {
    const suma = tiempos.reduce((a, b) => a + b, 0);
    expect(close(numeric(L, "n-promedio").answer, suma / tiempos.length)).toBe(true);
    expect(close(numeric(L, "n-promedio").misconceptions![0]!.value, suma)).toBe(true);
    expect(close(numeric(L, "n-rango").answer, Math.max(...tiempos) - Math.min(...tiempos))).toBe(true);
    expect(numeric(L, "n-exito").answer).toBe((7 / 10) * 100);
  });
  it("las explicaciones del código apuntan a la línea que describen", () => {
    const code = getLesson(L)!.steps.flatMap((s) => s.blocks).find((b) => b.id === "c-telemetria");
    if (code?.kind !== "code") throw new Error("sin código");
    const lines = code.source.split("\n");
    expect(lines[4]).toContain("Serial.begin(115200)");
    expect(lines[5]).toContain("t_ms,izq,der");
    expect(lines[10]).toContain("return");
    expect(lines[17]).toContain("Serial.print(ahora)");
  });
});

describe("Maze 4 · Raspberry Pi", () => {
  const L = "eng-raspberry-pi";
  it("LED en un GPIO de 3.3 V: por debajo de 16 mA por pin", () => {
    const mA = ((3.3 - 2.0) / 220) * 1000;
    expect(close(numeric(L, "n-led-gpio").answer, mA)).toBe(true);
    expect(mA).toBeLessThan(16);
  });
  it("el divisor deja el RX de la Pi en 3.0 V, por debajo de 3.3 V", () => {
    const v = (5 * 3.3) / (2.2 + 3.3);
    expect(close(numeric(L, "n-divisor-rx").answer, v)).toBe(true);
    expect(v).toBeLessThanOrEqual(3.3);
    expect(close(numeric(L, "n-divisor-rx").misconceptions![0]!.value, (5 * 2.2) / (2.2 + 3.3))).toBe(true);
  });
  it("umbral del ATmega328P a 5 V: 0.6·VCC = 3.0 V, 0.3 V por debajo de 3.3 V", () => {
    expect(0.6 * 5).toBe(3);
    expect(close(3.3 - 0.6 * 5, 0.3)).toBe(true);
  });
  it("imágenes por segundo y avance durante el procesamiento", () => {
    expect(close(numeric(L, "n-fps").answer, 1 / 0.08)).toBe(true);
    expect(close(numeric(L, "n-avance").answer, 0.2 * 0.08 * 100)).toBe(true);
  });
  it("el código de pyserial explica las líneas correctas", () => {
    const code = getLesson(L)!.steps.flatMap((s) => s.blocks).find((b) => b.id === "c-pyserial");
    if (code?.kind !== "code") throw new Error("sin código");
    const lines = code.source.split("\n");
    expect(lines[2]).toContain('serial.Serial("/dev/serial0", 115200');
    expect(lines[5]).toContain('"<" + mensaje + ">"');
    expect(lines[8]).toContain("readline()");
    expect(lines[11]).toContain("return False");
  });
});
