/**
 * PATCH /api/coach/estudiantes/:id → editar datos, rutas, equipo o estado (activo, suspendido,
 * archivado). Suspender o archivar no borra historial. Solo alumnos de este coach.
 * DELETE {confirmar: <usuario>} → eliminación definitiva de la cuenta y sus datos.
 */
import type { RouteId } from "@/content/routes";
import { AGE_BANDS, type AgeBand } from "@/lib/auth/accounts";
import { json, studentParam, withCoach } from "@/lib/coach/http";
import { deleteStudent, managesStudent, setStatus, updateStudent, type StudentPatch } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id || !(await managesStudent(admin, access.userId, id))) return json({ error: "Alumno no encontrado." }, 404);
    const patch: StudentPatch = {};
    if (typeof body.displayName === "string") patch.displayName = body.displayName;
    if (typeof body.familyName === "string" || body.familyName === null) patch.familyName = body.familyName as string | null;
    if (typeof body.ageBand === "string") {
      if (!AGE_BANDS.includes(body.ageBand as AgeBand)) return json({ errors: ["Nivel educativo no válido."] }, 400);
      patch.ageBand = body.ageBand as AgeBand;
    }
    if (Array.isArray(body.routes)) patch.routes = body.routes.filter((r): r is RouteId => typeof r === "string") as RouteId[];
    if (typeof body.teamId === "string" || body.teamId === null) patch.teamId = body.teamId as string | null;
    const errors = await updateStudent(admin, access.userId, id, patch);
    if (errors.length) return json({ errors }, 400);
    if (body.status === "active" || body.status === "suspended" || body.status === "archived") await setStatus(admin, access.userId, id, body.status);
    return json({ ok: true });
  });
}

export function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id || !(await managesStudent(admin, access.userId, id))) return json({ error: "Alumno no encontrado." }, 404);
    const { data } = await admin.from("profiles").select("username").eq("id", id).maybeSingle();
    if (!data || body.confirmar !== data.username) return json({ error: "Escribe el usuario exacto para confirmar." }, 400);
    return (await deleteStudent(admin, access.userId, id)) ? json({ ok: true }) : json({ error: "No se pudo eliminar." }, 500);
  });
}
