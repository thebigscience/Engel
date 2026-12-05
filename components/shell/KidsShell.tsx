"use client";
/**
 * Shell de primaria. Tres destinos (Inicio, Misiones, Mi robot) como pestañas grandes: arriba
 * en pantallas anchas y abajo en teléfonos, al alcance del pulgar. Ayuda, ajustes y el modo
 * demostración viven en «Más», fuera de la vista principal. No hay opciones administrativas.
 *
 * Durante una misión (`immersive`) el shell no dibuja navegación: el reproductor Kids muestra
 * solo «Salir», el avance discreto y la acción siguiente.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { DemoSwitcher } from "@/components/shell/DemoSwitcher";
import { SignOutButton } from "@/features/auth/SignOutButton";
import { AutoSync } from "@/features/account/AutoSync";
import s from "./kids-shell.module.css";

interface Tab {
  href: string;
  label: string;
  icon: IconName;
  match: (pathname: string) => boolean;
}

export const KIDS_TABS: Tab[] = [
  { href: "/?ruta=kids", label: "Inicio", icon: "home", match: (p) => p === "/" },
  { href: "/misiones", label: "Misiones", icon: "flag", match: (p) => p.startsWith("/misiones") || p.startsWith("/academia/kids") },
  { href: "/mi-robot", label: "Mi robot", icon: "robot", match: (p) => p.startsWith("/mi-robot") || p.startsWith("/arena/kids") },
];

export function KidsShell({ pathname, immersive, children }: { pathname: string; immersive: boolean; children: ReactNode }) {
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!more) return;
    const button = moreRef.current;
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMore(false);
    }
    function onClick(e: MouseEvent) {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !button?.contains(t)) setMore(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
      button?.focus();
    };
  }, [more]);

  if (immersive) {
    return (
      <div className={`shell ${s.shell}`} data-experience="kids" data-mode="student" data-immersive="true" data-drawer="closed">
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <main id="contenido" className={s.mainImmersive} tabIndex={-1}>
          {children}
        </main>
        <AutoSync />
      </div>
    );
  }

  const close = () => setMore(false);
  const tabs = (
    <ul className={s.tabList}>
      {KIDS_TABS.map((t) => {
        const active = t.match(pathname);
        return (
          <li key={t.href}>
            <Link href={t.href} className={s.tab} aria-current={active ? "page" : undefined}>
              <span className={s.tabIcon} aria-hidden="true">
                <Icon name={t.icon} />
              </span>
              <span>{t.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className={`shell ${s.shell}`} data-experience="kids" data-mode="student" data-drawer="closed">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <header className={s.top}>
        {/* El nombre accesible es el texto visible («Robotics Academy Kids») más «inicio» oculto. */}
        <Link href="/?ruta=kids" className={s.brand}>
          <KidsMark />
          <span className={s.brandText}>
            <span className={s.brandName}>Robotics Academy</span>{" "}
            <span className={s.brandSub}>Kids</span>
            <span className="visually-hidden">, inicio</span>
          </span>
        </Link>
        <nav className={s.topNav} aria-label="Navegación principal">
          {tabs}
        </nav>
        <div className={s.moreWrap}>
          <button
            ref={moreRef}
            type="button"
            className={s.moreBtn}
            aria-expanded={more}
            aria-controls="kids-mas"
            onClick={() => setMore((v) => !v)}
          >
            <Icon name="menu" />
            <span>Más</span>
          </button>
          {more ? (
            <div ref={panelRef} id="kids-mas" className={s.morePanel} role="dialog" aria-label="Más opciones">
              <ul className={s.moreList}>
                <li>
                  <Link href="/ayuda" onClick={close}>
                    <Icon name="info" />
                    Ayuda
                  </Link>
                </li>
                <li>
                  <Link href="/cuenta" onClick={close}>
                    <Icon name="settings" />
                    Ajustes
                  </Link>
                </li>
                <li>
                  <ThemeToggle />
                </li>
                <li>
                  <SignOutButton className="kids-signout" />
                </li>
              </ul>
              <DemoSwitcher current="kids" onNavigate={close} />
            </div>
          ) : null}
        </div>
      </header>

      <main id="contenido" className={s.main} tabIndex={-1}>
        {children}
      </main>

      <nav className={s.bottomNav} aria-label="Navegación principal (inferior)">
        {tabs}
      </nav>
      <AutoSync />
    </div>
  );
}

/** Marca de Kids: una pista curva con un punto, el mismo trazo que el logotipo general. */
function KidsMark() {
  return (
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" className={s.mark}>
      <rect x="2" y="2" width="36" height="36" rx="12" fill="var(--k-sun)" />
      <path d="M9 27c6-12 16 4 22-10" fill="none" stroke="var(--k-ink)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="31" cy="17" r="4" fill="var(--action)" stroke="var(--k-ink)" strokeWidth="2" />
    </svg>
  );
}
