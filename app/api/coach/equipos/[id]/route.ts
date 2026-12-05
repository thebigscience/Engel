/** PATCH /api/coach/equipos/:id {nombre?, archivado?} → renombrar o archivar (sin borrar historial). */
import { json, studentParam, withCoach } from "@/lib/coach/http";
import { coachesTeam, updateTeam } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id || !(await coachesTeam(admin, access.userId, id))) return json({ error: "Equipo no encontrado." }, 404);
    const name = typeof body.nombre === "string" ? body.nombre.trim() : undefined;
    if (name !== undefined && (name.length < 2 || name.length > 80)) return json({ error: "El nombre debe tener entre 2 y 80 caracteres." }, 400);
    await updateTeam(admin, access.userId, id, { name, archived: typeof body.archivado === "boolean" ? body.archivado : undefined });
    return json({ ok: true });
  });
}
