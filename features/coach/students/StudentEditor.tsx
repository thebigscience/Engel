"use client";
/**
 * Ficha de un estudiante para el coach: datos, rutas y equipo, estado de la cuenta, contraseña,
 * contenido adicional y progreso. La contraseña actual nunca se puede ver: solo restablecer.
 */
import { useCallback, useEffect, useState } from "react";
import type { RouteId } from "@/content/routes";
import type { AgeBand } from "@/lib/auth/accounts";
import { coachApi, type Credential, type StudentRow, type TeamRow } from "./api";
import { GrantsEditor } from "./GrantsEditor";
import { StudentHistory } from "../StudentHistory";
import { AgeSelect, RouteChecks, STATUS_LABEL, TeamSelect } from "./fields";
import s from "./students.module.css";

type Tab = "datos" | "acceso" | "contenido" | "progreso";
const TABS: { id: Tab; label: string }[] = [
  { id: "datos", label: "Datos y rutas" },
  { id: "acceso", label: "Cuenta y contraseña" },
  { id: "contenido", label: "Contenido adicional" },
  { id: "progreso", label: "Progreso e historial" },
];

export function StudentEditor({
  student,
  teams,
  onSaved,
  onCredential,
  onDeleted,
}: {
  student: StudentRow;
  teams: TeamRow[];
  onSaved: () => void;
  onCredential: (c: Credential) => void;
  onDeleted: () => void;
}) {
  const [tab, setTab] = useState<Tab>("datos");
  return (
    <div className={s.editor}>
      <div role="tablist" aria-label="Secciones del estudiante" className={s.tabs}>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} className={s.tab} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "datos" ? <DataTab student={student} teams={teams} onSaved={onSaved} /> : null}
        {tab === "acceso" ? <AccessTab student={student} onSaved={onSaved} onCredential={onCredential} onDeleted={onDeleted} /> : null}
        {tab === "contenido" ? <ContentTab id={student.id} /> : null}
        {tab === "progreso" ? <ProgressTab id={student.id} /> : null}
      </div>
    </div>
  );
}

function DataTab({ student, teams, onSaved }: { student: StudentRow; teams: TeamRow[]; onSaved: () => void }) {
  const [name, setName] = useState(student.displayName);
  const [family, setFamily] = useState(student.familyName ?? "");
  const [ageBand, setAgeBand] = useState<AgeBand>(student.ageBand ?? "primaria");
  const [routes, setRoutes] = useState<RouteId[]>(student.routes);
  const [teamId, setTeamId] = useState(student.teams[0]?.id ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      await coachApi.update(student.id, { displayName: name, familyName: family || null, ageBand, routes, teamId: teamId || null });
      setMsg({ ok: true, text: "Cambios guardados. El progreso anterior se conserva." });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.form}>
      <div className={s.row}>
        <div className={s.field}>
          <label htmlFor="ed-nombre" className={s.label}>
            Nombre
          </label>
          <input id="ed-nombre" className={s.input} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </div>
        <div className={s.field}>
          <label htmlFor="ed-apellidos" className={s.label}>
            Apellidos
          </label>
          <input id="ed-apellidos" className={s.input} value={family} onChange={(e) => setFamily(e.target.value)} maxLength={60} />
        </div>
      </div>
      <p className={s.hint}>
        Usuario: <span className={s.mono}>{student.username}</span> (no se puede cambiar).
      </p>
      <div className={s.row}>
        <TeamSelect id="ed-equipo" teams={teams} value={teamId} onChange={setTeamId} />
        <AgeSelect id="ed-nivel" value={ageBand} onChange={setAgeBand} />
      </div>
      <RouteChecks value={routes} onChange={setRoutes} />
      {routes.length < student.routes.length ? <p className={s.warn}>Al quitar una ruta, el estudiante deja de abrirla, pero su avance en ella se conserva y vuelve si la habilitas otra vez.</p> : null}
      {msg ? (
        <p className={msg.ok ? s.okText : s.errors} role={msg.ok ? "status" : "alert"}>
          {msg.text}
        </p>
      ) : null}
      <div className={s.actions}>
        <button type="button" className="btn btn--primary" onClick={save} disabled={busy || !routes.length}>
          Guardar cambios
        </button>
      </div>
    </div>
  );
}

function AccessTab({ student, onSaved, onCredential, onDeleted }: { student: StudentRow; onSaved: () => void; onCredential: (c: Credential) => void; onDeleted: () => void }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [own, setOwn] = useState("");
  const [confirm, setConfirm] = useState("");

  async function remove() {
    setBusy(true);
    setMsg(null);
    try {
      await coachApi.remove(student.id, confirm);
      onDeleted();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      setBusy(false);
    }
  }

  async function status(next: StudentRow["status"]) {
    setBusy(true);
    setMsg(null);
    try {
      await coachApi.update(student.id, { status: next });
      setMsg({ ok: true, text: next === "active" ? "Cuenta reactivada." : next === "suspended" ? "Cuenta suspendida. Su historial se conserva." : "Cuenta archivada. Su historial se conserva." });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    setMsg(null);
    try {
      const password = await coachApi.resetPassword(student.id, own || undefined);
      setOwn("");
      onCredential({ id: student.id, displayName: student.displayName, familyName: student.familyName ?? undefined, username: student.username, password, routes: student.routes });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.form}>
      <p>
        Estado: <strong>{STATUS_LABEL[student.status]}</strong>
      </p>
      <div className={s.actions}>
        {student.status !== "active" ? (
          <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => status("active")}>
            Reactivar
          </button>
        ) : (
          <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => status("suspended")}>
            Suspender
          </button>
        )}
        {student.status !== "archived" ? (
          <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => status("archived")}>
            Archivar
          </button>
        ) : null}
      </div>
      <p className={s.hint}>Suspender o archivar impide entrar, pero no borra avances, proyectos ni evidencias.</p>
      <hr className={s.rule} />
      <div className={s.field}>
        <label htmlFor="ed-contrasena" className={s.label}>
          Restablecer contraseña
        </label>
        <input id="ed-contrasena" className={s.input} value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Déjalo vacío para generar una" maxLength={72} autoComplete="new-password" spellCheck={false} />
        <span className={s.hint}>La contraseña actual no se puede ver. La nueva aparece una sola vez en su ficha.</span>
      </div>
      {msg ? (
        <p className={msg.ok ? s.okText : s.errors} role={msg.ok ? "status" : "alert"}>
          {msg.text}
        </p>
      ) : null}
      <div className={s.actions}>
        <button type="button" className="btn btn--primary" disabled={busy} onClick={reset}>
          Restablecer y ver ficha
        </button>
      </div>
      <hr className={s.rule} />
      <div className={s.field}>
        <label htmlFor="ed-eliminar" className={s.label}>
          Eliminar definitivamente
        </label>
        <span className={s.hint} id="ed-eliminar-ayuda">
          Borra la cuenta, su avance, intentos, proyectos y evidencias. No se puede deshacer. Escribe «{student.username}» para confirmar.
        </span>
        <input id="ed-eliminar" className={s.input} value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-describedby="ed-eliminar-ayuda" autoComplete="off" spellCheck={false} />
      </div>
      <div className={s.actions}>
        <button type="button" className="btn btn--danger" disabled={busy || confirm !== student.username} onClick={remove}>
          Eliminar cuenta y datos
        </button>
      </div>
    </div>
  );
}

function ContentTab({ id }: { id: string }) {
  const load = useCallback(() => coachApi.studentGrants(id), [id]);
  const save = useCallback((g: Parameters<typeof coachApi.setStudentGrants>[1]) => coachApi.setStudentGrants(id, g), [id]);
  return <GrantsEditor load={load} save={save} />;
}

function ProgressTab({ id }: { id: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof coachApi.progress>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    coachApi
      .progress(id)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [id]);
  if (error) return <p className={s.errors}>{error}</p>;
  if (!data) return <p className={s.muted}>Cargando progreso…</p>;
  const done = data.lessons.filter((l) => l.status === "completada").length;
  const correct = data.attempts.filter((a) => a.correct).length;
  return (
    <div className={s.form}>
      <dl className={s.stats}>
        <div>
          <dt>Lecciones completadas</dt>
          <dd>{done}</dd>
        </div>
        <div>
          <dt>Lecciones en curso</dt>
          <dd>{data.lessons.length - done}</dd>
        </div>
        <div>
          <dt>Intentos correctos</dt>
          <dd>
            {correct} de {data.attempts.length}
          </dd>
        </div>
        <div>
          <dt>Proyectos</dt>
          <dd>{data.projects.length}</dd>
        </div>
        <div>
          <dt>Evidencias</dt>
          <dd>{data.evidence.length}</dd>
        </div>
      </dl>
      {data.lessons.length === 0 ? <p className={s.muted}>Todavía no hay avance sincronizado.</p> : null}
      <StudentHistory events={data.history} studentId={id} />
    </div>
  );
}
