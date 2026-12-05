"use client";
import { useEffect, useState } from "react";

/**
 * Sección visible ahora: la última cuyo título ya pasó el 30 % superior de la ventana. La usan
 * el índice del margen (escritorio) y el índice plegable de pantallas angostas.
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join("|");
  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (!list.length || typeof window === "undefined") return;
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = list[0] ?? null;
      for (const id of list) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.3) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [key]);
  // Al cambiar de paso, mientras no se mide, vale la primera sección.
  return active !== null && ids.includes(active) ? active : (ids[0] ?? null);
}
