import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { RobotBuilder } from "@/features/builder/RobotBuilder";

export const metadata: Metadata = { title: "Mis robots" };

export default function RobotsPage() {
  return (
    <div className="page page--wide">
      <PageHeader
        eyebrow="Mis robots"
        title="Constructor de robots"
        lead="Elige las piezas de un robot seguidor de línea. La revisión comprueba que sean compatibles con los datos de sus hojas y te da la lista de materiales, el cableado y las pruebas para armarlo por etapas."
      />
      <RobotBuilder />
    </div>
  );
}
