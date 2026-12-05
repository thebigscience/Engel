import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RevealOnChange } from "@/components/academy/RevealOnChange";
import { Icon } from "@/components/icons";
import { LessonStatusBadge } from "@/components/progress/LessonProgress";
import { Breadcrumbs, StatusBadge } from "@/components/ui";
import { lessonPath, lessonsForUnit, unitStatus } from "@/content/lessons";
import {
  CONTENT_VERSION,
  ROUTES,
  ROUTE_IDS,
  findUnit,
  firstParam,
  isRouteId,
  lessonHref,
  unitHref,
  unlockedBy,
  type LearningRoute,
  type Unit,
} from "@/content/routes";

type Filter = "todas" | "disponibles" | "proximamente";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "disponibles", label: "Con lección" },
  { id: "proximamente", label: "Próximamente" },
];

interface Props {
  params: Promise<{ ruta: string }>;
  searchParams: Promise<{ unidad?: string | string[]; filtro?: string | string[] }>;
}

export function generateStaticParams() {
  return ROUTE_IDS.map((ruta) => ({ ruta }));
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { ruta } = await params;
  return { title: isRouteId(ruta) ? `${ROUTES[ruta].name} · Academia` : "Ruta no encontrada" };
}

function buildHref(routeId: string, unit: string, filter: Filter): string {
  const qs = new URLSearchParams({ unidad: unit });
  if (filter !== "todas") qs.set("filtro", filter);
  return `/academia/${routeId}?${qs.toString()}`;
}

export default async function RoutePage({ params, searchParams }: Props) {
  const [{ ruta }, query] = await Promise.all([params, searchParams]);
  if (!isRouteId(ruta)) notFound();

  const route = ROUTES[ruta];
  const rawFilter = firstParam(query.filtro);
  const filter: Filter = FILTERS.some((f) => f.id === rawFilter) ? (rawFilter as Filter) : "todas";
  const requestedUnit = firstParam(query.unidad);
  const selected =
    route.units.find((u) => u.code === requestedUnit) ??
    route.units.find((u) => u.lesson) ??
    route.units[0];

  if (!selected) notFound();

  const visible = route.units.filter((u) =>
    filter === "todas" ? true : filter === "disponibles" ? unitStatus(route.id, u) === "disponible" : unitStatus(route.id, u) === "proximamente",
  );

  return (
    <div className="page" data-route={route.id}>
      <Breadcrumbs items={[{ label: "Academia", href: "/academia" }, { label: route.name }]} />

      <header className="route-header">
        <div>
          <p className="eyebrow">
            <span className="route-dot" aria-hidden="true" /> {route.audience} · {route.lessonLength}
          </p>
          <h1 className="page-title">{route.name}</h1>
          <p className="lead">{route.summary}</p>
        </div>
        <p className="route-header__version">
          Mapa propuesto
          <br />
          <span className="mono">v{CONTENT_VERSION}</span>
        </p>
      </header>

      <nav className="tabs" aria-label="Filtrar unidades">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={buildHref(route.id, selected.code, f.id)}
            scroll={false}
            className="tabs__item"
            aria-current={f.id === filter ? "true" : undefined}
          >
            {f.label}
            <span className="tabs__count">
              {f.id === "todas"
                ? route.units.length
                : route.units.filter((u) => (f.id === "disponibles" ? unitStatus(route.id, u) === "disponible" : unitStatus(route.id, u) === "proximamente")).length}
            </span>
          </Link>
        ))}
      </nav>

      <div className="route-map">
        <ol className="unit-map" aria-label="Progresión de unidades">
          {visible.map((unit) => {
            const isSelected = unit.code === selected.code;
            return (
              <li key={unit.code} className="unit-map__item">
                <Link
                  href={buildHref(route.id, unit.code, filter)}
                  scroll={false}
                  className={`unit-node ${unitStatus(route.id, unit) === "disponible" ? "is-available" : ""}`}
                  aria-current={isSelected ? "true" : undefined}
                >
                  <span className="unit-node__marker" aria-hidden="true">
                    {unitStatus(route.id, unit) === "disponible" ? <Icon name="bolt" size={16} /> : unit.code.toUpperCase()}
                  </span>
                  <span className="unit-node__text">
                    <span className="unit-node__label">{unit.label}</span>
                    <span className="unit-node__title">{unit.title}</span>
                  </span>
                  <span className="unit-node__state">
                    {unitStatus(route.id, unit) === "disponible" ? "Lección disponible" : "Próximamente"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>

        <UnitDetail route={route} unit={selected} />
      </div>

      <div className="route-extras">
        <section className="card" aria-labelledby="proyectos-ruta">
          <h2 id="proyectos-ruta" className="card__title">
            Proyectos de la ruta
          </h2>
          <ul className="pill-list">
            {route.projects.map((p) => (
              <li key={p} className="pill">
                {p}
              </li>
            ))}
          </ul>
          <p className="card__foot">Se habilitan con el portafolio en fases posteriores.</p>
        </section>
        <section className="card" aria-labelledby="notas-ruta">
          <h2 id="notas-ruta" className="card__title">
            Notas para el coach
          </h2>
          <ul className="bullet-list">
            {route.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function UnitDetail({ route, unit }: { route: LearningRoute; unit: Unit }) {
  const unlocks = unlockedBy(route.id, unit.code);

  return (
    <section id="unidad-panel" className="unit-detail card" aria-labelledby="unidad-detalle">
      <RevealOnChange targetId="unidad-panel" token={`${route.id}-${unit.code}`} />
      <div className="unit-detail__head">
        <p className="eyebrow">{unit.label}</p>
        {unitStatus(route.id, unit) === "disponible" ? (
          <StatusBadge tone="success" icon="bolt">
            Con lección
          </StatusBadge>
        ) : (
          <StatusBadge tone="neutral" icon="lock">
            Próximamente · fase 3
          </StatusBadge>
        )}
      </div>
      <h2 id="unidad-detalle" className="unit-detail__title">
        {unit.title}
      </h2>

      <h3 className="detail-heading">Contenidos</h3>
      <ul className="pill-list">
        {unit.topics.map((t) => (
          <li key={t} className="pill">
            {t}
          </li>
        ))}
      </ul>

      <h3 className="detail-heading">Evidencia de dominio</h3>
      <p className="detail-text">{unit.evidence}</p>

      <h3 className="detail-heading">Prerrequisitos</h3>
      {unit.prerequisites.length === 0 ? (
        <p className="detail-text muted">Ninguno. Es un punto de entrada de la ruta.</p>
      ) : (
        <ul className="prereq-list">
          {unit.prerequisites.map((p) => {
            const target = findUnit(p);
            const external = p.route !== route.id;
            return (
              <li key={`${p.route}-${p.code}`}>
                <Link href={unitHref(p)} scroll={!external ? false : undefined} className="prereq">
                  <Icon name={external ? "arrow-right" : "check-circle"} size={16} />
                  <span>
                    {external ? `${ROUTES[p.route].short} · ` : ""}
                    {target ? `${target.label}: ${target.title}` : p.code}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {unit.prerequisites.length > 0 ? (
        <p className="detail-hint">Propuesta pendiente de revisión; no bloquea el acceso en la demo.</p>
      ) : null}

      {unlocks.length > 0 ? (
        <>
          <h3 className="detail-heading">Prepara para</h3>
          <p className="detail-text">{unlocks.map((u) => `${u.label} · ${u.title}`).join(" — ")}</p>
        </>
      ) : null}

      {lessonsForUnit(route.id, unit.code).map((l) => (
        <div key={l.id} className="lesson-callout">
          <div className="lesson-callout__head">
            <p className="lesson-callout__title">{l.title}</p>
            <StatusBadge tone="info">Lección interactiva v{l.version}</StatusBadge>
          </div>
          <p className="detail-text">{l.subtitle}</p>
          <p className="lesson-callout__meta">
            <Icon name="clock" size={15} /> {l.minutes} min · {l.steps.length} pasos · práctica virtual
          </p>
          <Link href={lessonPath(l.id)} className="btn btn--primary">
            Abrir lección
            <Icon name="arrow-right" size={18} />
          </Link>
        </div>
      ))}

      {unit.lesson ? (
        <div className="lesson-callout">
          <div className="lesson-callout__head">
            <p className="lesson-callout__title">{unit.lesson.title}</p>
            <LessonStatusBadge route={route.id} />
          </div>
          <p className="detail-text">{unit.lesson.objective}</p>
          <p className="lesson-callout__meta">
            <Icon name="clock" size={15} /> {unit.lesson.minutes} · práctica virtual con simulador LED
          </p>
          <Link href={lessonHref(route.id)} className="btn btn--primary">
            Abrir lección
            <Icon name="arrow-right" size={18} />
          </Link>
        </div>
      ) : lessonsForUnit(route.id, unit.code).length === 0 ? (
        <p className="detail-hint">
          Las lecciones de esta unidad se desarrollarán en la fase 3 y se revisarán con el coach.
        </p>
      ) : null}
    </section>
  );
}
