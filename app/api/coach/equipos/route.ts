/** GET /api/coach/equipos → equipos del coach. POST {nombre, categoria, temporada?} → crear. */
import type { RouteId } from "@/content/routes";
import { json, withCoach } from "@/lib/coach/http";
import { createTeam, listTeams } from "@/lib/coach/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withCoach(request, async ({ access, admin }) => json({ teams: await listTeams(admin, access.userId) }));
}

export function POST(request: Request) {
  return withCoach(request, async ({ access, admin, body }) => {
    const r = await createTeam(admin, access.userId, String(body.nombre ?? ""), String(body.categoria ?? "") as RouteId, typeof body.temporada === "string" ? body.temporada : undefined);
    return r.error ? json({ error: r.error }, 400) : json({ id: r.id }, 201);
  });
}
