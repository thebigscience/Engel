/** Llamadas del panel del coach a su API. Los permisos los decide el servidor, no esta capa. */
import type { RouteId } from "@/content/routes";
import type { AgeBand, StudentInput } from "@/lib/auth/accounts";
import type { CoachEvidenceItem } from "@/lib/coach/evidence-service";
import type { EventRow } from "@/lib/coach/insights";
import type { CriteriaScores } from "@/lib/coach/rubric";

export interface StudentRow {
  id: string;
  username: string;
  displayName: string;
  familyName: string | null;
  ageBand: AgeBand | null;
  status: "active" | "suspended" | "archived";
  routes: RouteId[];
  teams: { id: string; name: string }[];
  createdAt: string;
}

export interface TeamRow {
  id: string;
  name: string;
  route: RouteId;
  season: string | null;
  archivedAt: string | null;
  students: number;
}

export interface Credential {
  id: string;
  displayName: string;
  familyName?: string;
  username: string;
  password: string;
  routes: RouteId[];
}

export type CreateResult = { index: number; ok: true; student: Credential } | { index: number; ok: false; errors: string[] };

export interface Grant {
  type: "lesson" | "unit" | "specialization";
  id: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Sin conexión con el servidor.", 0);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = typeof data.error === "string" ? data.error : Array.isArray(data.errors) ? (data.errors as string[]).join(" ") : "No se pudo completar.";
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const coachApi = {
  students: () => call<{ students: StudentRow[] }>("/api/coach/estudiantes").then((r) => r.students),
  teams: () => call<{ teams: TeamRow[] }>("/api/coach/equipos").then((r) => r.teams),
  create: (alumnos: StudentInput[]) => call<{ results: CreateResult[] }>("/api/coach/estudiantes", { method: "POST", body: { alumnos } }).then((r) => r.results),
  update: (id: string, patch: Record<string, unknown>) => call<{ ok: true }>(`/api/coach/estudiantes/${id}`, { method: "PATCH", body: patch }),
  remove: (id: string, confirmar: string) => call<{ ok: true }>(`/api/coach/estudiantes/${id}`, { method: "DELETE", body: { confirmar } }),
  resetPassword: (id: string, contrasena?: string) => call<{ password: string }>(`/api/coach/estudiantes/${id}/contrasena`, { method: "POST", body: { contrasena } }).then((r) => r.password),
  progress: (id: string) =>
    call<{
      lessons: { lesson_id: string; status: string; updated_at: string }[];
      attempts: { lesson_id: string; correct: boolean }[];
      history: EventRow[];
      projects: { id: string; title: string; stage: string }[];
      evidence: { id: string; kind: string; caption: string | null }[];
    }>(`/api/coach/estudiantes/${id}/progreso`),
  evidence: () => call<{ evidencias: CoachEvidenceItem[] }>("/api/coach/evidencias").then((r) => r.evidencias),
  review: (id: string, criterios: CriteriaScores, comentario: string) => call<{ ok: true }>(`/api/coach/evidencias/${id}/revision`, { method: "PUT", body: { criterios, comentario } }),
  analytics: (equipo: string, dias: number) =>
    call<{ students: { id: string; name: string; username: string }[]; events: EventRow[]; truncated: boolean; dias: number }>(
      `/api/coach/analitica?${new URLSearchParams({ ...(equipo ? { equipo } : {}), dias: String(dias) })}`,
    ),
  studentGrants: (id: string) => call<{ permisos: Grant[] }>(`/api/coach/estudiantes/${id}/permisos`).then((r) => r.permisos),
  setStudentGrants: (id: string, permisos: Grant[]) => call(`/api/coach/estudiantes/${id}/permisos`, { method: "PUT", body: { permisos } }),
  createTeam: (nombre: string, categoria: RouteId, temporada?: string) => call<{ id: string }>("/api/coach/equipos", { method: "POST", body: { nombre, categoria, temporada } }),
  updateTeam: (id: string, patch: { nombre?: string; archivado?: boolean }) => call(`/api/coach/equipos/${id}`, { method: "PATCH", body: patch }),
  addMembers: (id: string, alumnos: string[]) => call<{ added: number; rejected: number }>(`/api/coach/equipos/${id}/miembros`, { method: "POST", body: { alumnos } }),
  teamGrants: (id: string) => call<{ permisos: Grant[] }>(`/api/coach/equipos/${id}/permisos`).then((r) => r.permisos),
  setTeamGrants: (id: string, permisos: Grant[]) => call(`/api/coach/equipos/${id}/permisos`, { method: "PUT", body: { permisos } }),
};
