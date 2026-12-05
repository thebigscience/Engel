import { beforeEach, describe, expect, it, vi } from "vitest";
import { getLesson } from "@/content/lessons";
import { logEvent, readEvents, resetEventThrottleForTests } from "@/lib/lessons/events";
import { initialProgress, readLessonSnapshot, resetLessonStoreForTests, updateLesson, withResponse, withStarted } from "@/lib/lessons/progress";
import { resetStorageForTests } from "@/lib/storage";
import { isRedacted, mergeRemote, redactProgress, toEventRows, toProgressRow } from "@/lib/sync/mappers";
import { syncAll } from "@/lib/sync/sync";
import { readSupabaseEnv } from "@/lib/supabase/env";

const lesson = getLesson("eng-ley-de-ohm")!;
const USER = "00000000-0000-4000-8000-0000000000a1";

beforeEach(() => {
  resetStorageForTests();
  resetLessonStoreForTests();
  resetEventThrottleForTests();
  localStorage.clear();
});

function withOpen(text: string, at: string) {
  const p = withStarted(initialProgress(lesson), at);
  const r = withResponse(p, "o-explica", { kind: "open", value: text }, { correct: true, message: "" }, at);
  return { ...r, updatedAt: at };
}

describe("mappers de sincronización", () => {
  it("nunca sube el texto de respuestas abiertas", () => {
    const p = withOpen("Mi robot usa un LED de 2 V con 220 Ω y por eso...", "2026-12-04T10:00:00.000Z");
    const row = toProgressRow(USER, p)!;
    const last = row.state.blocks["o-explica"]?.last;
    expect(last?.kind).toBe("open");
    expect(last && last.kind === "open" && isRedacted(last.value)).toBe(true);
    expect(JSON.stringify(row)).not.toContain("Mi robot");
  });

  it("no sube progreso vacío", () => {
    expect(toProgressRow(USER, initialProgress(lesson))).toBeNull();
  });

  it("gana el más reciente y conserva el texto local", () => {
    const local = withOpen("texto privado", "2026-12-04T10:00:00.000Z");
    const remote = { ...redactProgress(local), step: 3, maxStep: 3, updatedAt: "2026-12-04T11:00:00.000Z" };
    const merged = mergeRemote(local, remote)!;
    expect(merged.step).toBe(3);
    expect(merged.blocks["o-explica"]?.last).toEqual({ kind: "open", value: "texto privado" });
    expect(mergeRemote(remote, local)).toBeNull();
  });

  it("convierte eventos con clave idempotente", () => {
    const e = logEvent("lesson_started", { lessonId: lesson.id, contentVersion: lesson.version })!;
    expect(toEventRows(USER, [e])[0]).toMatchObject({ user_id: USER, type: "lesson_started", idempotency_key: e.id });
  });
});

describe("configuración de Supabase", () => {
  it("sin variables o con URL insegura no se activa", () => {
    expect(readSupabaseEnv(undefined, undefined)).toBeNull();
    expect(readSupabaseEnv("http://ejemplo.supabase.co", "x".repeat(40))).toBeNull();
    expect(readSupabaseEnv("https://ejemplo.supabase.co", "corta")).toBeNull();
    // Solo claves publicables o JWT anon llegan al navegador (antes bastaba cualquier cadena larga).
    const publishable = "sb_publishable_" + "x".repeat(30);
    const jwt = (role: string) => ["eyJhbGciOiJIUzI1NiJ9", Buffer.from(JSON.stringify({ role })).toString("base64url"), "firma"].join(".");
    expect(readSupabaseEnv("https://ejemplo.supabase.co", publishable)).not.toBeNull();
    expect(readSupabaseEnv("http://127.0.0.1:54321", jwt("anon"))).not.toBeNull();
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(readSupabaseEnv("https://ejemplo.supabase.co", "x".repeat(40))).toBeNull();
    expect(readSupabaseEnv("https://ejemplo.supabase.co", "sb_secret_" + "x".repeat(30))).toBeNull();
    expect(readSupabaseEnv("https://ejemplo.supabase.co", jwt("service_role"))).toBeNull();
    // El aviso nunca incluye la clave.
    for (const call of err.mock.calls) expect(String(call[0])).not.toMatch(/sb_secret_x|eyJ/);
    err.mockRestore();
  });
});

/** Cliente falso mínimo con la forma de supabase-js usada por syncAll. */
function fakeClient(remoteRows: { lesson_id: string; state: unknown }[], fail?: string) {
  const calls: { table: string; op: string; rows?: unknown[] }[] = [];
  const client = {
    from(table: string) {
      return {
        select: () => ({ eq: async () => ({ data: remoteRows, error: null }) }),
        upsert: async (rows: unknown[]) => {
          calls.push({ table, op: "upsert", rows });
          return { error: fail && table === "events" ? { message: fail } : null };
        },
      };
    },
  };
  return { client: client as never, calls };
}

describe("syncAll", () => {
  it("trae progreso remoto más reciente, sube el local y vacía la bandeja", async () => {
    updateLesson(lesson, (p) => withStarted(p, "2026-12-04T09:00:00.000Z"));
    logEvent("lesson_started", { lessonId: lesson.id, contentVersion: lesson.version });
    // Estado remoto válido y más reciente: el calentamiento ya resuelto en otro dispositivo.
    const solved = withResponse(readLessonSnapshot(lesson).progress, "n-conversion", { kind: "numeric", value: 25 }, { correct: true, message: "" }, "2999-01-01T00:00:00.000Z");
    const remoteState = { ...solved, updatedAt: "2999-01-01T00:00:00.000Z" };
    const { client, calls } = fakeClient([{ lesson_id: lesson.id, state: remoteState }]);
    const report = await syncAll(client, USER);
    expect(report.error).toBeNull();
    expect(report.pulled).toBe(1);
    expect(readLessonSnapshot(lesson).progress.blocks["n-conversion"]?.correct).toBe(true);
    expect(calls.find((c) => c.table === "lesson_progress")?.rows).toHaveLength(1);
    expect(report.events).toBe(1);
    expect(readEvents()).toEqual([]);
  });

  it("si el servidor falla, los eventos quedan para el siguiente intento", async () => {
    logEvent("lesson_started", { lessonId: lesson.id, contentVersion: lesson.version });
    const { client } = fakeClient([], "red caída");
    const report = await syncAll(client, USER);
    expect(report.error).toBe("red caída");
    expect(readEvents()).toHaveLength(1);
  });

  it("rechaza estado remoto incoherente (pasos bloqueados saltados)", async () => {
    const bad = { ...initialProgress(lesson), step: 5, maxStep: 5, startedAt: "2999-01-01T00:00:00.000Z", updatedAt: "2999-01-01T00:00:00.000Z" };
    const { client } = fakeClient([{ lesson_id: lesson.id, state: bad }]);
    expect((await syncAll(client, USER)).pulled).toBe(0);
    expect(readLessonSnapshot(lesson).progress.step).toBe(0);
  });

  it("ignora filas remotas dañadas o de lecciones desconocidas", async () => {
    const { client } = fakeClient([
      { lesson_id: "no-existe", state: {} },
      { lesson_id: lesson.id, state: { basura: true } },
    ]);
    const report = await syncAll(client, USER);
    expect(report.pulled).toBe(0);
    expect(report.error).toBeNull();
  });
});
