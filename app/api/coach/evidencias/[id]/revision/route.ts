/** PUT /api/coach/evidencias/:id/revision {criterios, comentario} → guarda o corrige la revisión. */
import { saveReview } from "@/lib/coach/evidence-service";
import { json, studentParam, withCoach } from "@/lib/coach/http";
import { parseCriteria } from "@/lib/coach/rubric";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withCoach(request, async ({ access, admin, body }) => {
    const id = await studentParam(params);
    if (!id) return json({ error: "Evidencia no encontrada." }, 404);
    const comentario = typeof body.comentario === "string" ? body.comentario : "";
    const r = await saveReview(admin, access.userId, id, { criteria: parseCriteria(body.criterios), feedback: comentario });
    return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status);
  });
}
