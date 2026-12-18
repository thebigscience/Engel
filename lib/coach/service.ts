import "server-only";
/**
 * Operaciones administrativas del coach (32.3, 32.7, 32.8, 32.9). Se ejecutan en el servidor con
 * el cliente administrativo, SIEMPRE después de requireCoach() y de comprobar aquí que el alumno o
 * el equipo pertenece a ese coach. Cada acción queda en admin_audit sin contraseñas.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RouteId } from "@/content/routes";
import { technicalEmail, validateStudent, type AgeBand, type StudentInput } from "@/lib/auth/accounts";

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

export interface CreatedStudent {
  id: string;
  displayName: string;
  familyName?: string;
  username: string;
  /** Solo en esta respuesta; no se guarda en ningún lado. */
  password: string;
  routes: RouteId[];
}

export type CreateResult = { index: number; ok: true; student: CreatedStudent } | { index: number; ok: false; errors: string[] };

const BAN_FOREVER = "876000h";

export async function audit(admin: SupabaseClient, actorId: string, action: string, targetId: string | null, data?: Record<string, unknown>) {
  await admin.from("admin_audit").insert({ actor_id: actorId, action, target_id: targetId, data: data ?? null });
}

/** ¿El coach administra al alumno? (lo creó o es coach de un equipo donde está). */
export async function managesStudent(admin: SupabaseClient, coachId: string, studentId: string): Promise<boolean> {
  const { data: p } = await admin.from("profiles").select("managed_by, role").eq("id", studentId).maybeSingle();
  if (!p || p.role !== "student") return false;
  if (p.managed_by === coachId) return true;
  const { data: rows } = await admin.from("team_members").select("team_id, user_id, membership_role").in("user_id", [coachId, studentId]);
  const coachTeams = new Set((rows ?? []).filter((r) => r.user_id === coachId && r.membership_role === "coach").map((r) => r.team_id));
  return (rows ?? []).some((r) => r.user_id === studentId && r.membership_role === "student" && coachTeams.has(r.team_id));
}

export async function coachesTeam(admin: SupabaseClient, coachId: string, teamId: string): Promise<boolean> {
  const { data } = await admin.from("team_members").select("team_id").eq("team_id", teamId).eq("user_id", coachId).eq("membership_role", "coach").maybeSingle();
  return Boolean(data);
}

async function takenUsernames(admin: SupabaseClient, candidates: string[]): Promise<Set<string>> {
  if (candidates.length === 0) return new Set();
  const { data } = await admin.from("profiles").select("username").in("username", candidates);
  return new Set((data ?? []).map((r) => r.username as string));
}

/** Motivo legible de un rechazo de Supabase Auth al crear un alumno (sin datos del alumno salvo el usuario). */
export function createUserError(error: { message?: string; code?: string } | null, username: string): string {
  const code = error?.code ?? "";
  const message = error?.message ?? "";
  if (code === "email_exists" || code === "user_already_exists" || /already|registered|exists/i.test(message)) return `El usuario «${username}» ya existe.`;
  if (code === "weak_password" || /password/i.test(message)) {
    return "Supabase rechazó la contraseña por su política de contraseñas. Escribe una que la cumpla o ajusta la política del proyecto.";
  }
  if (/database error/i.test(message)) return "La base de datos rechazó la cuenta. Revisa que las migraciones de Supabase estén aplicadas.";
  return "No se pudo crear la cuenta.";
}

/** Crea uno o varios alumnos. Valida todo el lote antes de crear nada si `atomicValidation`. */
export async function createStudents(admin: SupabaseClient, coachId: string, inputs: StudentInput[]): Promise<CreateResult[]> {
  // Usuarios ya existentes (los pedidos y los que se generarían) para evitar duplicados.
  const requested = inputs.map((i) => i.username).filter((u): u is string => Boolean(u));
  const taken = await takenUsernames(admin, requested);
  // Los generados se comprueban de nuevo contra la base al crearlos (índice único).
  const results: CreateResult[] = [];
  for (const [index, input] of inputs.entries()) {
    if (input.teamId && !(await coachesTeam(admin, coachId, input.teamId))) {
      results.push({ index, ok: false, errors: ["Ese equipo no es tuyo."] });
      continue;
    }
    let v = validateStudent(input, taken);
    if (!v.ok) {
      results.push({ index, ok: false, errors: v.errors });
      continue;
    }
    // Un usuario generado puede chocar con uno existente que no estaba en la lista: se reintenta.
    for (let tries = 0; tries < 5 && !input.username; tries++) {
      const clash = await takenUsernames(admin, [v.value.username]);
      if (!clash.size) break;
      taken.add(v.value.username);
      v = validateStudent(input, taken);
      if (!v.ok) break;
    }
    if (!v.ok) {
      results.push({ index, ok: false, errors: v.errors });
      continue;
    }
    const s = v.value;
    // Supabase Auth inserta el usuario antes de aplicar app_metadata: el disparador de alta toma
    // los datos del alumno de este boleto (solo service role), que consume al crear el perfil.
    const { error: ticketError } = await admin.from("student_signups").upsert(
      { username: s.username, display_name: s.displayName, family_name: s.familyName ?? null, managed_by: coachId, age_band: s.ageBand, created_at: new Date().toISOString() },
      { onConflict: "username" },
    );
    if (ticketError) {
      results.push({ index, ok: false, errors: ["No se pudo crear la cuenta."] });
      continue;
    }
    const { data: created, error } = await admin.auth.admin.createUser({
      email: technicalEmail(s.username),
      password: s.password,
      email_confirm: true,
      app_metadata: { account: "student", username: s.username, display_name: s.displayName, family_name: s.familyName ?? "", managed_by: coachId, age_band: s.ageBand },
      user_metadata: {},
    });
    if (error || !created.user) {
      await admin.from("student_signups").delete().eq("username", s.username);
      results.push({ index, ok: false, errors: [createUserError(error, s.username)] });
      continue;
    }
    const id = created.user.id;
    await admin.from("student_routes").insert(s.routes.map((route) => ({ student_id: id, route, granted_by: coachId })));
    if (s.teamId) await admin.from("team_members").insert({ team_id: s.teamId, user_id: id, membership_role: "student" });
    if (s.status === "suspended") await setStatus(admin, coachId, id, "suspended", false);
    await audit(admin, coachId, "student.create", id, { username: s.username, routes: s.routes, team: s.teamId ?? null });
    results.push({ index, ok: true, student: { id, displayName: s.displayName, familyName: s.familyName, username: s.username, password: s.password, routes: s.routes } });
  }
  return results;
}

export async function listStudents(admin: SupabaseClient, coachId: string): Promise<StudentRow[]> {
  const { data: coachTeams } = await admin.from("team_members").select("team_id").eq("user_id", coachId).eq("membership_role", "coach");
  const teamIds = (coachTeams ?? []).map((t) => t.team_id as string);
  const { data: members } = teamIds.length
    ? await admin.from("team_members").select("team_id, user_id").in("team_id", teamIds).eq("membership_role", "student")
    : { data: [] as { team_id: string; user_id: string }[] };
  const ids = new Set((members ?? []).map((m) => m.user_id as string));
  const { data: own } = await admin.from("profiles").select("id").eq("managed_by", coachId);
  for (const r of own ?? []) ids.add(r.id as string);
  if (ids.size === 0) return [];
  const idList = [...ids];
  const [{ data: profiles }, { data: routes }, { data: teams }] = await Promise.all([
    admin.from("profiles").select("id, username, display_name, family_name, age_band, status, created_at").in("id", idList).eq("role", "student"),
    admin.from("student_routes").select("student_id, route").in("student_id", idList),
    teamIds.length ? admin.from("teams").select("id, name").in("id", teamIds) : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const teamName = new Map((teams ?? []).map((t) => [t.id as string, t.name as string]));
  return (profiles ?? [])
    .map((p) => ({
      id: p.id as string,
      username: (p.username as string) ?? "",
      displayName: p.display_name as string,
      familyName: (p.family_name as string | null) ?? null,
      ageBand: (p.age_band as AgeBand | null) ?? null,
      status: p.status as StudentRow["status"],
      routes: (routes ?? []).filter((r) => r.student_id === p.id).map((r) => r.route as RouteId),
      teams: (members ?? []).filter((m) => m.user_id === p.id).map((m) => ({ id: m.team_id as string, name: teamName.get(m.team_id as string) ?? "" })),
      createdAt: p.created_at as string,
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "es"));
}

export interface StudentPatch {
  displayName?: string;
  familyName?: string | null;
  ageBand?: AgeBand;
  routes?: RouteId[];
  teamId?: string | null;
}

/** Edita un alumno. Cambiar rutas no borra progreso: solo cambia lo que puede abrir desde ahora. */
export async function updateStudent(admin: SupabaseClient, coachId: string, studentId: string, patch: StudentPatch): Promise<string[]> {
  const errors: string[] = [];
  const profile: Record<string, unknown> = {};
  if (patch.displayName !== undefined) {
    const n = patch.displayName.trim();
    if (n.length < 1 || n.length > 60) errors.push("El nombre debe tener entre 1 y 60 caracteres.");
    else profile.display_name = n;
  }
  if (patch.familyName !== undefined) profile.family_name = patch.familyName?.trim() || null;
  if (patch.ageBand !== undefined) profile.age_band = patch.ageBand;
  if (patch.routes !== undefined) {
    const routes = [...new Set(patch.routes)];
    if (routes.length === 0) errors.push("Deja al menos una ruta habilitada (o suspende la cuenta).");
    if (routes.some((r) => !["kids", "line", "maze"].includes(r))) errors.push("Ruta desconocida.");
  }
  if (patch.teamId && !(await coachesTeam(admin, coachId, patch.teamId))) errors.push("Ese equipo no es tuyo.");
  if (errors.length) return errors;

  if (Object.keys(profile).length) await admin.from("profiles").update({ ...profile, updated_at: new Date().toISOString() }).eq("id", studentId);
  if (patch.routes !== undefined) {
    const { data: current } = await admin.from("student_routes").select("route").eq("student_id", studentId);
    const now = new Set((current ?? []).map((r) => r.route as RouteId));
    const next = new Set(patch.routes);
    const removed = [...now].filter((r) => !next.has(r));
    const added = [...next].filter((r) => !now.has(r));
    if (removed.length) await admin.from("student_routes").delete().eq("student_id", studentId).in("route", removed);
    if (added.length) await admin.from("student_routes").insert(added.map((route) => ({ student_id: studentId, route, granted_by: coachId })));
    if (removed.length || added.length) await audit(admin, coachId, "student.routes", studentId, { added, removed });
  }
  if (patch.teamId !== undefined) {
    // Solo mueve entre equipos del coach; no toca equipos de otros coaches.
    const { data: mine } = await admin.from("team_members").select("team_id").eq("user_id", coachId).eq("membership_role", "coach");
    const myTeams = (mine ?? []).map((t) => t.team_id as string);
    if (myTeams.length) await admin.from("team_members").delete().eq("user_id", studentId).in("team_id", myTeams);
    if (patch.teamId) await admin.from("team_members").insert({ team_id: patch.teamId, user_id: studentId, membership_role: "student" });
    await audit(admin, coachId, "student.team", studentId, { team: patch.teamId });
  }
  if (Object.keys(profile).length) await audit(admin, coachId, "student.update", studentId, { fields: Object.keys(profile) });
  return [];
}

/**
 * Suspender o archivar: la cuenta no puede iniciar sesión (ban en Auth) y RLS le quita el acceso
 * a los datos aunque conserve un token vigente. Reactivar levanta ambas cosas. Nada se borra.
 */
export async function setStatus(admin: SupabaseClient, coachId: string, studentId: string, status: "active" | "suspended" | "archived", log = true) {
  await admin.auth.admin.updateUserById(studentId, { ban_duration: status === "active" ? "none" : BAN_FOREVER });
  await admin.from("profiles").update({ status, updated_at: new Date().toISOString() }).eq("id", studentId);
  if (log) await audit(admin, coachId, `student.${status === "active" ? "activate" : status === "suspended" ? "suspend" : "archive"}`, studentId);
}

export async function resetPassword(admin: SupabaseClient, coachId: string, studentId: string, password: string): Promise<boolean> {
  const { error } = await admin.auth.admin.updateUserById(studentId, { password });
  if (!error) await audit(admin, coachId, "student.password_reset", studentId);
  return !error;
}

export async function listTeams(admin: SupabaseClient, coachId: string): Promise<TeamRow[]> {
  const { data: mine } = await admin.from("team_members").select("team_id").eq("user_id", coachId).eq("membership_role", "coach");
  const ids = (mine ?? []).map((t) => t.team_id as string);
  if (!ids.length) return [];
  const [{ data: teams }, { data: members }] = await Promise.all([
    admin.from("teams").select("id, name, route, season, archived_at").in("id", ids),
    admin.from("team_members").select("team_id").in("team_id", ids).eq("membership_role", "student"),
  ]);
  return (teams ?? [])
    .map((t) => ({
      id: t.id as string,
      name: t.name as string,
      route: t.route as RouteId,
      season: (t.season as string | null) ?? null,
      archivedAt: (t.archived_at as string | null) ?? null,
      students: (members ?? []).filter((m) => m.team_id === t.id).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function createTeam(admin: SupabaseClient, coachId: string, name: string, route: RouteId, season?: string): Promise<{ id?: string; error?: string }> {
  const n = name.trim();
  if (n.length < 2 || n.length > 80) return { error: "El nombre del equipo debe tener entre 2 y 80 caracteres." };
  if (!["kids", "line", "maze"].includes(route)) return { error: "Categoría desconocida." };
  const { data, error } = await admin.from("teams").insert({ name: n, route, season: season?.trim() || null, created_by: coachId }).select("id").single();
  if (error || !data) return { error: "No se pudo crear el equipo." };
  await audit(admin, coachId, "team.create", data.id as string, { route });
  return { id: data.id as string };
}

export async function updateTeam(admin: SupabaseClient, coachId: string, teamId: string, patch: { name?: string; archived?: boolean }) {
  const row: Record<string, unknown> = {};
  if (patch.name !== undefined) row.name = patch.name.trim();
  if (patch.archived !== undefined) row.archived_at = patch.archived ? new Date().toISOString() : null;
  await admin.from("teams").update(row).eq("id", teamId);
  await audit(admin, coachId, "team.update", teamId, { fields: Object.keys(row) });
}

/** Asignación masiva al equipo. Solo alumnos que el coach administra. */
export async function addMembers(admin: SupabaseClient, coachId: string, teamId: string, studentIds: string[]): Promise<{ added: number; rejected: number }> {
  let added = 0;
  let rejected = 0;
  for (const id of studentIds) {
    if (!(await managesStudent(admin, coachId, id))) {
      rejected++;
      continue;
    }
    const { error } = await admin.from("team_members").upsert({ team_id: teamId, user_id: id, membership_role: "student" }, { onConflict: "team_id,user_id", ignoreDuplicates: true });
    if (!error) added++;
  }
  await audit(admin, coachId, "team.members_add", teamId, { added, rejected });
  return { added, rejected };
}

export interface GrantInput {
  type: "lesson" | "unit" | "specialization";
  id: string;
}

const GRANT_RE = /^([a-z0-9-]{3,120}|(kids|line|maze):[0-9A-Za-z.-]{1,12})$/;

export async function setGrants(admin: SupabaseClient, coachId: string, target: { studentId?: string; teamId?: string }, grants: GrantInput[]): Promise<string[]> {
  if (grants.some((g) => !["lesson", "unit", "specialization"].includes(g.type) || !GRANT_RE.test(g.id))) return ["Permiso no válido."];
  const col = target.studentId ? "student_id" : "team_id";
  const id = (target.studentId ?? target.teamId)!;
  await admin.from("content_grants").delete().eq(col, id);
  if (grants.length) await admin.from("content_grants").insert(grants.map((g) => ({ [col]: id, resource_type: g.type, resource_id: g.id, granted_by: coachId })));
  await audit(admin, coachId, "grants.set", id, { target: col, count: grants.length });
  return [];
}

/** Resumen académico de un alumno para el coach (progreso, intentos, proyectos y evidencias). */
/**
 * Progreso de un alumno para su coach. Los intentos salen de los eventos «exercise_attempted» que
 * el alumno sincroniza (la tabla attempts no la llena el cliente); `history` son sus 1000 eventos
 * más recientes, con los que el panel arma el historial.
 */
export async function studentProgress(admin: SupabaseClient, studentId: string) {
  const [progress, events, projects, evidence] = await Promise.all([
    admin.from("lesson_progress").select("lesson_id, status, updated_at").eq("user_id", studentId),
    admin
      .from("events")
      .select("user_id, type, lesson_id, block_id, data, client_at")
      .eq("user_id", studentId)
      .order("client_at", { ascending: false })
      .limit(1000),
    admin.from("projects").select("id, title, stage, updated_at").eq("owner_id", studentId),
    admin.from("evidence").select("id, kind, caption, created_at").eq("owner_id", studentId),
  ]);
  const history = (events.data ?? []) as { user_id: string; type: string; lesson_id: string; block_id: string | null; data: Record<string, unknown> | null; client_at: string }[];
  return {
    lessons: progress.data ?? [],
    attempts: history
      .filter((e) => e.type === "exercise_attempted" && typeof e.data?.correct === "boolean")
      .map((e) => ({ lesson_id: e.lesson_id, correct: e.data!.correct as boolean, created_at: e.client_at })),
    history,
    projects: projects.data ?? [],
    evidence: evidence.data ?? [],
  };
}

export async function getGrants(admin: SupabaseClient, target: { studentId?: string; teamId?: string }): Promise<GrantInput[]> {
  const col = target.studentId ? "student_id" : "team_id";
  const { data } = await admin.from("content_grants").select("resource_type, resource_id").eq(col, (target.studentId ?? target.teamId)!);
  return (data ?? []).map((g) => ({ type: g.resource_type as GrantInput["type"], id: g.resource_id as string }));
}

/**
 * Eliminación definitiva (32.11, retención): borra las evidencias del almacenamiento y la cuenta
 * de Auth; la base de datos borra en cascada perfil, rutas, progreso, intentos, eventos y
 * proyectos. Irreversible: la interfaz exige escribir el usuario. Queda en la auditoría solo el
 * identificador y la acción.
 */
export async function deleteStudent(admin: SupabaseClient, coachId: string, studentId: string): Promise<boolean> {
  const files = await admin.storage.from("evidence").list(studentId, { limit: 1000 });
  if (files.data?.length) await admin.storage.from("evidence").remove(files.data.map((f) => `${studentId}/${f.name}`));
  const { error } = await admin.auth.admin.deleteUser(studentId);
  if (!error) await audit(admin, coachId, "student.delete", studentId);
  return !error;
}
