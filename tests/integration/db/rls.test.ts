// @vitest-environment node
/**
 * Migraciones + RLS probadas en Postgres real (PGlite, WASM) con un shim del entorno
 * Supabase (roles anon/authenticated y auth.uid()). Valida que las migraciones aplican
 * limpias y que el acceso cruzado entre equipos se niega en la base de datos.
 * Limitación: no sustituye la verificación en un proyecto Supabase real.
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
  outsider: "00000000-0000-4000-8000-0000000000ff",
};

let db: PGlite;

async function as(user: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.exec(user ? "set role authenticated" : "set role anon");
}

async function asSuper() {
  await db.exec("reset role");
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

let team1 = "";
let team2 = "";
let code1 = "";

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync("tests/integration/db/supabase-shim.sql", "utf8"));
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  for (const id of Object.values(U)) await db.query("insert into auth.users (id) values ($1)", [id]);
  await db.query("update public.profiles set role = 'admin' where id = $1", [U.admin]);
  await db.query("update public.profiles set role = 'coach' where id = any($1)", [[U.coach1, U.coach2]]);

  await as(U.coach1);
  team1 = (await rows<{ id: string; join_code: string }>("insert into public.teams (name, route, created_by) values ('Línea A', 'line', $1) returning id, join_code", [U.coach1]))[0]!.id;
  code1 = (await rows<{ join_code: string }>("select join_code from public.teams where id = $1", [team1]))[0]!.join_code;
  await as(U.coach2);
  team2 = (await rows<{ id: string }>("insert into public.teams (name, route, created_by) values ('Laberinto B', 'maze', $1) returning id", [U.coach2]))[0]!.id;
  const code2 = (await rows<{ join_code: string }>("select join_code from public.teams where id = $1", [team2]))[0]!.join_code;

  await as(U.s1);
  await db.query("select public.join_team($1)", [code1.toLowerCase()]);
  await as(U.s2);
  await db.query("select public.join_team($1)", [code2]);
}, 60_000);

describe("perfiles y roles", () => {
  it("el registro crea un perfil de alumno; el cliente no puede elevar su rol", async () => {
    await as(U.s1);
    expect((await rows("select role from public.profiles where id = $1", [U.s1]))[0]).toEqual({ role: "student" });
    expect(await fails("update public.profiles set role = 'admin' where id = $1", [U.s1])).toMatch(/permission denied/);
    await db.query("update public.profiles set display_name = 'Ana' where id = $1", [U.s1]);
    expect((await rows("select display_name from public.profiles where id = $1", [U.s1]))[0]).toEqual({ display_name: "Ana" });
  });

  it("un alumno no ve perfiles fuera de sus equipos", async () => {
    await as(U.s1);
    const ids = (await rows<{ id: string }>("select id from public.profiles")).map((r) => r.id).sort();
    expect(ids).toEqual([U.coach1, U.s1].sort());
  });

  it("anon no lee nada", async () => {
    await as(null);
    expect(await fails("select * from public.profiles")).toMatch(/permission denied/);
    expect(await fails("select * from public.teams")).toMatch(/permission denied/);
  });
});

describe("equipos", () => {
  it("un alumno no puede crear equipos", async () => {
    await as(U.s1);
    expect(await fails("insert into public.teams (name, route, created_by) values ('X', 'kids', $1)", [U.s1])).toMatch(/row-level security/);
  });

  it("cada coach ve solo sus equipos; el admin ve todos", async () => {
    await as(U.coach1);
    expect((await rows<{ id: string }>("select id from public.teams")).map((r) => r.id)).toEqual([team1]);
    await as(U.admin);
    expect((await rows("select id from public.teams")).length).toBe(2);
  });

  it("código inválido se rechaza; unirse dos veces no duplica", async () => {
    await as(U.outsider);
    expect(await fails("select public.join_team('NOEXISTE')")).toMatch(/código de equipo no válido/);
    await as(U.s1);
    await db.query("select public.join_team($1)", [code1]);
    await as(U.coach1);
    expect((await rows("select user_id from public.team_members where team_id = $1", [team1])).length).toBe(2);
  });

  it("un alumno no puede insertarse directamente en otro equipo", async () => {
    await as(U.s1);
    expect(await fails("insert into public.team_members (team_id, user_id, membership_role) values ($1, $2, 'coach')", [team2, U.s1])).toMatch(/permission denied/);
  });

  it("un coach no puede modificar equipos ajenos", async () => {
    await as(U.coach2);
    const r = await rows("update public.teams set name = 'Robado' where id = $1 returning id", [team1]);
    expect(r).toEqual([]);
  });
});

describe("progreso, intentos y eventos", () => {
  it("el alumno guarda su progreso; su coach lo lee; otro coach no", async () => {
    await as(U.s1);
    await db.query(
      "insert into public.lesson_progress (user_id, lesson_id, content_major, status, state) values ($1, 'eng-ley-de-ohm', 1, 'en-curso', '{\"step\":2}')",
      [U.s1],
    );
    await as(U.coach1);
    expect((await rows("select lesson_id from public.lesson_progress where user_id = $1", [U.s1])).length).toBe(1);
    await as(U.coach2);
    expect(await rows("select * from public.lesson_progress where user_id = $1", [U.s1])).toEqual([]);
  });

  it("nadie escribe el progreso de otro", async () => {
    await as(U.coach1);
    expect(
      await fails(
        "insert into public.lesson_progress (user_id, lesson_id, content_major, status, state) values ($1, 'x', 1, 'en-curso', '{}')",
        [U.s2],
      ),
    ).toMatch(/row-level security/);
    await as(U.s2);
    expect(await rows("update public.lesson_progress set status = 'completada' where user_id = $1 returning 1", [U.s1])).toEqual([]);
  });

  it("los intentos son de solo inserción e idempotentes", async () => {
    await as(U.s1);
    const ins = "insert into public.attempts (user_id, lesson_id, block_id, content_version, correct, response, idempotency_key) values ($1, 'eng-ley-de-ohm', 'n-conversion', '1.0.0', true, '{\"kind\":\"numeric\",\"value\":25}', $2)";
    await db.query(ins, [U.s1, "attempt-0001"]);
    expect(await fails(ins, [U.s1, "attempt-0001"])).toMatch(/duplicate key/);
    expect(await fails("update public.attempts set correct = false")).toMatch(/permission denied/);
    expect(await fails("delete from public.attempts")).toMatch(/permission denied/);
  });

  it("los eventos rechazan tipos desconocidos y datos de otro usuario", async () => {
    await as(U.s1);
    const ins = "insert into public.events (user_id, type, lesson_id, content_version, client_at, idempotency_key) values ($1, $2, 'eng-ley-de-ohm', '1.0.0', now(), $3)";
    await db.query(ins, [U.s1, "lesson_started", "event-00000001"]);
    expect(await fails(ins, [U.s1, "keystroke", "event-00000002"])).toMatch(/check constraint/);
    expect(await fails(ins, [U.s2, "lesson_started", "event-00000003"])).toMatch(/row-level security/);
  });
});

describe("asignaciones", () => {
  it("el coach asigna a su equipo; el alumno la ve; el otro equipo no", async () => {
    await as(U.coach1);
    await db.query("insert into public.assignments (team_id, resource_type, resource_id, created_by) values ($1, 'lesson', 'eng-ley-de-ohm', $2)", [team1, U.coach1]);
    await as(U.s1);
    expect((await rows("select resource_id from public.assignments")).length).toBe(1);
    await as(U.s2);
    expect(await rows("select * from public.assignments")).toEqual([]);
  });

  it("no se asigna a un alumno de otro equipo", async () => {
    await as(U.coach1);
    expect(
      await fails("insert into public.assignments (team_id, student_id, resource_type, resource_id, created_by) values ($1, $2, 'lesson', 'x', $3)", [team1, U.s2, U.coach1]),
    ).toMatch(/no pertenece al equipo/);
  });

  it("un alumno no puede crear asignaciones", async () => {
    await as(U.s1);
    expect(
      await fails("insert into public.assignments (team_id, resource_type, resource_id, created_by) values ($1, 'lesson', 'x', $2)", [team1, U.s1]),
    ).toMatch(/row-level security/);
  });
});

describe("evidencias y Storage", () => {
  it("la ruta debe empezar por el id del dueño", async () => {
    await as(U.s1);
    expect(
      await fails("insert into public.evidence (owner_id, kind, storage_path) values ($1, 'foto', $2)", [U.s1, `${U.s2}/robot.png`]),
    ).toMatch(/check constraint/);
    await db.query("insert into public.evidence (owner_id, kind, storage_path) values ($1, 'foto', $2)", [U.s1, `${U.s1}/robot.png`]);
  });

  it("objetos: el dueño sube a su carpeta; su coach lee; otro alumno no", async () => {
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
});

describe("publicación de contenido", () => {
  it("solo admin publica", async () => {
    await as(U.coach1);
    expect(await fails("insert into public.content_publications (lesson_id, version, status) values ('x', '1.0.0', 'publicado')")).toMatch(/row-level security/);
    await as(U.admin);
    await db.query("insert into public.content_publications (lesson_id, version, status) values ('eng-ley-de-ohm', '1.0.0', 'revision-tecnica')");
    await as(U.s1);
    expect((await rows("select status from public.content_publications")).length).toBe(1);
  });
});

describe("supresión de datos", () => {
  it("delete_my_data borra el perfil y todo lo dependiente", async () => {
    await as(U.s1);
    await db.query("select public.delete_my_data()");
    await asSuper();
    for (const table of ["profiles", "lesson_progress", "attempts", "events", "evidence", "team_members"]) {
      const col = table === "profiles" ? "id" : table === "evidence" ? "owner_id" : "user_id";
      expect((await rows(`select 1 from public.${table} where ${col} = $1`, [U.s1])).length, table).toBe(0);
    }
    expect((await rows("select 1 from public.reviews")).length).toBe(0);
  });
});
