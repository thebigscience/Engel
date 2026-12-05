import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Ayuda" };

export default function HelpPage() {
  return (
    <div className="page page--narrow">
      <PageHeader title="Ayuda" lead="Dónde está cada cosa y qué hacer si te atoras." />

      <section className="card help-section" aria-labelledby="primaria">
        <h2 id="primaria" className="card__title">
          Primaria (Kids)
        </h2>
        <dl className="help-list">
          <div>
            <dt>Inicio</dt>
            <dd>Tu siguiente misión y el botón para empezarla.</dd>
          </div>
          <div>
            <dt>Misiones</dt>
            <dd>El mapa por capítulos. El capítulo actual aparece abierto.</dd>
          </div>
          <div>
            <dt>Mi robot</dt>
            <dd>Tu robot con las piezas que ganaste, la arena de bloques y tu bitácora.</dd>
          </div>
        </dl>
      </section>

      <section className="card help-section" aria-labelledby="secundaria">
        <h2 id="secundaria" className="card__title">
          Secundaria y preparatoria (Line y Maze)
        </h2>
        <dl className="help-list">
          <div>
            <dt>Inicio</dt>
            <dd>La siguiente lección de tu ruta y tu avance.</dd>
          </div>
          <div>
            <dt>Aprender</dt>
            <dd>Las unidades de la ruta con sus lecciones. Las especializaciones aparecen cuando avanzas.</dd>
          </div>
          <div>
            <dt>Laboratorio</dt>
            <dd>Laboratorios virtuales, simuladores de pista y el atlas de componentes.</dd>
          </div>
          <div>
            <dt>Mis proyectos</dt>
            <dd>El constructor de robots, tus pruebas en la arena y la bitácora de ingeniería.</dd>
          </div>
        </dl>
      </section>

      <section className="card help-section" aria-labelledby="atorado">
        <h2 id="atorado" className="card__title">
          Si te atoras
        </h2>
        <ul className="bullet-list">
          <li>Dentro de una lección, pide una pista: cada ejercicio tiene pistas graduales.</li>
          <li>Tu avance se guarda solo; al volver, la lección sigue donde la dejaste.</li>
          <li>Pregunta a tu coach. En esta versión no hay un tutor automático: las dudas las resuelve una persona.</li>
          <li>
            Para cambiar de ruta, ve al <Link href="/">inicio</Link> y elige Kids, Line o Maze.
          </li>
        </ul>
      </section>
    </div>
  );
}
