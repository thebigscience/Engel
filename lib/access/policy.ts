/**
 * Decisión de acceso por ruta de la aplicación. Función pura: la usan el proxy (servidor) y las
 * pruebas. La base de datos aplica la misma regla a progreso, intentos y eventos con
 * can_access_lesson() (supabase/migrations/20261206000100_coach_managed_accounts.sql).
 *
 * Nada de esto es solo visual: el proxy redirige antes de servir la página.
 */
import { ROUTE_IDS, type RouteId } from "@/content/routes";
import { catalogFor } from "./catalog";

export type Role = "student" | "coach" | "admin";
export type AccountStatus = "active" | "suspended" | "archived";

export interface Grant {
  type: "lesson" | "unit" | "specialization";
  /** Lección «<id>»; unidad o especialización «<ruta>:<código>». */
  id: string;
}

export interface Viewer {
  role: Role;
  status: AccountStatus;
  routes: readonly RouteId[];
  grants: readonly Grant[];
}

/** Qué pide cada ruta de la aplicación. */
export type Requirement =
  | { kind: "public" }
  | { kind: "signed-in" }
  | { kind: "coach" }
  | { kind: "route"; anyOf: readonly RouteId[] }
  | { kind: "lesson"; id: string };

const ENGINEERING: readonly RouteId[] = ["line", "maze"];
const ARENA: Record<string, RouteId> = { kids: "kids", linea: "line", laberinto: "maze" };

/** Rutas públicas: acceso, ayuda y archivos estáticos. */
export function isPublicPath(path: string): boolean {
  return (
    path === "/conoce" ||
    path === "/ingresar" ||
    path.startsWith("/ingresar/") ||
    path.startsWith("/api/auth/") ||
    path === "/ayuda" ||
    path.startsWith("/_next/") ||
    path.startsWith("/mascotas/") ||
    path.startsWith("/vendor/") ||
    /\.(ico|svg|png|jpe?g|webp|gif|txt|xml|json|webmanifest|woff2?|wasm|js|css|map)$/.test(path)
  );
}

function decodeSegment(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

/**
 * Segmentos normalizados: decodificados (/%63oach = /coach), con «.» y «..» resueltos
 * (/ingresar/%2e%2e/coach = /coach) y la cabeza en minúsculas, para que una URL escrita de otra
 * forma no esquive la regla. Lo que no se reconoce pide sesión.
 */
function segments(path: string): string[] {
  const out: string[] = [];
  for (const seg of path.split("/").filter(Boolean).map(decodeSegment).flatMap((x) => x.split(/[\\/]/).filter(Boolean))) {
    if (seg === ".") continue;
    if (seg === "..") out.pop();
    else out.push(seg);
  }
  return out;
}

export function requirementFor(path: string): Requirement {
  const parts = segments(path);
  const normalized = `/${parts.join("/")}`;
  if (isPublicPath(normalized)) return { kind: "public" };
  const head = parts[0]?.toLowerCase();
  const second = parts[1]?.toLowerCase();
  switch (head) {
    case undefined:
    case "cuenta":
      return { kind: "signed-in" };
    case "coach":
    case "api":
      if (head === "api" && second === "coach") return { kind: "coach" };
      if (head === "api") return second === "compilar" ? { kind: "route", anyOf: ENGINEERING } : { kind: "signed-in" };
      return { kind: "coach" };
    case "lecciones":
      return parts[1] ? { kind: "lesson", id: parts[1] } : { kind: "signed-in" };
    case "academia":
      if (second && (ROUTE_IDS as readonly string[]).includes(second)) return { kind: "route", anyOf: [second as RouteId] };
      return { kind: "signed-in" };
    case "arena":
      if (second && ARENA[second]) return { kind: "route", anyOf: [ARENA[second]!] };
      return { kind: "signed-in" };
    case "misiones":
    case "mi-robot":
      return { kind: "route", anyOf: ["kids"] };
    case "laboratorio":
    case "labs":
    case "biblioteca":
    case "robots":
    case "proyectos":
      return { kind: "route", anyOf: ENGINEERING };
    default:
      // Lo que no se conoce no se sirve sin sesión.
      return { kind: "signed-in" };
  }
}

function hasGrant(v: Viewer, type: Grant["type"], id: string): boolean {
  return v.grants.some((g) => g.type === type && g.id === id);
}

/** Misma regla que can_access_lesson() en la base de datos. */
export function canAccessLesson(v: Viewer, lessonId: string): boolean {
  if (v.role === "coach" || v.role === "admin") return true;
  if (hasGrant(v, "lesson", lessonId)) return true;
  return catalogFor(lessonId).some(
    (e) =>
      (v.routes.includes(e.route) && (!e.specialization || hasGrant(v, "specialization", `${e.route}:${e.unitCode}`))) ||
      hasGrant(v, "unit", `${e.route}:${e.unitCode}`),
  );
}

export type Decision =
  | { allow: true }
  | { allow: false; redirect: "login" | "suspended" | "home" | "coach-home" };

/** viewer = null: sin sesión. */
export function decide(path: string, viewer: Viewer | null): Decision {
  const req = requirementFor(path);
  if (req.kind === "public") return { allow: true };
  if (!viewer) return { allow: false, redirect: "login" };
  if (viewer.status !== "active") return { allow: false, redirect: "suspended" };
  const staff = viewer.role === "coach" || viewer.role === "admin";
  switch (req.kind) {
    case "signed-in":
      return { allow: true };
    case "coach":
      return staff ? { allow: true } : { allow: false, redirect: "home" };
    case "route":
      if (staff) return { allow: true };
      return req.anyOf.some((r) => viewer.routes.includes(r)) ? { allow: true } : { allow: false, redirect: "home" };
    case "lesson":
      return canAccessLesson(viewer, req.id) ? { allow: true } : { allow: false, redirect: "home" };
  }
}

/** Ruta de inicio de un alumno: la única que tiene, o la primera si tiene varias. */
export function homeRouteFor(v: Viewer, requested?: string | null): RouteId | null {
  if (requested && (v.routes as readonly string[]).includes(requested)) return requested as RouteId;
  return v.routes[0] ?? null;
}

/**
 * Inicio de cada cuenta: el coach (o admin) va a su panel; el alumno, a la ruta en la que está
 * inscrito (o a elegir entre las suyas). null si la cuenta no está activa.
 */
export function homePathFor(v: Viewer): string | null {
  if (v.status !== "active") return null;
  if (v.role !== "student") return "/coach";
  if (v.routes.length === 1) return `/?ruta=${v.routes[0]}`;
  if (v.routes.length > 1) return "/elegir-ruta";
  return "/ingresar?estado=sin-ruta";
}

/** Páginas de entrada (presentación y elegir tipo de cuenta): con sesión activa llevan al inicio. */
export function isEntryPath(path: string): boolean {
  return path === "/conoce" || path === "/ingresar" || path === "/ingresar/coach" || path === "/ingresar/estudiante";
}

/**
 * Destino después de iniciar sesión: la página que la persona pidió antes de entrar, solo si es
 * interna y su cuenta puede verla; si no, su inicio. Nunca devuelve una página de entrada.
 */
export function landingAfterLogin(v: Viewer, requested?: string | null): string {
  const home = homePathFor(v) ?? "/ingresar?estado=suspendida";
  if (!requested || !requested.startsWith("/") || requested.startsWith("//") || requested.startsWith("/\\") || /[\r\n]/.test(requested)) return home;
  const path = requested.split(/[?#]/)[0] || "/";
  if (path === "/" || isPublicPath(path) || path.startsWith("/api/")) return home;
  return decide(path, v).allow ? requested : home;
}
