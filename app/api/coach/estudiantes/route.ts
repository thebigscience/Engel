/**
 * GET  /api/coach/estudiantes → alumnos del coach (sin contraseñas: nunca se pueden leer).
 * POST /api/coach/estudiantes {alumnos: StudentInput[]} → alta individual o masiva (máx. 200).
 *      Devuelve, solo en esta respuesta, las contraseñas iniciales para imprimir las fichas.
 */
import type { StudentInput } from "@/lib/auth/accounts";
import { json, withCoach } from "@/lib/coach/http";
import { createStudents, listStudents } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withCoach(request, async ({ access, admin }) => json({ students: await listStudents(admin, access.userId) }));
}

function asInput(v: unknown): StudentInput | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : undefined);
  return {
    displayName: str("displayName") ?? "",
    familyName: str("familyName"),
    username: str("username") || undefined,
    password: str("password") || undefined,
    ageBand: str("ageBand") as StudentInput["ageBand"],
    teamId: str("teamId") || undefined,
    routes: Array.isArray(o.routes) ? (o.routes.filter((r) => typeof r === "string") as StudentInput["routes"]) : [],
    status: o.status === "suspended" ? "suspended" : "active",
  };
}

export function POST(request: Request) {
  return withCoach(request, async ({ access, admin, body }) => {
    const raw = Array.isArray(body.alumnos) ? body.alumnos : [];
    if (raw.length === 0) return json({ error: "No hay alumnos para crear." }, 400);
    if (raw.length > 200) return json({ error: "Crea como máximo 200 alumnos por lote." }, 400);
    const inputs = raw.map(asInput);
    if (inputs.some((i) => !i)) return json({ error: "Hay filas con formato no válido." }, 400);
    const results = await createStudents(admin, access.userId, inputs as StudentInput[]);
    return json({ results }, 200);
  });
}
