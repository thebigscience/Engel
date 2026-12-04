import type { Metadata } from "next";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { MazeArena } from "@/features/arena/MazeArena";

export const metadata: Metadata = { title: "Arena Maze · laberinto" };

export default function MazeArenaPage() {
  return (
    <div className="page page--wide">
      <Breadcrumbs items={[{ label: "Arena", href: "/arena" }, { label: "Laberinto" }]} />
      <PageHeader
        title="Laberinto"
        lead="El robot no ve el laberinto completo: solo sabe si hay pared al frente y a los lados. Elige cómo decide y compara cuánto camina cada estrategia."
      />
      <MazeArena />
    </div>
  );
}
