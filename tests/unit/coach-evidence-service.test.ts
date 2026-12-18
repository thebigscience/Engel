// @vitest-environment node
/**
 * Servicio de evidencias, revisiones y actividad del coach con un cliente administrativo simulado:
 * solo alumnos propios, revisión validada y sin comentario en la auditoría, eventos por páginas.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type Row = Record<string, unknown>;

function fake(tables: Record<string, Row[]>) {
  const writes: { table: string; action: string; payload: unknown; options?: unknown }[] = [];
  const calls: { table: string; range?: [number, number] }[] = [];
  function builder(table: string) {
    const filters: ((r: Row) => boolean)[] = [];
    let range: [number, number] | undefined;
    let action = "select";
    let payload: unknown;
    let options: unknown;
    const run = () => {
      if (action !== "select") {
        writes.push({ table, action, payload, options });
        return { data: null, error: null };
      }
      calls.push({ table, range });
      let rows = (tables[table] ?? []).filter((r) => filters.every((f) => f(r)));
      if (range) rows = rows.slice(range[0], range[1] + 1);
      return { data: rows, error: null };
    };
    const b: Record<string, unknown> = {
      select: () => b,
      insert: (p: unknown) => ((action = "insert"), (payload = p), b),
      upsert: (p: unknown, o: unknown) => ((action = "upsert"), (payload = p), (options = o), b),
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), b),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), b),
      gte: (c: string, v: string) => (filters.push((r) => String(r[c]) >= v), b),
      order: () => b,
      limit: () => b,
      range: (a: number, z: number) => ((range = [a, z]), b),
      maybeSingle: async () => {
        const r = run();
        return { data: Array.isArray(r.data) ? (r.data[0] ?? null) : null, error: null };
      },
      then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok),
    };
    return b;
  }
  const client = {
    from: (t: string) => builder(t),
    storage: {
      from: () => ({
        createSignedUrls: async (paths: string[]) => ({ data: paths.map((p) => ({ path: p, signedUrl: `https://firmada.test/${p}?token=x` })), error: null }),
      }),
    },
  };
  return { client, writes, calls };
}

const COACH = "c1";
const S1 = "11111111-1111-4111-8111-111111111111";
const S2 = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";

const base = (): Record<string, Row[]> => ({
  profiles: [
    { id: S1, role: "student", managed_by: COACH, username: "ana.ejemplo", display_name: "Ana", family_name: "Ejemplo", status: "active", created_at: "x" },
    { id: S2, role: "student", managed_by: COACH, username: "beto.prueba", display_name: "Beto", family_name: null, status: "active", created_at: "x" },
    { id: OTHER, role: "student", managed_by: "c2", username: "otro.coach", display_name: "Otro", family_name: null, status: "active", created_at: "x" },
  ],
  team_members: [
    { team_id: "t1", user_id: COACH, membership_role: "coach" },
    { team_id: "t1", user_id: S1, membership_role: "student" },
  ],
  teams: [{ id: "t1", name: "Línea A" }],
  student_routes: [],
  evidence: [
    { id: "e1", owner_id: S1, kind: "foto", storage_path: `${S1}/a.jpg`, caption: "Puente H", lesson_id: null, created_at: "2026-12-17" },
    { id: "e2", owner_id: OTHER, kind: "foto", storage_path: `${OTHER}/b.jpg`, caption: null, lesson_id: null, created_at: "2026-12-17" },
  ],
  reviews: [],
  events: [],
});

const FULL = { funcionamiento: 3, proceso: 2, explicacion: 3, seguridad: 4 } as const;

describe("evidencias del coach", async () => {
  const svc = await import("@/lib/coach/evidence-service");

  it("lista solo evidencias de sus alumnos, con nombre y URL temporal", async () => {
    const f = fake(base());
    const list = await svc.coachEvidence(f.client as never, COACH);
    expect(list.map((e) => e.id)).toEqual(["e1"]);
    expect(list[0]).toMatchObject({ student: "Ana Ejemplo", review: null, url: `https://firmada.test/${S1}/a.jpg?token=x` });
  });

  it("no revisa evidencias de alumnos ajenos", async () => {
    const f = fake(base());
    expect(await svc.saveReview(f.client as never, COACH, "e2", { criteria: FULL, feedback: "" })).toEqual({ ok: false, status: 404, error: "Evidencia no encontrada." });
    expect(f.writes).toEqual([]);
  });

  it("exige todos los criterios antes de guardar", async () => {
    const f = fake(base());
    const r = await svc.saveReview(f.client as never, COACH, "e1", { criteria: { funcionamiento: 3 }, feedback: "" });
    expect(r).toMatchObject({ ok: false, status: 400 });
    expect(f.writes).toEqual([]);
  });

  it("guarda una sola revisión por evidencia y la auditoría no copia el comentario", async () => {
    const f = fake(base());
    expect(await svc.saveReview(f.client as never, COACH, "e1", { criteria: FULL, feedback: " Revisa la polaridad del motor. " })).toEqual({ ok: true });
    const up = f.writes.find((w) => w.table === "reviews")!;
    expect(up.action).toBe("upsert");
    expect(up.options).toEqual({ onConflict: "evidence_id,coach_id" });
    expect(up.payload).toMatchObject({ evidence_id: "e1", coach_id: COACH, rubric_version: "evidencia-1.0", score: 3, criteria: FULL, feedback: "Revisa la polaridad del motor." });
    const log = f.writes.find((w) => w.table === "admin_audit")!;
    expect(log.payload).toMatchObject({ action: "evidence.review", target_id: S1, data: { evidence: "e1", score: 3 } });
    expect(JSON.stringify(log.payload)).not.toContain("polaridad");
  });
});

describe("actividad del grupo", async () => {
  const svc = await import("@/lib/coach/evidence-service");
  const ev = (user_id: string, i: number) => ({ user_id, type: "exercise_attempted", lesson_id: "ohm", block_id: "ex1", data: { correct: i % 2 === 0 }, client_at: `2026-12-1${i % 8}T10:00:00Z` });

  it("trae eventos por páginas de 1000 hasta agotarlos", async () => {
    const t = base();
    t.events = Array.from({ length: 2300 }, (_, i) => ev(S1, i));
    const f = fake(t);
    const r = await svc.fetchEvents(f.client as never, [S1], "2026-01-01T00:00:00Z");
    expect(r.events).toHaveLength(2300);
    expect(r.truncated).toBe(false);
    expect(f.calls.filter((c) => c.table === "events").map((c) => c.range)).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("solo con alumnos del coach, y del equipo si se pide", async () => {
    const t = base();
    t.events = [ev(S1, 0), ev(S2, 1), ev(OTHER, 2)];
    const f = fake(t);
    const all = await svc.groupActivity(f.client as never, COACH, { days: 3650 });
    expect(all.students.map((s) => s.name).sort()).toEqual(["Ana Ejemplo", "Beto"]);
    expect(all.events.map((e) => e.user_id).sort()).toEqual([S1, S2].sort());
    const team = await svc.groupActivity(f.client as never, COACH, { teamId: "t1", days: 3650 });
    expect(team.students.map((s) => s.id)).toEqual([S1]);
    expect(team.events.every((e) => e.user_id === S1)).toBe(true);
  });

  it("sin alumnos no consulta eventos", async () => {
    const f = fake({ ...base(), profiles: [] , team_members: [] });
    expect(await svc.fetchEvents(f.client as never, [], "2026-01-01")).toEqual({ events: [], truncated: false });
    expect(f.calls.some((c) => c.table === "events")).toBe(false);
  });
});
