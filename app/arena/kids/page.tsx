import type { Metadata } from "next";
import { Breadcrumbs, PageHeader } from "@/components/ui";
import { KidsBlocksArena } from "@/features/arena/KidsBlocksArena";
import { ArenaWithKidsRobot } from "@/features/kids/robot3d/ArenaRobotBadge";

export const metadata: Metadata = { title: "Arena Kids · bloques" };

export default function KidsArenaPage() {
  return (
    <div className="page page--wide">
      <Breadcrumbs items={[{ label: "Arena", href: "/arena" }, { label: "Bloques Kids" }]} />
      <PageHeader title="Lleva al robot a la bandera" lead="Toca los bloques para armar el programa y pulsa Ir." />
      <ArenaWithKidsRobot>
        <KidsBlocksArena />
      </ArenaWithKidsRobot>
    </div>
  );
}
