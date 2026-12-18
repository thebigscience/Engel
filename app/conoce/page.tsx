import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandMark, Icon } from "@/components/icons";
import { LAB_AREA_LABELS, LAB_AREAS } from "@/content/labs";
import { ROUTES, ROUTE_IDS, type RouteId } from "@/content/routes";
import { LineFieldDemo } from "@/features/landing/LineFieldDemo";
import { mascotAsset } from "@/lib/mascot/registry";
import { availableLabs, routeStats, TOTAL_LESSONS } from "@/lib/meta/catalog-stats";
import s from "./conoce.module.css";

export const metadata: Metadata = {
  title: "Conoce la plataforma",
  description: "Academia de robótica para equipos de RoboLine Kids, Rescue Line y Rescue Maze: lecciones, simuladores, laboratorios y panel del coach.",
};

/**
 * Página pública (F1-LAND): explica el producto a quien aún no tiene cuenta y lleva a elegir
 * tipo de cuenta. Sin datos de alumnos ni cifras escritas a mano: todo sale del contenido.
 * El hilo visual es la pista de competencia: la portada muestra un robot leyendo la línea y
 * cada ruta tiene su baldosa (línea recta, curvas con marca verde, laberinto).
 */
const CONCEPTS = 399;

const ROUTE_ART: Record<RouteId, { mascot: ["engel" | "axel", "poses" | "robotica", string]; alt: string; tile: "recta" | "curva" | "laberinto" }> = {
  kids: { mascot: ["engel", "poses", "saludando"], alt: "Engel saludando", tile: "recta" },
  line: { mascot: ["axel", "poses", "presentando"], alt: "Axel presentando", tile: "curva" },
  maze: { mascot: ["axel", "robotica", "probar_depurar"], alt: "Axel probando su robot", tile: "laberinto" },
};

const KIDS_STEPS = [
  "Una misión con una pregunta concreta.",
  "Predice qué va a pasar antes de probar.",
  "Explicación corta y un ejemplo con dibujos.",
  "Práctica: clasificar, armar o programar con bloques.",
  "Una pieza nueva para su robot digital.",
];

const ENG_STEPS = [
  "Explicación con el modelo físico o matemático.",
  "Ejemplo resuelto paso a paso, con unidades.",
  "Simulador para cambiar parámetros y medir.",
  "Ejercicio con pistas graduales.",
  "Reto final y errores frecuentes.",
];

/** Baldosa de cada ruta: la cinta entra por la izquierda y sale por la derecha a media altura. */
function Tile({ kind }: { kind: "recta" | "curva" | "laberinto" }) {
  return (
    <svg className={s.tile} viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="300" height="150" className={s.tileFloor} />
      {kind === "recta" ? <path d="M0 75 H300" className={s.tileTape} /> : null}
      {kind === "curva" ? (
        <>
          <path d="M0 75 H90 C 130 75, 140 30, 180 30 S 230 75, 260 75 H300" className={s.tileTape} />
          <path d="M60 75 V150" className={s.tileTape} />
          <rect x="68" y="84" width="16" height="16" className={s.tileMarker} />
        </>
      ) : null}
      {kind === "laberinto" ? (
        <>
          <path d="M100 0 V100 M200 50 V150 M100 100 H160 M200 50 H250" className={s.tileWall} />
          <path d="M0 75 H50 V25 H150 V125 H250 V75 H300" className={s.tileRoute} />
        </>
      ) : null}
    </svg>
  );
}

export default function ConocePage() {
  const labs = availableLabs();
  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link href="/conoce" className={s.brand}>
          <BrandMark size={28} />
          <span>Robotics Academy</span>
        </Link>
        <nav aria-label="Página" className={s.topNav}>
          <a href="#rutas" className={s.topLink}>
            Rutas
          </a>
          <a href="#como" className={s.topLink}>
            Cómo se aprende
          </a>
          <Link href="/ayuda" className={s.topLink}>
            Ayuda
          </Link>
          <Link href="/ingresar" className={s.topCta}>
            Entrar
          </Link>
        </nav>
      </header>

      <main id="contenido">
        <section className={s.hero} aria-labelledby="hero-title">
          <div className={s.heroText}>
            <h1 id="hero-title" className={s.title}>
              Del primer LED al robot que rescata
            </h1>
            <p className={s.lead}>
              Una academia en línea para equipos de robótica de competencia: RoboLine Kids, Rescue Line y Rescue Maze. Lecciones cortas,
              simuladores y laboratorios virtuales; el coach crea las cuentas y abre las rutas, y cada estudiante avanza a su ritmo.
            </p>
            <div className={s.actions}>
              <Link href="/ingresar" className={s.primary}>
                Entrar
              </Link>
              <a href="#rutas" className={s.secondary}>
                Ver las rutas
              </a>
            </div>
            <p className={s.facts}>
              {TOTAL_LESSONS} lecciones, {CONCEPTS} conceptos y {labs.length} laboratorios virtuales. Todo funciona sin componentes físicos.
            </p>
          </div>
          <div className={s.heroDemo}>
            <LineFieldDemo />
          </div>
        </section>

        <section id="rutas" className={s.section} aria-labelledby="rutas-title">
          <div className={s.sectionHead}>
            <h2 id="rutas-title" className={s.h2}>
              Tres rutas, de primaria a preparatoria
            </h2>
            <p className={s.sectionLead}>Primero se sigue una línea recta, después curvas, huecos y marcas verdes, y al final un laberinto.</p>
          </div>
          <ol className={s.routes}>
            {ROUTE_IDS.map((id) => {
              const r = ROUTES[id];
              const st = routeStats(id);
              const art = ROUTE_ART[id];
              const m = mascotAsset(...art.mascot);
              const units = r.units.filter((u) => !u.specialization).map((u) => u.title);
              return (
                <li key={id} className={s.route} data-route={id}>
                  <article aria-labelledby={`ruta-${id}`}>
                    <div className={s.routeArt}>
                      <Tile kind={art.tile} />
                      {m ? <Image src={m.src} width={m.width} height={m.height} alt={art.alt} className={s.routeMascot} /> : null}
                    </div>
                    <div className={s.routeBody}>
                      <p className={s.audience}>{r.audience}</p>
                      <h3 id={`ruta-${id}`} className={s.routeName}>
                        {r.name}
                      </h3>
                      <p className={s.tagline}>{r.tagline}</p>
                      <dl className={s.routeFacts}>
                        <div>
                          <dt>Lecciones</dt>
                          <dd>{st.lessons}</dd>
                        </div>
                        <div>
                          <dt>Por lección</dt>
                          <dd>
                            {st.minMinutes}–{st.maxMinutes} min
                          </dd>
                        </div>
                        <div>
                          <dt>En total</dt>
                          <dd>≈{st.hours} h</dd>
                        </div>
                      </dl>
                      <details className={s.units}>
                        <summary>{units.length} unidades</summary>
                        <ul>
                          {units.map((u) => (
                            <li key={u}>{u}</li>
                          ))}
                        </ul>
                      </details>
                    </div>
                  </article>
                </li>
              );
            })}
          </ol>
          <p className={s.note}>
            Rescue Line y Rescue Maze comparten fundamentos y especializaciones. Las duraciones son estimaciones del contenido; cada grupo
            avanza a su ritmo.
          </p>
        </section>

        <section id="como" className={s.section} aria-labelledby="como-title">
          <div className={s.sectionHead}>
            <h2 id="como-title" className={s.h2}>
              Cómo se aprende
            </h2>
            <p className={s.sectionLead}>Cada lección sigue el mismo orden, para que el estudiante sepa siempre qué sigue.</p>
          </div>
          <div className={s.methods}>
            <div className={s.method} data-route="kids">
              <h3 className={s.h3}>RoboLine Kids</h3>
              <p className={s.methodLead}>Sobre todo visual: el texto acompaña al dibujo.</p>
              <ol className={s.steps}>
                {KIDS_STEPS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </div>
            <div className={s.method} data-route="line">
              <h3 className={s.h3}>Rescue Line y Rescue Maze</h3>
              <p className={s.methodLead}>Como un libro de ciencia, con números que se pueden comprobar.</p>
              <ol className={s.steps}>
                {ENG_STEPS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className={s.section} aria-labelledby="roles-title">
          <div className={s.sectionHead}>
            <h2 id="roles-title" className={s.h2}>
              Quién hace qué
            </h2>
          </div>
          <div className={s.roles}>
            <div className={s.role}>
              <span className={s.roleIcon} aria-hidden="true">
                <Icon name="robot" size={24} />
              </span>
              <h3 className={s.h3}>Estudiante</h3>
              <ul className={s.list}>
                <li>Entra con el usuario y la contraseña de su ficha. No necesita correo.</li>
                <li>Ve solo las rutas que su coach le abrió.</li>
                <li>Su avance se guarda solo y lo retoma en cualquier computadora.</li>
                <li>Sube capturas de sus simulaciones o su código como evidencia para su coach.</li>
              </ul>
            </div>
            <div className={s.role}>
              <span className={s.roleIcon} aria-hidden="true">
                <Icon name="coach" size={24} />
              </span>
              <h3 className={s.h3}>Coach</h3>
              <ul className={s.list}>
                <li>Crea las cuentas de su grupo, una por una o desde un CSV, e imprime las fichas.</li>
                <li>Arma equipos y elige qué rutas y unidades abre cada estudiante.</li>
                <li>Revisa las evidencias con una rúbrica y deja comentarios.</li>
                <li>Sigue el avance del grupo y el historial de cada estudiante.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className={s.section} aria-labelledby="labs-title">
          <div className={s.sectionHead}>
            <h2 id="labs-title" className={s.h2}>
              Laboratorios y simuladores
            </h2>
            <p className={s.sectionLead}>
              Cada laboratorio declara su modelo, sus supuestos y sus límites. Lo que se ve es un modelo, no una medición de un robot real.
            </p>
          </div>
          <div className={s.labs}>
            {LAB_AREAS.map((area) => {
              const items = labs.filter((l) => l.area === area);
              if (!items.length) return null;
              return (
                <div key={area} className={s.labGroup}>
                  <h3 className={s.labArea}>{LAB_AREA_LABELS[area]}</h3>
                  <ul className={s.labList}>
                    {items.map((l) => (
                      <li key={l.id}>{l.name}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className={s.section} aria-labelledby="priv-title">
          <div className={s.privacy}>
            <span className={s.roleIcon} aria-hidden="true">
              <Icon name="lock" size={24} />
            </span>
            <div>
              <h2 id="priv-title" className={s.h2}>
                Privacidad de los estudiantes
              </h2>
              <ul className={s.list}>
                <li>No hay registro público: las cuentas de estudiante las crea su coach.</li>
                <li>
                  De cada estudiante solo se guarda nombre, usuario, nivel educativo, rutas, equipo y avance. Sin correo ni fecha de nacimiento.
                </li>
                <li>Las evidencias se guardan en un almacén privado: solo las ven el estudiante y su coach.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className={s.closing} aria-labelledby="cierre-title">
          <h2 id="cierre-title" className={s.h2}>
            ¿Cómo entras?
          </h2>
          <nav className={s.doors} aria-label="Tipo de cuenta">
            <Link href="/ingresar/estudiante" className={s.door}>
              <span className={s.roleIcon} aria-hidden="true">
                <Icon name="robot" size={24} />
              </span>
              <span className={s.doorTitle}>Soy estudiante</span>
              <span className={s.doorText}>Con el usuario y la contraseña que te dio tu coach.</span>
            </Link>
            <Link href="/ingresar/coach" className={s.door}>
              <span className={s.roleIcon} aria-hidden="true">
                <Icon name="coach" size={24} />
              </span>
              <span className={s.doorTitle}>Soy coach</span>
              <span className={s.doorText}>Con el correo que autorizó la academia.</span>
            </Link>
          </nav>
        </section>
      </main>

      <footer className={s.foot}>
        <p>El contenido está en revisión por docentes. Si encuentras un error, avísale a tu coach.</p>
      </footer>
    </div>
  );
}
