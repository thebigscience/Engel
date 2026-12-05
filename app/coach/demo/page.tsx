import type { Metadata } from "next";
import Link from "next/link";
import { CoachBoard } from "@/components/coach/CoachBoard";
import { DemoNotice, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Panel del coach · demostración" };

/**
 * Tablero con datos sintéticos (SCA-16). Vive en su propia página: nunca se dibuja junto a los
 * equipos de una cuenta real, que están en /coach.
 */
export default function CoachDemoPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Demostración con datos inventados"
        title="Así se ve el panel de un equipo"
        lead="Tareas, evidencias y dominio por competencia de un equipo de ejemplo. El dominio se basa en evidencias revisadas, no en clics ni tiempo."
      />
      <DemoNotice>
        <strong>Datos sintéticos de demostración.</strong> Los equipos y alumnos (K-01, L-02…) son seudónimos inventados. No reflejan
        el progreso de nadie. Tus equipos reales están en <Link href="/coach">Equipos y evidencias</Link>.
      </DemoNotice>
      <CoachBoard />
    </div>
  );
}
