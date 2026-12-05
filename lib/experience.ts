"use client";
/**
 * Experiencia activa del alumno: la ruta que eligió por última vez (Kids, Line o Maze).
 * Decide qué navegación principal se muestra: Kids tiene tres espacios (Inicio, Misiones,
 * Mi robot) y Engineering cuatro (Inicio, Aprender, Laboratorio, Mis proyectos).
 * Se guarda solo en este navegador; no es un dato personal.
 */
import { useSyncExternalStore } from "react";
import { ROUTE_IDS, isRouteId, type RouteId } from "@/content/routes";
import { emitStorageChange, readKey, subscribeStorage, writeKey } from "@/lib/storage";
import { EXPERIENCE_KEY } from "@/lib/experience-init";

export { EXPERIENCE_KEY };
export const DEFAULT_ROUTE: RouteId = "line";

export type Experience = "kids" | "engineering";

export function experienceOf(route: RouteId): Experience {
  return route === "kids" ? "kids" : "engineering";
}

export function readStoredRoute(): RouteId | null {
  const raw = readKey(EXPERIENCE_KEY);
  return isRouteId(raw) ? raw : null;
}

export function rememberRoute(route: RouteId): void {
  if (readKey(EXPERIENCE_KEY) === route) return;
  writeKey(EXPERIENCE_KEY, route);
  emitStorageChange();
}

/**
 * Ruta que corresponde a la página abierta. Las páginas propias de una ruta mandan; en las
 * compartidas (cuenta, atlas, laboratorio) se usa la última ruta elegida.
 */
export function routeForPath(pathname: string, search: string, stored: RouteId | null): RouteId {
  const ruta = new URLSearchParams(search).get("ruta");
  if (pathname === "/" && isRouteId(ruta)) return ruta;
  if (pathname.startsWith("/misiones") || pathname.startsWith("/mi-robot") || pathname.startsWith("/arena/kids")) return "kids";
  const academia = /^\/academia\/([^/]+)/.exec(pathname);
  if (academia && isRouteId(academia[1])) return academia[1];
  const lesson = /^\/lecciones\/([a-z]+)-/.exec(pathname);
  if (lesson && isRouteId(lesson[1])) return lesson[1];
  if (pathname.startsWith("/arena/linea")) return "line";
  if (pathname.startsWith("/arena/laberinto")) return "maze";
  // Páginas de Engineering (lecciones eng-/spec-, laboratorio, proyectos) nunca abren la vista Kids.
  const engineeringOnly = ["/lecciones/", "/laboratorio", "/labs", "/proyectos", "/robots", "/arena/linea", "/arena/laberinto"];
  if (stored === "kids" && engineeringOnly.some((p) => pathname.startsWith(p))) return DEFAULT_ROUTE;
  return stored ?? DEFAULT_ROUTE;
}

export function useStoredRoute(): RouteId | null {
  return useSyncExternalStore(subscribeStorage, readStoredRoute, () => null);
}

const readSearch = () => window.location.search;

/**
 * Consulta de la URL actual («?ruta=maze»). En el servidor y durante la hidratación vale «»;
 * justo después se lee la del navegador. Se vuelve a leer en cada render (cambio de página) y
 * cuando cambia la ruta guardada.
 */
export function useLocationSearch(): string {
  return useSyncExternalStore(subscribeStorage, readSearch, () => "");
}

export const ALL_ROUTES = ROUTE_IDS;
