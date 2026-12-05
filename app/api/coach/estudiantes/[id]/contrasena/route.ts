/**
 * POST /api/coach/estudiantes/:id/contrasena {contrasena?} → restablece la contraseña del alumno.
 * Si no se da una, se genera. Se devuelve una sola vez para entregarla; no se guarda.
 */
import { generatePassword, MIN_PASSWORD } from "@/lib/auth/accounts";
import { json, studentParam, withCoach } from "@/lib/coach/http";
import { managesStudent, resetPassword } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id || !(await managesStudent(admin, access.userId, id))) return json({ error: "Alumno no encontrado." }, 404);
    const given = typeof body.contrasena === "string" && body.contrasena ? body.contrasena : null;
    if (given && (given.length < MIN_PASSWORD || given.length > 72)) return json({ error: `La contraseña debe tener entre ${MIN_PASSWORD} y 72 caracteres.` }, 400);
    const password = given ?? generatePassword();
    if (!(await resetPassword(admin, access.userId, id, password))) return json({ error: "No se pudo cambiar la contraseña." }, 500);
    return json({ ok: true, password });
  });
}
