"use client";
/**
 * Equipos del coach (32.9): varios por categoría, asignación masiva y contenido adicional por
 * equipo. El progreso y las evidencias del equipo están en «Avance por equipo» (/coach), «Evidencias» y «Analítica».
 */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ROUTE_IDS, type RouteId } from "@/content/routes";
import { EmptyState } from "@/components/ui";
import { ROUTE_NAMES } from "@/lib/auth/accounts";
import { ApiError, coachApi, type StudentRow, type TeamRow } from "./api";
import { Dialog } from "./Dialog";
import { GrantsEditor } from "./GrantsEditor";
import s from "./students.module.css";

type Open = { kind: "miembros" | "contenido" | "editar"; team: TeamRow } | null;

export function TeamsPanel() {
  const [teams, setTeams] = useState<TeamRow[] | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [showArchived, setShowArchived] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [tm, st] = await Promise.all([coachApi.teams(), coachApi.students()]);
      setTeams(tm);
      setStudents(st);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError("No se pudo cargar.", 0));
    }
  }, []);

  useEffect(() => {
    // Carga inicial desde la red: el setState ocurre tras el await, no en el cuerpo del efecto.
    let active = true;
    void (async () => {
      if (active) await reload();
    })();
    return () => {
      active = false;
    };
  }, [reload]);

  if (error && !teams) {
    return (
      <EmptyState icon="lock" title={error.status === 401 ? "Inicia sesión como coach" : "No se pudo abrir el panel"}>
        <p>{error.status === 401 ? "Este panel necesita una cuenta de coach con sesión iniciada." : error.message}</p>
      </EmptyState>
    );
  }

  const list = (teams ?? []).filter((t) => showArchived || !t.archivedAt);

  return (
    <div className={s.panel}>
      <NewTeam onCreated={() => void reload()} />
      <label className={s.check}>
        <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
        <span>Mostrar equipos archivados</span>
      </label>
      {teams === null ? (
        <p className={s.muted} role="status">
          Cargando equipos…
        </p>
      ) : list.length === 0 ? (
        <EmptyState icon="grid" title="Aún no tienes equipos">
          <p>Crea un equipo por categoría para asignar rutas y actividades a varios estudiantes a la vez.</p>
        </EmptyState>
      ) : (
        <div className="table-scroll">
          <table className={`data-table ${s.table} ${s.stack}`}>
            <caption className="visually-hidden">Equipos</caption>
            <thead>
              <tr>
                <th scope="col">Equipo</th>
                <th scope="col">Categoría</th>
                <th scope="col">Temporada</th>
                <th scope="col">Estudiantes</th>
                <th scope="col">
                  <span className="visually-hidden">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id} data-status={t.archivedAt ? "archived" : "active"}>
                  <th scope="row">
                    {t.name}
                    {t.archivedAt ? " (archivado)" : ""}
                  </th>
                  <td data-label="Categoría">
                    <span className={s.routeTag} data-route={t.route}>
                      {ROUTE_NAMES[t.route]}
                    </span>
                  </td>
                  <td data-label="Temporada">{t.season ?? "—"}</td>
                  <td data-label="Estudiantes">{t.students}</td>
                  <td className={s.teamActions}>
                    <span className={s.actions}>
                      <button type="button" className="btn btn--ghost" onClick={() => setOpen({ kind: "miembros", team: t })}>
                        Asignar estudiantes
                      </button>
                      <button type="button" className="btn btn--ghost" onClick={() => setOpen({ kind: "contenido", team: t })}>
                        Contenido
                      </button>
                      <button type="button" className="btn btn--ghost" onClick={() => setOpen({ kind: "editar", team: t })}>
                        Editar
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open?.kind === "miembros" ? (
        <Dialog title={`Asignar estudiantes a ${open.team.name}`} onClose={() => setOpen(null)} wide>
          <AssignMembers team={open.team} students={students} onDone={() => void reload()} />
        </Dialog>
      ) : null}
      {open?.kind === "contenido" ? (
        <Dialog title={`Contenido adicional de ${open.team.name}`} onClose={() => setOpen(null)} wide>
          <TeamGrants id={open.team.id} />
        </Dialog>
      ) : null}
      {open?.kind === "editar" ? (
        <Dialog title={`Editar ${open.team.name}`} onClose={() => setOpen(null)}>
          <EditTeam
            team={open.team}
            onDone={() => {
              setOpen(null);
              void reload();
            }}
          />
        </Dialog>
      ) : null}
    </div>
  );
}

function NewTeam({ onCreated }: { onCreated: () => void }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    setMsg(null);
    try {
      await coachApi.createTeam(String(f.get("nombre") ?? ""), String(f.get("categoria")) as RouteId, String(f.get("temporada") ?? "") || undefined);
      form.reset();
      setMsg({ ok: true, text: "Equipo creado." });
      onCreated();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className={`${s.form} ${s.report}`} onSubmit={submit} aria-labelledby="nuevo-equipo">
      <h2 id="nuevo-equipo" className={s.h2}>
        Nuevo equipo
      </h2>
      <div className={s.filters}>
        <div className={s.field}>
          <label htmlFor="eq-nombre" className={s.label}>
            Nombre
          </label>
          <input id="eq-nombre" name="nombre" className={s.input} required minLength={2} maxLength={80} />
        </div>
        <div className={s.field}>
          <label htmlFor="eq-categoria" className={s.label}>
            Categoría
          </label>
          <select id="eq-categoria" name="categoria" className="select" defaultValue="kids">
            {ROUTE_IDS.map((r) => (
              <option key={r} value={r}>
                {ROUTE_NAMES[r]}
              </option>
            ))}
          </select>
        </div>
        <div className={s.field}>
          <label htmlFor="eq-temporada" className={s.label}>
            Temporada <span className={s.optional}>(opcional)</span>
          </label>
          <input id="eq-temporada" name="temporada" className={s.input} maxLength={20} placeholder="2027" />
        </div>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          Crear equipo
        </button>
      </div>
      {msg ? (
        <p className={msg.ok ? s.okText : s.errors} role={msg.ok ? "status" : "alert"}>
          {msg.text}
        </p>
      ) : null}
    </form>
  );
}

function AssignMembers({ team, students, onDone }: { team: TeamRow; students: StudentRow[]; onDone: () => void }) {
  const candidates = students.filter((x) => x.status !== "archived" && !x.teams.some((t) => t.id === team.id));
  const [picked, setPicked] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!candidates.length) return <p className={s.muted}>Todos tus estudiantes vigentes ya están en este equipo.</p>;
  const allOn = picked.length === candidates.length;
  return (
    <div className={s.form}>
      <label className={s.check}>
        <input type="checkbox" checked={allOn} onChange={(e) => setPicked(e.target.checked ? candidates.map((c) => c.id) : [])} />
        <span>Seleccionar todos ({candidates.length})</span>
      </label>
      <fieldset className={s.fieldset}>
        <legend className="visually-hidden">Estudiantes</legend>
        <div className={s.grantGrid}>
          {candidates.map((c) => (
            <label key={c.id} className={s.check}>
              <input type="checkbox" checked={picked.includes(c.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, c.id] : picked.filter((x) => x !== c.id))} />
              <span>
                {[c.displayName, c.familyName].filter(Boolean).join(" ")} <span className={s.mono}>({c.username})</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className={s.hint}>Asignar a un equipo no cambia las rutas del estudiante; ajústalas en su ficha si hace falta.</p>
      {msg ? (
        <p className={s.okText} role="status">
          {msg}
        </p>
      ) : null}
      <div className={s.actions}>
        <button
          type="button"
          className="btn btn--primary"
          disabled={busy || !picked.length}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await coachApi.addMembers(team.id, picked);
              setMsg(`${r.added} asignados${r.rejected ? `, ${r.rejected} rechazados` : ""}.`);
              setPicked([]);
              onDone();
            } catch (e) {
              setMsg((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Asignar {picked.length || ""}
        </button>
      </div>
    </div>
  );
}

function TeamGrants({ id }: { id: string }) {
  const load = useCallback(() => coachApi.teamGrants(id), [id]);
  const save = useCallback((g: Parameters<typeof coachApi.setTeamGrants>[1]) => coachApi.setTeamGrants(id, g), [id]);
  return <GrantsEditor load={load} save={save} />;
}

function EditTeam({ team, onDone }: { team: TeamRow; onDone: () => void }) {
  const [name, setName] = useState(team.name);
  const [error, setError] = useState<string | null>(null);
  async function run(patch: { nombre?: string; archivado?: boolean }) {
    try {
      await coachApi.updateTeam(team.id, patch);
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className={s.form}>
      <div className={s.field}>
        <label htmlFor="eq-renombrar" className={s.label}>
          Nombre
        </label>
        <input id="eq-renombrar" className={s.input} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      </div>
      {error ? (
        <p className={s.errors} role="alert">
          {error}
        </p>
      ) : null}
      <div className={s.actions}>
        <button type="button" className="btn btn--primary" onClick={() => run({ nombre: name })}>
          Guardar nombre
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => run({ archivado: !team.archivedAt })}>
          {team.archivedAt ? "Reactivar equipo" : "Archivar equipo"}
        </button>
      </div>
      <p className={s.hint}>Archivar oculta el equipo de las listas, sin borrar a sus estudiantes ni su historial.</p>
    </div>
  );
}
