import { unitStatus } from "@/content/lessons";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { RobotBlueprint } from "@/components/illustrations/RobotBlueprint";
import {
  CompetencyList,
  NextMissionCard,
  RouteProgressSummary,
} from "@/components/progress/LessonProgress";
import { EmptyState, SectionTitle, StatusBadge } from "@/components/ui";
import { KidsHome } from "@/features/kids/KidsHome";
import { tasksForRoute } from "@/content/coach-demo";
import {
  ROUTE_IDS,
  ROUTES,
  firstParam,
  isRouteId,
  lessonHref,
  lessonUnit,
  type RouteId,
} from "@/content/routes";

const DEFAULT_ROUTE: RouteId = "line";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ruta?: string | string[] }>;
}) {
  const { ruta } = await searchParams;
  const requested = firstParam(ruta);
  const routeId: RouteId = isRouteId(requested) ? requested : DEFAULT_ROUTE;
  if (routeId === "kids") {
    // Kids no recibe un tablero: su inicio es el mapa de misiones (PEDAGOGY / plan §4.1).
    return (
      <>
        <div className="kids-switch">
          <RouteSwitch current={routeId} />
        </div>
        <KidsHome />
      </>
    );
  }

  const route = ROUTES[routeId];
  const unit = lessonUnit(routeId);
  const lesson = unit?.lesson;
  const publishedLessons = route.units.filter((u) => u.lesson).length;
  const unitsWithContent = route.units.filter((u) => unitStatus(routeId, u) === "disponible").length;
  const tasks = tasksForRoute(routeId).filter((t) => t.state === "abierta");

  return (
    <div className="page page--home" data-route={routeId}>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__text">
          <RouteSwitch current={routeId} />

          <p className="eyebrow">
            {route.audience} · {route.lessonLength}
          </p>
          <h1 id="hero-title" className="hero__title">
            {route.name}
          </h1>
          <p className="hero__lead">{route.tagline}</p>

          <RouteProgressSummary route={routeId} publishedLessons={publishedLessons} />

          <p className="hero__meta">
            <Icon name="academy" size={16} />
            {unitsWithContent} de {route.units.length} unidades con contenido publicado ·{" "}
            <Link href={`/academia/${routeId}`}>Ver mapa de la ruta</Link>
          </p>
        </div>
      </section>

      {/*
        Orden del DOM = orden en móvil: texto del hero → misión (único CTA) → plano.
        En escritorio la cuadrícula de .page--home coloca el plano dentro del área del
        hero, a la derecha, sin duplicar contenido ni alterar el orden de foco.
      */}
      <div className="home-mission">
        {unit && lesson ? (
          <NextMissionCard
            route={routeId}
            href={lessonHref(routeId)}
            unitLabel={`${unit.label} · ${unit.title}`}
            title={lesson.title}
            objective={lesson.objective}
            minutes={lesson.minutes}
          />
        ) : (
          <EmptyState icon="academy" title="Esta ruta aún no tiene lecciones publicadas" />
        )}
      </div>

      <figure className="hero__art">
        <RobotBlueprint />
        <figcaption>Plano ilustrativo · el detalle usa el mismo modelo que la lección LED.</figcaption>
      </figure>

      <section className="card home-competencies" aria-labelledby="competencias">
        <SectionTitle id="competencias" aside={<span className="muted small">Ligadas a la lección actual</span>}>
          Competencias
        </SectionTitle>
        <CompetencyList route={routeId} competencies={route.lessonCompetencies} />
      </section>

      <aside className="home-grid__side">
        <section className="card" aria-labelledby="tareas">
          <SectionTitle id="tareas" aside={<StatusBadge tone="demo">Demo</StatusBadge>}>
            Tareas del coach
          </SectionTitle>
          {tasks.length > 0 ? (
            <ul className="task-list">
              {tasks.map((task) => (
                <li key={task.id} className="task">
                  <span className="task__icon" aria-hidden="true">
                    <Icon name="clipboard" size={18} />
                  </span>
                  <div className="task__body">
                    {task.lessonRoute ? (
                      <Link href={lessonHref(task.lessonRoute)} className="task__title">
                        {task.title}
                      </Link>
                    ) : (
                      <p className="task__title">{task.title}</p>
                    )}
                    <p className="task__meta">{task.due}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="clipboard" title="Sin tareas abiertas" />
          )}
          <p className="card__foot">
            Ejemplos sintéticos. Las asignaciones reales llegan con cuentas en la fase 2.
          </p>
        </section>

        <section className="card" aria-labelledby="proyectos">
          <SectionTitle id="proyectos">Proyectos recientes</SectionTitle>
          <EmptyState icon="folder" title="Todavía no hay proyectos">
            <p>
              Tus proyectos aparecerán aquí cuando el portafolio esté disponible (fase 5). Primer
              proyecto previsto en esta ruta: <strong>{route.projects[0]}</strong>.
            </p>
          </EmptyState>
        </section>
      </aside>
    </div>
  );
}

function RouteSwitch({ current }: { current: RouteId }) {
  return (
    <div className="route-switch" role="group" aria-label="Elegir ruta de aprendizaje">
      {ROUTE_IDS.map((id) => (
        <Link
          key={id}
          href={`/?ruta=${id}`}
          scroll={false}
          className="route-switch__item"
          data-route={id}
          aria-current={id === current ? "true" : undefined}
        >
          <span className="route-dot" aria-hidden="true" />
          {ROUTES[id].short}
        </Link>
      ))}
    </div>
  );
}
