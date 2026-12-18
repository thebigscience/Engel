/** GET /api/coach/evidencias → evidencias de los alumnos del coach, con URL temporal y revisión. */
import { coachEvidence } from "@/lib/coach/evidence-service";
import { json, withCoach } from "@/lib/coach/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withCoach(request, async ({ access, admin }) => json({ evidencias: await coachEvidence(admin, access.userId) }));
}
