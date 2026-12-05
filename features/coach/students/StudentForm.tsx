"use client";
/** Alta individual: el usuario se sugiere (nombre.apellido) y la contraseña se genera o se escribe. */
import { useMemo, useState, type FormEvent } from "react";
import type { RouteId } from "@/content/routes";
import { defaultAgeBand, MIN_PASSWORD, suggestUsername, type AgeBand } from "@/lib/auth/accounts";
import { coachApi, type Credential, type TeamRow } from "./api";
import { AgeSelect, RouteChecks, TeamSelect } from "./fields";
import s from "./students.module.css";

export function StudentForm({ teams, taken, onCreated }: { teams: TeamRow[]; taken: ReadonlySet<string>; onCreated: (c: Credential) => void }) {
  const [name, setName] = useState("");
  const [family, setFamily] = useState("");
  const [username, setUsername] = useState("");
  const [passwordMode, setPasswordMode] = useState<"generar" | "escribir">("generar");
  const [password, setPassword] = useState("");
  const [teamId, setTeamId] = useState("");
  const team = teams.find((t) => t.id === teamId);
  const [routes, setRoutes] = useState<RouteId[]>([]);
  const [ageBand, setAgeBand] = useState<AgeBand>("primaria");
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const suggestion = useMemo(() => (name.trim() ? suggestUsername(name, family, taken) : ""), [name, family, taken]);

  function pickTeam(id: string) {
    setTeamId(id);
    const t = teams.find((x) => x.id === id);
    if (t) {
      if (!routes.length) setRoutes([t.route]);
      setAgeBand(defaultAgeBand(t.route));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      const [r] = await coachApi.create([
        {
          displayName: name,
          familyName: family || undefined,
          username: username || suggestion || undefined,
          password: passwordMode === "escribir" ? password : undefined,
          ageBand,
          teamId: teamId || undefined,
          routes: routes.length ? routes : team ? [team.route] : [],
        },
      ]);
      if (r?.ok) onCreated(r.student);
      else setErrors(r && !r.ok ? r.errors : ["No se pudo crear."]);
    } catch (err) {
      setErrors([(err as Error).message]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <div className={s.row}>
        <div className={s.field}>
          <label htmlFor="alta-nombre" className={s.label}>
            Nombre
          </label>
          <input id="alta-nombre" className={s.input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="off" />
        </div>
        <div className={s.field}>
          <label htmlFor="alta-apellidos" className={s.label}>
            Apellidos <span className={s.optional}>(opcional)</span>
          </label>
          <input id="alta-apellidos" className={s.input} value={family} onChange={(e) => setFamily(e.target.value)} maxLength={60} autoComplete="off" />
        </div>
      </div>
      <div className={s.field}>
        <label htmlFor="alta-usuario" className={s.label}>
          Usuario
        </label>
        <input
          id="alta-usuario"
          className={s.input}
          value={username}
          placeholder={suggestion || "nombre.apellido"}
          onChange={(e) => setUsername(e.target.value)}
          aria-describedby="alta-usuario-ayuda"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={32}
        />
        <span id="alta-usuario-ayuda" className={s.hint}>
          {username ? "Minúsculas, números, punto o guion; de 3 a 32 caracteres." : suggestion ? `Si lo dejas vacío se usará «${suggestion}».` : "Se sugiere a partir del nombre."}
        </span>
      </div>
      <fieldset className={s.fieldset}>
        <legend className={s.label}>Contraseña inicial</legend>
        <div className={s.checks}>
          <label className={s.check}>
            <input type="radio" name="alta-modo" checked={passwordMode === "generar"} onChange={() => setPasswordMode("generar")} />
            <span>Generar una fácil de leer</span>
          </label>
          <label className={s.check}>
            <input type="radio" name="alta-modo" checked={passwordMode === "escribir"} onChange={() => setPasswordMode("escribir")} />
            <span>Escribirla yo</span>
          </label>
        </div>
        {passwordMode === "escribir" ? (
          <input
            aria-label="Contraseña inicial"
            className={s.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={MIN_PASSWORD}
            maxLength={72}
            autoComplete="new-password"
            spellCheck={false}
          />
        ) : null}
      </fieldset>
      <div className={s.row}>
        <TeamSelect id="alta-equipo" teams={teams} value={teamId} onChange={pickTeam} />
        <AgeSelect id="alta-nivel" value={ageBand} onChange={setAgeBand} />
      </div>
      <RouteChecks value={routes} onChange={setRoutes} />
      {errors.length ? (
        <ul className={s.errors} role="alert">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      ) : null}
      <div className={s.actions}>
        <button type="submit" className="btn btn--primary" disabled={busy || !name.trim()}>
          {busy ? "Creando…" : "Crear estudiante"}
        </button>
      </div>
    </form>
  );
}
