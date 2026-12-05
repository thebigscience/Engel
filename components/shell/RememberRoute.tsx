"use client";
/**
 * Recuerda la ruta elegida en el inicio. Si se abre «/» sin ruta, lleva al inicio de la
 * última ruta elegida en este navegador (Kids, Line o Maze).
 */
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { RouteId } from "@/content/routes";
import { readStoredRoute, rememberRoute } from "@/lib/experience";

export function RememberRoute({ route, explicit }: { route: RouteId; explicit: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (explicit) {
      rememberRoute(route);
      return;
    }
    const stored = readStoredRoute();
    if (stored && stored !== route) router.replace(`/?ruta=${stored}`, { scroll: false });
  }, [explicit, route, router]);
  return null;
}
