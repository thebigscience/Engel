"use client";
/**
 * En la arena Kids: dice qué robot se usa. Si el alumno ya armó el suyo en Mi robot, el robot
 * del tablero toma el color de su chasis y se resumen sus piezas; si no, se usa uno de práctica.
 * La arena de bloques no simula la electrónica: el resumen solo identifica el robot.
 */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CONTROLLERS } from "@/lib/builder/design";
import { complete, PARTS } from "@/lib/robot3d/kids-assembly";
import { useAvatarColor } from "../avatar";
import { useKidsRobot } from "./useKidsRobot";
import s from "./workshop.module.css";

export function ArenaWithKidsRobot({ children }: { children: ReactNode }) {
  const { robot, hydrated } = useKidsRobot();
  const color = useAvatarColor();
  const mine = hydrated && complete(robot);
  return (
    <div style={mine ? ({ "--k-robot": color.value } as CSSProperties) : undefined}>
      <p className={s.arenaBadge} role="status">
        {!hydrated
          ? "Buscando tu robot…"
          : mine
            ? `Usas tu robot: ${CONTROLLERS[robot.controller].name}, driver TB6612FNG y 2 sensores TCRT5000.`
            : `Usas el robot de práctica. Tu robot tiene ${robot.placed.length} de ${PARTS.length} piezas: `}
        {hydrated && !mine ? <Link href="/mi-robot">termínalo en Mi robot</Link> : null}
      </p>
      {children}
    </div>
  );
}
