/** GET → permisos actuales. PUT /api/coach/estudiantes/:id/permisos {permisos: Grant[]} → contenido extra del alumno. */
import { parseGrants } from "@/lib/coach/grants";
import { json, studentParam, withCoach } from "@/lib/coach/http";
import { managesStudent, getGrants, setGrants } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin }) => {
    const id = await studentParam(params);
    if (!id || !(await managesStudent(admin, access.userId, id))) return json({ error: "Alumno no encontrado." }, 404);
    return json({ permisos: await getGrants(admin, { studentId: id }) });
  });
}

export function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id || !(await managesStudent(admin, access.userId, id))) return json({ error: "Alumno no encontrado." }, 404);
    const grants = parseGrants(body.permisos);
    if (!grants) return json({ errors: ["Permisos no válidos."] }, 400);
    const errors = await setGrants(admin, access.userId, { studentId: id }, grants);
    return errors.length ? json({ errors }, 400) : json({ ok: true });
  });
}
