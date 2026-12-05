import { describe, expect, it } from "vitest";
import { getLesson, LESSONS, lessonsForUnit, unitStatus } from "@/content/lessons";
import { ROUTES } from "@/content/routes";
import { signed } from "@/features/labs/controls";
import {
  diffMeetsGoal,
  diffSolutions,
  gearMeetsGoal,
  gearSolutions,
  idealK,
  pwmMeetsGoal,
  pwmSolutions,
  readDiffGoal,
  readGearGoal,
  readPwmGoal,
  readUltrasonicGoal,
  ultrasonicMeasure,
  ultrasonicSolutions,
} from "@/lib/lessons/interactive-goals";
import { allBlocks, type InteractiveBlock, type LessonDefinition, type NumericBlock } from "@/lib/lessons/types";
import { validateLesson } from "@/lib/lessons/validate";
import { bodyVelocity, turningRadius } from "@/simulators/diff-drive";
import { transmit, tractionForce, wheelSpeed } from "@/simulators/gears";
import { dutyFromAnalogWrite, pwmAverage } from "@/simulators/pwm";
import { distanceFromEcho, echoMicros, speedOfSound } from "@/simulators/ultrasonic";

const block = (lessonId: string, id: string) => allBlocks(getLesson(lessonId)!).find((b) => b.id === id);
const numeric = (l: string, id: string) => block(l, id) as NumericBlock;
const interactive = (l: string, id: string) => block(l, id) as InteractiveBlock;
const ids = () => new Set(LESSONS.map((x) => x.id));
const errorsOf = (l: LessonDefinition) =>
  validateLesson(l, ids())
    .filter((i) => i.severity === "error")
    .map((i) => `${i.where}: ${i.message}`);

describe("PWM: números contra simulators/pwm.ts", () => {
  const avg = (value: number, vHigh: number) => pwmAverage({ duty: dutyFromAnalogWrite(value), vHigh, frequencyHz: 490 });
  it("respuestas numéricas", () => {
    expect(numeric("eng-pwm", "n-medio").answer).toBeCloseTo(avg(64, 5), 9);
    expect(avg(Math.round(numeric("eng-pwm", "n-valor").answer), 12)).toBeCloseTo(6, 1);
    expect(numeric("eng-pwm", "n-alto").answer).toBeCloseTo(0.5102, 3);
  });
  it("ejemplo resuelto y constante del código", () => {
    expect(avg(191, 5)).toBeCloseTo(3.75, 2);
    expect(avg(207, 7.4)).toBeCloseTo(6.0, 1);
    // map(50, 0, 100, 0, 207) en aritmética entera de Arduino = 103
    expect(avg(Math.trunc((50 * 207) / 100), 7.4)).toBeCloseTo(2.99, 2);
  });
  it("la meta del interactivo acepta 203–210 y rechaza 255", () => {
    const g = readPwmGoal(interactive("eng-pwm", "i-limite").config);
    expect(pwmSolutions(g)).toEqual([203, 204, 205, 206, 207, 208, 209, 210]);
    expect(pwmMeetsGoal(g, 255).ok).toBe(false);
  });
});

describe("Ultrasonido: números contra simulators/ultrasonic.ts", () => {
  it("respuestas numéricas", () => {
    expect(numeric("eng-ultrasonido", "n-eco").answer).toBeCloseTo(distanceFromEcho(1000, 20), 2);
    expect(numeric("eng-ultrasonido", "n-calor").answer).toBeCloseTo(echoMicros(100, 35) / idealK(20), 2);
    expect(numeric("eng-ultrasonido", "n-k").answer).toBeCloseTo(idealK(10), 6);
  });
  it("la linealización coincide con 331.3 + 0.606·T y K(20 °C) ≈ 58.24", () => {
    expect(speedOfSound(20)).toBeCloseTo(343.42, 2);
    expect(speedOfSound(35)).toBeCloseTo(352.51, 2);
    expect(idealK(20)).toBeCloseTo(58.24, 2);
    expect(331.3 / (2 * 273.15)).toBeCloseTo(0.606, 3);
  });
  it("el tiempo límite del código cubre el rango del sensor", () => {
    expect(30000 / idealK(20)).toBeGreaterThan(400);
  });
  it("calibración: 58 falla a 30 °C y la K ideal pasa", () => {
    const g = readUltrasonicGoal(interactive("eng-ultrasonido", "i-calibra").config);
    expect(ultrasonicMeasure(g, 58).ok).toBe(false);
    expect(ultrasonicMeasure(g, Math.round(idealK(30) * 20) / 20).ok).toBe(true);
    expect(ultrasonicSolutions(g).length).toBeGreaterThan(5);
  });
});

describe("Engranajes: números contra simulators/gears.ts", () => {
  it("ejemplo resuelto", () => {
    const t = transmit([{ driver: 12, driven: 36 }], 200, 0.1, 0.9);
    expect(t.outputRpm).toBeCloseTo(66.67, 2);
    expect(t.outputTorqueNm).toBeCloseTo(0.27, 9);
    expect(wheelSpeed(t.outputRpm, 0.065)).toBeCloseTo(0.227, 3);
    expect(t.outputPowerW / t.inputPowerW).toBeCloseTo(0.9, 9);
  });
  it("respuestas numéricas y tracción", () => {
    const t = transmit(
      [
        { driver: 10, driven: 40 },
        { driver: 12, driven: 36 },
      ],
      6000,
      0.01,
    );
    expect(numeric("eng-engranajes", "n-compuesto").answer).toBeCloseTo(t.outputRpm, 9);
    expect(numeric("eng-engranajes", "n-empuje").answer).toBeCloseTo(0.3 / 0.03, 9);
    const tr = tractionForce(0.3, 0.06, 0.8, 9.81 / 4);
    expect(tr.slips).toBe(true);
    expect(tr.force).toBeCloseTo(1.96, 2);
  });
  it("el engrane loco no cambia la relación", () => {
    const loco = transmit(
      [
        { driver: 12, driven: 20 },
        { driver: 20, driven: 36 },
      ],
      100,
      1,
    );
    expect(loco.ratio).toBeCloseTo(3, 9);
  });
  it("el diseño exige dos etapas; la pista 10→60 + 10→40 cumple", () => {
    const g = readGearGoal(interactive("eng-engranajes", "i-tren").config);
    const sols = gearSolutions(g);
    expect(sols.length).toBeGreaterThan(0);
    expect(sols.every((s) => s.length === 2)).toBe(true);
    expect(
      gearMeetsGoal(g, [
        { driver: 10, driven: 60 },
        { driver: 10, driven: 40 },
      ]).ok,
    ).toBe(true);
    expect(gearMeetsGoal(g, [{ driver: 12, driven: 36 }]).ok).toBe(false);
  });
});

describe("Robot diferencial: números contra simulators/diff-drive.ts", () => {
  it("ejemplo resuelto y respuestas numéricas", () => {
    const { v, omega } = bodyVelocity(0.2, 0.3, 0.12);
    expect(v).toBeCloseTo(0.25, 9);
    expect(omega).toBeCloseTo(0.8333, 4);
    expect(turningRadius(0.2, 0.3, 0.12)).toBeCloseTo(0.3, 9);
    expect(numeric("eng-robot-diferencial", "n-radio").answer).toBeCloseTo(turningRadius(0.1, 0.3, 0.14), 9);
    expect(numeric("eng-robot-diferencial", "n-inversa").answer).toBeCloseTo(0.275, 9);
    expect(bodyVelocity(0.2 - 0.075, 0.275, 0.15).omega).toBeCloseTo(1, 9);
  });
  it("las rpm del código corresponden al arco del ejemplo", () => {
    const aRpm = 60 / (Math.PI * 0.065);
    expect((0.25 - (0.833 * 0.12) / 2) * aRpm).toBeCloseTo(58.76, 1);
    expect((0.25 + (0.833 * 0.12) / 2) * aRpm).toBeCloseTo(88.14, 1);
  });
  it("las pistas del arco y del giro cumplen las metas", () => {
    const arco = readDiffGoal(interactive("eng-robot-diferencial", "i-arco").config);
    const giro = readDiffGoal(interactive("eng-robot-diferencial", "i-giro").config);
    expect(diffMeetsGoal(arco, 0.28, 0.19).ok).toBe(true);
    expect(diffMeetsGoal(giro, -0.09, 0.09).ok).toBe(true);
    expect(diffSolutions(arco).length).toBeGreaterThan(0);
  });
  it("girar 450° no cuenta como girar 90°, ni girar a la derecha 270°", () => {
    const giro = readDiffGoal(interactive("eng-robot-diferencial", "i-giro").config);
    expect(diffMeetsGoal(giro, -0.47, 0.47).ok).toBe(false);
    expect(diffMeetsGoal(giro, 0.28, -0.28).ok).toBe(false);
    expect(diffSolutions(giro).every((s) => s.vL < 0 && s.vR > 0)).toBe(true);
  });
});

describe("registro y mapa curricular", () => {
  it("las cuatro lecciones validan sin errores", () => {
    for (const id of ["eng-pwm", "eng-ultrasonido", "eng-engranajes", "eng-robot-diferencial"]) {
      expect(errorsOf(getLesson(id)!), id).toEqual([]);
    }
  });
  it("una unidad con lecciones del motor cuenta como disponible", () => {
    const line3 = ROUTES.line.units.find((u) => u.code === "3")!;
    const line2 = ROUTES.line.units.find((u) => u.code === "2")!;
    const kids2 = ROUTES.kids.units.find((u) => u.code === "2")!;
    expect(line3.status).toBe("proximamente");
    expect(unitStatus("line", line3)).toBe("disponible");
    expect(unitStatus("kids", kids2)).toBe("disponible");
    expect(lessonsForUnit("line", line2.code).length).toBeGreaterThan(0);
    expect(unitStatus("line", line2)).toBe("disponible");
    // Una unidad sin lecciones publicadas conserva su estado declarado.
    for (const route of ["kids", "line", "maze"] as const) {
      for (const u of ROUTES[route].units) {
        if (lessonsForUnit(route, u.code).length === 0) expect(unitStatus(route, u), `${route} ${u.code}`).toBe(u.status);
      }
    }
  });
  it("el validador rechaza metas imposibles de los interactivos de diseño", () => {
    const base = getLesson("eng-pwm")!;
    const broken = (interactiveId: InteractiveBlock["interactive"], config: Record<string, unknown>): LessonDefinition => ({
      ...base,
      steps: [
        ...base.steps,
        { id: "extra", label: "Extra", title: "Extra", blocks: [{ kind: "interactive", id: "i-x", interactive: interactiveId, config, instructions: "x", goal: "x", modelNote: "x" }] },
      ],
    });
    expect(errorsOf(broken("pwm-designer", { vHigh: 5, target: 6 }))).toContain("extra/i-x: pwm-designer: el objetivo debe estar entre 0 y VH");
    expect(errorsOf(broken("ultrasonic-calibrator", { tempC: 30, tolerance: 0.00001 })).some((e) => e.includes("ninguna K"))).toBe(true);
    expect(errorsOf(broken("gear-designer", { vMin: 5, vMax: 6 })).some((e) => e.includes("ningún tren"))).toBe(true);
    expect(errorsOf(broken("diff-drive-designer", { target: { x: 5, y: 5, turnDeg: 0 } })).some((e) => e.includes("ninguna combinación"))).toBe(true);
  });
});

describe("formato con signo", () => {
  it("no muestra −0.0 cuando el valor redondea a cero", () => {
    expect(signed(-0.0004, 1)).toBe("0.0");
    expect(signed(-0.04, 1)).toBe("0.0");
    expect(signed(-1.26, 1)).toBe("-1.3");
    expect(signed(2, 1)).toBe("+2.0");
    expect(signed(Number.NaN)).toBe("—");
  });
});
