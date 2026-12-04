import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { LINE_CHALLENGES, MAZE_CHALLENGES } from "@/content/arena-challenges";
import { KIDS_LEVELS } from "@/simulators/blocks";

export const metadata: Metadata = { title: "Arena" };

const ARENAS = [
  {
    href: "/arena/kids",
    route: "kids",
    name: "Bloques Kids",
    who: "Primaria",
    what: "Arma programas con bloques grandes —avanzar, girar, repetir, ¿hay camino?— y mira al robot ejecutarlos paso a paso.",
    count: `${KIDS_LEVELS.length} niveles`,
  },
  {
    href: "/arena/linea",
    route: "line",
    name: "Seguidor de línea",
    who: "Secundaria y preparatoria",
    what: "Sintoniza un controlador binario, P, PD o PID. La simulación calcula sensores, motores y adherencia; tú comparas la telemetría.",
    count: `${LINE_CHALLENGES.length} retos`,
  },
  {
    href: "/arena/laberinto",
    route: "maze",
    name: "Laberinto",
    who: "Secundaria y preparatoria",
    what: "Compara seguir la pared, explorar con DFS y planear la ruta más corta con BFS, también con sensores que se equivocan.",
    count: `${MAZE_CHALLENGES.length} retos`,
  },
] as const;

export default function ArenaHub() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Arena"
        title="Pon a prueba tu robot virtual"
        lead="Tres arenas con simulación real: el resultado depende de tus decisiones, no de una animación grabada. Son escenarios de aprendizaje, no réplicas de competencias oficiales."
      />
      <ul className="arena-list">
        {ARENAS.map((a) => (
          <li key={a.href}>
            <Link href={a.href} className="arena-item" data-route={a.route}>
              <span className="route-dot" aria-hidden="true" />
              <span className="arena-item__body">
                <span className="arena-item__name">{a.name}</span>
                <span className="arena-item__what">{a.what}</span>
                <span className="arena-item__meta">
                  {a.who} · {a.count}
                </span>
              </span>
              <Icon name="arrow-right" size={20} />
            </Link>
          </li>
        ))}
      </ul>
      <p className="muted small">Tus intentos y niveles resueltos se guardan en este navegador.</p>
    </div>
  );
}
