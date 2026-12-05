import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import s from "./laboratorio.module.css";

export const metadata: Metadata = { title: "Laboratorio" };

/**
 * Laboratorio con lenguaje de instrumento: cada espacio se presenta con su «pantalla» (superficie
 * oscura de instrumentación, igual en los dos temas) y una vista esquemática de lo que se hace
 * ahí. Los dibujos son genéricos: una traza senoidal y una PWM, una pista vista desde arriba y
 * los símbolos normalizados de resistencia y LED; no representan datos ni piezas concretas.
 */
const SPACES: { href: string; name: string; what: string; when: string; screen: ReactNode; readout: string }[] = [
  {
    href: "/labs",
    name: "Laboratorios virtuales",
    what: "Electrónica, código y mecánica con modelos explícitos: cada uno declara sus unidades, supuestos y límites.",
    when: "Úsalos para experimentar con un concepto fuera de la lección.",
    readout: "Modelos con unidades",
    screen: (
      <>
        <path d="M8 46 C 28 14, 48 14, 68 46 S 108 78, 128 46 S 168 14, 188 46 S 228 78, 248 46" className={s.trace} />
        <path d="M8 74 H 40 V 58 H 72 V 74 H 104 V 58 H 136 V 74 H 168 V 58 H 200 V 74 H 248" className={s.trace2} />
      </>
    ),
  },
  {
    href: "/arena",
    name: "Simuladores de pista",
    what: "Seguidor de línea y laberinto con simulación real: el resultado depende de tu controlador y tu algoritmo.",
    when: "Úsalos para probar un robot completo y comparar intentos.",
    readout: "Simulación en tiempo real",
    screen: (
      <>
        <path d="M40 46 C 40 20, 90 18, 128 30 S 216 20, 220 46 S 190 78, 128 66 S 40 76, 40 46 Z" className={s.track} />
        <path d="M40 46 C 40 20, 90 18, 128 30" className={s.trace} />
        <circle cx="128" cy="30" r="6" className={s.dot} />
      </>
    ),
  },
  {
    href: "/biblioteca",
    name: "Atlas de componentes",
    what: "Cómo funciona cada componente, sus partes, conexiones, programación, calibración y errores frecuentes, con datos citados de su hoja de datos.",
    when: "Úsalo antes de conectar una pieza real.",
    readout: "Datos citados",
    screen: (
      <>
        <path d="M14 46 H 60 L 66 34 L 78 58 L 90 34 L 102 58 L 114 34 L 120 46 H 150" className={s.trace} />
        <path d="M150 46 H 168 M 168 32 V 60 L 192 46 Z M 192 32 V 60 M 192 46 H 242" className={s.trace2} />
        <path d="M184 28 L 194 18 M 192 18 H 194 V 20 M 194 34 L 204 24 M 202 24 H 204 V 26" className={s.trace2} />
      </>
    ),
  },
];

export default function LaboratoryPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Laboratorio"
        title="Experimenta, prueba y consulta"
        lead="Las lecciones ya incluyen los simuladores que necesitas en cada paso. Aquí los encuentras para practicar libremente."
      />
      <LearningMascot
        character="axel"
        state="analyzing"
        size={64}
        className={s.mentor}
        message="Antes de abrir un simulador, anota qué esperas medir. Comparar tu predicción con el resultado es la mitad del experimento."
      />
      <ul className={s.bench}>
        {SPACES.map((sp) => (
          <li key={sp.href}>
            <Link href={sp.href} className={s.instrument}>
              <span className={s.screen} aria-hidden="true">
                <svg viewBox="0 0 256 92" preserveAspectRatio="xMidYMid meet">
                  <defs>
                    <pattern id={`grid-${sp.href.slice(1)}`} width="16" height="16" patternUnits="userSpaceOnUse">
                      <path d="M16 0 H0 V16" className={s.grid} />
                    </pattern>
                  </defs>
                  <rect width="256" height="92" fill={`url(#grid-${sp.href.slice(1)})`} />
                  {sp.screen}
                </svg>
                <span className={s.readout}>{sp.readout}</span>
              </span>
              <span className={s.body}>
                <span className={s.name}>{sp.name}</span>
                <span className={s.what}>{sp.what}</span>
                <span className={s.when}>{sp.when}</span>
                <span className={s.open}>
                  Abrir
                  <Icon name="arrow-right" size={18} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
