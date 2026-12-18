"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark, Icon, type IconName } from "@/components/icons";
import { AutoSync } from "@/features/account/AutoSync";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { DemoSwitcher } from "@/components/shell/DemoSwitcher";
import { SignOutButton } from "@/features/auth/SignOutButton";
import { useAccessMode } from "@/lib/access/use-access-mode";
import { KidsShell } from "@/components/shell/KidsShell";
import { ROUTES, type RouteId } from "@/content/routes";
import { experienceOf, rememberRoute, routeForPath, useLocationSearch, useStoredRoute } from "@/lib/experience";

interface NavLink {
  href: string;
  label: string;
  icon: IconName;
  /** Otras rutas que pertenecen a este espacio (para marcarlo como activo). */
  also?: string[];
}

/** Secundaria y preparatoria: cuatro espacios; las herramientas avanzadas viven dentro. */
function engineeringNav(route: RouteId): NavLink[] {
  return [
    { href: `/?ruta=${route}`, label: "Inicio", icon: "home" },
    { href: `/academia/${route}`, label: "Aprender", icon: "academy", also: ["/academia", "/lecciones/"] },
    { href: "/laboratorio", label: "Laboratorio", icon: "labs", also: ["/labs", "/arena", "/biblioteca"] },
    { href: "/proyectos", label: "Mis proyectos", icon: "folder", also: ["/robots"] },
  ];
}

const COACH_NAV: NavLink[] = [
  { href: "/coach", label: "Avance por equipo", icon: "coach" },
  { href: "/coach/analitica", label: "Analítica", icon: "progress" },
  { href: "/coach/evidencias", label: "Evidencias", icon: "clipboard" },
  { href: "/coach/revision", label: "Revisión de contenido", icon: "check" },
  { href: "/coach/estudiantes", label: "Mis estudiantes", icon: "table" },
  { href: "/coach/equipos", label: "Equipos", icon: "grid" },
];

function isActive(pathname: string, item: NavLink): boolean {
  const base = item.href.split("?")[0]!;
  if (base === "/") return pathname === "/";
  if (base === "/coach") return pathname === "/coach" || pathname === "/coach/demo";
  if (pathname === base || pathname.startsWith(`${base}/`)) return true;
  return (item.also ?? []).some((p) => (p.endsWith("/") || p.endsWith("-") ? pathname.startsWith(p) : pathname === p || pathname.startsWith(`${p}/`)));
}

function pathActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Shell del layout. El inicio («/») no lo usa: su ruta llega en `?ruta=` y solo la página la
 * conoce en el servidor, así que la propia página dibuja su shell con `HomeShell` (SCA-34). Si
 * el layout lo dibujara, el servidor no vería la consulta, pintaría Engineering y al hidratar
 * cambiaría a Kids.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // El inicio dibuja su propio shell; el acceso y la elección de ruta no tienen navegación.
  if (pathname === "/" || pathname === "/ingresar" || pathname.startsWith("/ingresar/") || pathname === "/elegir-ruta" || pathname === "/conoce") return <>{children}</>;
  return <RoutedShell pathname={pathname}>{children}</RoutedShell>;
}

/** Shell del inicio con la ruta que la página leyó de la URL en el servidor. */
export function HomeShell({ route, children }: { route: RouteId; children: ReactNode }) {
  return (
    <ShellFrame pathname="/" route={route}>
      {children}
    </ShellFrame>
  );
}

function RoutedShell({ pathname, children }: { pathname: string; children: ReactNode }) {
  const stored = useStoredRoute();
  const search = useLocationSearch();
  const route = routeForPath(pathname, search, stored);
  const isCoach = pathname === "/coach" || pathname.startsWith("/coach/");

  // Las páginas propias de una ruta la recuerdan para las páginas compartidas (cuenta, ayuda).
  // En «/» lo hace la propia página (RememberRoute), que conoce la ruta elegida en la URL.
  useEffect(() => {
    if (!isCoach && route !== stored) rememberRoute(route);
  }, [isCoach, route, stored]);

  return (
    <ShellFrame pathname={pathname} route={route}>
      {children}
    </ShellFrame>
  );
}

function ShellFrame({ pathname, route, children }: { pathname: string; route: RouteId; children: ReactNode }) {
  const isCoach = pathname === "/coach" || pathname.startsWith("/coach/");
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const kids = experienceOf(route) === "kids";
  const mode = useAccessMode();

  const nav = isCoach ? COACH_NAV : engineeringNav(route);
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

  // Primaria tiene su propio shell; durante una misión no hay navegación global.
  if (!isCoach && kids) {
    return (
      <KidsShell pathname={pathname} immersive={pathname.startsWith("/lecciones/")}>
        {children}
      </KidsShell>
    );
  }

  return (
    <div className="shell" data-drawer={open ? "open" : "closed"} data-mode={isCoach ? "coach" : "student"} data-experience={isCoach ? undefined : "engineering"}>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>

      <header className="topbar" inert={open ? true : undefined}>
        <Link href={home} className="brand" aria-label="Robotics Academy, inicio">
          <BrandMark size={26} />
          <span className="brand__name">Robotics Academy</span>
        </Link>
        {mode === "demo" ? <span className="badge badge--demo">Demo</span> : null}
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
          ) : null}
          <Link href="/ayuda" className="nav-link" aria-current={pathActive(pathname, "/ayuda") ? "page" : undefined} onClick={close}>
            <Icon name="info" />
            <span>Ayuda</span>
          </Link>
          <Link href="/cuenta" className="nav-link" aria-current={pathActive(pathname, "/cuenta") ? "page" : undefined} onClick={close}>
            <Icon name="settings" />
            <span>Mi cuenta y ajustes</span>
          </Link>
          <ThemeToggle />
          <DemoSwitcher current={isCoach ? null : route} coach={isCoach} onNavigate={close} />
          <SignOutButton />
          <AutoSync />
        </div>
      </aside>

      <main id="contenido" className="main" tabIndex={-1} inert={open ? true : undefined}>
        {children}
      </main>
    </div>
  );
}
