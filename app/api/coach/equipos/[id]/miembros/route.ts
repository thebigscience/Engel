/** POST /api/coach/equipos/:id/miembros {alumnos: uuid[]} → asignación masiva al equipo. */
import { json, studentParam, UUID_RE, withCoach } from "@/lib/coach/http";
import { addMembers, coachesTeam } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id || !(await coachesTeam(admin, access.userId, id))) return json({ error: "Equipo no encontrado." }, 404);
    const ids = Array.isArray(body.alumnos) ? body.alumnos.filter((x): x is string => typeof x === "string" && UUID_RE.test(x)) : [];
    if (!ids.length || ids.length > 300) return json({ error: "Elige entre 1 y 300 alumnos." }, 400);
    return json(await addMembers(admin, access.userId, id, ids));
  });
}
