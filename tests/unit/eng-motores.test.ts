import { describe, expect, it } from "vitest";
import { GLOSSARY } from "@/content/glossary";
import { COMPETENCY_LABELS, LESSONS, getLesson, lessonsForUnit } from "@/content/lessons";
import { HBRIDGE_REASON_TEXT } from "@/features/lesson-engine/interactives-hbridge";
import { hbridgeCheck, hbridgeReference, readHBridgeGoal, type HBridgeGoal, type HBridgeReason } from "@/lib/lessons/interactive-goals-hbridge";
import { allBlocks, type InteractiveBlock, type LessonDefinition, type NumericBlock } from "@/lib/lessons/types";
import { validateLesson } from "@/lib/lessons/validate";
import { OPEN, averageMotorVolts } from "@/simulators/hbridge";

const sw = (o: Partial<typeof OPEN>) => ({ source: "interruptores" as const, switches: { ...OPEN, ...o } });
const chip = (in1: "H" | "L", in2: "H" | "L", stby: "H" | "L", dutyPct: number) => ({ source: "tb6612" as const, in1, in2, stby, dutyPct });

const REVERSA = readHBridgeGoal({ source: "interruptores", target: "giro-antihorario", vm: 6 })!;
const FRENO = readHBridgeGoal({ source: "interruptores", target: "freno", vm: 6 })!;
const DRIVER = readHBridgeGoal({ source: "tb6612", target: "giro-antihorario", vm: 7.4, averageVolts: -3.7, tolerance: 0.05 })!;

describe("Metas del puente H", () => {
  it("lee la configuración y rechaza fuentes u objetivos inválidos", () => {
    expect(REVERSA).toEqual({ source: "interruptores", target: "giro-antihorario", vm: 6, averageVolts: null, tolerance: 0.05 });
    expect(readHBridgeGoal({ source: "relevador", target: "freno" })).toBeNull();
    expect(readHBridgeGoal({ source: "tb6612", target: "volar" })).toBeNull();
    // El promedio solo aplica al driver.
    expect(readHBridgeGoal({ source: "interruptores", target: "freno", averageVolts: 3 })!.averageVolts).toBeNull();
  });

  it("interruptores: acepta la diagonal correcta y explica cada error", () => {
    expect(hbridgeCheck(REVERSA, sw({ lowA: true, highB: true }))).toMatchObject({ ok: true, reason: null, average: -6 });
    const cases: [Partial<typeof OPEN>, HBridgeReason][] = [
      [{ highA: true, lowB: true }, "sentido-contrario"],
      [{}, "sin-energia"],
      [{ lowA: true, lowB: true }, "sin-energia"],
      [{ highB: true, lowB: true, lowA: true }, "corto"],
    ];
    for (const [s, reason] of cases) expect(hbridgeCheck(REVERSA, sw(s)).reason, JSON.stringify(s)).toBe(reason);
  });

  it("freno: los dos bajos o los dos altos; libre no frena", () => {
    expect(hbridgeCheck(FRENO, sw({ lowA: true, lowB: true })).ok).toBe(true);
    expect(hbridgeCheck(FRENO, sw({ highA: true, highB: true })).ok).toBe(true);
    expect(hbridgeCheck(FRENO, sw({ lowA: true })).reason).toBe("no-frena");
  });

  it("TB6612FNG: sentido, standby, combinación no listada y promedio", () => {
    expect(hbridgeCheck(DRIVER, chip("L", "H", "H", 50))).toMatchObject({ ok: true, average: -3.7 });
    expect(hbridgeCheck(DRIVER, chip("L", "H", "L", 50)).reason).toBe("standby");
    expect(hbridgeCheck(DRIVER, chip("H", "L", "H", 50)).reason).toBe("sentido-contrario");
    expect(hbridgeCheck(DRIVER, chip("L", "H", "H", 70)).reason).toBe("promedio");
    expect(hbridgeCheck(DRIVER, chip("L", "H", "H", 0)).reason).toBe("sin-energia");
    expect(hbridgeCheck(DRIVER, chip("L", "L", "H", 50)).reason).toBe("no-listada");
  });

  it("libre con el driver: paro con PWM al 100 % o standby", () => {
    const libre = readHBridgeGoal({ source: "tb6612", target: "libre", vm: 6 })!;
    expect(hbridgeCheck(libre, chip("L", "L", "H", 100)).ok).toBe(true);
    expect(hbridgeCheck(libre, chip("H", "L", "L", 40)).ok).toBe(true);
    expect(hbridgeCheck(libre, chip("H", "H", "H", 100)).reason).toBe("no-libre");
  });

  it("cada meta posible tiene una solución de referencia", () => {
    for (const source of ["interruptores", "tb6612"] as const)
      for (const target of ["giro-horario", "giro-antihorario", "freno", "libre"] as const) {
        const g = readHBridgeGoal({ source, target, vm: 6 })!;
        const ref = hbridgeReference(g);
        expect(ref, `${source}/${target}`).not.toBeNull();
        expect(hbridgeCheck(g, ref!).ok).toBe(true);
      }
    const impossible: HBridgeGoal = { ...DRIVER, averageVolts: -9 };
    expect(hbridgeReference(impossible)).toBeNull();
  });

  it("cada motivo tiene un mensaje", () => {
    for (const r of Object.keys(HBRIDGE_REASON_TEXT)) expect(HBRIDGE_REASON_TEXT[r as HBridgeReason]).toBeTruthy();
  });
});

describe("Lección Line 4: motores", () => {
  const lesson = getLesson("eng-motores") as LessonDefinition;
  const ids = new Set(LESSONS.map((l) => l.id));

  it("es válida, está en Line 4 y en Maze 1", () => {
    expect(validateLesson(lesson, ids).filter((i) => i.severity === "error")).toEqual([]);
    expect(lessonsForUnit("line", "4").map((l) => l.id)).toEqual(["eng-motores"]);
    expect(lessonsForUnit("maze", "1").map((l) => l.id)).toContain("eng-motores");
  });

  it("sus tres interactivos tienen solución", () => {
    const blocks = allBlocks(lesson).filter((b): b is InteractiveBlock => b.kind === "interactive");
    expect(blocks.map((b) => b.config.source)).toEqual(["interruptores", "interruptores", "tb6612"]);
    for (const b of blocks) expect(hbridgeReference(readHBridgeGoal(b.config)!), b.id).not.toBeNull();
  });

  it("los números de la lección salen del modelo", () => {
    const numeric = (id: string) => allBlocks(lesson).find((b): b is NumericBlock => b.kind === "numeric" && b.id === id)!;
    expect(numeric("n-promedio").answer).toBeCloseTo(averageMotorVolts("H", "L", "H", 153 / 255, 7.4)!, 9);
    expect(numeric("n-arranque").answer).toBeCloseTo(2.4667, 3);
    expect(averageMotorVolts("L", "H", "H", 0.5, 7.4)).toBeCloseTo(-3.7, 9);
  });

  it("glosario y competencias existen", () => {
    for (const g of lesson.glossary) expect(GLOSSARY[g], g).toBeDefined();
    for (const c of lesson.competencies) expect(COMPETENCY_LABELS[c], c).toBeDefined();
  });

  it("el validador rechaza una meta sin solución", () => {
    const broken: LessonDefinition = {
      ...lesson,
      steps: lesson.steps.map((s) => ({
        ...s,
        blocks: s.blocks.map((b) => (b.kind === "interactive" && b.id === "i-driver" ? { ...b, config: { ...b.config, averageVolts: -20 } } : b)),
      })),
    };
    expect(validateLesson(broken, ids).some((i) => i.severity === "error" && /hbridge-designer/.test(i.message))).toBe(true);
  });
});
