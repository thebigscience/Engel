"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark, Icon, type IconName } from "@/components/icons";
import { AutoSync } from "@/features/account/AutoSync";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { ROUTES, type RouteId } from "@/content/routes";
import { experienceOf, rememberRoute, routeForPath, useLocationSearch, useStoredRoute } from "@/lib/experience";

interface NavLink {
  href: string;
  label: string;
  icon: IconName;
  /** Otras rutas que pertenecen a este espacio (para marcarlo como activo). */
  also?: string[];
}

/** Primaria: tres espacios. Simuladores, ejercicios y bitácora viven dentro de ellos. */
const KIDS_NAV: NavLink[] = [
  { href: "/?ruta=kids", label: "Inicio", icon: "home" },
  { href: "/misiones", label: "Misiones", icon: "flag", also: ["/academia/kids", "/lecciones/kids-"] },
  { href: "/mi-robot", label: "Mi robot", icon: "robot", also: ["/arena/kids"] },
];

/** Secundaria y preparatoria: cuatro espacios; las herramientas avanzadas viven dentro. */
function engineeringNav(route: RouteId): NavLink[] {
  return [
    { href: `/?ruta=${route}`, label: "Inicio", icon: "home" },
    { href: `/academia/${route}`, label: "Aprender", icon: "academy", also: ["/academia", "/lecciones/"] },
    { href: "/laboratorio", label: "Laboratorio", icon: "labs", also: ["/labs", "/arena", "/biblioteca"] },
    { href: "/proyectos", label: "Mis proyectos", icon: "folder", also: ["/robots"] },
  ];
}

const COACH_NAV: NavLink[] = [{ href: "/coach", label: "Equipos y evidencias", icon: "coach" }];

function isActive(pathname: string, item: NavLink): boolean {
  const base = item.href.split("?")[0]!;
  if (base === "/") return pathname === "/";
  if (pathname === base || pathname.startsWith(`${base}/`)) return true;
  return (item.also ?? []).some((p) => (p.endsWith("/") || p.endsWith("-") ? pathname.startsWith(p) : pathname === p || pathname.startsWith(`${p}/`)));
}

function pathActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const DESKTOP_QUERY = "(min-width: 1024px)";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isCoach = pathname === "/coach" || pathname.startsWith("/coach/");
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const stored = useStoredRoute();
  const search = useLocationSearch();
  const route = routeForPath(pathname, search, stored);
  const kids = experienceOf(route) === "kids";

  // Las páginas propias de una ruta la recuerdan para las páginas compartidas (cuenta, ayuda).
  // En «/» lo hace la propia página (RememberRoute), que conoce la ruta elegida en la URL: si
  // el shell lo hiciera aquí podría sobrescribir esa elección con la ruta anterior.
  useEffect(() => {
    if (!isCoach && pathname !== "/" && route !== stored) rememberRoute(route);
  }, [isCoach, pathname, route, stored]);

  const nav = isCoach ? COACH_NAV : kids ? KIDS_NAV : engineeringNav(route);
  const home = isCoach ? "/coach" : `/?ruta=${route}`;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const menuButton = menuRef.current;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    const media = window.matchMedia(DESKTOP_QUERY);
    function onMedia(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }

    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onMedia);
    return () => {
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onMedia);
      menuButton?.focus();
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="shell" data-drawer={open ? "open" : "closed"} data-mode={isCoach ? "coach" : "student"} data-experience={isCoach ? undefined : kids ? "kids" : "engineering"}>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>

      <header className="topbar" inert={open ? true : undefined}>
        <Link href={home} className="brand" aria-label="Robotics Academy, inicio">
          <BrandMark size={26} />
          <span className="brand__name">Robotics Academy</span>
        </Link>
        <span className="badge badge--demo">Demo</span>
        <button
          ref={menuRef}
          type="button"
          className="icon-button topbar__menu"
          aria-label="Abrir menú"
          aria-expanded={open}
          aria-controls="navegacion"
          onClick={() => setOpen(true)}
        >
          <Icon name="menu" />
        </button>
      </header>

      <div className="drawer-backdrop" onClick={close} aria-hidden="true" />

      <aside
        id="navegacion"
        className="sidebar"
        aria-label={isCoach ? "Navegación del coach" : "Navegación principal"}
      >
        <div className="sidebar__head">
          <Link href={home} className="brand" onClick={close}>
            <BrandMark />
            <span className="brand__stack">
              <span className="brand__name">Robotics Academy</span>
              <span className="brand__sub">{isCoach ? "Panel del coach" : ROUTES[route].name}</span>
            </span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            className="icon-button sidebar__close"
            aria-label="Cerrar menú"
            onClick={close}
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label={isCoach ? "Coach" : "Espacios"}>
          <ul className="nav-list">
            {nav.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link href={item.href} className="nav-link" aria-current={active ? "page" : undefined} onClick={close}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__foot">
          {isCoach ? (
            <Link href="/" className="nav-link" onClick={close}>
              <Icon name="arrow-left" />
              <span>Vista de alumno</span>
            </Link>
          ) : (
            <Link
              href="/coach"
              className="nav-link"
              aria-current={pathActive(pathname, "/coach") ? "page" : undefined}
              onClick={close}
            >
              <Icon name="coach" />
              <span>Panel del coach</span>
            </Link>
          )}
          <Link href="/ayuda" className="nav-link" aria-current={pathActive(pathname, "/ayuda") ? "page" : undefined} onClick={close}>
            <Icon name="info" />
            <span>Ayuda</span>
          </Link>
          <Link href="/cuenta" className="nav-link" aria-current={pathActive(pathname, "/cuenta") ? "page" : undefined} onClick={close}>
            <Icon name="settings" />
            <span>Mi cuenta y ajustes</span>
          </Link>
          <ThemeToggle />
          <AutoSync />
        </div>
      </aside>

      <main id="contenido" className="main" tabIndex={-1} inert={open ? true : undefined}>
        {children}
      </main>
    </div>
  );
}
