"use client";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { useAccessMode } from "@/lib/access/use-access-mode";
import { postJson } from "./post";

/** «Salir»: solo con acceso controlado (en la demo no hay sesión que cerrar). */
export function SignOutButton({ className = "nav-link" }: { className?: string }) {
  const mode = useAccessMode();
  const [busy, setBusy] = useState(false);
  if (mode !== "controlled") return null;
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await postJson("/api/auth/salir", {});
        // Navegación completa a propósito: el proxy vuelve a leer las cookies de sesión.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/ingresar");
      }}
    >
      <Icon name="arrow-left" />
      <span>{busy ? "Saliendo…" : "Salir"}</span>
    </button>
  );
}
