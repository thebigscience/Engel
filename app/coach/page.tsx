import type { Metadata } from "next";
import { CoachBoard } from "@/components/coach/CoachBoard";
import { CoachLive } from "@/features/coach/CoachLive";
import { DemoNotice, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Panel del coach" };

export default function CoachPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Panel del coach"
        title="Equipos y evidencias"
        lead="Revisa tareas, evidencias y dominio por competencia. El dominio se basa en evidencias revisadas, no en clics ni tiempo."
      />
      <CoachLive />
      <DemoNotice>
        <strong>Datos sintéticos de demostración.</strong> Los equipos y alumnos (K-01, L-02…) son
        seudónimos inventados. No reflejan el progreso guardado en este navegador ni datos de alumnos
        reales. Con la cuenta en línea configurada, tus equipos reales aparecen arriba de este ejemplo.
      </DemoNotice>
      <CoachBoard />
    </div>
  );
}
