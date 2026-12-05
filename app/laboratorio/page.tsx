import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Laboratorio" };

const SPACES: { href: string; icon: IconName; name: string; what: string; when: string }[] = [
  {
    href: "/labs",
    icon: "labs",
    name: "Laboratorios virtuales",
    what: "Electrónica, código y mecánica con modelos explícitos: cada uno declara sus unidades, supuestos y límites.",
    when: "Úsalos para experimentar con un concepto fuera de la lección.",
  },
  {
    href: "/arena",
    icon: "radar",
    name: "Simuladores de pista",
    what: "Seguidor de línea y laberinto con simulación real: el resultado depende de tu controlador y tu algoritmo.",
    when: "Úsalos para probar un robot completo y comparar intentos.",
  },
  {
    href: "/biblioteca",
    icon: "library",
    name: "Atlas de componentes",
    what: "Cómo funciona cada componente, sus partes, conexiones, programación, calibración y errores frecuentes, con datos citados de su hoja de datos.",
    when: "Úsalo antes de conectar una pieza real.",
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
      <ul className="arena-list">
        {SPACES.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="arena-item">
              <Icon name={s.icon} size={22} />
              <span className="arena-item__body">
                <span className="arena-item__name">{s.name}</span>
                <span className="arena-item__what">{s.what}</span>
                <span className="arena-item__meta">{s.when}</span>
              </span>
              <Icon name="arrow-right" size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
