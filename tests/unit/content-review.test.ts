/**
 * Revisión docente: aprobar exige la lista completa, pedir cambios exige decir cuáles, la
 * exportación no lleva identificadores de personas y solo las revisiones de la versión vigente
 * cuentan para los conceptos de la matriz.
 */
import { describe, expect, it } from "vitest";
import { CURRICULUM_LESSONS } from "@/content/curriculum";
import { conceptReviews, exportReviews, lessonReviewState, parseChecks, REVIEW_CHECKS, validateReviewDraft, type ContentReviewRow, type LessonReview } from "@/lib/content-review";

const ALL = Object.fromEntries(REVIEW_CHECKS.map((c) => [c.id, true]));

describe("validación de la revisión", () => {
  it("pide rol y veredicto", () => {
    expect(validateReviewDraft({ role: "", verdict: "aprobado", checks: ALL, notes: "" })).toMatchObject({ ok: false });
    expect(validateReviewDraft({ role: "docente", verdict: "", checks: ALL, notes: "" })).toMatchObject({ ok: false });
  });
  it("aprobar exige cumplir toda la lista", () => {
    expect(validateReviewDraft({ role: "docente", verdict: "aprobado", checks: { ...ALL, seguridad: false }, notes: "" })).toMatchObject({ ok: false, error: expect.stringContaining("toda la lista") });
    expect(validateReviewDraft({ role: "docente", verdict: "aprobado", checks: ALL, notes: "  " })).toEqual({ ok: true, role: "docente", verdict: "aprobado", notes: "" });
  });
  it("pedir cambios exige decir cuáles", () => {
    expect(validateReviewDraft({ role: "especialista", verdict: "cambios", checks: {}, notes: "corto" })).toMatchObject({ ok: false });
    expect(validateReviewDraft({ role: "especialista", verdict: "cambios", checks: {}, notes: "Paso 3: la corriente debe ir en mA." })).toMatchObject({ ok: true });
  });
  it("solo acepta criterios conocidos con valor booleano", () => {
    expect(parseChecks({ exactitud: true, nivel: "sí", inventado: true })).toEqual({ exactitud: true });
    expect(parseChecks(null)).toEqual({});
  });
});

const row = (over: Partial<ContentReviewRow>): ContentReviewRow => ({
  id: "r",
  lesson_id: "x",
  lesson_version: "1.0.0",
  reviewer_id: "00000000-0000-4000-8000-0000000000c1",
  reviewer_role: "docente",
  verdict: "aprobado",
  checks: ALL,
  notes: "",
  created_at: "2026-12-18T10:00:00Z",
  updated_at: "2026-12-18T10:00:00Z",
  ...over,
});

describe("exportación y estado", () => {
  it("exporta sin identificadores de personas, con la fecha del último cambio", () => {
    const out = exportReviews([row({ lesson_id: "b", updated_at: "2026-12-20T09:00:00Z" }), row({ lesson_id: "a" })]);
    expect(out.map((r) => r.lesson)).toEqual(["a", "b"]);
    expect(out[1]).toEqual({ lesson: "b", version: "1.0.0", role: "docente", date: "2026-12-20", verdict: "aprobado", checks: ALL, notes: "" });
    expect(JSON.stringify(out)).not.toContain("0000000000c1");
  });
  it("una petición de cambios vigente manda; una revisión de otra versión mayor no cuenta", () => {
    expect(lessonReviewState([], "1.0.0")).toBe("sin-revisar");
    expect(lessonReviewState([row({}), row({ verdict: "cambios" })], "1.2.0")).toBe("cambios");
    expect(lessonReviewState([row({ lesson_version: "1.0.0" })], "2.0.0")).toBe("sin-revisar");
  });
});

describe("revisiones de lección → conceptos de la matriz", () => {
  const lesson = CURRICULUM_LESSONS.find((l) => (l.curriculum?.concepts.length ?? 0) > 1)!;
  const review: LessonReview = { lesson: lesson.id, version: lesson.version, role: "docente", date: "2026-12-18", verdict: "aprobado", checks: ALL, notes: "" };

  it("una revisión de la lección cubre cada uno de sus conceptos", () => {
    const out = conceptReviews([review], CURRICULUM_LESSONS);
    expect(out.map((r) => r.concept)).toEqual(lesson.curriculum!.concepts);
    expect(out.every((r) => r.role === "docente" && r.verdict === "aprobado")).toBe(true);
  });
  it("no cuenta revisiones de otra versión mayor ni de lecciones sin conceptos", () => {
    const major = Number(lesson.version.split(".")[0]);
    expect(conceptReviews([{ ...review, version: `${major + 1}.0.0` }], CURRICULUM_LESSONS)).toEqual([]);
    expect(conceptReviews([{ ...review, lesson: "eng-raspberry-pi" }], CURRICULUM_LESSONS)).toEqual([]);
  });
});
