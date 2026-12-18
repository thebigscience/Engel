import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { EvidenceReview } from "@/features/coach/EvidenceReview";

export const metadata: Metadata = { title: "Evidencias" };

export default function EvidencePage() {
  return (
    <div className="page page--wide">
      <PageHeader title="Evidencias" lead="Fotos, videos y archivos que suben tus estudiantes. Revísalos con la rúbrica y deja un comentario: el estudiante lo lee en «Mis proyectos»." />
      <EvidenceReview />
    </div>
  );
}
