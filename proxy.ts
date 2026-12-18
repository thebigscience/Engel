/**
 * Control de acceso antes de servir cualquier página (requisito 32.6).
 *
 * En modo "controlled" (por omisión cuando Supabase está configurado):
 * - Sin sesión: la portada lleva a /conoce (presentación) y de ahí a /ingresar (elegir coach o
 *   estudiante). Cualquier otra página → /ingresar?siguiente=…
 * - Con sesión, las páginas de entrada llevan al inicio de la cuenta: el coach a su panel, el
 *   alumno a la ruta en la que está inscrito (homePathFor).
 * - Cuenta suspendida o archivada → /ingresar?estado=suspendida.
 * - Panel del coach y /api/coach → solo coach o admin (y además cada ruta de la API vuelve a
 *   comprobarlo en el servidor y la base de datos con RLS).
 * - Lecciones, academia, arenas, laboratorios y proyectos → solo las rutas que el coach
 *   habilitó al alumno (lib/access/policy.ts). Cambiar la URL no salta esta comprobación.
 * En modo "demo" no hay cuentas y todo queda abierto (ver lib/access/mode.ts).
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { accessMode, MODE_COOKIE } from "@/lib/access/mode";
import { decide, homePathFor, homeRouteFor, isEntryPath, isPublicPath, type Viewer } from "@/lib/access/policy";
import { readSupabaseEnv } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const mode = accessMode();
  const path = request.nextUrl.pathname;
  let response = NextResponse.next({ request });
  const withMode = (res: NextResponse) => {
    res.cookies.set(MODE_COOKIE, mode, { path: "/", sameSite: "lax", httpOnly: false });
    return res;
  };
  if (mode === "demo") return withMode(response);
  // Las páginas de entrada solo consultan la sesión si hay cookie de Supabase y no traen un aviso
  // (?estado=…), para no devolver a alguien a la pantalla que le explica por qué no puede entrar.
  const entry = isEntryPath(path) && !request.nextUrl.searchParams.has("estado") && hasSessionCookie(request);
  if (isPublicPath(path) && !entry) return withMode(response);

  const env = readSupabaseEnv()!;
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  // getClaims valida el token (y lo renueva si hace falta) antes de confiar en él.
  const { data: claims } = await supabase.auth.getClaims();
  let viewer: Viewer | null = null;
  if (claims?.claims?.sub) {
    const { data } = await supabase.rpc("my_access");
    if (data) {
      const a = data as { role: Viewer["role"]; status: Viewer["status"]; routes: Viewer["routes"]; grants: Viewer["grants"] };
      viewer = { role: a.role, status: a.status, routes: a.routes ?? [], grants: a.grants ?? [] };
    }
  }

  const redirect = (to: string) => {
    const res = NextResponse.redirect(new URL(to, request.url));
    for (const c of response.cookies.getAll()) res.cookies.set(c);
    return withMode(res);
  };
  const isApi = path.startsWith("/api/");
  const deny = (status: number) => withMode(NextResponse.json({ error: status === 401 ? "Sesión requerida." : "Sin permiso." }, { status }));

  if (entry) {
    const home = viewer ? homePathFor(viewer) : null;
    return home ? redirect(home) : withMode(response);
  }

  const decision = decide(path, viewer);
  if (!decision.allow) {
    if (isApi) return deny(decision.redirect === "login" ? 401 : 403);
    // Sin sesión, la portada es la página pública que explica la plataforma.
    if (decision.redirect === "login" && path === "/") return redirect("/conoce");
    if (decision.redirect === "login") return redirect(`/ingresar?siguiente=${encodeURIComponent(path + request.nextUrl.search)}`);
    if (decision.redirect === "suspended") return redirect("/ingresar?estado=suspendida");
    if (viewer && viewer.role !== "student") return redirect("/coach");
    const home = viewer ? homeRouteFor(viewer) : null;
    return redirect(home ? `/?ruta=${home}` : "/ingresar?estado=sin-ruta");
  }

  // Inicio: el coach va a su panel; el alumno, a su ruta (o a elegir entre las suyas).
  if (path === "/" && viewer) {
    if (viewer.role !== "student") {
      if (!request.nextUrl.searchParams.get("ruta")) return redirect("/coach");
    } else {
      const requested = request.nextUrl.searchParams.get("ruta");
      if (requested && !(viewer.routes as readonly string[]).includes(requested)) return redirect(`/?ruta=${homeRouteFor(viewer) ?? ""}`);
      if (!requested) {
        if (viewer.routes.length === 0) return redirect("/ingresar?estado=sin-ruta");
        if (viewer.routes.length > 1) return redirect("/elegir-ruta");
        return redirect(`/?ruta=${viewer.routes[0]}`);
      }
    }
  }
  return withMode(response);
}

function hasSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
}

export const config = {
  // Todo excepto los archivos internos de Next y las imágenes optimizadas.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
