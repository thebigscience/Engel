"use client";
/**
 * Panel del coach con datos reales (Supabase + RLS). Solo aparece si la cuenta en línea
 * está configurada; la base de datos decide qué puede ver cada coach.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/ui";
import { OUTLINES as LESSONS } from "@/content/lessons/outlines";
import { getSupabase, useSession } from "@/lib/supabase/client";
import { buildCsv, progressMatrix, type AttemptRow, type MemberRow, type ProgressRow } from "./analytics";
import styles from "@/features/account/account.module.css";

type Route = "kids" | "line" | "maze";
interface Team {
  id: string;
  name: string;
  route: Route;
}
interface Assignment {
  id: string;
  resource_id: string;
  student_id: string | null;
  due_at: string | null;
}

const ROUTE_LABEL: Record<Route, string> = { kids: "RoboLine Kids", line: "Rescue Line", maze: "Rescue Maze" };
const STATUS_LABEL = { completada: "Completada", "en-curso": "En curso", nueva: "Sin empezar" } as const;

/**
 * Tres estados (SCA-16): sin cuenta en línea configurada, sin sesión y con sesión. Solo el
 * último muestra equipos, y son los reales. El ejemplo con datos inventados está en /coach/demo
 * y aquí solo se enlaza cuando no hay sesión.
 */
export function CoachLive() {
  const { configured, ready, session } = useSession();
  if (!ready) return <p className={styles.muted}>Comprobando la sesión…</p>;
  if (!configured) {
    return (
      <section className={styles.panel} aria-labelledby="coach-off">
        <h2 id="coach-off" className={styles.h2}>
          La cuenta en línea todavía no está activada
        </h2>
        <p>Sin cuentas no hay equipos reales que mostrar: el avance de cada alumno vive solo en su navegador.</p>
        <p className={styles.muted}>Para la administración: los pasos para activarla están en <code>docs/SUPABASE_SETUP.md</code>.</p>
        <Link href="/coach/demo" className="btn btn--secondary">
          Ver el panel con datos de demostración
        </Link>
      </section>
    );
  }
  if (!session) {
    return (
      <section className={styles.panel} aria-labelledby="coach-login">
        <h2 id="coach-login" className={styles.h2}>
          Tus equipos reales
        </h2>
        <p>Inicia sesión con tu cuenta de coach para ver y gestionar tus equipos.</p>
        <div className={styles.actions}>
          <Link href="/cuenta" className="btn btn--primary">
            Iniciar sesión
          </Link>
          <Link href="/coach/demo" className="btn btn--secondary">
            Ver el panel con datos de demostración
          </Link>
        </div>
      </section>
    );
  }
  return <CoachTeams userId={session.user.id} />;
}

function CoachTeams({ userId }: { userId: string }) {
  const client = getSupabase()!;
  const [role, setRole] = useState<string | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [route, setRoute] = useState<Route>("line");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    const [p, t] = await Promise.all([
      client.from("profiles").select("role").eq("id", userId).single(),
      client.from("teams").select("id, name, route").order("created_at"),
    ]);
    setRole((p.data as { role: string } | null)?.role ?? null);
    const list = (t.data ?? []) as Team[];
    setTeams(list);
    setSelected((s) => s ?? list[0]?.id ?? null);
  }, [client, userId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    const { error } = await client.from("teams").insert({ name: name.trim(), route, created_by: userId });
    setNotice(error ? { tone: "danger", text: `No se creó: ${error.message}` } : { tone: "success", text: "Equipo creado." });
    if (!error) {
      setName("");
      void load();
    }
  }

  if (role === null) return <p className={styles.muted}>Cargando tus equipos…</p>;
  if (role === "student") {
    return (
      <section className={styles.panel}>
        <h2 className={styles.h2}>Esta cuenta es de alumno</h2>
        <p>El rol de coach lo asigna la administración de la academia.</p>
      </section>
    );
  }

  const team = teams.find((t) => t.id === selected) ?? null;
  return (
    <div className={styles.grid}>
      <section className={styles.panel} aria-labelledby="mis-equipos">
        <h2 id="mis-equipos" className={styles.h2}>
          Mis equipos
        </h2>
        {teams.length === 0 ? <p className={styles.muted}>Aún no tienes equipos. Crea el primero.</p> : null}
        {teams.length > 0 ? (
          <div className="field">
            <label htmlFor="team-select">Equipo</label>
            <select id="team-select" className="select" value={selected ?? ""} onChange={(e) => setSelected(e.target.value)}>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {ROUTE_LABEL[t.route]}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <p className={styles.muted}>
          Los estudiantes se crean y se asignan a un equipo desde <Link href="/coach/estudiantes">Mis estudiantes</Link>; ya no se unen con un código.
        </p>
        <form className={styles.inline} onSubmit={create}>
          <div className="field">
            <label htmlFor="team-name">Nombre del nuevo equipo</label>
            <input id="team-name" className={styles.input} minLength={2} maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="team-route">Ruta</label>
            <select id="team-route" className="select" value={route} onChange={(e) => setRoute(e.target.value as Route)}>
              {(Object.keys(ROUTE_LABEL) as Route[]).map((r) => (
                <option key={r} value={r}>
                  {ROUTE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn--secondary">
            Crear equipo
          </button>
        </form>
        <div role="status" aria-live="polite">
          {notice ? <StatusBadge tone={notice.tone}>{notice.text}</StatusBadge> : null}
        </div>
      </section>
      {team ? <TeamDetail key={team.id} team={team} userId={userId} /> : null}
    </div>
  );
}

function TeamDetail({ team, userId }: { team: Team; userId: string }) {
  const client = getSupabase()!;
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [lessonId, setLessonId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const lessons = useMemo(() => LESSONS.filter((l) => l.routes.includes(team.route)), [team.route]);

  const load = useCallback(async () => {
    const m = await client.from("team_members").select("user_id, membership_role").eq("team_id", team.id);
    if (m.error) return setError(m.error.message);
    const ids = (m.data ?? []).filter((r) => r.membership_role === "student").map((r) => r.user_id as string);
    const [names, prog, att, asg] = await Promise.all([
      ids.length ? client.from("profiles").select("id, display_name").in("id", ids) : Promise.resolve({ data: [], error: null }),
      ids.length ? client.from("lesson_progress").select("user_id, lesson_id, status, updated_at").in("user_id", ids) : Promise.resolve({ data: [], error: null }),
      ids.length ? client.from("attempts").select("user_id, lesson_id, correct").in("user_id", ids) : Promise.resolve({ data: [], error: null }),
      client.from("assignments").select("id, resource_id, student_id, due_at").eq("team_id", team.id).order("created_at"),
    ]);
    const firstError = [names, prog, att, asg].find((r) => r.error)?.error;
    if (firstError) return setError(firstError.message);
    const nameOf = new Map(((names.data ?? []) as { id: string; display_name: string }[]).map((n) => [n.id, n.display_name]));
    setMembers(ids.map((id) => ({ id, name: nameOf.get(id) ?? "Alumno" })));
    setProgress((prog.data ?? []) as ProgressRow[]);
    setAttempts((att.data ?? []) as AttemptRow[]);
    setAssignments((asg.data ?? []) as Assignment[]);
  }, [client, team.id]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, [load]);

  const matrix = useMemo(() => progressMatrix(members, lessons, progress, attempts), [members, lessons, progress, attempts]);

  async function assign(e: FormEvent) {
    e.preventDefault();
    if (!lessonId) return;
    const { error: err } = await client.from("assignments").insert({ team_id: team.id, resource_type: "lesson", resource_id: lessonId, created_by: userId });
    if (err) setError(err.message);
    else {
      setLessonId("");
      void load();
    }
  }

  async function unassign(id: string) {
    const { error: err } = await client.from("assignments").delete().eq("id", id);
    if (err) setError(err.message);
    else void load();
  }

  function download() {
    const blob = new Blob([buildCsv(matrix, lessons)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `progreso-${team.name.replace(/[^\w-]+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const titleOf = (id: string) => LESSONS.find((l) => l.id === id)?.title ?? id;

  return (
    <>
      <section className={styles.panel} aria-labelledby="progreso-equipo">
        <h2 id="progreso-equipo" className={styles.h2}>
          Progreso de {team.name}
        </h2>
        {error ? <p role="alert">No se pudo cargar: {error}</p> : null}
        {members.length === 0 ? (
          <p className={styles.muted}>
            Aún no hay estudiantes en este equipo. Asígnalos desde <Link href="/coach/equipos">Equipos</Link>.
          </p>
        ) : (
          <div style={{ overflowX: "auto", width: "100%" }}>
            <table className={styles.table}>
              <caption className="visually-hidden">Estado de cada lección por alumno</caption>
              <thead>
                <tr>
                  <th scope="col">Alumno</th>
                  {lessons.map((l) => (
                    <th key={l.id} scope="col">
                      {l.title}
                    </th>
                  ))}
                  <th scope="col">Aciertos</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr key={row.member.id}>
                    <th scope="row">{row.member.name}</th>
                    {lessons.map((l) => (
                      <td key={l.id}>{STATUS_LABEL[row.status[l.id] ?? "nueva"]}</td>
                    ))}
                    <td>
                      {row.correct} de {row.attempts}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <button type="button" className="btn btn--secondary" onClick={download} disabled={members.length === 0}>
          Descargar CSV
        </button>
      </section>

      <section className={styles.panel} aria-labelledby="asignaciones">
        <h2 id="asignaciones" className={styles.h2}>
          Asignaciones
        </h2>
        {assignments.length === 0 ? (
          <p className={styles.muted}>Sin asignaciones para este equipo.</p>
        ) : (
          <ul className={styles.list}>
            {assignments.map((a) => (
              <li key={a.id}>
                {titleOf(a.resource_id)}{" "}
                <button type="button" className="btn btn--ghost" onClick={() => void unassign(a.id)}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
        <form className={styles.inline} onSubmit={assign}>
          <div className="field">
            <label htmlFor="assign-lesson">Lección</label>
            <select id="assign-lesson" className="select" value={lessonId} onChange={(e) => setLessonId(e.target.value)} required>
              <option value="">Elige una lección</option>
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn--secondary">
            Asignar al equipo
          </button>
        </form>
      </section>
    </>
  );
}
