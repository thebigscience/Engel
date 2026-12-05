"use client";
/**
 * Color del robot del alumno (chasis). Módulo ligero, sin el catálogo de lecciones, para que la
 * arena y el taller lo usen sin descargar todo el contenido.
 */
import { useSyncExternalStore } from "react";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";

const AVATAR_KEY = "robotics-academy:kids:avatar-color:v1";

export const AVATAR_COLORS = [
  // `hex` es el mismo color para la vista 3D (WebGL no lee variables CSS).
  { id: "coral", label: "Coral", value: "var(--kids)", hex: "#ea580c" },
  { id: "azul", label: "Azul", value: "#60a5fa", hex: "#60a5fa" },
  { id: "verde", label: "Verde", value: "#4ade80", hex: "#4ade80" },
  { id: "morado", label: "Morado", value: "#c4b5fd", hex: "#c4b5fd" },
] as const;

export function useAvatarColor(): { id: string; value: string; hex: string; set: (id: string) => void } {
  const stored = useSyncExternalStore(
    subscribeStorage,
    () => readKey(AVATAR_KEY) ?? "coral",
    () => "coral",
  );
  const color = AVATAR_COLORS.find((c) => c.id === stored) ?? AVATAR_COLORS[0];
  return {
    id: color.id,
    value: color.value,
    hex: color.hex,
    set: (id) => {
      writeKey(AVATAR_KEY, id);
      emitStorageChange();
    },
  };
}
