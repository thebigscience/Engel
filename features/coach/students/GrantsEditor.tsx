"use client";
/**
 * Contenido adicional (32.5): unidades de otras rutas y especializaciones, para un alumno o un
 * equipo. Lo habilitado aquí se suma a sus rutas; el servidor y RLS lo aplican igual.
 */
import { useEffect, useState } from "react";
import { ROUTE_IDS, ROUTES } from "@/content/routes";
import { ROUTE_NAMES } from "@/lib/auth/accounts";
import type { Grant } from "./api";
import s from "./students.module.css";

export function GrantsEditor({ load, save }: { load: () => Promise<Grant[]>; save: (g: Grant[]) => Promise<unknown> }) {
  const [grants, setGrants] = useState<Grant[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load()
      .then(setGrants)
      .catch((e: Error) => setMsg(e.message));
  }, [load]);

  if (!grants) return <p className={s.muted}>{msg ?? "Cargando permisos…"}</p>;

  const has = (type: Grant["type"], id: string) => grants.some((g) => g.type === type && g.id === id);
  const toggle = (type: Grant["type"], id: string, on: boolean) => setGrants(on ? [...grants, { type, id }] : grants.filter((g) => !(g.type === type && g.id === id)));

  return (
    <div className={s.form}>
      {ROUTE_IDS.map((r) => (
        <fieldset key={r} className={s.fieldset}>
          <legend className={s.label}>{ROUTE_NAMES[r]}</legend>
          <div className={s.grantGrid}>
            {ROUTES[r].units.map((u) => {
              const type = u.specialization ? "specialization" : "unit";
              const id = `${r}:${u.code}`;
              return (
                <label key={id} className={s.check}>
                  <input type="checkbox" checked={has(type, id)} onChange={(e) => toggle(type, id, e.target.checked)} />
                  <span>
                    {u.label} · {u.title}
                    {u.specialization ? <em className={s.tag}>especialización</em> : null}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {msg ? (
        <p className={s.muted} role="status">
          {msg}
        </p>
      ) : null}
      <div className={s.actions}>
        <button
          type="button"
          className="btn btn--primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg(null);
            try {
              await save(grants);
              setMsg("Permisos guardados.");
            } catch (e) {
              setMsg((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Guardar permisos
        </button>
      </div>
    </div>
  );
}
