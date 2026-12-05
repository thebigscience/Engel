import { describe, expect, it } from "vitest";
import { getLesson, LESSONS } from "@/content/lessons";
import { STATIONS } from "@/features/kids/missions";
import { blockLabel, REASON_TEXT, timelineSummary } from "@/features/lesson-engine/interactives-traffic";
import { readTrafficGoal, trafficCheck, trafficPalette, trafficReference, type TrafficGoal } from "@/lib/lessons/interactive-goals-traffic";
import { allBlocks, type InteractiveBlock, type LessonDefinition } from "@/lib/lessons/types";
import { validateLesson } from "@/lib/lessons/validate";
import { lightsAt, runTrafficProgram, toArduino, type TrafficBlock } from "@/simulators/traffic-light";

const on = (light: "verde" | "amarillo" | "rojo"): TrafficBlock => ({ op: "encender", light });
const off = (light: "verde" | "amarillo" | "rojo"): TrafficBlock => ({ op: "apagar", light });
const wait = (seconds: number): TrafficBlock => ({ op: "esperar", seconds });
const button: TrafficBlock = { op: "esperar-boton" };

const CICLO: TrafficGoal = { mode: "ciclo", pressAt: 5 };
const PEATON: TrafficGoal = { mode: "peaton", pressAt: 5 };

describe("Simulador del semáforo: el tiempo solo avanza al esperar", () => {
  it("construye la línea de tiempo de una vuelta y une tramos iguales", () => {
    const run = runTrafficProgram([on("verde"), wait(1), wait(2), off("verde"), on("rojo"), wait(3), off("rojo")]);
    expect(run.segments).toEqual([
      { start: 0, end: 3, on: ["verde"] },
      { start: 3, end: 6, on: ["rojo"] },
    ]);
    expect(run.loopSeconds).toBe(6);
    expect(run.stuck).toBe(false);
  });

  it("repite loop() y conserva las luces que no se apagaron", () => {
    const run = runTrafficProgram([on("verde"), wait(1)], { loops: 3 });
    expect(run.segments).toEqual([{ start: 0, end: 3, on: ["verde"] }]);
  });

  it("encender sin esperar no ocupa tiempo", () => {
    const run = runTrafficProgram([on("verde"), off("verde"), on("rojo"), off("rojo")], { loops: 3 });
    expect(run.segments).toEqual([]);
    expect(run.loopSeconds).toBe(0);
  });

  it("el botón detiene el programa hasta que el peatón lo aprieta", () => {
    const run = runTrafficProgram([on("verde"), button, off("verde"), on("rojo"), wait(2), off("rojo")], { pressAt: 4 });
    expect(run.buttonReadAt).toBe(4);
    expect(run.segments).toEqual([
      { start: 0, end: 4, on: ["verde"] },
      { start: 4, end: 6, on: ["rojo"] },
    ]);
  });

  it("si el peatón ya apretó antes, el botón se lee sin esperar", () => {
    const run = runTrafficProgram([on("verde"), wait(6), button, off("verde"), on("rojo"), wait(2)], { pressAt: 4 });
    expect(run.buttonReadAt).toBe(6);
  });

  it("esperar el botón sin peatón (o por segunda vez) deja el programa atorado", () => {
    expect(runTrafficProgram([on("verde"), button]).stuck).toBe(true);
    expect(runTrafficProgram([button, wait(1), button], { pressAt: 1 }).stuck).toBe(true);
  });

  it("lightsAt devuelve las luces de cada instante", () => {
    const run = runTrafficProgram(trafficReference(CICLO));
    expect(lightsAt(run, 0)).toEqual(["verde"]);
    expect(lightsAt(run, 3.5)).toEqual(["amarillo"]);
    expect(lightsAt(run, 5)).toEqual(["rojo"]);
  });
});

describe("Metas del semáforo", () => {
  it("lee el modo y usa 5 s como instante del peatón por omisión", () => {
    expect(readTrafficGoal({ mode: "ciclo" })).toEqual({ mode: "ciclo", pressAt: 5 });
    expect(readTrafficGoal({ mode: "peaton", pressAt: 7 })).toEqual({ mode: "peaton", pressAt: 7 });
    expect(readTrafficGoal({ mode: "otro" })).toBeNull();
    expect(readTrafficGoal({})).toBeNull();
  });

  it("solo el modo peatón ofrece el bloque del botón", () => {
    expect(trafficPalette(CICLO).some((b) => b.op === "esperar-boton")).toBe(false);
    expect(trafficPalette(PEATON).some((b) => b.op === "esperar-boton")).toBe(true);
  });

  it("los programas de referencia cumplen ambas metas", () => {
    expect(trafficCheck(CICLO, trafficReference(CICLO))).toMatchObject({ ok: true, reason: null });
    expect(trafficCheck(PEATON, trafficReference(PEATON))).toMatchObject({ ok: true, reason: null });
  });

  it("acepta el ciclo empezando por cualquier color si el orden es correcto", () => {
    const rojoPrimero = [on("rojo"), wait(3), off("rojo"), on("verde"), wait(3), off("verde"), on("amarillo"), wait(1), off("amarillo")];
    expect(trafficCheck(CICLO, rojoPrimero).ok).toBe(true);
  });

  const cases: [string, TrafficGoal, TrafficBlock[], string][] = [
    ["vacío", CICLO, [], "vacio"],
    ["sin esperar", CICLO, [on("verde"), off("verde"), on("amarillo"), off("amarillo"), on("rojo"), off("rojo")], "sin-espera"],
    ["dos luces", CICLO, [on("verde"), wait(3), on("amarillo"), wait(1), off("verde"), off("amarillo"), on("rojo"), wait(3), off("rojo")], "dos-luces"],
    ["apagado", CICLO, [on("verde"), wait(3), off("verde"), wait(1), on("amarillo"), wait(1), off("amarillo"), on("rojo"), wait(3), off("rojo")], "apagado"],
    ["sin amarillo", CICLO, [on("verde"), wait(3), off("verde"), on("rojo"), wait(3), off("rojo")], "faltan-colores"],
    ["orden al revés", CICLO, [on("verde"), wait(3), off("verde"), on("rojo"), wait(3), off("rojo"), on("amarillo"), wait(1), off("amarillo")], "orden"],
    ["verde corto", CICLO, [on("verde"), wait(1), off("verde"), on("amarillo"), wait(1), off("amarillo"), on("rojo"), wait(3), off("rojo")], "verde-corto"],
    ["rojo corto", CICLO, [on("verde"), wait(3), off("verde"), on("amarillo"), wait(1), off("amarillo"), on("rojo"), wait(1), off("rojo")], "rojo-corto"],
    ["amarillo largo", CICLO, [on("verde"), wait(3), off("verde"), on("amarillo"), wait(3), off("amarillo"), on("rojo"), wait(3), off("rojo")], "amarillo"],
    ["peatón sin botón", PEATON, trafficReference(CICLO), "sin-boton"],
    ["botón dos veces", PEATON, [on("verde"), button, off("verde"), on("amarillo"), wait(1), off("amarillo"), on("rojo"), button, off("rojo")], "atorado"],
    ["botón en el rojo", PEATON, [on("verde"), wait(3), off("verde"), on("amarillo"), wait(1), off("amarillo"), on("rojo"), wait(3), button, off("rojo")], "boton-fuera"],
  ];
  it.each(cases)("detecta: %s", (_name, goal, program, reason) => {
    expect(trafficCheck(goal, program)).toMatchObject({ ok: false, reason });
  });

  it("cada motivo de fallo tiene un mensaje para el alumno", () => {
    for (const [, , , reason] of cases) expect(REASON_TEXT[reason as keyof typeof REASON_TEXT]).toBeTruthy();
  });
});

describe("Traducción a Arduino y textos", () => {
  it("genera setup() con pinMode y loop() con una línea por bloque", () => {
    const code = toArduino(trafficReference(PEATON));
    expect(code).toContain("pinMode(VERDE, OUTPUT);");
    expect(code).toContain("pinMode(BOTON, INPUT_PULLUP);");
    expect(code).toContain("while (digitalRead(BOTON) == HIGH) { }");
    expect(code).toContain("delay(1000);");
    expect(code).toContain("digitalWrite(ROJO, LOW);");
    expect(toArduino(trafficReference(CICLO))).not.toContain("BOTON");
  });

  it("nombra los bloques y resume una vuelta en texto", () => {
    expect(blockLabel(wait(3))).toBe("Esperar 3 s");
    expect(blockLabel(button)).toBe("Esperar el botón");
    const run = runTrafficProgram(trafficReference(CICLO), { loops: 3 });
    expect(timelineSummary(run.segments, run.loopSeconds)).toBe("Verde 3 s, Amarillo 1 s, Rojo 3 s");
  });
});

describe("Lección Kids 3: semáforo con Arduino", () => {
  const lesson = getLesson("kids-arduino-semaforo") as LessonDefinition;
  const ids = new Set(LESSONS.map((x) => x.id));

  it("es válida y sus dos misiones del semáforo son resolubles", () => {
    expect(validateLesson(lesson, ids).filter((i) => i.severity === "error")).toEqual([]);
    const blocks = allBlocks(lesson).filter((b): b is InteractiveBlock => b.kind === "interactive" && b.interactive === "kids-traffic-light");
    expect(blocks.map((b) => b.config.mode)).toEqual(["ciclo", "peaton"]);
  });

  it("el paso del peatón empieza con el semáforo de la misión anterior, que aún no cumple", () => {
    expect(trafficCheck(PEATON, trafficReference(CICLO))).toMatchObject({ ok: false, reason: "sin-boton" });
  });

  it("ocupa la estación de la unidad 3 en el mapa de misiones", () => {
    const station = STATIONS.find((s) => s.unit === "Unidad 3");
    expect(station).toMatchObject({ kind: "engine" });
    expect(STATIONS.some((s) => s.id === "u3")).toBe(false);
  });

  it("el validador rechaza un modo inválido", () => {
    const broken: LessonDefinition = {
      ...lesson,
      steps: lesson.steps.map((s) => ({
        ...s,
        blocks: s.blocks.map((b) => (b.kind === "interactive" && b.id === "i-ciclo" ? { ...b, config: { mode: "noche" } } : b)),
      })),
    };
    expect(validateLesson(broken, ids).some((i) => i.severity === "error" && /kids-traffic-light/.test(i.message))).toBe(true);
  });
});
