import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { TeamsPanel } from "@/features/coach/students/TeamsPanel";

export const metadata: Metadata = { title: "Equipos" };

export default function TeamsPage() {
  return (
    <div className="page page--wide">
      <PageHeader title="Equipos" lead="Agrupa a tus estudiantes por categoría, asígnalos en bloque y habilita contenido adicional para todo el equipo." />
      <TeamsPanel />
    </div>
  );
}
