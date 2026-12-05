/** GET /api/coach/estudiantes/:id/progreso → lecciones, intentos, proyectos y evidencias. */
import { json, studentParam, withCoach } from "@/lib/coach/http";
import { managesStudent, studentProgress } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin }) => {
    const id = await studentParam(params);
    if (!id || !(await managesStudent(admin, access.userId, id))) return json({ error: "Alumno no encontrado." }, 404);
    return json(await studentProgress(admin, id));
  });
}
