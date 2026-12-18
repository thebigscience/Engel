import { beforeEach, describe, expect, it } from "vitest";
import { KIDS_LESSONS, LEGACY_LESSON_IDS, LESSONS, getLesson } from "@/content/lessons";
import { EVENTS_KEY, MAX_EVENTS, logEvent, readEvents, resetEventThrottleForTests } from "@/lib/lessons/events";
import {
  gradeChoice,
  gradeMatching,
  gradeNumeric,
  gradeOrdering,
  seededShuffle,
} from "@/lib/lessons/grading";
import { competencyEvidence } from "@/lib/lessons/mastery";
import {
  canEnter,
  initialProgress,
  lessonKey,
  parseLessonProgress,
  readLessonSnapshot,
  readManyProgress,
  resetLessonStoreForTests,
  summarize,
  updateLesson,
  withCompleted,
  withHint,
  withResponse,
  withStep,
  type EngineProgress,
} from "@/lib/lessons/progress";
import type { LessonDefinition, MatchingBlock, MultipleChoiceBlock, NumericBlock, OrderingBlock } from "@/lib/lessons/types";
import { validateLesson, validateRegistry } from "@/lib/lessons/validate";
import { resetStorageForTests } from "@/lib/storage";

const NOW = "2026-12-04T12:00:00.000Z";

const mc: MultipleChoiceBlock = {
  kind: "multiple-choice",
  id: "q",
  prompt: "?",
  options: [
    { id: "a", label: "A", explain: "A es correcta" },
    { id: "b", label: "B", explain: "B es incorrecta porque…" },
  ],
  correct: ["a"],
};

const lesson: LessonDefinition = {
  id: "test-lesson",
  version: "1.0.0",
  track: "engineering",
  routes: ["line"],
  unit: { route: "line", code: "1" },
  title: "T",
  subtitle: "S",
  minutes: 5,
  prerequisites: [],
  competencies: ["c1"],
  glossary: [],
  practice: "virtual",
  review: { status: "borrador" },
  references: [],
  steps: [
    { id: "s1", label: "1", title: "Uno", blocks: [{ kind: "text", id: "t", body: ["hola"] }] },
    { id: "s2", label: "2", title: "Dos", blocks: [{ ...mc, competencies: ["c1"] }] },
    { id: "s3", label: "3", title: "Tres", blocks: [{ kind: "text", id: "t3", body: ["fin"] }] },
  ],
};

describe("calificación", () => {
  it("opción múltiple explica la opción elegida", () => {
    expect(gradeChoice(mc, ["a"])).toEqual({ correct: true, message: "A es correcta" });
    expect(gradeChoice(mc, ["b"])).toEqual({ correct: false, message: "B es incorrecta porque…" });
    expect(gradeChoice(mc, []).invalid).toBe(true);
    expect(gradeChoice(mc, ["zzz"]).invalid).toBe(true);
  });

  it("ordenamiento cuenta elementos fuera de lugar", () => {
    const block: OrderingBlock = {
      kind: "ordering",
      id: "o",
      prompt: "",
      items: [
        { id: "1", label: "" },
        { id: "2", label: "" },
        { id: "3", label: "" },
      ],
      feedback: { correct: "ok", incorrect: "no" },
    };
    expect(gradeOrdering(block, ["1", "2", "3"]).correct).toBe(true);
    expect(gradeOrdering(block, ["2", "1", "3"])).toEqual({ correct: false, message: "no (2 elementos están fuera de lugar)." });
    expect(gradeOrdering(block, ["1", "1", "3"]).invalid).toBe(true);
  });

  it("asociación exige todas las parejas", () => {
    const block: MatchingBlock = {
      kind: "matching",
      id: "m",
      prompt: "",
      pairs: [
        { id: "x", left: "X", right: "1" },
        { id: "y", left: "Y", right: "2" },
      ],
      feedback: { correct: "ok", incorrect: "no" },
    };
    expect(gradeMatching(block, { x: "x", y: "y" }).correct).toBe(true);
    expect(gradeMatching(block, { x: "y", y: "x" }).correct).toBe(false);
    expect(gradeMatching(block, { x: "x" }).invalid).toBe(true);
  });

  it("numérica reconoce errores frecuentes", () => {
    const block: NumericBlock = {
      kind: "numeric",
      id: "n",
      prompt: "",
      unit: "mA",
      answer: 25,
      relTolerance: 0.01,
      misconceptions: [{ value: 0.000025, relTolerance: 0.01, message: "dividiste" }],
      feedback: { correct: "ok", incorrect: "no" },
      solution: "s",
    };
    expect(gradeNumeric(block, 25.1).correct).toBe(true);
    expect(gradeNumeric(block, 0.000025).message).toBe("dividiste");
    expect(gradeNumeric(block, 3).message).toBe("no");
    expect(gradeNumeric(block, Number.NaN).invalid).toBe(true);
  });

  it("barajado determinista y nunca en el orden correcto", () => {
    const items = ["a", "b", "c", "d"];
    const s1 = seededShuffle(items, "seed");
    expect(seededShuffle(items, "seed")).toEqual(s1);
    expect(s1).not.toEqual(items);
    expect([...s1].sort()).toEqual(items);
    expect(seededShuffle(["a", "b"], "x")).toEqual(["b", "a"]);
  });
});

describe("progreso del motor", () => {
  it("no deja avanzar sin satisfacer el requisito del paso", () => {
    let p = initialProgress(lesson);
    p = withStep(lesson, p, 1, NOW);
    expect(p.step).toBe(1);
    expect(canEnter(lesson, p, 2)).toBe(false);
    p = withResponse(p, "q", { kind: "choice", value: ["b"] }, { correct: false, message: "" }, NOW);
    expect(canEnter(lesson, p, 2)).toBe(false);
    p = withResponse(p, "q", { kind: "choice", value: ["a"] }, { correct: true, message: "" }, NOW);
    expect(p.blocks.q).toMatchObject({ attempts: 2, correct: true, firstTryCorrect: false });
    expect(canEnter(lesson, p, 2)).toBe(true);
    expect(canEnter(lesson, p, 3)).toBe(false);
  });

  it("respuestas inválidas no cuentan como intento", () => {
    const p = initialProgress(lesson);
    expect(withResponse(p, "q", { kind: "choice", value: [] }, { correct: false, invalid: true, message: "" }, NOW)).toBe(p);
  });

  it("completar exige evidencia", () => {
    let p = initialProgress(lesson);
    expect(withCompleted(lesson, p, NOW).completedAt).toBeNull();
    p = withResponse(p, "q", { kind: "choice", value: ["a"] }, { correct: true, message: "" }, NOW);
    expect(withCompleted(lesson, p, NOW).completedAt).toBe(NOW);
  });

  it("pistas tienen tope", () => {
    let p = initialProgress(lesson);
    p = withHint(withHint(withHint(p, "q", 2), "q", 2), "q", 2);
    expect(p.blocks.q?.hintsUsed).toBe(2);
  });

  it("descarta datos dañados, de otra versión o incoherentes", () => {
    const valid: EngineProgress = { ...initialProgress(lesson), step: 1, maxStep: 1, startedAt: NOW };
    expect(parseLessonProgress(JSON.stringify(valid), lesson).status).toBe("valid");
    expect(parseLessonProgress("{nope", lesson).status).toBe("invalid");
    expect(parseLessonProgress(JSON.stringify({ ...valid, contentMajor: 9 }), lesson).status).toBe("invalid");
    expect(parseLessonProgress(JSON.stringify({ ...valid, maxStep: 2, step: 2 }), lesson).status).toBe("invalid");
    expect(parseLessonProgress(JSON.stringify({ ...valid, completedAt: NOW }), lesson).status).toBe("invalid");
    expect(
      parseLessonProgress(
        JSON.stringify({ ...valid, blocks: { q: { attempts: 0, correct: true, firstTryCorrect: true, hintsUsed: 0, last: null } } }),
        lesson,
      ).status,
    ).toBe("invalid");
    expect(parseLessonProgress(null, lesson).status).toBe("empty");
  });

  it("resumen calcula estado y aciertos", () => {
    let p = initialProgress(lesson);
    expect(summarize(lesson, p)).toMatchObject({ status: "nueva", graded: 1, gradedCorrect: 0 });
    p = withResponse(p, "q", { kind: "choice", value: ["a"] }, { correct: true, message: "" }, NOW);
    expect(summarize(lesson, p)).toMatchObject({ status: "en-curso", gradedCorrect: 1 });
    expect(summarize(lesson, withCompleted(lesson, p, NOW)).status).toBe("completada");
  });
});

describe("almacenamiento del progreso", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStorageForTests();
    resetLessonStoreForTests();
  });

  it("guarda y recupera (autoguardado)", () => {
    updateLesson(lesson, (p) => withStep(lesson, p, 1, NOW));
    resetLessonStoreForTests();
    const snap = readLessonSnapshot(lesson);
    expect(snap.progress.step).toBe(1);
    expect(snap.storage).toBe("local");
    expect(JSON.parse(window.localStorage.getItem(lessonKey(lesson.id))!).updatedAt).toEqual(expect.any(String));
  });

  it("marca recuperación ante datos dañados", () => {
    window.localStorage.setItem(lessonKey(lesson.id), "{dañado");
    expect(readLessonSnapshot(lesson).recovered).toBe(true);
  });

  it("snapshot múltiple conserva identidad si nada cambió", () => {
    const a = readManyProgress(KIDS_LESSONS);
    expect(readManyProgress(KIDS_LESSONS)).toBe(a);
    updateLesson(KIDS_LESSONS[0]!, (p) => ({ ...p, startedAt: NOW }));
    expect(readManyProgress(KIDS_LESSONS)).not.toBe(a);
  });
});

describe("eventos educativos", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetStorageForTests();
    resetEventThrottleForTests();
  });

  it("registra eventos con versión y sin texto largo", () => {
    logEvent("exercise_attempted", { lessonId: "l", contentVersion: "1.0.0", blockId: "b" }, { correct: true, note: "x".repeat(200) });
    const [e] = readEvents();
    expect(e).toMatchObject({ type: "exercise_attempted", lessonId: "l", contentVersion: "1.0.0", blockId: "b" });
    expect((e?.data?.note as string).length).toBe(64);
  });

  it("limita cambios de parámetro por bloque", () => {
    let t = 0;
    const now = () => t;
    const ctx = { lessonId: "l", contentVersion: "1", blockId: "sim" };
    expect(logEvent("simulator_parameter_changed", ctx, undefined, now)).not.toBeNull();
    t = 500;
    expect(logEvent("simulator_parameter_changed", ctx, undefined, now)).toBeNull();
    t = 2500;
    expect(logEvent("simulator_parameter_changed", ctx, undefined, now)).not.toBeNull();
  });

  it("conserva como máximo MAX_EVENTS", () => {
    window.localStorage.setItem(
      EVENTS_KEY,
      JSON.stringify(Array.from({ length: MAX_EVENTS }, (_, i) => ({ id: String(i), type: "lesson_started", at: NOW, lessonId: "l", contentVersion: "1" }))),
    );
    logEvent("lesson_completed", { lessonId: "l", contentVersion: "1" });
    const events = readEvents();
    expect(events).toHaveLength(MAX_EVENTS);
    expect(events.at(-1)?.type).toBe("lesson_completed");
    expect(events[0]?.id).toBe("1");
  });
});

describe("dominio de competencias", () => {
  const progressOf = (p: EngineProgress) => new Map([[lesson.id, p]]);

  it("recorre los estados de forma transparente", () => {
    let p = initialProgress(lesson);
    expect(competencyEvidence("c1", [lesson], progressOf(p)).state).toBe("no-iniciado");
    p = { ...p, startedAt: NOW };
    expect(competencyEvidence("c1", [lesson], progressOf(p)).state).toBe("explorando");
    p = withResponse(p, "q", { kind: "choice", value: ["b"] }, { correct: false, message: "" }, NOW);
    expect(competencyEvidence("c1", [lesson], progressOf(p)).state).toBe("aprendiendo");
    p = withResponse(p, "q", { kind: "choice", value: ["b"] }, { correct: false, message: "" }, NOW);
    p = withResponse(p, "q", { kind: "choice", value: ["b"] }, { correct: false, message: "" }, NOW);
    const struggling = competencyEvidence("c1", [lesson], progressOf(p));
    expect(struggling.state).toBe("refuerzo");
    expect(struggling.reason).toMatch(/intentos/);
    p = withResponse(p, "q", { kind: "choice", value: ["a"] }, { correct: true, message: "" }, NOW);
    expect(competencyEvidence("c1", [lesson], progressOf(p)).state).toBe("practicando");
    p = withCompleted(lesson, p, NOW);
    expect(competencyEvidence("c1", [lesson], progressOf(p)).state).toBe("dominio");
  });
});

describe("validación de contenido", () => {
  // Valida las 123 lecciones: ~2 s sola, más de 5 s con toda la suite en paralelo. Más tiempo, misma aserción.
  it("el registro publicado no tiene errores", { timeout: 20_000 }, () => {
    const errors = validateRegistry(LESSONS, LEGACY_LESSON_IDS).filter((i) => i.severity === "error");
    expect(errors).toEqual([]);
  });

  it("las lecciones Kids no superan la longitud de párrafo recomendada", () => {
    const warnings = validateRegistry(LESSONS, LEGACY_LESSON_IDS).filter((i) => i.message.includes("párrafo Kids"));
    expect(warnings).toEqual([]);
  });

  it("detecta referencias rotas y ejercicios sin respuesta válida", () => {
    const broken: LessonDefinition = {
      ...lesson,
      id: "roto",
      prerequisites: ["no-existe"],
      glossary: ["nada"],
      unit: { route: "line", code: "99" },
      steps: [
        {
          id: "s",
          label: "s",
          title: "s",
          blocks: [
            { ...mc, correct: ["zzz"] },
            { kind: "text", id: "t", body: ["[[termino-falso|x]]"] },
            { kind: "illustration", id: "i", illustration: "no-hay", caption: "", alt: "" },
            {
              kind: "numeric",
              id: "n",
              prompt: "",
              unit: "V",
              answer: 1,
              relTolerance: 0.1,
              misconceptions: [{ value: 1, relTolerance: 0.01, message: "" }],
              feedback: { correct: "", incorrect: "" },
              solution: "",
            },
          ],
        },
      ],
    };
    const messages = validateLesson(broken, new Set()).map((i) => i.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        "prerrequisito inexistente: no-existe",
        "término inexistente: nada",
        "unidad inexistente line/99",
        "respuesta correcta inexistente: zzz",
        "término de glosario inexistente: termino-falso",
        "ilustración inexistente: no-hay",
        "error frecuente 1 coincide con la respuesta correcta",
        "sin solución explicada",
      ]),
    );
  });

  it("detecta ciclos de prerrequisitos", () => {
    const a = { ...lesson, id: "a", prerequisites: ["b"] };
    const b = { ...lesson, id: "b", prerequisites: ["a"] };
    expect(validateRegistry([a, b]).some((i) => i.message.startsWith("ciclo"))).toBe(true);
  });

  it("las lecciones registradas se pueden buscar", () => {
    expect(getLesson("kids-circuito-cerrado")?.track).toBe("kids");
    expect(getLesson("nada")).toBeUndefined();
  });
});
