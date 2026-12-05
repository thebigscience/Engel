// @vitest-environment node
/**
 * Servicio y API del coach (32.3, 32.7–32.9, 32.11) con un cliente administrativo simulado que
 * registra cada operación. Comprueba lo que la base de datos no ve: que el alta usa el correo
 * técnico confirmado, que la contraseña no se guarda en ningún registro, que no se tocan alumnos
 * ni equipos de otro coach y que las rutas de la API exigen coach, mismo origen y propiedad.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type Row = Record<string, unknown>;
interface Op {
  table: string;
  action: string;
  payload?: unknown;
  filters: [string, string, unknown][];
}

/** Cliente simulado: `tables` responde a las lecturas; todas las escrituras quedan en `ops`. */
function fakeAdmin(tables: Record<string, Row[]>) {
  const ops: Op[] = [];
  const created: Row[] = [];
  const updatedUsers: Row[] = [];
  function builder(table: string) {
    const op: Op = { table, action: "select", filters: [] };
    const run = () => {
      if (op.action !== "select") {
        ops.push(op);
        return { data: op.action === "insert" ? [{ id: "nuevo-equipo" }] : null, error: null };
      }
      const data = (tables[table] ?? []).filter((r) =>
        op.filters.every(([kind, col, v]) => (kind === "eq" ? r[col] === v : Array.isArray(v) ? v.includes(r[col]) : true)),
      );
      return { data, error: null };
    };
    const b: Record<string, unknown> = {
      select: () => b,
      insert: (p: unknown) => ((op.action = "insert"), (op.payload = p), b),
      update: (p: unknown) => ((op.action = "update"), (op.payload = p), b),
      upsert: (p: unknown) => ((op.action = "upsert"), (op.payload = p), b),
      delete: () => ((op.action = "delete"), b),
      eq: (c: string, v: unknown) => (op.filters.push(["eq", c, v]), b),
      in: (c: string, v: unknown) => (op.filters.push(["in", c, v]), b),
      order: () => b,
      limit: () => b,
      maybeSingle: async () => {
        const r = run();
        return { data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data, error: null };
      },
      single: async () => {
        const r = run();
        return { data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data, error: null };
      },
      then: (ok: (v: unknown) => unknown) => Promise.resolve(run()).then(ok),
    };
    return b;
  }
  const client = {
    from: (t: string) => builder(t),
    auth: {
      admin: {
        createUser: vi.fn(async (u: Row) => {
          const email = u.email as string;
          if ((tables.profiles ?? []).some((p) => `${p.username}@alumnos.robotics-academy.invalid` === email)) return { data: { user: null }, error: { message: "A user with this email address has already been registered" } };
          created.push(u);
          return { data: { user: { id: `id-${created.length}` } }, error: null };
        }),
        updateUserById: vi.fn(async (id: string, attrs: Row) => {
          updatedUsers.push({ id, ...attrs });
          return { data: {}, error: null };
        }),
        deleteUser: vi.fn(async () => ({ error: null })),
      },
    },
    storage: { from: () => ({ list: async () => ({ data: [] }), remove: async () => ({}) }) },
  };
  return { client, ops, created, updatedUsers };
}

const COACH = "c1";
const OTHER = "c2";
const tables = (): Record<string, Row[]> => ({
  profiles: [
    { id: "s1", role: "student", managed_by: COACH, username: "ana.ejemplo" },
    { id: "s2", role: "student", managed_by: OTHER, username: "luis.muestra" },
    { id: "s3", role: "student", managed_by: OTHER, username: "en.mi.equipo" },
  ],
  team_members: [
    { team_id: "t1", user_id: COACH, membership_role: "coach" },
    { team_id: "t2", user_id: OTHER, membership_role: "coach" },
    { team_id: "t1", user_id: "s3", membership_role: "student" },
  ],
});

describe("servicio del coach", async () => {
  const svc = await import("@/lib/coach/service");

  it("el alta usa el correo técnico confirmado, guarda rutas y no registra la contraseña", async () => {
    const f = fakeAdmin(tables());
    const [r] = await svc.createStudents(f.client as never, COACH, [{ displayName: "Sofi", familyName: "Prueba", ageBand: "primaria", routes: ["kids"], teamId: undefined }]);
    expect(r).toMatchObject({ ok: true, student: { username: "sofi.prueba", routes: ["kids"] } });
    const u = f.created[0]!;
    expect(u.email).toBe("sofi.prueba@alumnos.robotics-academy.invalid");
    expect(u.email_confirm).toBe(true);
    expect(u.app_metadata).toMatchObject({ account: "student", username: "sofi.prueba", managed_by: COACH });
    expect(u.user_metadata).toEqual({});
    const password = r!.ok ? r!.student.password : "";
    expect(password.length).toBeGreaterThanOrEqual(8);
    expect(JSON.stringify(f.ops)).not.toContain(password);
    expect(f.ops.find((o) => o.table === "student_routes")?.payload).toEqual([{ student_id: "id-1", route: "kids", granted_by: COACH }]);
    expect(f.ops.find((o) => o.table === "admin_audit")?.payload).toMatchObject({ action: "student.create", actor_id: COACH });
  });

  it("deja el boleto de alta antes de crear el usuario, sin la contraseña", async () => {
    const f = fakeAdmin(tables());
    const order: string[] = [];
    const create = f.client.auth.admin.createUser;
    f.client.auth.admin.createUser = vi.fn(async (u: Row) => (order.push(`auth:${f.ops.filter((o) => o.table === "student_signups").length}`), create(u)));
    const [r] = await svc.createStudents(f.client as never, COACH, [{ displayName: "Sofi", familyName: "Prueba", ageBand: "primaria", routes: ["kids"] }]);
    expect(r!.ok).toBe(true);
    expect(order).toEqual(["auth:1"]);
    const ticket = f.ops.find((o) => o.table === "student_signups")!;
    expect(ticket.action).toBe("upsert");
    expect(ticket.payload).toMatchObject({ username: "sofi.prueba", display_name: "Sofi", family_name: "Prueba", managed_by: COACH, age_band: "primaria" });
    expect(JSON.stringify(ticket.payload)).not.toContain(r!.ok ? r!.student.password : "x");
  });

  it("si Auth rechaza la cuenta, retira el boleto y explica el motivo", async () => {
    const f = fakeAdmin(tables());
    f.client.auth.admin.createUser = vi.fn(async () => ({ data: { user: null }, error: { message: "Password should contain at least one character of each", code: "weak_password" } }));
    const [r] = await svc.createStudents(f.client as never, COACH, [{ displayName: "Sofi", familyName: "Prueba", ageBand: "primaria", routes: ["kids"] }]);
    expect(r).toMatchObject({ ok: false });
    expect(r!.ok ? "" : r!.errors[0]).toMatch(/política de contraseñas/);
    const ops = f.ops.filter((o) => o.table === "student_signups");
    expect(ops.map((o) => o.action)).toEqual(["upsert", "delete"]);
    expect(ops[1]!.filters).toEqual([["eq", "username", "sofi.prueba"]]);
    expect(f.ops.some((o) => o.table === "student_routes")).toBe(false);
  });

  it("traduce los rechazos de Auth sin mostrar el error crudo", () => {
    expect(svc.createUserError({ code: "email_exists", message: "" }, "ana.ejemplo")).toBe("El usuario «ana.ejemplo» ya existe.");
    expect(svc.createUserError({ message: "Database error creating new user" }, "x")).toMatch(/migraciones/);
    expect(svc.createUserError({ message: "algo inesperado" }, "x")).toBe("No se pudo crear la cuenta.");
    expect(svc.createUserError(null, "x")).toBe("No se pudo crear la cuenta.");
  });

  it("no crea en un equipo ajeno ni duplica usuarios existentes", async () => {
    const f = fakeAdmin(tables());
    const res = await svc.createStudents(f.client as never, COACH, [
      { displayName: "X", ageBand: "primaria", routes: ["kids"], teamId: "00000000-0000-4000-8000-000000000002".replace(/.*/, "t2") },
      { displayName: "Ana", ageBand: "primaria", routes: ["kids"], username: "ana.ejemplo" },
    ]);
    expect(res[0]).toEqual({ index: 0, ok: false, errors: ["Ese equipo no es tuyo."] });
    expect(res[1]).toMatchObject({ ok: false, errors: [expect.stringMatching(/ya existe/)] });
    expect(f.created).toEqual([]);
  });

  it("un usuario generado que choca con uno existente se renumera", async () => {
    const f = fakeAdmin(tables());
    const [r] = await svc.createStudents(f.client as never, COACH, [{ displayName: "Ana", familyName: "Ejemplo", ageBand: "primaria", routes: ["kids"] }]);
    expect(r).toMatchObject({ ok: true, student: { username: "ana.ejemplo2" } });
  });

  it("administra a sus alumnos (creados o en su equipo), no a los de otro coach", async () => {
    const f = fakeAdmin(tables());
    expect(await svc.managesStudent(f.client as never, COACH, "s1")).toBe(true);
    expect(await svc.managesStudent(f.client as never, COACH, "s3")).toBe(true);
    expect(await svc.managesStudent(f.client as never, COACH, "s2")).toBe(false);
    expect(await svc.managesStudent(f.client as never, COACH, OTHER)).toBe(false);
  });

  it("suspender bloquea el inicio de sesión y marca el perfil; reactivar levanta ambos; nada se borra", async () => {
    const f = fakeAdmin(tables());
    await svc.setStatus(f.client as never, COACH, "s1", "suspended");
    await svc.setStatus(f.client as never, COACH, "s1", "active");
    expect(f.updatedUsers.map((u) => u.ban_duration)).toEqual(["876000h", "none"]);
    expect(f.ops.filter((o) => o.table === "profiles").map((o) => (o.payload as Row).status)).toEqual(["suspended", "active"]);
    expect(f.ops.some((o) => o.action === "delete")).toBe(false);
  });

  it("cambiar rutas solo agrega o quita rutas: el progreso no se toca", async () => {
    const t = tables();
    t.student_routes = [{ student_id: "s1", route: "kids" }];
    const f = fakeAdmin(t);
    expect(await svc.updateStudent(f.client as never, COACH, "s1", { routes: ["line"] })).toEqual([]);
    expect(f.ops.map((o) => `${o.action}:${o.table}`)).toEqual(["delete:student_routes", "insert:student_routes", "insert:admin_audit"]);
  });

  it("restablecer la contraseña no la escribe en la auditoría", async () => {
    const f = fakeAdmin(tables());
    expect(await svc.resetPassword(f.client as never, COACH, "s1", "nube-faro-pila-31")).toBe(true);
    expect(JSON.stringify(f.ops)).not.toContain("nube-faro-pila-31");
  });
});

describe("rutas /api/coach", async () => {
  let access: { role: string; status: string } | null = { role: "coach", status: "active" };
  let configured = true;
  let f = fakeAdmin(tables());
  vi.doMock("@/lib/auth/guard", async () => {
    const { NextResponse } = await import("next/server");
    return {
      requireCoach: async () =>
        !access
          ? { ok: false, response: NextResponse.json({}, { status: 401 }) }
          : access.role !== "coach" || access.status !== "active"
            ? { ok: false, response: NextResponse.json({}, { status: 403 }) }
            : { ok: true, access: { userId: COACH, ...access } },
      sameOrigin: (r: Request) => r.headers.get("origin") === new URL(r.url).origin,
    };
  });
  vi.doMock("@/lib/supabase/admin", () => ({ adminConfigured: () => configured, getAdminClient: () => f.client }));
  const students = await import("@/app/api/coach/estudiantes/route");
  const one = await import("@/app/api/coach/estudiantes/[id]/route");
  const pwd = await import("@/app/api/coach/estudiantes/[id]/contrasena/route");

  const ORIGIN = "http://localhost:3002";
  const req = (method: string, path: string, body?: unknown, origin = ORIGIN) =>
    new Request(`${ORIGIN}${path}`, { method, headers: { "content-type": "application/json", origin }, body: body === undefined ? undefined : JSON.stringify(body) });
  const params = (id: string) => ({ params: Promise.resolve({ id }) });
  const S1 = "00000000-0000-4000-8000-0000000000a1";
  const S2 = "00000000-0000-4000-8000-0000000000a2";

  beforeEach(() => {
    access = { role: "coach", status: "active" };
    configured = true;
    const t = tables();
    t.profiles = [
      { id: S1, role: "student", managed_by: COACH, username: "ana.ejemplo" },
      { id: S2, role: "student", managed_by: OTHER, username: "luis.muestra" },
    ];
    f = fakeAdmin(t);
  });

  it("sin sesión 401; un estudiante 403; sin clave administrativa 503", async () => {
    access = null;
    expect((await students.GET(req("GET", "/api/coach/estudiantes"))).status).toBe(401);
    access = { role: "student", status: "active" };
    expect((await students.GET(req("GET", "/api/coach/estudiantes"))).status).toBe(403);
    access = { role: "coach", status: "active" };
    configured = false;
    expect((await students.GET(req("GET", "/api/coach/estudiantes"))).status).toBe(503);
  });

  it("las escrituras desde otro origen se rechazan antes de todo", async () => {
    expect((await students.POST(req("POST", "/api/coach/estudiantes", { alumnos: [] }, "https://otro.example"))).status).toBe(403);
  });

  it("no edita, restablece ni elimina alumnos de otro coach", async () => {
    expect((await one.PATCH(req("PATCH", `/api/coach/estudiantes/${S2}`, { status: "suspended" }), params(S2))).status).toBe(404);
    expect((await pwd.POST(req("POST", `/api/coach/estudiantes/${S2}/contrasena`, {}), params(S2))).status).toBe(404);
    expect((await one.DELETE(req("DELETE", `/api/coach/estudiantes/${S2}`, { confirmar: "luis.muestra" }), params(S2))).status).toBe(404);
    expect(f.client.auth.admin.updateUserById).not.toHaveBeenCalled();
    expect(f.client.auth.admin.deleteUser).not.toHaveBeenCalled();
  });

  it("restablece la contraseña de su alumno y la devuelve una sola vez", async () => {
    const res = await pwd.POST(req("POST", `/api/coach/estudiantes/${S1}/contrasena`, {}), params(S1));
    const body = (await res.json()) as { password: string };
    expect(res.status).toBe(200);
    expect(body.password).toMatch(/^[a-z]+-[a-z]+-[a-z]+-\d\d$/);
    expect(f.client.auth.admin.updateUserById).toHaveBeenCalledWith(S1, { password: body.password });
  });

  it("eliminar exige escribir el usuario exacto", async () => {
    expect((await one.DELETE(req("DELETE", `/api/coach/estudiantes/${S1}`, { confirmar: "ana" }), params(S1))).status).toBe(400);
    expect(f.client.auth.admin.deleteUser).not.toHaveBeenCalled();
    expect((await one.DELETE(req("DELETE", `/api/coach/estudiantes/${S1}`, { confirmar: "ana.ejemplo" }), params(S1))).status).toBe(200);
    expect(f.client.auth.admin.deleteUser).toHaveBeenCalledWith(S1);
  });

  it("un id con formato inválido no llega a la base de datos", async () => {
    expect((await one.PATCH(req("PATCH", "/api/coach/estudiantes/../../x", { status: "active" }), params("../../x"))).status).toBe(404);
  });

  it("el alta masiva rechaza lotes vacíos o de más de 200", async () => {
    expect((await students.POST(req("POST", "/api/coach/estudiantes", { alumnos: [] }))).status).toBe(400);
    const many = Array.from({ length: 201 }, (_, i) => ({ displayName: `A${i}`, ageBand: "primaria", routes: ["kids"] }));
    expect((await students.POST(req("POST", "/api/coach/estudiantes", { alumnos: many }))).status).toBe(400);
  });
});
