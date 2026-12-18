"use client";
/**
 * Analítica del grupo (F7-ANALYTICS): quién necesita apoyo, qué ejercicios cuestan más y cómo va
 * cada lección. Todo sale de los eventos sincronizados por los alumnos (lib/coach/insights.ts).
 */
import { useEffect, useMemo, useState } from "react";
import { csvCell } from "./analytics";
import { coachApi, type TeamRow } from "./students/api";
import { lessonTitle, useBlockPrompts } from "./useBlockPrompts";
import { hardestExercises, lessonSummaries, percent, REASON_LABEL, studentStatuses, type EventRow } from "@/lib/coach/insights";
import s from "./coach-insights.module.css";

type Data = Awaited<ReturnType<typeof coachApi.analytics>>;
const PERIODS = [7, 30, 90] as const;

export function GroupAnalytics() {
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [team, setTeam] = useState("");
  const [days, setDays] = useState<number>(30);
  const key = `${team}|${days}`;
  const [result, setResult] = useState<{ key: string; data?: Data; error?: string } | null>(null);

  useEffect(() => {
    coachApi
      .teams()
      .then((t) => setTeams(t.filter((x) => !x.archivedAt)))
      .catch(() => setTeams([]));
  }, []);

  useEffect(() => {
    let alive = true;
    coachApi
      .analytics(team, days)
      .then((data) => alive && setResult({ key: `${team}|${days}`, data }))
      .catch((e: Error) => alive && setResult({ key: `${team}|${days}`, error: e.message }));
    return () => {
      alive = false;
    };
  }, [team, days]);
  const current = result?.key === key ? result : null;
  const data = current?.data ?? null;
  const error = current?.error ?? null;

  return (
    <div className={s.panel}>
      <div className={s.controls} role="search" aria-label="Qué grupo y qué periodo">
        <div className={s.field}>
          <label htmlFor="a-equipo" className={s.label}>
            Grupo
          </label>
          <select id="a-equipo" className="select" value={team} onChange={(e) => setTeam(e.target.value)}>
            <option value="">Todos mis estudiantes</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className={s.field}>
          <label htmlFor="a-dias" className={s.label}>
            Periodo
          </label>
          <select id="a-dias" className="select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {PERIODS.map((d) => (
              <option key={d} value={d}>
                Últimos {d} días
              </option>
            ))}
          </select>
        </div>
      </div>
      {error ? (
        <p className={s.error} role="alert">
          {error}
        </p>
      ) : !data ? (
        <p className={s.muted}>Cargando la actividad del grupo…</p>
      ) : (
        <Report data={data} />
      )}
    </div>
  );
}

function Report({ data }: { data: Data }) {
  const now = useMemo(() => new Date(), []);
  const statuses = useMemo(() => studentStatuses(data.students, data.events, now), [data, now]);
  const lessons = useMemo(() => lessonSummaries(data.events), [data]);
  const hard = useMemo(() => hardestExercises(data.events), [data]);
  const prompts = useBlockPrompts(hard);

  if (!data.students.length) return <p className={s.muted}>Este grupo todavía no tiene estudiantes. Créalos en «Mis estudiantes».</p>;
  const active = statuses.filter((x) => x.lastActivity && !x.reasons.includes("inactivo")).length;
  const attempts = statuses.reduce((a, x) => a + x.attempts, 0);
  const correct = statuses.reduce((a, x) => a + x.correct, 0);
  const completed = statuses.reduce((a, x) => a + x.completed, 0);
  const attention = statuses.filter((x) => x.reasons.length);

  return (
    <>
      <dl className={s.stats} aria-label="Resumen del periodo">
        <div>
          <dt>Estudiantes</dt>
          <dd>{data.students.length}</dd>
        </div>
        <div>
          <dt>Con actividad reciente</dt>
          <dd>{active}</dd>
        </div>
        <div>
          <dt>Lecciones completadas</dt>
          <dd>{completed}</dd>
        </div>
        <div>
          <dt>Aciertos en ejercicios</dt>
          <dd>{percent(attempts ? correct / attempts : null)}</dd>
        </div>
      </dl>
      {data.truncated ? <p className={s.muted}>Hay mucha actividad en este periodo: se muestran los 20 000 eventos más recientes.</p> : null}

      <section className={s.section} aria-labelledby="a-apoyo">
        <h2 id="a-apoyo" className={s.h2}>
          Quién podría necesitar apoyo
        </h2>
        {attention.length === 0 ? (
          <p className={s.muted}>Nadie en este periodo: todos tienen actividad reciente y aciertan al menos el 60 %.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Estudiante</th>
                  <th scope="col">Motivo</th>
                  <th scope="col" className={s.num}>
                    Intentos
                  </th>
                  <th scope="col" className={s.num}>
                    Aciertos
                  </th>
                  <th scope="col">Última actividad</th>
                </tr>
              </thead>
              <tbody>
                {attention.map((x) => (
                  <tr key={x.student.id}>
                    <td>{x.student.name}</td>
                    <td>
                      <ul className={s.reasons}>
                        {x.reasons.map((r) => (
                          <li key={r} className={s.reason}>
                            {REASON_LABEL[r]}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className={s.num}>{x.attempts}</td>
                    <td className={s.num}>{percent(x.accuracy)}</td>
                    <td>{x.lastActivity ? formatDate(x.lastActivity) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={s.muted}>Es una alerta para mirar de cerca, no una calificación. No se mide el tiempo frente a la pantalla.</p>
      </section>

      <section className={s.section} aria-labelledby="a-dificiles">
        <h2 id="a-dificiles" className={s.h2}>
          Ejercicios con menos aciertos
        </h2>
        {hard.length === 0 ? (
          <p className={s.muted}>Aún no hay ejercicios con al menos 3 intentos en este periodo.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Lección</th>
                  <th scope="col">Ejercicio</th>
                  <th scope="col" className={s.num}>
                    Estudiantes
                  </th>
                  <th scope="col" className={s.num}>
                    Intentos
                  </th>
                  <th scope="col" className={s.num}>
                    Aciertos
                  </th>
                </tr>
              </thead>
              <tbody>
                {hard.map((h) => (
                  <tr key={`${h.lessonId}|${h.blockId}`}>
                    <td>{lessonTitle(h.lessonId)}</td>
                    <td className={s.prompt}>{prompts.get(`${h.lessonId}|${h.blockId}`) ?? h.blockId}</td>
                    <td className={s.num}>{h.students}</td>
                    <td className={s.num}>{h.attempts}</td>
                    <td className={s.num}>{percent(h.accuracy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={s.section} aria-labelledby="a-lecciones">
        <div className={s.row}>
          <h2 id="a-lecciones" className={s.h2}>
            Avance por lección
          </h2>
          <button type="button" className="btn btn--secondary" onClick={() => download(statusesCsv(statuses), "avance-del-grupo.csv")}>
            Descargar CSV por estudiante
          </button>
        </div>
        {lessons.length === 0 ? (
          <p className={s.muted}>Sin actividad en este periodo.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Lección</th>
                  <th scope="col" className={s.num}>
                    Empezaron
                  </th>
                  <th scope="col" className={s.num}>
                    Terminaron
                  </th>
                  <th scope="col" className={s.num}>
                    Intentos
                  </th>
                  <th scope="col" className={s.num}>
                    Aciertos
                  </th>
                  <th scope="col" className={s.num}>
                    Pistas
                  </th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((l) => (
                  <tr key={l.lessonId}>
                    <td>{lessonTitle(l.lessonId)}</td>
                    <td className={s.num}>{l.started}</td>
                    <td className={s.num}>{l.completed}</td>
                    <td className={s.num}>{l.attempts}</td>
                    <td className={s.num}>{percent(l.accuracy)}</td>
                    <td className={s.num}>{l.hints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function statusesCsv(rows: ReturnType<typeof studentStatuses>): string {
  const head = ["Estudiante", "Intentos", "Aciertos", "Porcentaje", "Lecciones completadas", "Última actividad", "Alertas"];
  const lines = rows.map((r) =>
    [r.student.name, r.attempts, r.correct, percent(r.accuracy), r.completed, r.lastActivity ?? "", r.reasons.map((x) => REASON_LABEL[x]).join("; ")].map(csvCell).join(","),
  );
  return [head.map(csvCell).join(","), ...lines].join("\r\n");
}

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export type { EventRow };
