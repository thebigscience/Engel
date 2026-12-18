/**
 * Regla de acceso por URL (32.6, 32.12): lo que el proxy aplica antes de servir cualquier
 * página o API. Cubre la manipulación de URL: un alumno no llega a rutas, lecciones, paneles ni
 * APIs que su coach no habilitó, escriba la dirección como la escriba.
 */
import { describe, expect, it } from "vitest";
import { canAccessLesson, decide, homePathFor, homeRouteFor, isEntryPath, isPublicPath, landingAfterLogin, requirementFor, type Viewer } from "@/lib/access/policy";
import { LESSON_CATALOG } from "@/lib/access/catalog";
import { accessMode } from "@/lib/access/mode";

const student = (routes: Viewer["routes"], extra: Partial<Viewer> = {}): Viewer => ({ role: "student", status: "active", routes, grants: [], ...extra });
const coach: Viewer = { role: "coach", status: "active", routes: [], grants: [] };

const kidsLesson = LESSON_CATALOG.find((e) => e.route === "kids" && !LESSON_CATALOG.some((o) => o.lessonId === e.lessonId && o.route !== "kids"))!.lessonId;
const lineOnly = LESSON_CATALOG.find((e) => e.route === "line" && !e.specialization && !LESSON_CATALOG.some((o) => o.lessonId === e.lessonId && o.route !== "line"))!.lessonId;
const lineSpec = LESSON_CATALOG.find((e) => e.route === "line" && e.specialization)!;

describe("rutas públicas", () => {
  it("el acceso, la ayuda y los archivos estáticos no piden sesión", () => {
    for (const p of ["/conoce", "/ingresar", "/ingresar/estudiante", "/ingresar/coach", "/api/auth/estudiante", "/ayuda", "/mascotas/primaria/poses/a.png", "/_next/static/x.js"]) {
      expect(decide(p, null)).toEqual({ allow: true });
    }
  });

  it("todo lo demás pide sesión, incluso lo desconocido", () => {
    for (const p of ["/", "/cuenta", "/academia/kids", "/lecciones/x", "/coach", "/api/coach/estudiantes", "/cualquier-cosa", "/elegir-ruta"]) {
      expect(decide(p, null)).toEqual({ allow: false, redirect: "login" });
    }
  });

  it("una ruta pública escrita con codificación no abre una privada", () => {
    expect(isPublicPath("/ingresar/../coach")).toBe(true); // el texto empieza como público…
    for (const p of ["/ingresar/../coach", "/ingresar/%2e%2e/coach", "/ingresar/..%2fcoach", "/ayuda/../api/coach/estudiantes", "/%63oach"]) {
      expect(requirementFor(p).kind).toBe("coach"); // …pero todas son /coach
      expect(decide(p, student(["kids"]))).toEqual({ allow: false, redirect: "home" });
      expect(decide(p, null)).toEqual({ allow: false, redirect: "login" });
    }
  });
});

describe("estudiante", () => {
  it("no entra al panel ni a la API del coach (también en mayúsculas o codificado)", () => {
    for (const p of ["/coach", "/coach/estudiantes", "/coach/equipos", "/coach/demo", "/COACH", "/api/coach/estudiantes", "/api/%63oach/equipos", "/Coach/Estudiantes"]) {
      expect(decide(p, student(["kids", "line", "maze"]))).toEqual({ allow: false, redirect: "home" });
    }
  });

  it("Kids solo abre lo de Kids", () => {
    const v = student(["kids"]);
    expect(decide("/academia/kids", v).allow).toBe(true);
    expect(decide("/misiones", v).allow).toBe(true);
    expect(decide("/arena/kids", v).allow).toBe(true);
    for (const p of ["/academia/line", "/academia/maze", "/arena/linea", "/arena/laberinto", "/laboratorio", "/labs/protoboard", "/proyectos", "/biblioteca", "/robots", "/api/compilar"]) {
      expect(decide(p, v)).toEqual({ allow: false, redirect: "home" });
    }
    expect(decide(`/lecciones/${kidsLesson}`, v).allow).toBe(true);
    expect(decide(`/lecciones/${lineOnly}`, v).allow).toBe(false);
  });

  it("Line no abre Kids, Maze ni especializaciones sin permiso", () => {
    const v = student(["line"]);
    expect(decide("/academia/line", v).allow).toBe(true);
    expect(decide("/laboratorio", v).allow).toBe(true);
    expect(decide("/academia/kids", v).allow).toBe(false);
    expect(decide("/misiones", v).allow).toBe(false);
    expect(decide("/academia/maze", v).allow).toBe(false);
    expect(decide(`/lecciones/${kidsLesson}`, v).allow).toBe(false);
    expect(decide(`/lecciones/${encodeURIComponent(kidsLesson)}`, v).allow).toBe(false);
    const specOnly = LESSON_CATALOG.filter((e) => e.lessonId === lineSpec.lessonId).every((e) => e.specialization || e.route !== "line");
    if (specOnly) expect(canAccessLesson(v, lineSpec.lessonId)).toBe(false);
  });

  it("los permisos del coach abren unidades, especializaciones y lecciones concretas", () => {
    expect(canAccessLesson(student(["line"], { grants: [{ type: "specialization", id: `line:${lineSpec.unitCode}` }] }), lineSpec.lessonId)).toBe(true);
    const kidsEntry = LESSON_CATALOG.find((e) => e.lessonId === kidsLesson)!;
    expect(canAccessLesson(student(["line"], { grants: [{ type: "unit", id: `kids:${kidsEntry.unitCode}` }] }), kidsLesson)).toBe(true);
    expect(canAccessLesson(student(["maze"], { grants: [{ type: "lesson", id: lineOnly }] }), lineOnly)).toBe(true);
  });

  it("una lección inexistente no se abre", () => {
    expect(canAccessLesson(student(["kids", "line", "maze"]), "no-existe")).toBe(false);
  });

  it("cuenta suspendida o archivada: fuera, aunque tenga rutas", () => {
    for (const status of ["suspended", "archived"] as const) {
      expect(decide("/academia/kids", student(["kids"], { status }))).toEqual({ allow: false, redirect: "suspended" });
      expect(decide("/", student(["kids"], { status }))).toEqual({ allow: false, redirect: "suspended" });
    }
  });

  it("sin rutas no abre ninguna ruta", () => {
    expect(decide("/academia/kids", student([])).allow).toBe(false);
    expect(homeRouteFor(student([]))).toBeNull();
  });

  it("inicio: la única ruta, o la pedida si está habilitada", () => {
    expect(homeRouteFor(student(["maze"]))).toBe("maze");
    expect(homeRouteFor(student(["kids", "line"]), "line")).toBe("line");
    expect(homeRouteFor(student(["kids"]), "maze")).toBe("kids");
  });
});

describe("coach", () => {
  it("entra a su panel y puede revisar cualquier ruta", () => {
    for (const p of ["/coach", "/coach/estudiantes", "/api/coach/equipos", "/academia/kids", "/academia/maze", `/lecciones/${lineOnly}`]) {
      expect(decide(p, coach).allow).toBe(true);
    }
  });

  it("un coach suspendido no entra", () => {
    expect(decide("/coach", { ...coach, status: "suspended" })).toEqual({ allow: false, redirect: "suspended" });
  });
});

describe("modo de acceso", () => {
  it("controlado por omisión cuando Supabase está configurado", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "https://ejemplo.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: `sb_publishable_${"a".repeat(30)}` } as unknown as NodeJS.ProcessEnv;
    expect(accessMode(env)).toBe("controlled");
    expect(accessMode({ ...env, ROBOTICS_ACCESS: "demo" })).toBe("demo");
    expect(accessMode({} as unknown as NodeJS.ProcessEnv)).toBe("demo");
  });

  it("una clave secreta en la variable pública no activa nada", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "https://ejemplo.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: `sb_secret_${"a".repeat(30)}` } as unknown as NodeJS.ProcessEnv;
    expect(accessMode(env)).toBe("demo");
  });
});

describe("inicio de cada cuenta: portada → tipo de cuenta → iniciar sesión → su panel", () => {
  it("el coach va a su panel y el alumno a la ruta en la que está inscrito", () => {
    expect(homePathFor(coach)).toBe("/coach");
    expect(homePathFor({ ...coach, role: "admin" })).toBe("/coach");
    expect(homePathFor(student(["kids"]))).toBe("/?ruta=kids");
    expect(homePathFor(student(["maze"]))).toBe("/?ruta=maze");
    expect(homePathFor(student(["line", "maze"]))).toBe("/elegir-ruta");
    expect(homePathFor(student([]))).toBe("/ingresar?estado=sin-ruta");
    expect(homePathFor(student(["kids"], { status: "suspended" }))).toBeNull();
  });

  it("la presentación y la elección de cuenta son páginas de entrada; restablecer contraseña no", () => {
    for (const p of ["/conoce", "/ingresar", "/ingresar/coach", "/ingresar/estudiante"]) expect(isEntryPath(p)).toBe(true);
    for (const p of ["/ingresar/restablecer", "/", "/coach", "/api/auth/coach"]) expect(isEntryPath(p)).toBe(false);
  });

  it("después de entrar: la página pedida si la cuenta puede verla; si no, su inicio", () => {
    expect(landingAfterLogin(student(["line"]), `/lecciones/${lineOnly}`)).toBe(`/lecciones/${lineOnly}`);
    expect(landingAfterLogin(student(["kids"]), `/lecciones/${lineOnly}`)).toBe("/?ruta=kids");
    expect(landingAfterLogin(student(["kids"]), "/coach/evidencias")).toBe("/?ruta=kids");
    expect(landingAfterLogin(coach, "/coach/evidencias")).toBe("/coach/evidencias");
    expect(landingAfterLogin(coach, null)).toBe("/coach");
  });

  it("nunca devuelve a una página de entrada, a la API ni a otro sitio", () => {
    for (const p of ["/conoce", "/ingresar/coach", "/api/coach/estudiantes", "https://otro.example", "//otro.example", "/\\otro.example", "/", "/?ruta=line"]) {
      expect(landingAfterLogin(student(["kids"]), p)).toBe("/?ruta=kids");
    }
    expect(landingAfterLogin(student(["kids"], { status: "suspended" }), "/mi-robot")).toBe("/ingresar?estado=suspendida");
  });
});
