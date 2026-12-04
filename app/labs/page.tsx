import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { PageHeader, StatusBadge } from "@/components/ui";
import {
  LABS,
  LAB_AREAS,
  LAB_AREA_LABELS,
  LED_LAB_PARAMETERS,
  isLabArea,
  type LabArea,
  type LabResource,
} from "@/content/labs";
import { ROUTE_IDS, ROUTES, firstParam, lessonHref } from "@/content/routes";

export const metadata: Metadata = { title: "Laboratorios" };

const AREA_ICON: Record<LabArea, IconName> = {
  electronica: "bolt",
  codigo: "code",
  mecanica: "gear",
  arena: "radar",
};

export default async function LabsPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string | string[] }>;
}) {
  const { area } = await searchParams;
  const requested = firstParam(area);
  const active: LabArea | "todas" = isLabArea(requested) ? requested : "todas";
  const featured = LABS.find((l) => l.status.kind === "disponible" && !l.status.href);
  const linked = LABS.filter((l) => l.status.kind === "disponible" && l.status.href && (active === "todas" || l.area === active));
  const showFeatured = featured && (active === "todas" || active === featured.area);
  const planned = LABS.filter((l) => l.status.kind === "planificado" && (active === "todas" || l.area === active));
  const availableCount = LABS.filter((l) => l.status.kind === "disponible").length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Laboratorios"
        title="Experimenta con modelos explícitos"
        lead="Cada recurso declara su modelo, unidades, límites y casos de validación. Solo se marca como disponible lo que ya funciona en la interfaz."
        actions={
          <p className="stat-inline">
            <strong>{availableCount}</strong> {availableCount === 1 ? "disponible" : "disponibles"} · <strong>{LABS.length - availableCount}</strong> planificados
          </p>
        }
      />

      <nav className="tabs" aria-label="Filtrar por área">
        <Link href="/labs" scroll={false} className="tabs__item" aria-current={active === "todas" ? "true" : undefined}>
          Todas
        </Link>
        {LAB_AREAS.map((a) => (
          <Link
            key={a}
            href={`/labs?area=${a}`}
            scroll={false}
            className="tabs__item"
            aria-current={active === a ? "true" : undefined}
          >
            <Icon name={AREA_ICON[a]} size={16} />
            {LAB_AREA_LABELS[a]}
          </Link>
        ))}
      </nav>

      {showFeatured && featured ? <FeaturedLab lab={featured} /> : null}

      {linked.length > 0 ? (
        <section aria-labelledby="disponibles" className="lab-section">
          <h2 id="disponibles" className="section-heading">
            Disponibles
          </h2>
          <ul className="lab-grid">
            {linked.map((lab) => (
              <li key={lab.id} className="lab-card">
                <div className="lab-card__head">
                  <span className="lab-card__icon" aria-hidden="true">
                    <Icon name={AREA_ICON[lab.area]} size={18} />
                  </span>
                  <StatusBadge tone="success">Disponible</StatusBadge>
                </div>
                <h3 className="lab-card__title">{lab.name}</h3>
                <p className="lab-card__area">{LAB_AREA_LABELS[lab.area]}</p>
                <p className="lab-card__model">{lab.model}</p>
                {lab.status.kind === "disponible" && lab.status.href ? (
                  <Link href={lab.status.href} className="btn btn--secondary">
                    {lab.status.href.startsWith("/labs/") ? "Abrir laboratorio" : `Abrir en ${lab.status.where}`}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {planned.length > 0 ? (
        <section aria-labelledby="planificados" className="lab-section">
          <h2 id="planificados" className="section-heading">
            Planificados
          </h2>
          <ul className="lab-grid">
            {planned.map((lab) => (
              <li key={lab.id} className="lab-card">
                <div className="lab-card__head">
                  <span className="lab-card__icon" aria-hidden="true">
                    <Icon name={AREA_ICON[lab.area]} size={18} />
                  </span>
                  <StatusBadge tone="neutral" icon="lock">
                    Fase {lab.status.kind === "planificado" ? lab.status.phase : ""}
                  </StatusBadge>
                </div>
                <h3 className="lab-card__title">{lab.name}</h3>
                <p className="lab-card__area">{LAB_AREA_LABELS[lab.area]}</p>
                <p className="lab-card__model">{lab.model}</p>
                <p className="lab-card__validation">
                  <span className="lab-card__validation-label">Validación prevista</span>
                  {lab.validation}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function FeaturedLab({ lab }: { lab: LabResource }) {
  return (
    <section className="featured-lab card" aria-labelledby="lab-destacado">
      <div className="featured-lab__info">
        <div className="lab-card__head">
          <StatusBadge tone="success">Disponible en lección</StatusBadge>
          <span className="muted small">{LAB_AREA_LABELS[lab.area]}</span>
        </div>
        <h2 id="lab-destacado" className="featured-lab__title">
          {lab.name}
        </h2>
        <p className="featured-lab__model mono">{lab.model}</p>

        <table className="data-table">
          <caption className="visually-hidden">Parámetros del modelo LED</caption>
          <thead>
            <tr>
              <th scope="col">Parámetro</th>
              <th scope="col">Rango</th>
              <th scope="col">Nota</th>
            </tr>
          </thead>
          <tbody>
            {LED_LAB_PARAMETERS.map((p) => (
              <tr key={p.name}>
                <th scope="row">{p.name}</th>
                <td className="mono">{p.range}</td>
                <td>{p.note}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="lab-card__validation">
          <span className="lab-card__validation-label">Casos de validación</span>
          {lab.validation}
        </p>
      </div>

      <div className="featured-lab__open">
        <MiniCircuit />
        <p className="featured-lab__open-title">Abrir dentro de la lección</p>
        <p className="muted small">El simulador vive en la lección para practicar con objetivo, reto y feedback.</p>
        <ul className="open-list">
          {ROUTE_IDS.map((id) => (
            <li key={id}>
              <Link href={lessonHref(id)} className="open-link" data-route={id}>
                <span className="route-dot" aria-hidden="true" />
                <span>{ROUTES[id].name}</span>
                <Icon name="arrow-right" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function MiniCircuit() {
  return (
    <svg viewBox="0 0 200 96" className="mini-circuit" aria-hidden="true">
      <path d="M20 20V40M20 52V80H180V58M180 38V20H130M70 20H20" />
      <path d="M8 40h24M13 52h14" className="mini-circuit__thick" />
      <path d="M70 20l5-8 10 16 10-16 10 16 10-16 10 16 5-8" />
      <path d="M170 38h20l-10 18Z" className="mini-circuit__led" />
      <path d="M170 58h20" />
    </svg>
  );
}
