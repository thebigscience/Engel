"use client";
/**
 * Especializaciones (sección 4.1): optativas y ocultas a quien empieza. Se muestran cuando el
 * alumno completó SPECIALIZATION_UNLOCK lecciones del recorrido principal; antes, solo una
 * línea que explica cuándo aparecen, con la opción de verlas (útil para el coach).
 */
import Link from "next/link";
import { useRoutePath } from "@/components/progress/LessonProgress";
import { SPECIALIZATION_PATHS } from "@/content/lessons/route-path";
import type { RouteId } from "@/content/routes";
import { useHydrated } from "@/lib/lessons/progress";

export const SPECIALIZATION_UNLOCK = 10;

export function Specializations({ route, unitHref }: { route: RouteId; unitHref: string }) {
  const { done } = useRoutePath(route);
  const hydrated = useHydrated();
  const items = SPECIALIZATION_PATHS[route].items;
  if (items.length === 0) return null;
  const open = hydrated && done >= SPECIALIZATION_UNLOCK;

  const list = (
    <ul className="spec-list">
      {items.map((i) => (
        <li key={i.id}>
          <Link href={i.href}>{i.title}</Link>
          <span className="muted small"> · {i.minutes}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="card spec-section" aria-labelledby="especializaciones">
      <h2 id="especializaciones" className="card__title">
        Especializaciones
      </h2>
      {open ? (
        <>
          <p className="detail-text">Temas optativos para profundizar: brazos robóticos, IoT, aprendizaje automático, ROS 2, ética y sostenibilidad.</p>
          {list}
          <Link href={unitHref} className="btn btn--secondary">
            Ver la unidad de especialización
          </Link>
        </>
      ) : (
        <>
          <p className="detail-text">
            Aparecen cuando completes {SPECIALIZATION_UNLOCK} lecciones de la ruta{hydrated ? ` (llevas ${done})` : ""}. Primero conviene dominar lo fundamental.
          </p>
          <details className="spec-peek">
            <summary>Ver los temas de todos modos</summary>
            {list}
          </details>
        </>
      )}
    </section>
  );
}
