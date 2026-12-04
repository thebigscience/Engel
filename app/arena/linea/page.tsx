import type { Metadata } from "next";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { LineArena } from "@/features/arena/LineArena";

export const metadata: Metadata = { title: "Arena Line · seguidor de línea" };

export default function LineArenaPage() {
  return (
    <div className="page page--wide">
      <Breadcrumbs items={[{ label: "Arena", href: "/arena" }, { label: "Seguidor de línea" }]} />
      <PageHeader
        title="Seguidor de línea"
        lead="Ajusta el controlador y observa cómo el robot sigue la cinta. La simulación calcula sensores, control, motores y adherencia cada 10 ms; nada está animado de antemano."
      />
      <LineArena />
    </div>
  );
}
