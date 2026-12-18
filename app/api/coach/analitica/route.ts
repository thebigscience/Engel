/**
 * GET /api/coach/analitica?equipo=<id>&dias=<7..365> → alumnos del coach (o de uno de sus
 * equipos) y sus eventos recientes. El panel calcula la analítica con lib/coach/insights.ts.
 */
import { groupActivity } from "@/lib/coach/evidence-service";
import { json, UUID_RE, withCoach } from "@/lib/coach/http";
import { coachesTeam } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withCoach(request, async ({ access, admin }) => {
    const url = new URL(request.url);
    const team = url.searchParams.get("equipo") || undefined;
    const days = Math.min(365, Math.max(7, Number(url.searchParams.get("dias")) || 30));
    if (team && (!UUID_RE.test(team) || !(await coachesTeam(admin, access.userId, team)))) return json({ error: "Equipo no encontrado." }, 404);
    return json({ ...(await groupActivity(admin, access.userId, { teamId: team, days })), dias: days });
  });
}
