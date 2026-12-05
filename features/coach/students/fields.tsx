"use client";
import { ROUTE_IDS, type RouteId } from "@/content/routes";
import { AGE_BANDS, ROUTE_NAMES, type AgeBand } from "@/lib/auth/accounts";
import type { TeamRow } from "./api";
import s from "./students.module.css";

export const AGE_LABEL: Record<AgeBand, string> = { primaria: "Primaria", secundaria: "Secundaria", preparatoria: "Preparatoria" };

export function RouteChecks({ value, onChange, legend = "Rutas habilitadas" }: { value: RouteId[]; onChange: (v: RouteId[]) => void; legend?: string }) {
  return (
    <fieldset className={s.fieldset}>
      <legend className={s.label}>{legend}</legend>
      <div className={s.checks}>
        {ROUTE_IDS.map((r) => (
          <label key={r} className={s.check} data-route={r}>
            <input type="checkbox" checked={value.includes(r)} onChange={(e) => onChange(e.target.checked ? [...value, r] : value.filter((x) => x !== r))} />
            <span>{ROUTE_NAMES[r]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AgeSelect({ id, value, onChange }: { id: string; value: AgeBand; onChange: (v: AgeBand) => void }) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>
        Nivel educativo
      </label>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value as AgeBand)}>
        {AGE_BANDS.map((b) => (
          <option key={b} value={b}>
            {AGE_LABEL[b]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function TeamSelect({ id, teams, value, onChange, label = "Equipo" }: { id: string; teams: TeamRow[]; value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.label}>
        {label}
      </label>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Sin equipo</option>
        {teams
          .filter((t) => !t.archivedAt)
          .map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({ROUTE_NAMES[t.route]})
            </option>
          ))}
      </select>
    </div>
  );
}

export const STATUS_LABEL = { active: "Activa", suspended: "Suspendida", archived: "Archivada" } as const;
