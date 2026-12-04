"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Icon } from "@/components/icons";
import { EmptyState, SectionTitle, StatusBadge, type Tone } from "@/components/ui";
import { MasteryHeatmap } from "@/components/coach/MasteryHeatmap";
import {
  DEMO_EVIDENCE,
  DEMO_TASKS,
  DEMO_TEAMS,
  EVIDENCE_STATUS_LABELS,
  type EvidenceStatus,
} from "@/content/coach-demo";
import { ROUTES, lessonHref } from "@/content/routes";

type EvidenceFilter = "todas" | EvidenceStatus;

const EVIDENCE_TONE: Record<EvidenceStatus, Tone> = {
  pendiente: "warning",
  revisada: "success",
  cambios: "danger",
};

export function CoachBoard() {
  const firstTeam = DEMO_TEAMS[0];
  const [teamId, setTeamId] = useState<string>(firstTeam?.id ?? "");
  const [evidenceFilter, setEvidenceFilter] = useState<EvidenceFilter>("todas");
  const teamSelectId = useId();
  const evidenceSelectId = useId();

  const team = DEMO_TEAMS.find((t) => t.id === teamId) ?? firstTeam;
  if (!team) {
    return <EmptyState icon="coach" title="No hay equipos de demostración configurados" />;
  }

  const route = ROUTES[team.route];
  const tasks = DEMO_TASKS.filter((t) => t.teamId === team.id);
  const teamEvidence = DEMO_EVIDENCE.filter((e) => e.teamId === team.id);
  const evidence = teamEvidence.filter((e) => evidenceFilter === "todas" || e.status === evidenceFilter);
  const members = team.mastery.length;
  const openTasks = tasks.filter((t) => t.state === "abierta").length;
  const pending = teamEvidence.filter((e) => e.status === "pendiente").length;
  const taskTitle = (id: string) => tasks.find((t) => t.id === id)?.title ?? "Tarea";

  return (
    <div className="coach" data-route={team.route}>
      <div className="filter-bar" role="group" aria-label="Filtros del panel">
        <div className="field">
          <label htmlFor={teamSelectId}>Equipo</label>
          <select
            id={teamSelectId}
            className="select"
            value={team.id}
            onChange={(e) => {
              setTeamId(e.target.value);
              setEvidenceFilter("todas");
            }}
          >
            {DEMO_TEAMS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={evidenceSelectId}>Evidencias</label>
          <select
            id={evidenceSelectId}
            className="select"
            value={evidenceFilter}
            onChange={(e) => setEvidenceFilter(e.target.value as EvidenceFilter)}
          >
            <option value="todas">Todas</option>
            {(Object.keys(EVIDENCE_STATUS_LABELS) as EvidenceStatus[]).map((s) => (
              <option key={s} value={s}>
                {EVIDENCE_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <p className="filter-bar__route">
          <span className="route-dot" aria-hidden="true" />
          Ruta {route.name}
        </p>
      </div>

      <dl className="stat-strip" aria-live="polite">
        <div className="stat">
          <dt>Alumnos (seudónimos)</dt>
          <dd>{members}</dd>
        </div>
        <div className="stat">
          <dt>Tareas abiertas</dt>
          <dd>{openTasks}</dd>
        </div>
        <div className="stat">
          <dt>Evidencias por revisar</dt>
          <dd>{pending}</dd>
        </div>
      </dl>

      <div className="coach-grid">
        <section className="card" aria-labelledby="coach-tareas">
          <SectionTitle id="coach-tareas">Tareas</SectionTitle>
          {tasks.length === 0 ? (
            <EmptyState icon="clipboard" title="Este equipo no tiene tareas" />
          ) : (
            <ul className="task-list">
              {tasks.map((task) => {
                const pct = members > 0 ? Math.round((task.submitted / members) * 100) : 0;
                return (
                  <li key={task.id} className="task task--coach">
                    <div className="task__body">
                      <div className="task__row">
                        {task.lessonRoute ? (
                          <Link href={lessonHref(task.lessonRoute)} className="task__title">
                            {task.title}
                          </Link>
                        ) : (
                          <p className="task__title">{task.title}</p>
                        )}
                        {task.state === "abierta" ? (
                          <StatusBadge tone="info" icon="clock">
                            Abierta
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral" icon="check">
                            Cerrada
                          </StatusBadge>
                        )}
                      </div>
                      <p className="task__meta">{task.due}</p>
                      <div className="task__progress">
                        <div className="meter meter--sm" aria-hidden="true">
                          <span className="meter__fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="small">
                          {task.submitted} de {members} entregas
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="coach-evidencias">
          <SectionTitle id="coach-evidencias" aside={<span className="muted small">{evidence.length} visibles</span>}>
            Evidencias
          </SectionTitle>
          {evidence.length === 0 ? (
            <EmptyState icon="check-circle" title="Nada con este filtro">
              {evidenceFilter === "todas" ? (
                <p>{team.name} aún no tiene evidencias entregadas.</p>
              ) : (
                <>
                  <p>
                    No hay evidencias «{EVIDENCE_STATUS_LABELS[evidenceFilter]}» en {team.name}.
                  </p>
                  <button type="button" className="btn btn--ghost" onClick={() => setEvidenceFilter("todas")}>
                    Ver todas
                  </button>
                </>
              )}
            </EmptyState>
          ) : (
            <ul className="evidence-list">
              {evidence.map((e) => (
                <li key={e.id} className="evidence">
                  <div className="evidence__head">
                    <span className="evidence__who mono">{e.member}</span>
                    <StatusBadge tone={EVIDENCE_TONE[e.status]}>{EVIDENCE_STATUS_LABELS[e.status]}</StatusBadge>
                  </div>
                  <p className="evidence__summary">{e.summary}</p>
                  <p className="evidence__meta">
                    <Icon name="clipboard" size={14} /> {e.kind} · {taskTitle(e.taskId)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="card__foot">Revisar y comentar evidencias requiere cuentas reales (fase 2).</p>
        </section>
      </div>

      <MasteryHeatmap key={team.id} team={team} />
    </div>
  );
}
