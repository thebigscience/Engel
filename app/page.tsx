import { ROUTE_PATHS } from "@/content/lessons/route-path";
import { lessonLengthLabel } from "@/lib/meta/catalog-stats";
import Link from "next/link";
import { RobotBlueprint } from "@/components/illustrations/RobotBlueprint";
import { NextMissionCard, RouteProgressSummary } from "@/components/progress/LessonProgress";
import { HomeShell } from "@/components/shell/AppShell";
import { RememberRoute } from "@/components/shell/RememberRoute";
import { EmptyState } from "@/components/ui";
import { KidsHome } from "@/features/kids/KidsHome";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { ROUTES, firstParam, isRouteId, type RouteId } from "@/content/routes";

const DEFAULT_ROUTE: RouteId = "line";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ ruta?: string | string[] }>;
}) {
  const { ruta } = await searchParams;
  const requested = firstParam(ruta);
  const explicit = isRouteId(requested);
  const routeId: RouteId = explicit ? requested : DEFAULT_ROUTE;
  const remember = <RememberRoute route={routeId} explicit={explicit} />;
  if (routeId === "kids") {
    // Kids no recibe un tablero: la siguiente misión, su objetivo y un botón (plan §7.2).
    return (
      <HomeShell route="kids">
        {remember}
        <KidsHome />
      </HomeShell>
    );
  }

  const route = ROUTES[routeId];
  const hasLessons = ROUTE_PATHS[routeId].items.length > 0;

  // Una acción principal (la siguiente lección) y el progreso discreto; el resto vive en
  // Aprender, Laboratorio y Mis proyectos.
  return (
    <HomeShell route={routeId}>
    <div className="page page--home" data-route={routeId}>
      {remember}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__text">
          <p className="eyebrow">
            {route.audience} · {lessonLengthLabel(routeId)}
          </p>
          <h1 id="hero-title" className="hero__title">
            {route.name}
          </h1>
          <p className="hero__lead">{route.tagline}</p>
          <RouteProgressSummary route={routeId} />
          <p className="hero__meta">
            <Link href={`/academia/${routeId}`}>Ver todas las unidades de la ruta</Link>
          </p>
        </div>
      </section>

      <div className="home-mission">
        {hasLessons ? <NextMissionCard route={routeId} /> : <EmptyState icon="academy" title="Esta ruta aún no tiene lecciones publicadas" />}
        {/* Axel, una vez y discreto: qué papel tiene. No es un tutor automático. */}
        <LearningMascot
          character="axel"
          state="greeting"
          size={56}
          className="home-mentor"
          message="Soy Axel. En cada lección te indico qué medir y qué revisar cuando algo no cuadra; el razonamiento y las conclusiones son tuyos."
        />
      </div>

      <figure className="hero__art">
        <RobotBlueprint />
        <figcaption>Plano ilustrativo del robot de la ruta.</figcaption>
      </figure>
    </div>
    </HomeShell>
  );
}
