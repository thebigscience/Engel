"use client";
/**
 * Selector de experiencias para demostraciones. Un alumno con sesión y ruta asignada no lo ve:
 * cambiar de ruta competitiva no es una decisión del alumno. Sin cuenta en línea (modo demo)
 * aparece de forma discreta, fuera de la navegación principal, para que un adulto pueda
 * recorrer Kids, Line, Maze y el panel del coach.
 */
import Link from "next/link";
import { ROUTE_IDS, ROUTES, type RouteId } from "@/content/routes";
import { useSession } from "@/lib/supabase/client";

export function useDemoMode(): boolean {
  const { session } = useSession();
  return session === null;
}

export function DemoSwitcher({ current, coach = false, onNavigate }: { current: RouteId | null; coach?: boolean; onNavigate?: () => void }) {
  const demo = useDemoMode();
  if (!demo) return null;
  return (
    <nav className="demo-switch" aria-label="Modo demostración: cambiar de experiencia">
      <p className="demo-switch__label">Modo demostración</p>
      <ul>
        {ROUTE_IDS.map((id) => (
          <li key={id}>
            <Link href={`/?ruta=${id}`} data-route={id} aria-current={!coach && id === current ? "true" : undefined} onClick={onNavigate}>
              <span className="route-dot" aria-hidden="true" />
              {ROUTES[id].short}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/coach/demo" aria-current={coach ? "true" : undefined} onClick={onNavigate}>
            Coach
          </Link>
        </li>
      </ul>
    </nav>
  );
}
