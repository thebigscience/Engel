import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { GroupAnalytics } from "@/features/coach/GroupAnalytics";

export const metadata: Metadata = { title: "Analítica del grupo" };

export default function AnalyticsPage() {
  return (
    <div className="page page--wide">
      <PageHeader title="Analítica del grupo" lead="Quién necesita apoyo, qué ejercicios cuestan más y cómo avanza cada lección. Se calcula con lo que tus estudiantes resuelven, no con el tiempo frente a la pantalla." />
      <GroupAnalytics />
    </div>
  );
}
