/**
 * Analítica del grupo, historial, rúbrica y reglas de evidencias, con eventos y archivos de
 * ejemplo calculados a mano.
 */
import { describe, expect, it } from "vitest";
import { hardestExercises, lessonSummaries, percent, studentHistory, studentStatuses, type EventRow } from "@/lib/coach/insights";
import { overallScore, parseCriteria, validateReview } from "@/lib/coach/rubric";
import { checkEvidenceFile, cleanCaption, evidencePath, EVIDENCE_MAX_BYTES } from "@/lib/evidence";

const A = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000a2";
const C = "00000000-0000-4000-8000-0000000000a3";

const ev = (user_id: string, type: string, lesson_id: string, client_at: string, block_id: string | null = null, data: Record<string, unknown> | null = null): EventRow => ({
  user_id,
  type,
  lesson_id,
  block_id,
  data,
  client_at,
});

const EVENTS: EventRow[] = [
  ev(A, "lesson_started", "ohm", "2026-12-10T10:00:00Z"),
  ev(A, "exercise_attempted", "ohm", "2026-12-10T10:05:00Z", "ex1", { correct: false }),
  ev(A, "exercise_attempted", "ohm", "2026-12-10T10:06:00Z", "ex1", { correct: true }),
  ev(A, "exercise_answered", "ohm", "2026-12-10T10:06:00Z", "ex1", { attempts: 2 }),
  ev(A, "lesson_completed", "ohm", "2026-12-10T10:30:00Z"),
  ev(B, "lesson_started", "ohm", "2026-12-16T09:00:00Z"),
  ev(B, "hint_requested", "ohm", "2026-12-16T09:02:00Z", "ex1"),
  ...[false, false, false, false, true].map((ok, i) => ev(B, "exercise_attempted", "ohm", `2026-12-16T09:1${i}:00Z`, "ex1", { correct: ok })),
  ev(B, "exercise_attempted", "pwm", "2026-12-16T09:30:00Z", "ex2", { correct: true }),
];

const NOW = new Date("2026-12-18T12:00:00Z");

describe("analítica del grupo", () => {
  it("resume cada lección: alumnos que empiezan y terminan, intentos, aciertos y pistas", () => {
    const ohm = lessonSummaries(EVENTS).find((s) => s.lessonId === "ohm")!;
    // A: 2 intentos (1 acierto); B: 5 intentos (1 acierto) → 2 / 7.
    expect(ohm).toEqual({ lessonId: "ohm", started: 2, completed: 1, attempts: 7, correct: 2, hints: 1, accuracy: 2 / 7 });
    expect(lessonSummaries(EVENTS)[0]!.lessonId).toBe("ohm");
  });

  it("los ejercicios más difíciles exigen un mínimo de intentos", () => {
    expect(hardestExercises(EVENTS)).toEqual([{ lessonId: "ohm", blockId: "ex1", attempts: 7, students: 2, accuracy: 2 / 7 }]);
    expect(hardestExercises(EVENTS, { minAttempts: 1 }).map((h) => h.blockId)).toEqual(["ex1", "ex2"]);
  });

  it("señala quién no empieza, quién lleva una semana inactivo y quién acierta poco", () => {
    const st = studentStatuses(
      [
        { id: A, name: "Ana" },
        { id: B, name: "Beto" },
        { id: C, name: "Caro" },
      ],
      EVENTS,
      NOW,
    );
    const by = Object.fromEntries(st.map((s) => [s.student.name, s]));
    expect(by.Ana!.reasons).toEqual(["inactivo"]); // última actividad hace 8 días
    expect(by.Beto!.reasons).toEqual(["pocos-aciertos"]); // 2 de 6 = 33 %
    expect(by.Beto!.accuracy).toBeCloseTo(2 / 6);
    expect(by.Caro!.reasons).toEqual(["sin-actividad"]);
    expect(by.Ana!.completed).toBe(1);
    expect(percent(by.Beto!.accuracy)).toBe("33 %");
    expect(percent(null)).toBe("—");
  });

  it("con menos de 5 intentos no se juzga la precisión", () => {
    const few = EVENTS.filter((e) => e.user_id === A);
    expect(studentStatuses([{ id: A, name: "Ana" }], few, new Date("2026-12-11T00:00:00Z"))[0]!.reasons).toEqual([]);
  });
});

describe("historial del alumno", () => {
  it("conserva cada intento, del más reciente al más antiguo, sin mezclar alumnos", () => {
    const h = studentHistory(EVENTS, A);
    // Mismo minuto: el orden de llegada se conserva (el intento antes de «resuelto»).
    expect(h.map((i) => i.kind)).toEqual(["completada", "intento", "resuelto", "intento", "inicio"]);
    expect(h[0]).toMatchObject({ kind: "completada", lessonId: "ohm" });
    expect(h.filter((i) => i.kind === "intento").map((i) => i.correct)).toEqual([true, false]);
    expect(h.find((i) => i.kind === "resuelto")!.attempts).toBe(2);
    expect(h.at(-1)).toMatchObject({ kind: "inicio" });
    expect(h.every((i) => i.lessonId === "ohm")).toBe(true);
    expect(studentHistory(EVENTS, C)).toEqual([]);
  });
});

describe("rúbrica", () => {
  it("la global es el promedio redondeado de los criterios", () => {
    expect(overallScore({ funcionamiento: 3, proceso: 2, explicacion: 3, seguridad: 4 })).toBe(3); // 12/4
    expect(overallScore({ funcionamiento: 1, proceso: 2 })).toBe(2); // 1.5 → 2
    expect(overallScore({})).toBeNull();
  });

  it("exige todos los criterios y acota el comentario", () => {
    expect(validateReview({ criteria: { funcionamiento: 3 }, feedback: "" })).toEqual({ ok: false, error: "Falta calificar: Proceso, Explicación, Seguridad y orden." });
    expect(validateReview({ criteria: { funcionamiento: 4, proceso: 4, explicacion: 3, seguridad: 3 }, feedback: "  Mide antes de soldar.  " })).toEqual({
      ok: true,
      score: 4, // 3.5 → 4
      feedback: "Mide antes de soldar.",
    });
    expect(validateReview({ criteria: { funcionamiento: 0, proceso: 0, explicacion: 0, seguridad: 0 }, feedback: "x".repeat(2001) }).ok).toBe(false);
  });

  it("lee de la base solo criterios conocidos con valores 0–4", () => {
    expect(parseCriteria({ funcionamiento: 3, proceso: 9, otro: 2, seguridad: 1.5, explicacion: "4" })).toEqual({ funcionamiento: 3 });
    expect(parseCriteria(null)).toEqual({});
    expect(parseCriteria([1, 2])).toEqual({});
  });
});

describe("evidencias", () => {
  it("acepta los tipos del bucket hasta 10 MB y rechaza el resto", () => {
    expect(checkEvidenceFile({ type: "image/jpeg", size: 1000 })).toEqual({ ok: true, ext: "jpg", kind: "foto" });
    expect(checkEvidenceFile({ type: "text/csv", size: 10 })).toEqual({ ok: true, ext: "csv", kind: "telemetria" });
    expect(checkEvidenceFile({ type: "image/gif", size: 10 }).ok).toBe(false);
    expect(checkEvidenceFile({ type: "image/png", size: EVIDENCE_MAX_BYTES + 1 }).ok).toBe(false);
    expect(checkEvidenceFile({ type: "image/png", size: 0 }).ok).toBe(false);
  });

  it("el nombre en el almacén es la carpeta del alumno y un identificador aleatorio", () => {
    expect(evidencePath(A, "png", B)).toBe(`${A}/${B}.png`);
    expect(() => evidencePath("../otro", "png", B)).toThrow();
  });

  it("la descripción se limpia y se acota a 280 caracteres", () => {
    expect(cleanCaption("  Mi   robot\nsiguiendo la línea ")).toBe("Mi robot siguiendo la línea");
    expect(cleanCaption("   ")).toBeNull();
    expect(cleanCaption("a".repeat(400))).toHaveLength(280);
  });
});
