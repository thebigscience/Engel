// @vitest-environment node
/**
 * Migraciones + RLS probadas en Postgres real (PGlite, WASM) con un shim del entorno
 * Supabase (roles anon/authenticated/service_role, auth.users y auth.uid()). Valida que las
 * migraciones aplican limpias y que la base de datos, por sí sola, hace cumplir el acceso
 * controlado por el coach (32.6, 32.11, 32.12): sin registro público, rol coach solo para correos
 * autorizados y verificados, rutas por alumno, aislamiento entre coaches, cuentas suspendidas y
 * conservación del progreso.
 * Las operaciones del servidor (service role) se simulan como superusuario, que también ignora RLS.
 * Limitación: no sustituye la verificación en un proyecto Supabase real (Auth, correo, baneo).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = "supabase/migrations";
const U = {
  admin: "00000000-0000-4000-8000-00000000000a",
  coach1: "00000000-0000-4000-8000-0000000000c1",
  coach2: "00000000-0000-4000-8000-0000000000c2",
  s1: "00000000-0000-4000-8000-0000000000a1",
  s2: "00000000-0000-4000-8000-0000000000a2",
  kid: "00000000-0000-4000-8000-0000000000a3",
};
const TECH = "alumnos.robotics-academy.invalid";
/** Lo único que Supabase Auth pone en raw_app_meta_data al insertar el usuario. */
const AUTH_INSERT_META = JSON.stringify({ provider: "email", providers: ["email"] });

let db: PGlite;

async function as(user: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.exec(user ? "set role authenticated" : "set role anon");
}

/** Lo que hace el servidor con la clave secreta (service role ignora RLS, igual que el superusuario). */
async function asServer() {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
}

async function rows<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await db.query<T>(sql, params)).rows;
}

async function fails(sql: string, params: unknown[] = []): Promise<string> {
  try {
    await db.query(sql, params);
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error(`se esperaba un error: ${sql}`);
}

/**
 * Alta de alumno en el orden real de Supabase Auth (adminUserCreate): el servidor deja el boleto,
 * Auth inserta el usuario solo con {provider, providers}, después aplica app_metadata y al final
 * confirma el correo. El disparador no puede contar con app_metadata en el INSERT.
 */
async function createStudent(id: string, username: string, name: string, coach: string, routes: string[]) {
  await asServer();
  await db.query("insert into public.student_signups (username, display_name, managed_by, age_band) values ($1, $2, $3, 'secundaria')", [username, name, coach]);
  await db.query("insert into auth.users (id, email, raw_app_meta_data) values ($1, $2, $3)", [id, `${username}@${TECH}`, AUTH_INSERT_META]);
  await db.query("update auth.users set raw_app_meta_data = raw_app_meta_data || $2::jsonb where id = $1", [
    id,
    JSON.stringify({ account: "student", username, display_name: name, managed_by: coach, age_band: "secundaria" }),
  ]);
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
  for (const r of routes) await db.query("insert into public.student_routes (student_id, route, granted_by) values ($1, $2, $3)", [id, r, coach]);
}

let team1 = "";
let team2 = "";
let lineLesson = "";
let kidsOnly = "";
let spec = { lesson: "", grant: "" };

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync("tests/integration/db/supabase-shim.sql", "utf8"));
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  await db.query("insert into public.coach_allowlist (email) values ('admin@ejemplo.test'), ('coach1@ejemplo.test'), ('coach2@ejemplo.test'), ('pendiente@ejemplo.test')");
  for (const [id, email] of [
    [U.admin, "admin@ejemplo.test"],
    [U.coach1, "coach1@ejemplo.test"],
    [U.coach2, "coach2@ejemplo.test"],
  ]) {
    await db.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [id, email]);
  }
  await db.query("update public.profiles set role = 'admin' where id = $1", [U.admin]);

  lineLesson = (await rows<{ lesson_id: string }>("select lesson_id from public.lesson_catalog where route = 'line' and not specialization order by lesson_id limit 1"))[0]!.lesson_id;
  kidsOnly = (
    await rows<{ lesson_id: string }>(
      "select lesson_id from public.lesson_catalog c where route = 'kids' and not exists (select 1 from public.lesson_catalog o where o.lesson_id = c.lesson_id and o.route <> 'kids') order by lesson_id limit 1",
    )
  )[0]!.lesson_id;
  const sp = (
    await rows<{ lesson_id: string; unit_code: string }>(
      "select lesson_id, unit_code from public.lesson_catalog c where route = 'line' and specialization and not exists (select 1 from public.lesson_catalog o where o.lesson_id = c.lesson_id and not o.specialization) order by lesson_id limit 1",
    )
  )[0]!;
  spec = { lesson: sp.lesson_id, grant: `line:${sp.unit_code}` };

  await createStudent(U.s1, "ana.ejemplo", "Ana", U.coach1, ["line"]);
  await createStudent(U.s2, "luis.muestra", "Luis", U.coach2, ["maze"]);
  await createStudent(U.kid, "sofi.prueba", "Sofi", U.coach1, ["kids"]);

  await as(U.coach1);
  team1 = (await rows<{ id: string }>("insert into public.teams (name, route, created_by) values ('Línea A', 'line', $1) returning id", [U.coach1]))[0]!.id;
  await as(U.coach2);
  team2 = (await rows<{ id: string }>("insert into public.teams (name, route, created_by) values ('Laberinto B', 'maze', $1) returning id", [U.coach2]))[0]!.id;
  await asServer();
  await db.query("insert into public.team_members (team_id, user_id, membership_role) values ($1, $2, 'student'), ($3, $4, 'student')", [team1, U.s1, team2, U.s2]);
}, 60_000);

describe("altas y roles (32.1, 32.2)", () => {
  it("no hay registro público: un correo no autorizado no puede crear cuenta", async () => {
    await asServer();
    expect(await fails("insert into auth.users (id, email) values (gen_random_uuid(), 'alguien@ejemplo.test')")).toMatch(/registro no permitido/);
  });

  it("un cliente no puede fabricarse una cuenta de alumno: app_metadata solo lo escribe el servidor", async () => {
    await as(null);
    expect(await fails("insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'x@y.test', '{\"account\":\"student\"}')")).toMatch(/permission denied/);
  });

  it("un correo técnico sin boleto del servidor no crea cuenta, aunque traiga app_metadata", async () => {
    await asServer();
    expect(await fails("insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), $1, $2)", [`nadie.aqui@${TECH}`, AUTH_INSERT_META])).toMatch(/registro no permitido/);
    expect(
      await fails("insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), $1, $2)", [
        `otro.mas@${TECH}`,
        JSON.stringify({ account: "student", username: "otro.mas", managed_by: U.coach1 }),
      ]),
    ).toMatch(/registro no permitido/);
  });

  it("un boleto vencido no sirve y uno vigente se consume al crear el perfil", async () => {
    await asServer();
    await db.query("insert into public.student_signups (username, display_name, managed_by, created_at) values ('viejo.boleto', 'Viejo', $1, now() - interval '1 hour')", [U.coach1]);
    expect(await fails("insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), $1, $2)", [`viejo.boleto@${TECH}`, AUTH_INSERT_META])).toMatch(/registro no permitido/);
    await db.query("delete from public.student_signups where username = 'viejo.boleto'");
    expect(await rows("select username from public.student_signups where username in ('ana.ejemplo', 'luis.muestra', 'sofi.prueba')")).toEqual([]);
  });

  it("el navegador no lee ni escribe boletos de alta", async () => {
    await as(U.coach1);
    expect(await fails("select * from public.student_signups")).toMatch(/permission denied/);
    expect(await fails("insert into public.student_signups (username, display_name, managed_by) values ('pirata', 'Pirata', $1)", [U.coach1])).toMatch(/permission denied/);
    await as(null);
    expect(await fails("select * from public.student_signups")).toMatch(/permission denied/);
  });

  it("un correo autorizado es coach solo después de verificarlo", async () => {
    await asServer();
    const id = "00000000-0000-4000-8000-0000000000d1";
    await db.query("insert into auth.users (id, email) values ($1, 'pendiente@ejemplo.test')", [id]);
    expect((await rows("select role from public.profiles where id = $1", [id]))[0]).toEqual({ role: "student" });
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
    expect((await rows("select role from public.profiles where id = $1", [id]))[0]).toEqual({ role: "coach" });
  });

  it("el alumno nace con usuario, coach responsable y estado activo, sin correo personal", async () => {
    await as(U.s1);
    expect((await rows("select role, username, display_name, managed_by, status from public.profiles where id = $1", [U.s1]))[0]).toEqual({
      role: "student",
      username: "ana.ejemplo",
      display_name: "Ana",
      managed_by: U.coach1,
      status: "active",
    });
  });

  it("el alumno no cambia su rol, estado, coach ni nombre", async () => {
    await as(U.s1);
    expect(await fails("update public.profiles set role = 'coach' where id = $1", [U.s1])).toMatch(/permission denied/);
    expect(await fails("update public.profiles set status = 'active' where id = $1", [U.s1])).toMatch(/permission denied/);
    expect(await fails("update public.profiles set managed_by = $2 where id = $1", [U.s1, U.coach2])).toMatch(/permission denied/);
    expect(await rows("update public.profiles set display_name = 'Otro' where id = $1 returning 1", [U.s1])).toEqual([]);
  });

  it("el coach cambia su nombre visible, nada más", async () => {
    await as(U.coach1);
    expect((await rows("update public.profiles set display_name = 'Coach Uno' where id = $1 returning display_name", [U.coach1]))[0]).toEqual({ display_name: "Coach Uno" });
    expect(await fails("update public.profiles set role = 'admin' where id = $1", [U.coach1])).toMatch(/permission denied/);
  });

  it("nadie autenticado lee ni escribe la lista de correos autorizados", async () => {
    await as(U.coach1);
    expect(await fails("select * from public.coach_allowlist")).toMatch(/permission denied/);
    expect(await fails("insert into public.coach_allowlist (email) values ('yo@ejemplo.test')")).toMatch(/permission denied/);
    await as(null);
    expect(await fails("select * from public.coach_allowlist")).toMatch(/permission denied/);
  });

  it("anon no lee nada", async () => {
    await as(null);
    for (const t of ["profiles", "teams", "student_routes", "lesson_progress"]) expect(await fails(`select * from public.${t}`)).toMatch(/permission denied/);
  });
});

describe("aislamiento entre coaches y alumnos (32.6, 32.9)", () => {
  it("un alumno solo ve su perfil y el de su coach", async () => {
    await as(U.s1);
    const ids = (await rows<{ id: string }>("select id from public.profiles")).map((r) => r.id).sort();
    expect(ids).toEqual([U.coach1, U.s1].sort());
  });

  it("cada coach ve a sus alumnos (en equipo o creados por él) y no a los de otro", async () => {
    await as(U.coach1);
    const ids = (await rows<{ id: string }>("select id from public.profiles where role = 'student'")).map((r) => r.id).sort();
    expect(ids).toEqual([U.s1, U.kid].sort());
    await as(U.coach2);
    expect((await rows<{ id: string }>("select id from public.profiles where role = 'student'")).map((r) => r.id)).toEqual([U.s2]);
  });

  it("cada coach ve solo sus equipos; el admin ve todos; un alumno no crea equipos", async () => {
    await as(U.coach1);
    expect((await rows<{ id: string }>("select id from public.teams")).map((r) => r.id)).toEqual([team1]);
    await as(U.admin);
    expect((await rows("select id from public.teams")).length).toBe(2);
    await as(U.s1);
    expect(await fails("insert into public.teams (name, route, created_by) values ('X', 'kids', $1)", [U.s1])).toMatch(/row-level security/);
  });

  it("unirse con código ya no existe para el cliente", async () => {
    await as(U.s1);
    expect(await fails("select public.join_team('ABCDEFGH')")).toMatch(/permission denied/);
  });

  it("un alumno no entra a otro equipo, no se sale ni saca a otros", async () => {
    await as(U.s1);
    expect(await fails("insert into public.team_members (team_id, user_id, membership_role) values ($1, $2, 'student')", [team2, U.s1])).toMatch(/permission denied|row-level security/);
    expect(await rows("delete from public.team_members where user_id = $1 returning 1", [U.s1])).toEqual([]);
  });

  it("un coach no modifica equipos ajenos", async () => {
    await as(U.coach2);
    expect(await rows("update public.teams set name = 'Robado' where id = $1 returning id", [team1])).toEqual([]);
  });
});

describe("rutas y permisos (32.5, 32.6)", () => {
  it("el alumno lee sus rutas y no puede cambiarlas ni darse permisos", async () => {
    await as(U.s1);
    expect(await rows("select route from public.student_routes")).toEqual([{ route: "line" }]);
    expect(await fails("insert into public.student_routes (student_id, route) values ($1, 'maze')", [U.s1])).toMatch(/permission denied/);
    expect(await fails("delete from public.student_routes where student_id = $1", [U.s1])).toMatch(/permission denied/);
    expect(await fails("insert into public.content_grants (student_id, resource_type, resource_id) values ($1, 'unit', 'maze:1')", [U.s1])).toMatch(/permission denied/);
  });

  it("my_access devuelve rol, estado y rutas del propio usuario", async () => {
    await as(U.kid);
    const a = (await rows<{ my_access: { role: string; status: string; routes: string[]; username: string } }>("select public.my_access()"))[0]!.my_access;
    expect(a).toMatchObject({ role: "student", status: "active", routes: ["kids"], username: "sofi.prueba" });
  });

  it("el coach ve las rutas de sus alumnos, no las de otros", async () => {
    await as(U.coach1);
    expect((await rows("select student_id from public.student_routes")).length).toBe(2);
    await as(U.coach2);
    expect((await rows<{ student_id: string }>("select student_id from public.student_routes")).map((r) => r.student_id)).toEqual([U.s2]);
  });
});

describe("progreso solo en lecciones autorizadas (32.6, 32.12)", () => {
  const ins = "insert into public.lesson_progress (user_id, lesson_id, content_major, status, state) values ($1, $2, 1, 'en-curso', '{\"step\":2}')";

  it("el alumno guarda progreso de su ruta; su coach lo lee; otro coach no", async () => {
    await as(U.s1);
    await db.query(ins, [U.s1, lineLesson]);
    await as(U.coach1);
    expect((await rows("select lesson_id from public.lesson_progress where user_id = $1", [U.s1])).length).toBe(1);
    await as(U.coach2);
    expect(await rows("select * from public.lesson_progress where user_id = $1", [U.s1])).toEqual([]);
  });

  it("no guarda progreso de otra ruta ni de una especialización sin permiso", async () => {
    await as(U.s1);
    expect(await fails(ins, [U.s1, kidsOnly])).toMatch(/row-level security/);
    expect(await fails(ins, [U.s1, spec.lesson])).toMatch(/row-level security/);
    await as(U.kid);
    expect(await fails(ins, [U.kid, lineLesson])).toMatch(/row-level security/);
  });

  it("los permisos del coach abren especializaciones y unidades de otra ruta", async () => {
    await asServer();
    await db.query("insert into public.content_grants (student_id, resource_type, resource_id, granted_by) values ($1, 'specialization', $2, $3)", [U.s1, spec.grant, U.coach1]);
    await as(U.s1);
    await db.query(ins, [U.s1, spec.lesson]);
    await asServer();
    const unit = (await rows<{ unit_code: string }>("select unit_code from public.lesson_catalog where lesson_id = $1 and route = 'line'", [lineLesson]))[0]!.unit_code;
    await db.query("insert into public.content_grants (team_id, resource_type, resource_id, granted_by) values ($1, 'unit', $2, $3)", [team2, `line:${unit}`, U.coach2]);
    await as(U.s2);
    await db.query(ins, [U.s2, lineLesson]);
  });

  it("quitar una ruta conserva el progreso pero impide avanzar en ella; devolverla lo recupera", async () => {
    await asServer();
    await db.query("delete from public.student_routes where student_id = $1 and route = 'line'", [U.s1]);
    await as(U.s1);
    expect((await rows("select lesson_id from public.lesson_progress where user_id = $1 and lesson_id = $2", [U.s1, lineLesson])).length).toBe(1);
    expect(await rows("update public.lesson_progress set status = 'completada' where user_id = $1 and lesson_id = $2 returning 1", [U.s1, lineLesson]).catch((e: Error) => e.message)).toMatch(
      /row-level security/,
    );
    await asServer();
    await db.query("insert into public.student_routes (student_id, route) values ($1, 'line')", [U.s1]);
    await as(U.s1);
    expect(await rows("update public.lesson_progress set status = 'completada' where user_id = $1 and lesson_id = $2 returning status", [U.s1, lineLesson])).toEqual([{ status: "completada" }]);
  });

  it("nadie escribe el progreso de otro", async () => {
    await as(U.coach1);
    expect(await fails(ins, [U.s2, lineLesson])).toMatch(/row-level security/);
    await as(U.s2);
    expect(await rows("update public.lesson_progress set status = 'en-curso' where user_id = $1 returning 1", [U.s1])).toEqual([]);
  });

  it("los intentos son de solo inserción e idempotentes", async () => {
    await as(U.s1);
    const q = "insert into public.attempts (user_id, lesson_id, block_id, content_version, correct, response, idempotency_key) values ($1, $2, 'n-conversion', '1.0.0', true, '{\"kind\":\"numeric\",\"value\":25}', $3)";
    await db.query(q, [U.s1, lineLesson, "attempt-0001"]);
    expect(await fails(q, [U.s1, lineLesson, "attempt-0001"])).toMatch(/duplicate key/);
    expect(await fails(q, [U.s1, kidsOnly, "attempt-0002"])).toMatch(/row-level security/);
    expect(await fails("update public.attempts set correct = false")).toMatch(/permission denied/);
    expect(await fails("delete from public.attempts")).toMatch(/permission denied/);
  });

  it("los eventos rechazan tipos desconocidos, lecciones no autorizadas y datos de otro usuario", async () => {
    await as(U.s1);
    const q = "insert into public.events (user_id, type, lesson_id, content_version, client_at, idempotency_key) values ($1, $2, $3, '1.0.0', now(), $4)";
    await db.query(q, [U.s1, "lesson_started", lineLesson, "event-00000001"]);
    expect(await fails(q, [U.s1, "keystroke", lineLesson, "event-00000002"])).toMatch(/check constraint/);
    expect(await fails(q, [U.s1, "lesson_started", kidsOnly, "event-00000003"])).toMatch(/row-level security/);
    expect(await fails(q, [U.s2, "lesson_started", lineLesson, "event-00000004"])).toMatch(/row-level security/);
  });
});

describe("asignaciones", () => {
  it("el coach asigna a su equipo; el alumno la ve; el otro equipo no", async () => {
    await as(U.coach1);
    await db.query("insert into public.assignments (team_id, resource_type, resource_id, created_by) values ($1, 'lesson', $2, $3)", [team1, lineLesson, U.coach1]);
    await as(U.s1);
    expect((await rows("select resource_id from public.assignments")).length).toBe(1);
    await as(U.s2);
    expect(await rows("select * from public.assignments")).toEqual([]);
  });

  it("no se asigna a un alumno de otro equipo; un alumno no crea asignaciones", async () => {
    await as(U.coach1);
    expect(await fails("insert into public.assignments (team_id, student_id, resource_type, resource_id, created_by) values ($1, $2, 'lesson', 'x', $3)", [team1, U.s2, U.coach1])).toMatch(
      /no pertenece al equipo/,
    );
    await as(U.s1);
    expect(await fails("insert into public.assignments (team_id, resource_type, resource_id, created_by) values ($1, 'lesson', 'x', $2)", [team1, U.s1])).toMatch(/row-level security/);
  });
});

describe("evidencias y Storage (32.11)", () => {
  it("la ruta debe empezar por el id del dueño", async () => {
    await as(U.s1);
    expect(await fails("insert into public.evidence (owner_id, kind, storage_path) values ($1, 'foto', $2)", [U.s1, `${U.s2}/robot.png`])).toMatch(/check constraint/);
    await db.query("insert into public.evidence (owner_id, kind, storage_path) values ($1, 'foto', $2)", [U.s1, `${U.s1}/robot.png`]);
  });

  it("objetos: el dueño sube a su carpeta; su coach lee; otro alumno y otro coach no", async () => {
    await as(U.s1);
    await db.query("insert into storage.objects (bucket_id, name, owner) values ('evidence', $1, $2)", [`${U.s1}/robot.png`, U.s1]);
    expect(await fails("insert into storage.objects (bucket_id, name) values ('evidence', $1)", [`${U.s2}/x.png`])).toMatch(/row-level security/);
    await as(U.coach1);
    expect((await rows("select name from storage.objects")).length).toBe(1);
    await as(U.s2);
    expect(await rows("select name from storage.objects")).toEqual([]);
    await as(U.coach2);
    expect(await rows("select name from storage.objects")).toEqual([]);
  });

  it("el coach revisa evidencias de su alumno, no de otros", async () => {
    await as(U.s1);
    const ev = (await rows<{ id: string }>("select id from public.evidence"))[0]!.id;
    await as(U.coach2);
    expect(await fails("insert into public.reviews (evidence_id, coach_id, rubric_version, score) values ($1, $2, 'v1', 3)", [ev, U.coach2])).toMatch(/row-level security/);
    await as(U.coach1);
    await db.query("insert into public.reviews (evidence_id, coach_id, rubric_version, score, feedback) values ($1, $2, 'v1', 3, 'Bien medido')", [ev, U.coach1]);
    await as(U.s1);
    expect((await rows("select score from public.reviews"))[0]).toEqual({ score: 3 });
  });

  it("el coach que creó al alumno revisa su evidencia aunque no esté en un equipo, con criterios", async () => {
    // sofi.prueba la creó coach1 y no está en ningún equipo.
    await as(U.kid);
    await db.query("insert into storage.objects (bucket_id, name, owner) values ('evidence', $1, $2)", [`${U.kid}/puente.jpg`, U.kid]);
    const ev = (
      await rows<{ id: string }>("insert into public.evidence (owner_id, kind, storage_path, lesson_id) values ($1, 'foto', $2, 'kids-que-es-un-robot') returning id", [
        U.kid,
        `${U.kid}/puente.jpg`,
      ])
    )[0]!.id;
    await as(U.coach1);
    expect((await rows("select name from storage.objects where name = $1", [`${U.kid}/puente.jpg`])).length).toBe(1);
    const criteria = JSON.stringify({ funcionamiento: 3, proceso: 2, explicacion: 3, seguridad: 4 });
    await db.query("insert into public.reviews (evidence_id, coach_id, rubric_version, score, criteria) values ($1, $2, 'evidencia-1.0', 3, $3)", [ev, U.coach1, criteria]);
    expect(await fails("insert into public.reviews (evidence_id, coach_id, rubric_version, score) values ($1, $2, 'evidencia-1.0', 2)", [ev, U.coach1])).toMatch(/duplicate key|unique/);
    await db.query("update public.reviews set score = 4, updated_at = now() where evidence_id = $1", [ev]);
    await as(U.coach2);
    expect(await rows("select name from storage.objects where name = $1", [`${U.kid}/puente.jpg`])).toEqual([]);
    expect(await rows("select id from public.reviews where evidence_id = $1", [ev])).toEqual([]);
    await as(U.kid);
    expect((await rows("select score, criteria ->> 'seguridad' as seguridad from public.reviews where evidence_id = $1", [ev]))[0]).toEqual({ score: 4, seguridad: "4" });
    // El alumno no puede cambiar su calificación: RLS no le deja ninguna fila que actualizar.
    await db.query("update public.reviews set score = 0 where evidence_id = $1", [ev]);
    expect((await rows("select score from public.reviews where evidence_id = $1", [ev]))[0]).toEqual({ score: 4 });
  });
});

describe("cuenta suspendida (32.12)", () => {
  it("pierde el acceso a sus datos aunque conserve un token; al reactivarla vuelve todo", async () => {
    await asServer();
    await db.query("update public.profiles set status = 'suspended' where id = $1", [U.s1]);
    await as(U.s1);
    expect(await rows("select * from public.lesson_progress")).toEqual([]);
    expect(await rows("select * from public.student_routes")).toEqual([]);
    expect(await rows("select name from storage.objects")).toEqual([]);
    expect(
      await fails(
        "insert into public.attempts (user_id, lesson_id, block_id, content_version, correct, response, idempotency_key) values ($1, $2, 'b', '1.0.0', true, '{}', 'suspendida-0001')",
        [U.s1, lineLesson],
      ),
    ).toMatch(/row-level security/);
    expect((await rows<{ my_access: { status: string } }>("select public.my_access()"))[0]!.my_access.status).toBe("suspended");
    // El historial sigue ahí: el coach lo ve.
    await as(U.coach1);
    expect((await rows("select 1 from public.lesson_progress where user_id = $1", [U.s1])).length).toBeGreaterThan(0);
    await asServer();
    await db.query("update public.profiles set status = 'active' where id = $1", [U.s1]);
    await as(U.s1);
    expect((await rows("select 1 from public.lesson_progress")).length).toBeGreaterThan(0);
  });
});

describe("auditoría", () => {
  it("solo el servidor escribe; cada coach lee solo sus acciones", async () => {
    await asServer();
    await db.query("insert into public.admin_audit (actor_id, action, target_id) values ($1, 'student.create', $2), ($3, 'student.create', $4)", [U.coach1, U.s1, U.coach2, U.s2]);
    await as(U.coach1);
    expect((await rows<{ target_id: string }>("select target_id from public.admin_audit")).map((r) => r.target_id)).toEqual([U.s1]);
    expect(await fails("insert into public.admin_audit (actor_id, action) values ($1, 'student.create')", [U.coach1])).toMatch(/permission denied/);
    await as(U.s1);
    expect(await rows("select * from public.admin_audit")).toEqual([]);
  });
});

describe("publicación de contenido", () => {
  it("solo admin publica", async () => {
    await as(U.coach1);
    expect(await fails("insert into public.content_publications (lesson_id, version, status) values ('x', '1.0.0', 'publicado')")).toMatch(/row-level security/);
    await as(U.admin);
    await db.query("insert into public.content_publications (lesson_id, version, status) values ($1, '1.0.0', 'revision-tecnica')", [lineLesson]);
    await as(U.s1);
    expect((await rows("select status from public.content_publications")).length).toBe(1);
  });
});

describe("revisión docente del contenido", () => {
  it("coaches revisan una vez por lección y corrigen la suya; alumnos no leen ni escriben", async () => {
    const insert = "insert into public.content_reviews (lesson_id, lesson_version, reviewer_role, verdict, checks, notes) values ($1, '1.0.0', $2, $3, $4, $5)";
    await as(U.coach1);
    await db.query(insert, ["eng-ley-de-ohm", "docente", "cambios", JSON.stringify({ exactitud: true }), "El ejemplo 2 usa mA sin convertir."]);
    expect(await fails(insert, ["eng-ley-de-ohm", "docente", "aprobado", "{}", ""])).toMatch(/duplicate key|unique/);
    await db.query("update public.content_reviews set verdict = 'aprobado', updated_at = now() where lesson_id = 'eng-ley-de-ohm'");
    expect(await fails(insert, ["eng-pwm", "director", "aprobado", "{}", ""])).toMatch(/check constraint/);
    expect(await fails("insert into public.content_reviews (lesson_id, lesson_version, reviewer_id, reviewer_role, verdict) values ('eng-pwm', '1.0.0', $1, 'coach', 'aprobado')", [U.coach2])).toMatch(/row-level security/);

    await as(U.coach2);
    expect(await rows("select lesson_id, verdict, reviewer_id from public.content_reviews")).toEqual([{ lesson_id: "eng-ley-de-ohm", verdict: "aprobado", reviewer_id: U.coach1 }]);
    await db.query("update public.content_reviews set verdict = 'cambios'");
    await db.query("delete from public.content_reviews");
    await as(U.coach1);
    expect(await rows("select verdict from public.content_reviews")).toEqual([{ verdict: "aprobado" }]);

    await as(U.s1);
    expect(await rows("select * from public.content_reviews")).toEqual([]);
    expect(await fails(insert, ["eng-pwm", "docente", "aprobado", "{}", ""])).toMatch(/row-level security/);
  });
});

describe("retención y supresión (32.11)", () => {
  it("un alumno administrado no borra su cuenta por su cuenta", async () => {
    await as(U.s1);
    expect(await fails("select public.delete_my_data()")).toMatch(/tu coach administra esta cuenta/);
  });

  it("la eliminación desde el servidor borra la cuenta y todo lo dependiente", async () => {
    await asServer();
    await db.query("delete from auth.users where id = $1", [U.s1]);
    for (const table of ["profiles", "lesson_progress", "attempts", "events", "evidence", "team_members", "student_routes", "content_grants"]) {
      const col = table === "profiles" ? "id" : table === "evidence" ? "owner_id" : table === "student_routes" || table === "content_grants" ? "student_id" : "user_id";
      expect((await rows(`select 1 from public.${table} where ${col} = $1`, [U.s1])).length, table).toBe(0);
    }
    // Las revisiones de sus evidencias se fueron con ellas; la de otra alumna sigue ahí.
    expect((await rows("select e.owner_id from public.reviews r join public.evidence e on e.id = r.evidence_id"))).toEqual([{ owner_id: U.kid }]);
    expect((await rows("select 1 from public.reviews")).length).toBe(1);
    // Los demás alumnos y equipos siguen intactos.
    expect((await rows("select 1 from public.profiles where id = any($1)", [[U.s2, U.kid]])).length).toBe(2);
  });
});
