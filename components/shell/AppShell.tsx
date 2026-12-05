"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark, Icon, type IconName } from "@/components/icons";
import { AutoSync } from "@/features/account/AutoSync";
import { ThemeToggle } from "@/components/shell/ThemeToggle";

interface NavLink {
  href: string;
  label: string;
  icon: IconName;
  children?: { href: string; label: string }[];
}

interface FutureModule {
  label: string;
  icon: IconName;
  phase: number;
}

const STUDENT_NAV: NavLink[] = [
  { href: "/", label: "Inicio", icon: "home" },
  { href: "/academia", label: "Academia", icon: "academy" },
  {
    href: "/labs",
    label: "Laboratorios",
    icon: "labs",
    children: [
      { href: "/labs?area=electronica", label: "Electrónica" },
      { href: "/labs?area=codigo", label: "Código" },
      { href: "/labs?area=mecanica", label: "Mecánica" },
    ],
  },
  {
    href: "/arena",
    label: "Arena",
    icon: "arena",
    children: [
      { href: "/arena/kids", label: "Bloques Kids" },
      { href: "/arena/linea", label: "Seguidor de línea" },
      { href: "/arena/laberinto", label: "Laberinto" },
    ],
  },
  { href: "/robots", label: "Mis robots", icon: "robot" },
  { href: "/biblioteca", label: "Biblioteca", icon: "library" },
];

const STUDENT_FUTURE: FutureModule[] = [{ label: "Portafolio", icon: "portfolio", phase: 5 }];

const COACH_NAV: NavLink[] = [{ href: "/coach", label: "Equipos y evidencias", icon: "coach" }];

const COACH_FUTURE: FutureModule[] = [
  { label: "Asignaciones", icon: "clipboard", phase: 2 },
  { label: "Rúbricas", icon: "check-circle", phase: 7 },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

const DESKTOP_QUERY = "(min-width: 1024px)";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isCoach = pathname === "/coach" || pathname.startsWith("/coach/");
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  const nav = isCoach ? COACH_NAV : STUDENT_NAV;
  const future = isCoach ? COACH_FUTURE : STUDENT_FUTURE;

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
    <div className="shell" data-drawer={open ? "open" : "closed"} data-mode={isCoach ? "coach" : "student"}>
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>

      <header className="topbar" inert={open ? true : undefined}>
        <Link href={isCoach ? "/coach" : "/"} className="brand" aria-label="Robotics Academy, inicio">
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
          <Link href={isCoach ? "/coach" : "/"} className="brand" onClick={close}>
            <BrandMark />
            <span className="brand__stack">
              <span className="brand__name">Robotics Academy</span>
              <span className="brand__sub">{isCoach ? "Panel del coach" : "Academia de robótica"}</span>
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

        <nav className="sidebar__nav">
          <p className="nav-heading">{isCoach ? "Coach" : "Aprender"}</p>
          <ul className="nav-list">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="nav-link"
                    aria-current={active ? "page" : undefined}
                    onClick={close}
                  >
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                  </Link>
                  {item.children ? (
                    <ul className="nav-sublist">
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <Link href={child.href} className="nav-sublink" onClick={close}>
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <p className="nav-heading" id="nav-proximos">
            Próximamente
          </p>
          <ul className="nav-list" aria-labelledby="nav-proximos">
            {future.map((item) => (
              <li key={item.label}>
                <span className="nav-link nav-link--future">
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  <span className="nav-phase">
                    <span className="visually-hidden">, no disponible hasta la </span>Fase {item.phase}
                  </span>
                </span>
              </li>
            ))}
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
              aria-current={isActive(pathname, "/coach") ? "page" : undefined}
              onClick={close}
            >
              <Icon name="coach" />
              <span>Panel del coach</span>
            </Link>
          )}
          <Link
            href="/cuenta"
            className="nav-link"
            aria-current={isActive(pathname, "/cuenta") ? "page" : undefined}
            onClick={close}
          >
            <Icon name="settings" />
            <span>Mi cuenta</span>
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
