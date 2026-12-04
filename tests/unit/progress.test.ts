import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  canEnterStep,
  createInitialProgress,
  LAST_STEP,
  MAX_HINTS,
  parseProgress,
  progressKey,
  readProgressSnapshot,
  resetProgressStoreForTests,
  stepIndex,
  useProgress,
  withChallengeAttempt,
  withHintRevealed,
  withPrediction,
  withStep,
  type LessonProgress,
} from "@/lib/progress";

function completedProgress(ruta = "line"): LessonProgress {
  let p = createInitialProgress(ruta);
  p = withStep(p, 1);
  p = withPrediction(p, "correcta");
  p = withStep(p, 2);
  p = withStep(p, 3);
  p = withStep(p, 4);
  p = withChallengeAttempt(p, { answer: 560, passed: true });
  p = withStep(p, 5);
  return p;
}

beforeEach(() => {
  window.localStorage.clear();
  resetProgressStoreForTests();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("transiciones puras", () => {
  it("estado inicial: paso 0, sin completar", () => {
    const p = createInitialProgress("kids");
    expect(p.step).toBe(0);
    expect(p.completed).toBe(false);
    expect(p.ruta).toBe("kids");
  });

  it("no permite saltar pasos ni avanzar sin predicción", () => {
    const p = withStep(createInitialProgress("line"), 1);
    expect(canEnterStep(p, 3)).toBe(false);
    expect(canEnterStep(p, 2)).toBe(false);
    expect(withStep(p, 2)).toBe(p);
    const withPred = withPrediction(p, "correcta");
    expect(canEnterStep(withPred, 2)).toBe(true);
  });

  it("no permite ver el resumen sin superar el reto", () => {
    let p = createInitialProgress("line");
    p = withStep(p, 1);
    p = withPrediction(p, "x");
    for (let s = 2; s <= stepIndex("reto"); s++) p = withStep(p, s);
    expect(canEnterStep(p, LAST_STEP)).toBe(false);
    p = withChallengeAttempt(p, { answer: 100, passed: false });
    expect(p.completed).toBe(false);
    expect(canEnterStep(p, LAST_STEP)).toBe(false);
    p = withChallengeAttempt(p, { answer: 560, passed: true });
    expect(p.completed).toBe(true);
    expect(p.challenge.attempts).toBe(2);
    expect(canEnterStep(p, LAST_STEP)).toBe(true);
  });

  it("el dominio es permanente aunque un intento posterior falle", () => {
    let p = completedProgress();
    p = withChallengeAttempt(p, { answer: 100, passed: false });
    expect(p.completed).toBe(true);
    expect(p.challenge.lastAnswer).toBe(100);
  });

  it("permite volver a pasos visitados", () => {
    const p = completedProgress();
    expect(withStep(p, 0).step).toBe(0);
    expect(withStep(p, 0).maxStep).toBe(LAST_STEP);
  });

  it("limita las pistas", () => {
    let p = createInitialProgress("kids");
    for (let i = 0; i < MAX_HINTS + 2; i++) p = withHintRevealed(p);
    expect(p.challenge.hintsUsed).toBe(MAX_HINTS);
  });

  it("ignora respuestas no finitas", () => {
    const p = createInitialProgress("kids");
    expect(withChallengeAttempt(p, { answer: Number.NaN, passed: true })).toBe(p);
  });
});

describe("parseProgress: datos locales inválidos", () => {
  it("vacío → estado inicial", () => {
    expect(parseProgress(null, "line").status).toBe("empty");
  });

  it("válido → se restaura", () => {
    const stored = completedProgress();
    const parsed = parseProgress(JSON.stringify(stored), "line");
    expect(parsed.status).toBe("valid");
    expect(parsed.progress).toEqual(stored);
  });

  const invalidCases: Array<[string, (p: LessonProgress) => unknown]> = [
    ["JSON roto", () => "{not json"],
    ["no objeto", () => [1, 2, 3]],
    ["versión distinta", (p) => ({ ...p, schemaVersion: 99 })],
    ["otra ruta", (p) => ({ ...p, ruta: "kids" })],
    ["paso fuera de rango", (p) => ({ ...p, step: 42 })],
    ["paso negativo", (p) => ({ ...p, step: -1 })],
    ["paso decimal", (p) => ({ ...p, step: 1.5 })],
    ["paso como texto", (p) => ({ ...p, step: "2" })],
    ["paso > máximo", (p) => ({ ...p, step: 5, maxStep: 3 })],
    ["completado sin reto", (p) => ({ ...p, completed: true, challenge: { ...p.challenge, passed: false } })],
    ["reto superado sin intentos", (p) => ({ ...p, challenge: { ...p.challenge, attempts: 0 } })],
    ["pistas excesivas", (p) => ({ ...p, challenge: { ...p.challenge, hintsUsed: 9 } })],
    ["fecha inválida", (p) => ({ ...p, updatedAt: "ayer" })],
    ["sin reto", (p) => ({ ...p, challenge: null })],
    ["avance sin predicción", (p) => ({ ...p, prediction: null })],
  ];

  it.each(invalidCases)("%s → inválido y estado inicial", (_name, mutate) => {
    const value = mutate(completedProgress());
    const raw = typeof value === "string" ? value : JSON.stringify(value);
    const parsed = parseProgress(raw, "line");
    expect(parsed.status).toBe("invalid");
    expect(parsed.progress).toEqual(createInitialProgress("line"));
  });

  it("resumen alcanzado sin dominio es inválido", () => {
    const p = { ...completedProgress(), completed: false, challenge: { attempts: 1, hintsUsed: 0, passed: false, lastAnswer: 100 } };
    expect(parseProgress(JSON.stringify(p), "line").status).toBe("invalid");
  });
});

describe("useProgress", () => {
  it("contrato: devuelve completed y step", () => {
    const { result } = renderHook(() => useProgress("kids"));
    expect(result.current.completed).toBe(false);
    expect(result.current.step).toBe(0);
    expect(result.current.hydrated).toBe(true);
    expect(result.current.storage).toBe("local");
  });

  it("persiste y reanuda tras 'recarga' (nuevo montaje con almacenamiento existente)", () => {
    const first = renderHook(() => useProgress("line"));
    act(() => first.result.current.goToStep(1));
    act(() => first.result.current.recordPrediction("correcta"));
    act(() => first.result.current.goToStep(2));
    expect(first.result.current.step).toBe(2);
    first.unmount();

    // Simula recarga: se descarta el caché del módulo pero se conserva localStorage.
    const raw = window.localStorage.getItem(progressKey("line"));
    resetProgressStoreForTests();
    expect(window.localStorage.getItem(progressKey("line"))).toBe(raw);

    const second = renderHook(() => useProgress("line"));
    expect(second.result.current.step).toBe(2);
    expect(second.result.current.prediction).toBe("correcta");
    expect(second.result.current.completed).toBe(false);
  });

  it("completa solo al superar el reto", () => {
    const { result } = renderHook(() => useProgress("maze"));
    act(() => result.current.goToStep(1));
    act(() => result.current.recordPrediction("correcta"));
    for (const s of [2, 3, 4]) act(() => result.current.goToStep(s));
    expect(result.current.completed).toBe(false);
    act(() => result.current.recordChallengeAttempt({ answer: 220, passed: false }));
    expect(result.current.completed).toBe(false);
    act(() => result.current.recordChallengeAttempt({ answer: 560, passed: true }));
    expect(result.current.completed).toBe(true);
    act(() => result.current.goToStep(5));
    expect(result.current.step).toBe(5);
  });

  it("las rutas tienen progreso independiente", () => {
    const kids = renderHook(() => useProgress("kids"));
    const line = renderHook(() => useProgress("line"));
    act(() => kids.result.current.goToStep(1));
    expect(kids.result.current.step).toBe(1);
    expect(line.result.current.step).toBe(0);
  });

  it("datos dañados: reinicia y avisa; el aviso persiste tras la primera escritura", () => {
    window.localStorage.setItem(progressKey("line"), "{basura");
    const { result } = renderHook(() => useProgress("line"));
    expect(result.current.step).toBe(0);
    expect(result.current.recovered).toBe(true);

    act(() => result.current.goToStep(1));
    expect(result.current.step).toBe(1);
    expect(result.current.recovered).toBe(true);
    expect(parseProgress(window.localStorage.getItem(progressKey("line")), "line").status).toBe("valid");

    act(() => result.current.dismissRecovery());
    expect(result.current.recovered).toBe(false);
    expect(result.current.step).toBe(1);
  });

  it("descartar el aviso elimina datos dañados", () => {
    window.localStorage.setItem(progressKey("kids"), JSON.stringify({ schemaVersion: 1, step: 99 }));
    const { result } = renderHook(() => useProgress("kids"));
    expect(result.current.recovered).toBe(true);
    act(() => result.current.dismissRecovery());
    expect(window.localStorage.getItem(progressKey("kids"))).toBeNull();
    expect(result.current.recovered).toBe(false);
  });

  it("reset borra el progreso", () => {
    const { result } = renderHook(() => useProgress("kids"));
    act(() => result.current.goToStep(1));
    act(() => result.current.reset());
    expect(result.current.step).toBe(0);
    expect(window.localStorage.getItem(progressKey("kids"))).toBeNull();
  });

  it("sin localStorage usa memoria y lo indica", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    const { result } = renderHook(() => useProgress("kids"));
    expect(result.current.storage).toBe("memory");
    act(() => result.current.goToStep(1));
    expect(result.current.step).toBe(1);
  });

  it("el snapshot es estable si no cambian los datos", () => {
    expect(readProgressSnapshot("line")).toBe(readProgressSnapshot("line"));
  });

  it("normaliza la ruta para la clave", () => {
    expect(progressKey(" Line ")).toBe(progressKey("line"));
    expect(progressKey("../x")).toBe(progressKey("x"));
  });
});
