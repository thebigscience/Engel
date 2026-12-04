"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { SectionTitle } from "@/components/ui";
import { MASTERY_LEVELS, type DemoTeam, type MasteryLevel } from "@/content/coach-demo";

/**
 * Mapa de calor ordinal (4 niveles) alumno × competencia.
 * Codificación redundante: color de una sola tonalidad + número de marcas + texto visible.
 * Vista de tabla alternativa con los mismos datos en texto.
 */

const LEVELS: MasteryLevel[] = [0, 1, 2, 3];

type View = "mapa" | "tabla";

function Pips({ level }: { level: MasteryLevel }) {
  return (
    <span className="pips" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= level ? "pip is-on" : "pip"} />
      ))}
    </span>
  );
}

export function MasteryHeatmap({ team }: { team: DemoTeam }) {
  const [view, setView] = useState<View>("mapa");
  const captionId = `dominio-${team.id}`;

  return (
    <section className="card mastery" aria-labelledby={captionId}>
      <SectionTitle
        id={captionId}
        aside={
          <div className="segmented" role="group" aria-label="Vista del dominio">
            <button type="button" aria-pressed={view === "mapa"} onClick={() => setView("mapa")}>
              <Icon name="grid" size={16} /> Mapa
            </button>
            <button type="button" aria-pressed={view === "tabla"} onClick={() => setView("tabla")}>
              <Icon name="table" size={16} /> Tabla
            </button>
          </div>
        }
      >
        Dominio por competencia
      </SectionTitle>

      <ul className="heat-legend" aria-label="Leyenda de niveles">
        {LEVELS.map((level) => (
          <li key={level}>
            <span className="heat-swatch" data-level={level}>
              <Pips level={level} />
            </span>
            {MASTERY_LEVELS[level].label}
          </li>
        ))}
      </ul>

      <div className="table-scroll">
        {view === "mapa" ? (
          <table className="heatmap">
            <caption className="visually-hidden">
              Nivel de dominio por alumno y competencia, {team.name}. Datos de demostración.
            </caption>
            <thead>
              <tr>
                <th scope="col">Alumno</th>
                {team.competencies.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {team.mastery.map((row) => (
                <tr key={row.member}>
                  <th scope="row" className="mono">
                    {row.member}
                  </th>
                  {row.levels.map((level, i) => {
                    const competency = team.competencies[i] ?? "";
                    const info = MASTERY_LEVELS[level];
                    return (
                      <td key={competency}>
                        <span className="heat-cell" data-level={level} tabIndex={0}>
                          <Pips level={level} />
                          <span className="heat-cell__text">{info.short === "—" ? "Sin evid." : info.short}</span>
                          <span className="heat-tip" aria-hidden="true">
                            <strong>
                              {row.member} · {competency}
                            </strong>
                            <span>
                              {info.label}: {info.description}
                            </span>
                          </span>
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="data-table">
            <caption className="visually-hidden">
              Tabla de dominio por alumno, {team.name}. Datos de demostración.
            </caption>
            <thead>
              <tr>
                <th scope="col">Alumno</th>
                <th scope="col">Competencia</th>
                <th scope="col">Nivel</th>
                <th scope="col">Significado</th>
              </tr>
            </thead>
            <tbody>
              {team.mastery.flatMap((row) =>
                row.levels.map((level, i) => (
                  <tr key={`${row.member}-${i}`}>
                    <th scope="row" className="mono">
                      {row.member}
                    </th>
                    <td>{team.competencies[i]}</td>
                    <td>
                      {MASTERY_LEVELS[level].label} <span className="muted">({level}/3)</span>
                    </td>
                    <td>{MASTERY_LEVELS[level].description}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        )}
      </div>
      <p className="card__foot">
        Escala propuesta: el umbral de dominio (80 % en ejercicios de competencia con revisión de
        errores) es configurable y se ajustará con el coach.
      </p>
    </section>
  );
}
