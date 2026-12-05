import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { CoachLive } from "@/features/coach/CoachLive";

export const metadata: Metadata = { title: "Panel del coach" };

/**
 * Equipos reales del coach (SCA-16). Esta página nunca muestra datos sintéticos: el ejemplo vive
 * en /coach/demo y aquí solo se enlaza cuando no hay una cuenta con sesión.
 */
export default function CoachPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Panel del coach"
        title="Equipos y evidencias"
        lead="Revisa tareas, evidencias y dominio por competencia. El dominio se basa en evidencias revisadas, no en clics ni tiempo."
      />
      <CoachLive />
    </div>
  );
}
