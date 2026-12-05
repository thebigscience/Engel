"use client";
/** Resumen de los robots guardados en el constructor (este navegador). */
import { useSyncExternalStore } from "react";
import { parseState, ROBOTS_KEY } from "@/lib/builder/robots";
import { readKey, subscribeStorage } from "@/lib/storage";

export function RobotsSummary() {
  const raw = useSyncExternalStore(subscribeStorage, () => readKey(ROBOTS_KEY), () => null);
  if (raw === null) return <>Todavía no guardas un diseño.</>;
  const state = parseState(raw);
  const n = state.robots.length;
  const tested = state.robots.reduce((a, r) => a + r.testsDone.length, 0);
  return (
    <>
      {n} {n === 1 ? "diseño guardado" : "diseños guardados"} · {tested} {tested === 1 ? "etapa probada" : "etapas probadas"} en el robot físico.
    </>
  );
}
