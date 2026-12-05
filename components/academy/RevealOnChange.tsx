"use client";

import { useEffect, useRef } from "react";

/**
 * Cuando cambia `token` (p. ej. la unidad seleccionada), desplaza hasta el panel
 * `targetId` solo si no está a la vista. En escritorio el panel es fijo y no se mueve;
 * en móvil, el detalle queda bajo la lista y así el cambio es visible.
 */
export function RevealOnChange({ targetId, token }: { targetId: string; token: string }) {
  const previous = useRef(token);

  useEffect(() => {
    if (previous.current === token) return;
    previous.current = token;
    const el = document.getElementById(targetId);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const visible = rect.top >= 0 && rect.top < window.innerHeight * 0.5;
    if (!visible) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
      el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }, [targetId, token]);

  return null;
}
