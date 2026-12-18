import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/icons";
import { LAB_AREA_LABELS, LAB_AREAS } from "@/content/labs";
import { ROUTES, ROUTE_IDS, type RouteId } from "@/content/routes";
import { mascotAsset } from "@/lib/mascot/registry";
import { availableLabs, routeStats, TOTAL_LESSONS } from "@/lib/meta/catalog-stats";
import s from "./conoce.module.css";

export const metadata: Metadata = {
  title: "Conoce la plataforma",
  description: "Academia de robótica para equipos de RoboLine Kids, Rescue Line y Rescue Maze: lecciones, simuladores, laboratorios y panel del coach.",
};

/**
 * Página pública (F1-LAND): explica el producto a quien aún no tiene cuenta y lleva a ingresar.
 * Sin datos de alumnos ni cifras escritas a mano: todo sale del contenido publicado.
 */
const CONCEPTS = 399;

const MASCOT: Record<RouteId, { character: "engel" | "axel"; label: string }> = {
  kids: { character: "engel", label: "Engel" },
  line: { character: "axel", label: "Axel" },
  maze: { character: "axel", label: "Axel" },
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

export default function ConocePage() {
  const engel = mascotAsset("engel", "poses", "saludando");
  const axel = mascotAsset("axel", "poses", "presentando");
  const labs = availableLabs();
  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link href="/conoce" className={s.brand}>
          <BrandMark size={28} />
          <span>Robotics Academy</span>
        </Link>
        <nav aria-label="Página" className={s.topNav}>
          <a href="#rutas">Rutas</a>
          <a href="#como">Cómo se aprende</a>
          <Link href="/ayuda">Ayuda</Link>
          <Link href="/ingresar" className={s.topCta}>
            Entrar
          </Link>
        </nav>
      </header>

      <main id="contenido">
        <section className={s.hero} aria-labelledby="hero-title">
          <div className={s.heroText}>
            <h1 id="hero-title" className={s.title}>
              Robótica de competencia, aprendida paso a paso
            </h1>
            <p className={s.lead}>
              Una academia en línea para equipos de RoboLine Kids, Rescue Line y Rescue Maze. Cada estudiante avanza con lecciones cortas,
              simuladores y laboratorios virtuales. Su coach crea la cuenta y decide qué rutas abre.
            </p>
            <p className={s.facts}>
              {TOTAL_LESSONS} lecciones, {CONCEPTS} conceptos de la matriz curricular y {labs.length} laboratorios virtuales.
            </p>
            <div className={s.actions}>
              <Link href="/ingresar" className={s.primary}>
                Entrar
              </Link>
              <a href="#rutas" className={s.secondary}>
                Ver las rutas
              </a>
            </div>
          </div>
          <figure className={s.duo}>
            <div className={s.duoArt}>
              {engel ? <Image src={engel.src} width={engel.width} height={engel.height} alt="Engel saludando" className={s.engel} /> : null}
              {axel ? <Image src={axel.src} width={axel.width} height={axel.height} alt="Axel presentando" className={s.axel} /> : null}
              <svg className={s.track} viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 26 C 90 6, 160 38, 240 20 S 360 10, 400 22" />
              </svg>
            </div>
            <figcaption className={s.caption}>Engel acompaña a primaria. Axel, a secundaria y preparatoria.</figcaption>
          </figure>
        </section>

        <section id="rutas" className={s.section} aria-labelledby="rutas-title">
          <h2 id="rutas-title" className={s.h2}>
            Tres rutas, de primaria a preparatoria
          </h2>
          <div className={s.routes}>
            {ROUTE_IDS.map((id) => {
              const r = ROUTES[id];
              const st = routeStats(id);
              const m = mascotAsset(MASCOT[id].character, "expresiones", id === "kids" ? "alegre" : "concentrado");
              const units = r.units.filter((u) => !u.specialization).map((u) => u.title);
              return (
                <article key={id} className={s.route} data-route={id} aria-labelledby={`ruta-${id}`}>
                  <div className={s.routeHead}>
                    <div>
                      <h3 id={`ruta-${id}`} className={s.routeName}>
                        {r.name}
                      </h3>
                      <p className={s.audience}>{r.audience}</p>
                    </div>
                    {m ? <Image src={m.src} width={m.width} height={m.height} alt="" className={s.routeMascot} /> : null}
                  </div>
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
                  <p className={s.unitsLabel}>Unidades</p>
                  <ul className={s.units}>
                    {units.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <p className={s.note}>
            Rescue Line y Rescue Maze comparten fundamentos y especializaciones. Las duraciones son estimaciones del contenido; cada grupo
            avanza a su ritmo.
          </p>
        </section>

        <section id="como" className={s.section} aria-labelledby="como-title">
          <h2 id="como-title" className={s.h2}>
            Cómo se aprende
          </h2>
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
          <h2 id="roles-title" className={s.h2}>
            Quién hace qué
          </h2>
          <div className={s.roles}>
            <div>
              <h3 className={s.h3}>Estudiante</h3>
              <ul className={s.list}>
                <li>Entra con el usuario y la contraseña de su ficha. No necesita correo.</li>
                <li>Ve solo las rutas que su coach le abrió.</li>
                <li>Su avance se guarda solo y lo retoma en cualquier computadora.</li>
                <li>Sube fotos y archivos de su robot como evidencia para su coach.</li>
              </ul>
            </div>
            <div>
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
          <h2 id="labs-title" className={s.h2}>
            Laboratorios y simuladores
          </h2>
          <p className={s.sectionLead}>
            Cada laboratorio declara su modelo, sus supuestos y sus límites. Lo que se ve es un modelo, no una medición del robot real.
          </p>
          <div className={s.labs}>
            {LAB_AREAS.map((area) => {
              const items = labs.filter((l) => l.area === area);
              if (!items.length) return null;
              return (
                <div key={area}>
                  <h3 className={s.h3}>{LAB_AREA_LABELS[area]}</h3>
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
          <h2 id="priv-title" className={s.h2}>
            Privacidad de los estudiantes
          </h2>
          <ul className={s.list}>
            <li>No hay registro público: las cuentas de estudiante las crea su coach.</li>
            <li>De cada estudiante solo se guarda nombre, usuario, nivel educativo, rutas, equipo y avance. Sin correo ni fecha de nacimiento.</li>
            <li>Las evidencias se guardan en un almacén privado: solo las ven el estudiante y su coach.</li>
          </ul>
        </section>

        <section className={s.closing} aria-labelledby="cierre-title">
          <h2 id="cierre-title" className={s.h2}>
            ¿Ya tienes cuenta?
          </h2>
          <p className={s.sectionLead}>
            Si eres estudiante, entra con tu ficha. Si coordinas un equipo, el administrador de la plataforma autoriza tu correo de coach.
          </p>
          <Link href="/ingresar" className={s.primary}>
            Entrar
          </Link>
        </section>
      </main>

      <footer className={s.foot}>
        <p>El contenido está en revisión por docentes. Si encuentras un error, avísale a tu coach.</p>
      </footer>
    </div>
  );
}
