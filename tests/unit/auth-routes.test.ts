// @vitest-environment node
/**
 * Rutas de acceso (32.2, 32.4, 32.11) con un cliente de Supabase simulado: el servidor arma el
 * correo técnico, responde igual ante cualquier fallo (sin enumerar usuarios), limita intentos,
 * cierra la sesión de cuentas que no deben entrar por esa puerta y rechaza otros orígenes.
 * La verificación contra un proyecto Supabase real está en docs/SUPABASE_SETUP.md.
 */
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

vi.mock("server-only", () => ({}));

type AsyncFn = (...args: unknown[]) => Promise<unknown>;
interface Fake {
  signInWithPassword: Mock<AsyncFn>;
  signOut: Mock<AsyncFn>;
  signUp: Mock<AsyncFn>;
  resetPasswordForEmail: Mock<AsyncFn>;
  rpc: Mock<AsyncFn>;
}
let fake: Fake;

vi.mock("@/lib/supabase/server", () => ({
  getServerClient: async () => ({
    auth: {
      signInWithPassword: (...a: unknown[]) => fake.signInWithPassword(...a),
      signOut: (...a: unknown[]) => fake.signOut(...a),
      signUp: (...a: unknown[]) => fake.signUp(...a),
      resetPasswordForEmail: (...a: unknown[]) => fake.resetPasswordForEmail(...a),
    },
    rpc: (...a: unknown[]) => fake.rpc(...a),
  }),
}));

const ORIGIN = "http://localhost:3002";
let ip = 0;
function post(path: string, body: unknown, origin = ORIGIN) {
  ip++;
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, "x-forwarded-for": `10.0.0.${ip % 250}` },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  fake = {
    signInWithPassword: vi.fn<AsyncFn>(async () => ({ data: { user: { id: "u" } }, error: null })),
    signOut: vi.fn<AsyncFn>(async () => ({ error: null })),
    signUp: vi.fn<AsyncFn>(async () => ({ data: {}, error: { message: "registro no permitido" } })),
    resetPasswordForEmail: vi.fn<AsyncFn>(async () => ({ error: null })),
    rpc: vi.fn<AsyncFn>(async () => ({ data: { role: "student", status: "active", routes: ["kids"] } })),
  };
});

describe("POST /api/auth/estudiante", async () => {
  const { POST } = await import("@/app/api/auth/estudiante/route");

  it("entra con usuario y contraseña; el correo técnico lo arma el servidor", async () => {
    const res = await POST(post("/api/auth/estudiante", { usuario: "Ana.Ejemplo", contrasena: "luna-motor-taza-47" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, next: "/?ruta=kids" });
    expect(fake.signInWithPassword).toHaveBeenCalledWith({ email: "ana.ejemplo@alumnos.robotics-academy.invalid", password: "luna-motor-taza-47" });
  });

  it("con varias rutas va a elegir; sin rutas, al aviso", async () => {
    fake.rpc.mockResolvedValueOnce({ data: { role: "student", status: "active", routes: ["line", "maze"] } });
    expect(await (await POST(post("/api/auth/estudiante", { usuario: "luis.m", contrasena: "x".repeat(10) }))).json()).toMatchObject({ next: "/elegir-ruta" });
    fake.rpc.mockResolvedValueOnce({ data: { role: "student", status: "active", routes: [] } });
    expect(await (await POST(post("/api/auth/estudiante", { usuario: "luis.n", contrasena: "x".repeat(10) }))).json()).toMatchObject({ next: "/ingresar?estado=sin-ruta" });
  });

  it("el mismo mensaje para usuario inexistente, contraseña mala y cuenta suspendida", async () => {
    fake.signInWithPassword.mockResolvedValueOnce({ data: { user: null }, error: { message: "Invalid login credentials" } });
    const a = await POST(post("/api/auth/estudiante", { usuario: "nadie.aqui", contrasena: "x".repeat(10) }));
    fake.signInWithPassword.mockResolvedValueOnce({ data: { user: null }, error: { message: "User is banned" } });
    const b = await POST(post("/api/auth/estudiante", { usuario: "ana.suspendida", contrasena: "x".repeat(10) }));
    fake.rpc.mockResolvedValueOnce({ data: { role: "student", status: "suspended", routes: ["kids"] } });
    const c = await POST(post("/api/auth/estudiante", { usuario: "ana.token", contrasena: "x".repeat(10) }));
    const bodies = await Promise.all([a, b, c].map((r) => r.json()));
    expect([a.status, b.status, c.status]).toEqual([401, 401, 401]);
    expect(new Set(bodies.map((x) => x.error)).size).toBe(1);
    expect(fake.signOut).toHaveBeenCalledTimes(1);
  });

  it("vuelve a la página que pidió antes de entrar solo si su ruta la incluye", async () => {
    fake.rpc.mockResolvedValueOnce({ data: { role: "student", status: "active", routes: ["kids"] } });
    expect(await (await POST(post("/api/auth/estudiante", { usuario: "ana.k", contrasena: "x".repeat(10), siguiente: "/mi-robot" }))).json()).toMatchObject({ next: "/mi-robot" });
    // El panel del coach, otra ruta o un sitio externo nunca: va a su ruta.
    for (const siguiente of ["/coach", "/academia/line", "https://otro.example/", "//otro.example"]) {
      fake.rpc.mockResolvedValueOnce({ data: { role: "student", status: "active", routes: ["kids"] } });
      expect(await (await POST(post("/api/auth/estudiante", { usuario: "ana.k", contrasena: "x".repeat(10), siguiente }))).json()).toMatchObject({ next: "/?ruta=kids" });
    }
  });

  it("una cuenta de coach no entra por la puerta de estudiantes", async () => {
    fake.rpc.mockResolvedValueOnce({ data: { role: "coach", status: "active", routes: [] } });
    const res = await POST(post("/api/auth/estudiante", { usuario: "coach.uno", contrasena: "x".repeat(10) }));
    expect(res.status).toBe(401);
    expect(fake.signOut).toHaveBeenCalled();
  });

  it("limita los intentos por usuario", async () => {
    fake.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { message: "Invalid login credentials" } });
    const statuses: number[] = [];
    for (let i = 0; i < 10; i++) statuses.push((await POST(post("/api/auth/estudiante", { usuario: "fuerza.bruta", contrasena: `intento-${i}` }))).status);
    expect(statuses.slice(0, 8).every((s) => s === 401)).toBe(true);
    expect(statuses.slice(8)).toEqual([429, 429]);
  });

  it("rechaza otros orígenes y usuarios con formato inválido sin llamar a Supabase", async () => {
    expect((await POST(post("/api/auth/estudiante", { usuario: "ana.ejemplo", contrasena: "x".repeat(10) }, "https://otro.example"))).status).toBe(400);
    expect((await POST(post("/api/auth/estudiante", { usuario: "a", contrasena: "x" }))).status).toBe(401);
    expect(fake.signInWithPassword).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/coach y registro", async () => {
  const login = (await import("@/app/api/auth/coach/route")).POST;
  const signup = (await import("@/app/api/auth/coach/registro/route")).POST;
  const recover = (await import("@/app/api/auth/coach/recuperar/route")).POST;

  it("un alumno no entra al panel aunque sepa su contraseña", async () => {
    fake.rpc.mockResolvedValueOnce({ data: { role: "student", status: "active", routes: ["kids"] } });
    const res = await login(post("/api/auth/coach", { correo: "coach@ejemplo.test", contrasena: "x".repeat(12) }));
    expect(res.status).toBe(403);
    expect(fake.signOut).toHaveBeenCalled();
  });

  it("el coach entra y va a su panel", async () => {
    fake.rpc.mockResolvedValueOnce({ data: { role: "coach", status: "active", routes: [] } });
    expect(await (await login(post("/api/auth/coach", { correo: "Coach@Ejemplo.test", contrasena: "x".repeat(12) }))).json()).toEqual({ ok: true, next: "/coach" });
    expect(fake.signInWithPassword).toHaveBeenCalledWith({ email: "coach@ejemplo.test", password: "x".repeat(12) });
  });

  it("no se puede entrar como coach con un correo técnico de alumno", async () => {
    const res = await login(post("/api/auth/coach", { correo: "ana@alumnos.robotics-academy.invalid", contrasena: "x".repeat(12) }));
    expect(res.status).toBe(401);
    expect(fake.signInWithPassword).not.toHaveBeenCalled();
  });

  it("el alta responde igual esté o no autorizado el correo (no revela la lista)", async () => {
    const a = await (await signup(post("/api/auth/coach/registro", { correo: "no.autorizado@ejemplo.test", contrasena: "x".repeat(12) }))).json();
    fake.signUp.mockResolvedValueOnce({ data: { user: { id: "n" } }, error: null });
    const b = await (await signup(post("/api/auth/coach/registro", { correo: "autorizado@ejemplo.test", contrasena: "x".repeat(12) }))).json();
    expect(a).toEqual(b);
  });

  it("recuperar responde igual y nunca envía a correos técnicos", async () => {
    const a = await (await recover(post("/api/auth/coach/recuperar", { correo: "ana@alumnos.robotics-academy.invalid" }))).json();
    const b = await (await recover(post("/api/auth/coach/recuperar", { correo: "coach@ejemplo.test" }))).json();
    expect(a).toEqual(b);
    expect(fake.resetPasswordForEmail).toHaveBeenCalledTimes(1);
  });
});
