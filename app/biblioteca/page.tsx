import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { firstParam } from "@/content/routes";
import { LibraryBrowser } from "@/features/library/LibraryBrowser";

export const metadata: Metadata = { title: "Atlas de componentes" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return (
    <div className="page">
      <PageHeader
        eyebrow="Atlas de componentes"
        title="Componentes con su hoja de datos"
        lead="Cada valor de una ficha cita el documento y la sección de donde sale. Lo que no se pudo verificar no se afirma: la ficha te dice que lo consultes en la hoja de datos."
      />
      <LibraryBrowser initialQuery={firstParam(q) ?? ""} />
    </div>
  );
}
