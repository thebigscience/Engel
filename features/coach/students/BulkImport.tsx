"use client";
/**
 * Alta masiva (32.8): pegar una tabla o subir un CSV → revisar fila por fila (usuarios generados,
 * duplicados y errores) → confirmar → informe de resultados y fichas. Nada se crea antes de
 * confirmar. El archivo se lee en el navegador; no se sube tal cual a ningún lado.
 */
import { useMemo, useState } from "react";
import type { RouteId } from "@/content/routes";
import { defaultAgeBand, studentsFromCsv, validateStudent, type AgeBand, type StudentInput } from "@/lib/auth/accounts";
import { coachApi, type CreateResult, type Credential, type TeamRow } from "./api";
import { AgeSelect, RouteChecks, TeamSelect } from "./fields";
import s from "./students.module.css";

const TEMPLATE = "nombre,apellidos,usuario,contraseña,nivel,rutas\nAna,Ejemplo,,,primaria,kids\nLuis,Muestra,,,secundaria,line|maze\n";

interface Reviewed {
  input: StudentInput;
  username: string;
  errors: string[];
  warnings: string[];
}

export function review(rows: StudentInput[], existing: ReadonlySet<string>): Reviewed[] {
  const taken = new Set(existing);
  const names = new Map<string, number>();
  return rows.map((input) => {
    const v = validateStudent({ ...input, password: input.password || "x".repeat(8) }, taken);
    const key = `${input.displayName} ${input.familyName ?? ""}`.trim().toLowerCase();
    const seen = names.get(key) ?? 0;
    names.set(key, seen + 1);
    const warnings = seen > 0 ? ["Mismo nombre que otra fila: revisa que no sea un duplicado."] : [];
    return v.ok
      ? { input: { ...input, username: v.value.username }, username: v.value.username, errors: [], warnings }
      : { input, username: input.username ?? "", errors: v.errors, warnings };
  });
}

export function BulkImport({ teams, taken, onDone }: { teams: TeamRow[]; taken: ReadonlySet<string>; onDone: (created: Credential[], report: CreateResult[]) => void }) {
  const [text, setText] = useState("");
  const [teamId, setTeamId] = useState("");
  const [ageBand, setAgeBand] = useState<AgeBand>("primaria");
  const [routes, setRoutes] = useState<RouteId[]>([]);
  const [reviewed, setReviewed] = useState<Reviewed[] | null>(null);
  const [parseErrors, setParseErrors] = useState<{ line: number; message: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = useMemo(() => (reviewed ?? []).filter((r) => r.errors.length === 0), [reviewed]);

  function pickTeam(id: string) {
    setTeamId(id);
    const t = teams.find((x) => x.id === id);
    if (t) {
      setRoutes([t.route]);
      setAgeBand(defaultAgeBand(t.route));
    }
  }

  async function readFile(file: File) {
    if (file.size > 512 * 1024) {
      setError("El archivo es demasiado grande (máximo 512 KB).");
      return;
    }
    setText(await file.text());
  }

  function prepare() {
    setError(null);
    // Pegar desde una hoja de cálculo trae tabuladores: se tratan como columnas.
    const csv = text.includes("\t") ? text.replace(/\t/g, ";") : text;
    const { rows, errors } = studentsFromCsv(csv, { ageBand, routes, teamId: teamId || undefined });
    setParseErrors(errors);
    if (rows.length > 200) {
      setError("Importa como máximo 200 estudiantes por lote.");
      return;
    }
    setReviewed(review(rows, taken));
  }

  async function confirm() {
    if (!valid.length) return;
    setBusy(true);
    setError(null);
    try {
      const results = await coachApi.create(valid.map((r) => r.input));
      onDone(results.flatMap((r) => (r.ok ? [r.student] : [])), results);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (reviewed) {
    const bad = reviewed.length - valid.length;
    return (
      <div className={s.form}>
        <p className={s.lead}>
          {valid.length} {valid.length === 1 ? "fila lista" : "filas listas"} para crear{bad ? `, ${bad} con errores (no se crearán)` : ""}. Las contraseñas se generan al confirmar.
        </p>
        {parseErrors.length ? (
          <ul className={s.errors}>
            {parseErrors.map((e) => (
              <li key={e.line}>
                Línea {e.line}: {e.message}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">Revisión de la importación</caption>
            <thead>
              <tr>
                <th scope="col">Fila</th>
                <th scope="col">Nombre</th>
                <th scope="col">Usuario</th>
                <th scope="col">Nivel</th>
                <th scope="col">Rutas</th>
                <th scope="col">Revisión</th>
              </tr>
            </thead>
            <tbody>
              {reviewed.map((r, i) => (
                <tr key={i} data-invalid={r.errors.length ? "true" : undefined}>
                  <td>{i + 2}</td>
                  <th scope="row">{[r.input.displayName, r.input.familyName].filter(Boolean).join(" ") || "—"}</th>
                  <td className={s.mono}>{r.username || "—"}</td>
                  <td>{r.input.ageBand ?? "—"}</td>
                  <td>{r.input.routes.join(", ") || "—"}</td>
                  <td>{r.errors.length ? <span className={s.bad}>{r.errors.join(" ")}</span> : r.warnings.length ? <span className={s.warnText}>{r.warnings.join(" ")}</span> : "Lista"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error ? (
          <p className={s.errors} role="alert">
            {error}
          </p>
        ) : null}
        <div className={s.actions}>
          <button type="button" className="btn btn--primary" disabled={busy || !valid.length} onClick={confirm}>
            {busy ? "Creando…" : `Crear ${valid.length} ${valid.length === 1 ? "estudiante" : "estudiantes"}`}
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => setReviewed(null)} disabled={busy}>
            Volver a editar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.form}>
      <p className={s.lead}>Columnas: nombre, apellidos, usuario, contraseña, nivel y rutas. Solo «nombre» es obligatoria; lo demás se completa con los valores de abajo o se genera.</p>
      <div className={s.field}>
        <label htmlFor="csv-texto" className={s.label}>
          Pega la tabla aquí (desde una hoja de cálculo o un CSV)
        </label>
        <textarea id="csv-texto" className={s.textarea} rows={8} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={TEMPLATE} />
      </div>
      <div className={s.actions}>
        <label className="btn btn--secondary">
          Elegir archivo CSV
          <input type="file" accept=".csv,text/csv" className="visually-hidden" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
        </label>
        <a className="btn btn--ghost" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="plantilla-estudiantes.csv">
          Descargar plantilla
        </a>
      </div>
      <div className={s.row}>
        <TeamSelect id="csv-equipo" teams={teams} value={teamId} onChange={pickTeam} label="Equipo para todos" />
        <AgeSelect id="csv-nivel" value={ageBand} onChange={setAgeBand} />
      </div>
      <RouteChecks value={routes} onChange={setRoutes} legend="Ruta para las filas sin ruta" />
      {error ? (
        <p className={s.errors} role="alert">
          {error}
        </p>
      ) : null}
      <div className={s.actions}>
        <button type="button" className="btn btn--primary" disabled={!text.trim()} onClick={prepare}>
          Revisar antes de crear
        </button>
      </div>
    </div>
  );
}
