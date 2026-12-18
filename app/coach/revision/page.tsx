import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ContentReview } from "@/features/coach/ContentReview";

export const metadata: Metadata = { title: "Revisión de contenido" };

export default function ContentReviewPage() {
  return (
    <div className="page page--wide">
      <PageHeader
        title="Revisión de contenido"
        lead="Abre cada lección, revísala con la lista de comprobación y deja tu veredicto. Ninguna lección cuenta como revisada hasta que una persona la revisa aquí."
      />
      <ContentReview />
    </div>
  );
}
