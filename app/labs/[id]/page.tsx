import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { LAB_PAGES } from "@/content/lab-pages";
import { LabRunner } from "@/features/labs/registry";

export function generateStaticParams() {
  return LAB_PAGES.map((p) => ({ id: p.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: LAB_PAGES.find((p) => p.id === id)?.title ?? "Laboratorio" };
}

export default async function LabPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lab = LAB_PAGES.find((p) => p.id === id);
  if (!lab) notFound();
  return (
    <div className="page page--wide">
      <Breadcrumbs items={[{ label: "Laboratorios", href: "/labs" }, { label: lab.title }]} />
      <PageHeader title={lab.title} lead={lab.lead} />
      {/* Primero el laboratorio: se viene a experimentar. El modelo queda después, como referencia. */}
      <LabRunner id={lab.id} />
      <section className="lab-theory" aria-labelledby="modelo">
        <h2 id="modelo" className="section-heading">
          El modelo
        </h2>
        <p className="lab-theory__formula mono">{lab.formula}</p>
        <p>
          <strong>De dónde sale.</strong> {lab.origin}
        </p>
        <table className="data-table">
          <caption className="visually-hidden">Variables del modelo</caption>
          <thead>
            <tr>
              <th scope="col">Símbolo</th>
              <th scope="col">Significado</th>
              <th scope="col">Unidad</th>
            </tr>
          </thead>
          <tbody>
            {lab.variables.map((v) => (
              <tr key={v.symbol}>
                <th scope="row" className="mono">
                  {v.symbol}
                </th>
                <td>{v.meaning}</td>
                <td className="mono">{v.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <details className="lab-limits">
        <summary>Supuestos y límites del modelo</summary>
        <ul>
          {lab.limits.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="muted small">
          Implementación: <code>{lab.source}</code>, con pruebas unitarias.
        </p>
      </details>
    </div>
  );
}
