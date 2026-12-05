/**
 * Eventos por concepto: deduplicación en la bandeja local y sincronización que conserva el
 * concepto, el intento y el experimento (con o sin la migración de columnas aplicada).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { DUPLICATE_WINDOW_MS, logEvent, readEvents, resetEventThrottleForTests } from "@/lib/lessons/events";
import { resetLessonStoreForTests } from "@/lib/lessons/progress";
import { resetStorageForTests } from "@/lib/storage";
import { foldEventIds, toEventRows } from "@/lib/sync/mappers";
import { syncAll } from "@/lib/sync/sync";

const USER = "00000000-0000-4000-8000-0000000000a1";
const ctx = { lessonId: "line-ohm", contentVersion: "1.0.0", blockId: "b1", conceptId: "2.2-001" };

beforeEach(() => {
  resetStorageForTests();
  resetLessonStoreForTests();
  resetEventThrottleForTests();
  localStorage.clear();
});

describe("deduplicación de eventos", () => {
  it("lesson_started y lesson_completed se registran una vez por lección", () => {
    expect(logEvent("lesson_started", ctx)).not.toBeNull();
    expect(logEvent("lesson_started", ctx)).toBeNull();
    expect(logEvent("lesson_started", { ...ctx, lessonId: "otra" })).not.toBeNull();
    expect(logEvent("lesson_completed", ctx)).not.toBeNull();
    expect(logEvent("lesson_completed", ctx)).toBeNull();
    expect(readEvents().map((e) => e.type)).toEqual(["lesson_started", "lesson_started", "lesson_completed"]);
  });

  it("un intento idéntico dentro de la ventana se descarta; otro intento o pasada la ventana, no", () => {
    let t = Date.parse("2026-12-05T10:00:00.000Z");
    const now = () => t;
    const a1 = { ...ctx, attemptId: "line-ohm:b1:1" };
    expect(logEvent("exercise_attempted", a1, { correct: false }, now)).not.toBeNull();
    t += 200;
    expect(logEvent("exercise_attempted", a1, { correct: false }, now)).toBeNull();
    expect(logEvent("exercise_attempted", { ...ctx, attemptId: "line-ohm:b1:2" }, { correct: true }, now)).not.toBeNull();
    t += DUPLICATE_WINDOW_MS + 1;
    expect(logEvent("exercise_attempted", a1, { correct: false }, now)).not.toBeNull();
    expect(readEvents()).toHaveLength(3);
  });

  it("eventos del mismo bloque con datos distintos no se confunden (varias competencias)", () => {
    for (const c of ["ohm", "medicion", "seguridad"]) logEvent("competency_updated", ctx, { competency: c });
    expect(readEvents()).toHaveLength(3);
  });

  it("un experimento completado se registra una vez por bloque y experimento", () => {
    const e = { ...ctx, experimentId: "exp-1" };
    expect(logEvent("simulator_experiment_completed", e)).not.toBeNull();
    expect(logEvent("simulator_experiment_completed", e)).toBeNull();
    expect(logEvent("simulator_experiment_completed", { ...e, experimentId: "exp-2" })).not.toBeNull();
  });
});

describe("sincronización por concepto", () => {
  it("las filas llevan concepto, intento y experimento en columnas propias", () => {
    logEvent("exercise_attempted", { ...ctx, attemptId: "line-ohm:b1:1", experimentId: "exp-1" }, { correct: true });
    const [row] = toEventRows(USER, readEvents());
    expect(row).toMatchObject({ concept_id: "2.2-001", attempt_id: "line-ohm:b1:1", experiment_id: "exp-1", block_id: "b1" });
  });

  it("un id de concepto que no sigue el formato de la matriz no se registra", () => {
    logEvent("hint_requested", { ...ctx, conceptId: "<script>" });
    expect(toEventRows(USER, readEvents())[0]?.concept_id).toBeNull();
  });

  it("sin la migración aplicada, los ids viajan dentro de data y se avisa", async () => {
    logEvent("exercise_attempted", { ...ctx, attemptId: "line-ohm:b1:1" }, { correct: true });
    const sent: unknown[][] = [];
    let call = 0;
    const client = {
      from: (table: string) => ({
        select: () => ({ eq: async () => ({ data: [], error: null }) }),
        upsert: async (rows: unknown[]) => {
          if (table !== "events") return { error: null };
          sent.push(rows);
          call += 1;
          return { error: call === 1 ? { message: "Could not find the 'concept_id' column of 'events' in the schema cache" } : null };
        },
      }),
    } as never;
    const report = await syncAll(client, USER);
    expect(report.error).toBeNull();
    expect(report.warning).toMatch(/20261205000100_event_concepts/);
    const retry = sent[1]![0] as Record<string, unknown>;
    expect(retry).not.toHaveProperty("concept_id");
    expect(retry.data).toMatchObject({ correct: true, concept_id: "2.2-001", attempt_id: "line-ohm:b1:1" });
    expect(readEvents()).toEqual([]);
  });

  it("foldEventIds deja la fila igual cuando no hay ids", () => {
    const row = { user_id: USER, type: "lesson_started", lesson_id: "l", block_id: null, content_version: "1", data: null, client_at: "x", idempotency_key: "12345678", concept_id: null, attempt_id: null, experiment_id: null };
    expect(foldEventIds(row)).toEqual({ user_id: USER, type: "lesson_started", lesson_id: "l", block_id: null, content_version: "1", data: null, client_at: "x", idempotency_key: "12345678" });
  });

  it("un error que no es de columnas no se oculta y los eventos quedan en la bandeja", async () => {
    logEvent("lesson_started", ctx);
    const client = {
      from: (table: string) => ({
        select: () => ({ eq: async () => ({ data: [], error: null }) }),
        upsert: async () => ({ error: table === "events" ? { message: "permission denied for table events" } : null }),
      }),
    } as never;
    const report = await syncAll(client, USER);
    expect(report.error).toBe("permission denied for table events");
    expect(readEvents()).toHaveLength(1);
  });
});
