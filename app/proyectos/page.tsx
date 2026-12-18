import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { EngineeringLog } from "@/features/projects/EngineeringLog";
import { MyEvidence } from "@/features/projects/MyEvidence";
import { RobotsSummary } from "@/features/projects/RobotsSummary";

export const metadata: Metadata = { title: "Mis proyectos" };

/** Las ilustraciones de Axel en cada espacio son temáticas (construir, probar y depurar) y decorativas. */
export default function ProjectsPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Mis proyectos"
        title="Tu robot, tus pruebas y tu bitácora"
        lead="Diseña el robot por etapas, pruébalo en la arena y registra cada prueba como un experimento."
      />
      <ul className="arena-list">
        <li>
          <Link href="/robots" className="arena-item">
            <LearningMascot character="axel" context="construccion" size={64} />
            <span className="arena-item__body">
              <span className="arena-item__name">Constructor de robots</span>
              <span className="arena-item__what">Elige piezas compatibles según sus hojas de datos y obtén la lista de materiales, el cableado y las pruebas por etapa.</span>
              <span className="arena-item__meta">
                <RobotsSummary />
              </span>
            </span>
            <Icon name="arrow-right" size={20} />
          </Link>
        </li>
        <li>
          <Link href="/arena" className="arena-item">
            <LearningMascot character="axel" context="pruebas" size={64} />
            <span className="arena-item__body">
              <span className="arena-item__name">Pruebas en la arena</span>
              <span className="arena-item__what">Corre tu controlador en el simulador de seguidor de línea o de laberinto y compara la telemetría entre intentos.</span>
              <span className="arena-item__meta">Tus intentos se guardan en este navegador.</span>
            </span>
            <Icon name="arrow-right" size={20} />
          </Link>
        </li>
      </ul>
      <EngineeringLog />
      <MyEvidence />
    </div>
  );
}
