"use client";
/**
 * Modo de acceso visto desde el navegador. El proxy escribe la cookie ra_mode en cada respuesta;
 * no es un permiso (el servidor decide), solo sirve para mostrar u ocultar la demo y «Salir».
 * Antes de hidratar devuelve null para no pintar nada que luego cambie.
 */
import { useSyncExternalStore } from "react";
import { MODE_COOKIE, type AccessMode } from "./mode";

function read(): AccessMode | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${MODE_COOKIE}=(controlled|demo)`));
  return (m?.[1] as AccessMode | undefined) ?? "demo";
}

const noop = () => () => {};

export function useAccessMode(): AccessMode | null {
  return useSyncExternalStore(noop, read, () => null);
}
