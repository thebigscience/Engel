import { unitStatus } from "@/content/lessons";
import { lessonLengthLabel } from "@/lib/meta/catalog-stats";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageHeader, StatusBadge } from "@/components/ui";
import { CONTENT_VERSION, ROUTE_IDS, ROUTES } from "@/content/routes";

export const metadata: Metadata = { title: "Aprender" };

export default function AcademiaPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Aprender"
        title="Tres rutas, un mismo método"
        lead="Cada ruta progresa por unidades con prerrequisitos explícitos. Predices, experimentas, compruebas y explicas; el dominio se demuestra con evidencia, no con tiempo de pantalla."
      />

      <div className="legend" aria-label="Leyenda de estados">
        <StatusBadge tone="success" icon="bolt">
          Con lección disponible
        </StatusBadge>
        <StatusBadge tone="neutral" icon="lock">
          Próximamente
        </StatusBadge>
        <span className="muted small">Mapa curricular propuesto · versión {CONTENT_VERSION}</span>
      </div>

      <ul className="route-cards">
        {ROUTE_IDS.map((id) => {
          const route = ROUTES[id];
          const available = route.units.filter((u) => unitStatus(id, u) === "disponible").length;
          return (
            <li key={id} className="route-card" data-route={id}>
              <div className="route-card__band" aria-hidden="true">
                <RouteGlyph route={id} />
              </div>
              <div className="route-card__body">
                <p className="eyebrow">{route.audience}</p>
                <h2 className="route-card__title">{route.name}</h2>
                <p className="route-card__summary">{route.summary}</p>

                <ol className="unit-strip" aria-label={`Unidades de ${route.name}`}>
                  {route.units.map((u) => (
                    <li
                      key={u.code}
                      className={`unit-strip__dot ${unitStatus(id, u) === "disponible" ? "is-available" : ""}`}
                      title={`${u.label}: ${u.title}`}
                    >
                      <span className="visually-hidden">
                        {u.label}: {u.title} — {unitStatus(id, u) === "disponible" ? "con lección disponible" : "próximamente"}
                      </span>
                    </li>
                  ))}
                </ol>

                <dl className="route-card__facts">
                  <div>
                    <dt>Unidades</dt>
                    <dd>{route.units.length}</dd>
                  </div>
                  <div>
                    <dt>Con lección</dt>
                    <dd>{available}</dd>
                  </div>
                  <div>
                    <dt>Lecciones</dt>
                    <dd>{lessonLengthLabel(route.id).replace(" por lección", "")}</dd>
                  </div>
                </dl>

                <Link href={`/academia/${id}`} className="btn btn--secondary route-card__cta">
                  Ver mapa de {route.short}
                  <Icon name="arrow-right" size={18} />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="card note-card" aria-labelledby="fundamentos">
        <h2 id="fundamentos" className="note-card__title">
          <Icon name="info" size={18} /> Fundamentos compartidos
        </h2>
        <p>
          Rescue Maze comparte con Rescue Line electricidad, C++, GPIO, sensores, motores y mecánica.
          Por eso varias unidades de Maze enlazan prerrequisitos de Line, y la ruta empieza con un
          módulo de nivelación. Los prerrequisitos son una propuesta pendiente de revisión por el
          coach y no bloquean el acceso durante la demo.
        </p>
      </section>
    </div>
  );
}

/** Glifo de identidad por ruta: línea, pista con curva y cuadrícula de laberinto. */
function RouteGlyph({ route }: { route: string }) {
  if (route === "kids") {
    return (
      <svg viewBox="0 0 120 64" className="route-glyph">
        <circle cx="30" cy="32" r="14" />
        <circle cx="30" cy="32" r="4" />
        <path d="M44 32h22l6-8 8 16 8-16 6 8h10" />
      </svg>
    );
  }
  if (route === "line") {
    return (
      <svg viewBox="0 0 120 64" className="route-glyph">
        <path d="M6 54C30 54 34 12 60 12s30 42 54 42" className="route-glyph__track" />
        <rect x="50" y="4" width="20" height="16" rx="4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 64" className="route-glyph">
      <path d="M8 8h104v48H8zM38 8v24M68 32v24M68 32h24M38 44H20" />
      <rect x="80" y="14" width="10" height="10" rx="2" />
    </svg>
  );
}
