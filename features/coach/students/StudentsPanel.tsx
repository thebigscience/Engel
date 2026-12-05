"use client";
/**
 * «Mis estudiantes» (32.3, 32.7, 32.8). Todo pasa por /api/coach, que comprueba en el servidor que
 * quien llama es coach y que cada alumno es suyo; RLS repite la comprobación en la base de datos.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import type { RouteId } from "@/content/routes";
import { EmptyState } from "@/components/ui";
import { ROUTE_NAMES } from "@/lib/auth/accounts";
import { ApiError, coachApi, type CreateResult, type Credential, type StudentRow, type TeamRow } from "./api";
import { BulkImport } from "./BulkImport";
import { CredentialSlips } from "./CredentialSlips";
import { Dialog } from "./Dialog";
import { StudentEditor } from "./StudentEditor";
import { StudentForm } from "./StudentForm";
import { STATUS_LABEL } from "./fields";
import s from "./students.module.css";

type Open = { kind: "alta" } | { kind: "masiva" } | { kind: "editar"; id: string } | null;

export function StudentsPanel() {
  const [students, setStudents] = useState<StudentRow[] | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const [slips, setSlips] = useState<Credential[] | null>(null);
  const [report, setReport] = useState<CreateResult[] | null>(null);
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("");
  const [route, setRoute] = useState<"" | RouteId>("");
  const [status, setStatus] = useState<"vigentes" | StudentRow["status"]>("vigentes");

  const reload = useCallback(async () => {
    try {
      const [st, tm] = await Promise.all([coachApi.students(), coachApi.teams()]);
      setStudents(st);
      setTeams(tm);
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

  const taken = useMemo(() => new Set((students ?? []).map((x) => x.username)), [students]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (students ?? []).filter(
      (x) =>
        (status === "vigentes" ? x.status !== "archived" : x.status === status) &&
        (!team || x.teams.some((t) => t.id === team)) &&
        (!route || x.routes.includes(route)) &&
        (!q || `${x.displayName} ${x.familyName ?? ""} ${x.username}`.toLowerCase().includes(q)),
    );
  }, [students, query, team, route, status]);

  const editing = open?.kind === "editar" ? students?.find((x) => x.id === open.id) : undefined;

  if (error && !students) {
    return (
      <EmptyState icon="lock" title={error.status === 401 ? "Inicia sesión como coach" : error.status === 403 ? "Esta cuenta no es de coach" : "No se pudo abrir el panel"}>
        <p>{error.status === 401 ? "Este panel necesita una cuenta de coach con sesión iniciada." : error.message}</p>
        {error.status === 401 ? (
          <a className="btn btn--primary" href="/ingresar/coach">
            Ir a ingresar
          </a>
        ) : null}
      </EmptyState>
    );
  }

  if (slips) {
    return (
      <div className={s.panel}>
        {report ? <Report results={report} /> : null}
        <CredentialSlips
          credentials={slips}
          onClose={() => {
            setSlips(null);
            setReport(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className={s.panel}>
      <div className={s.toolbar}>
        <div className={s.actions}>
          <button type="button" className="btn btn--primary" onClick={() => setOpen({ kind: "alta" })}>
            Agregar estudiante
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => setOpen({ kind: "masiva" })}>
            Importar lista
          </button>
        </div>
        <div className={s.filters} role="search" aria-label="Filtrar estudiantes">
          <div className={s.field}>
            <label htmlFor="f-buscar" className={s.label}>
              Buscar
            </label>
            <input id="f-buscar" className={s.input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nombre o usuario" />
          </div>
          <div className={s.field}>
            <label htmlFor="f-equipo" className={s.label}>
              Equipo
            </label>
            <select id="f-equipo" className="select" value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">Todos</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="f-ruta" className={s.label}>
              Ruta
            </label>
            <select id="f-ruta" className="select" value={route} onChange={(e) => setRoute(e.target.value as RouteId | "")}>
              <option value="">Todas</option>
              {(Object.keys(ROUTE_NAMES) as RouteId[]).map((r) => (
                <option key={r} value={r}>
                  {ROUTE_NAMES[r]}
                </option>
              ))}
            </select>
          </div>
          <div className={s.field}>
            <label htmlFor="f-estado" className={s.label}>
              Estado
            </label>
            <select id="f-estado" className="select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="vigentes">Activas y suspendidas</option>
              <option value="active">Activas</option>
              <option value="suspended">Suspendidas</option>
              <option value="archived">Archivadas</option>
            </select>
          </div>
        </div>
      </div>

      {report ? <Report results={report} /> : null}

      {students === null ? (
        <p className={s.muted} role="status">
          Cargando estudiantes…
        </p>
      ) : students.length === 0 ? (
        <EmptyState icon="table" title="Aún no tienes estudiantes">
          <p>Agrega uno o importa una lista. Cada estudiante recibe un usuario y una contraseña; no necesita correo.</p>
        </EmptyState>
      ) : (
        <div className="table-scroll">
          <table className={`data-table ${s.table} ${s.stack}`}>
            <caption className="visually-hidden">Estudiantes ({visible.length})</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Usuario</th>
                <th scope="col">Rutas</th>
                <th scope="col">Equipo</th>
                <th scope="col">Estado</th>
                <th scope="col">
                  <span className="visually-hidden">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((x) => (
                <tr key={x.id} data-status={x.status}>
                  <th scope="row">{[x.displayName, x.familyName].filter(Boolean).join(" ")}</th>
                  <td className={s.mono} data-label="Usuario">
                    {x.username}
                  </td>
                  <td data-label="Rutas">
                    <span className={s.routeList}>
                      {x.routes.map((r) => (
                        <span key={r} className={s.routeTag} data-route={r}>
                          {ROUTE_NAMES[r]}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td data-label="Equipo">{x.teams.map((t) => t.name).join(", ") || "—"}</td>
                  <td data-label="Estado">{STATUS_LABEL[x.status]}</td>
                  <td className={s.rowAction}>
                    <button type="button" className="btn btn--ghost" onClick={() => setOpen({ kind: "editar", id: x.id })} aria-label={`Abrir ficha de ${x.displayName}`}>
                      Abrir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 ? <p className={s.muted}>Ningún estudiante coincide con los filtros.</p> : null}
        </div>
      )}

      {open?.kind === "alta" ? (
        <Dialog title="Agregar estudiante" onClose={() => setOpen(null)}>
          <StudentForm
            teams={teams}
            taken={taken}
            onCreated={(c) => {
              setOpen(null);
              setSlips([c]);
              void reload();
            }}
          />
        </Dialog>
      ) : null}
      {open?.kind === "masiva" ? (
        <Dialog title="Importar lista de estudiantes" onClose={() => setOpen(null)} wide>
          <BulkImport
            teams={teams}
            taken={taken}
            onDone={(created, results) => {
              setOpen(null);
              setReport(results);
              if (created.length) setSlips(created);
              void reload();
            }}
          />
        </Dialog>
      ) : null}
      {editing ? (
        <Dialog title={[editing.displayName, editing.familyName].filter(Boolean).join(" ")} onClose={() => setOpen(null)} wide>
          <StudentEditor
            student={editing}
            teams={teams}
            onSaved={() => void reload()}
            onCredential={(c) => {
              setOpen(null);
              setSlips([c]);
            }}
            onDeleted={() => {
              setOpen(null);
              void reload();
            }}
          />
        </Dialog>
      ) : null}
    </div>
  );
}

function Report({ results }: { results: CreateResult[] }) {
  const ok = results.filter((r) => r.ok).length;
  const failed = results.filter((r): r is Extract<CreateResult, { ok: false }> => !r.ok);
  return (
    <section className={s.report} aria-live="polite">
      <p>
        <strong>{ok}</strong> {ok === 1 ? "estudiante creado" : "estudiantes creados"}
        {failed.length ? `, ${failed.length} sin crear` : ""}.
      </p>
      {failed.length ? (
        <ul className={s.errors}>
          {failed.map((f) => (
            <li key={f.index}>
              Fila {f.index + 1}: {f.errors.join(" ")}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
