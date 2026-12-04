import { describe, expect, it } from "vitest";
import { evaluateChallenge } from "@/features/lesson/challenge";
import { getLessonContent, isRuta, RUTAS } from "@/features/lesson/content";
import { formatOhms, parseDecimal } from "@/features/lesson/format";
import { LESSON_STEPS } from "@/lib/progress";

describe("reto de la lección", () => {
  const technical = getLessonContent("line").challenge.spec;
  const kids = getLessonContent("kids").challenge.spec;

  it("técnico: acepta R entre ≈467 Ω y 700 Ω (10–15 mA a 9 V)", () => {
    expect(evaluateChallenge(technical, 560).kind).toBe("pass");
    expect(evaluateChallenge(technical, 700).kind).toBe("pass");
    expect(evaluateChallenge(technical, 470).kind).toBe("pass");
    expect(evaluateChallenge(technical, 460).kind).toBe("too-high");
    expect(evaluateChallenge(technical, 701).kind).toBe("too-low");
    expect(evaluateChallenge(technical, 220).kind).toBe("overcurrent");
  });

  it("técnico: entradas inválidas no se evalúan", () => {
    expect(evaluateChallenge(technical, 0).kind).toBe("invalid");
    expect(evaluateChallenge(technical, -5).kind).toBe("invalid");
    expect(evaluateChallenge(technical, Number.NaN).kind).toBe("invalid");
  });

  it("kids: solo 470 Ω entre las opciones deja el LED encendido y seguro", () => {
    const content = getLessonContent("kids");
    if (content.challenge.input.kind !== "choice") throw new Error("Kids debe ser de opción");
    const verdicts = content.challenge.input.options.map((R) => [R, evaluateChallenge(kids, R).kind] as const);
    expect(verdicts).toEqual([
      [100, "overcurrent"],
      [220, "overcurrent"],
      [470, "pass"],
      [10_000, "too-low"],
    ]);
  });

  it("feedback incluye la corriente calculada", () => {
    const content = getLessonContent("maze");
    const message = content.challenge.feedback(evaluateChallenge(content.challenge.spec, 220));
    expect(message).toContain("31.82 mA");
    expect(message).toMatch(/sobrecorriente/i);
  });

  it("hay tres pistas graduadas por audiencia", () => {
    for (const ruta of RUTAS) expect(getLessonContent(ruta).challenge.hints).toHaveLength(3);
  });
});

describe("contenido de la lección", () => {
  it("adapta audiencia por ruta", () => {
    expect(getLessonContent("kids").audience).toBe("kids");
    expect(getLessonContent("line").audience).toBe("tecnico");
    expect(getLessonContent("maze").audience).toBe("tecnico");
    expect(getLessonContent("line").robotConnection).not.toBe(getLessonContent("maze").robotConnection);
  });

  it("valida rutas", () => {
    expect(isRuta("kids")).toBe(true);
    expect(isRuta("line")).toBe(true);
    expect(isRuta("maze")).toBe(true);
    expect(isRuta("rescue")).toBe(false);
    expect(isRuta("")).toBe(false);
  });

  it("tiene etiqueta para cada paso y exactamente una predicción correcta", () => {
    for (const ruta of RUTAS) {
      const content = getLessonContent(ruta);
      for (const step of LESSON_STEPS) expect(content.stepLabels[step]).toBeTruthy();
      expect(content.prediction.options.filter((o) => o.correct)).toHaveLength(1);
    }
  });

  it("el ejemplo técnico usa el valor del motor (13.64 mA)", () => {
    const text = getLessonContent("line").example.steps.map((s) => s.detail).join(" ");
    expect(text).toContain("13.64 mA");
    expect(text).toContain("0.01364 A");
  });
});

describe("formato", () => {
  it("formatea resistencias", () => {
    expect(formatOhms(220)).toBe("220 Ω");
    expect(formatOhms(1000)).toBe("1 kΩ");
    expect(formatOhms(4700)).toBe("4.7 kΩ");
    expect(formatOhms(1_000_000)).toBe("1 MΩ");
  });

  it("interpreta números con punto o coma y rechaza texto", () => {
    expect(parseDecimal("560")).toBe(560);
    expect(parseDecimal("4,5")).toBe(4.5);
    expect(parseDecimal(" 1e3 ")).toBe(1000);
    expect(Number.isNaN(parseDecimal(""))).toBe(true);
    expect(Number.isNaN(parseDecimal("abc"))).toBe(true);
    expect(Number.isNaN(parseDecimal("5 V"))).toBe(true);
  });
});
