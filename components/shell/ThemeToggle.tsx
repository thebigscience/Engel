"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { THEME_EVENT, THEME_STORAGE_KEY, type Theme } from "@/components/shell/theme";

function subscribe(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): Theme | null {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === "light" || explicit === "dark") return explicit;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getServerSnapshot(): Theme | null {
  return null;
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle() {
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Almacenamiento no disponible (modo privado): el cambio dura la sesión.
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      disabled={theme === null}
      aria-label={theme === null ? "Cambiar tema" : `Cambiar a tema ${next === "dark" ? "oscuro" : "claro"}`}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
      <span className="theme-toggle__text">
        {theme === null ? "Tema" : next === "dark" ? "Tema oscuro" : "Tema claro"}
      </span>
    </button>
  );
}
