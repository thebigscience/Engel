import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Fredoka, IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Serif, Lexend } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { THEME_INIT_SCRIPT } from "@/components/shell/theme";
import { PREFS_INIT_SCRIPT } from "@/lib/preferences-init";
import { EXPERIENCE_INIT_SCRIPT } from "@/lib/experience-init";
import "./globals.css";

// Tipografía (licencia SIL OFL; next/font las aloja con el sitio, sin peticiones a terceros
// en tiempo de uso). Kids: Fredoka para títulos y Lexend para lectura, diseñada para reducir la
// carga visual de lectores principiantes. Engineering: IBM Plex Sans para interfaz, Plex Serif
// para la lectura de las lecciones (formato de libro de ciencia) y Plex Mono para datos y código.
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-kids-display", display: "swap", weight: ["500", "600", "700"] });
const lexend = Lexend({ subsets: ["latin"], variable: "--font-kids-body", display: "swap" });
const plexSans = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-eng-sans", display: "swap", weight: ["400", "500", "600", "700"] });
const plexSerif = IBM_Plex_Serif({ subsets: ["latin"], variable: "--font-eng-serif", display: "swap", weight: ["400", "500", "600"], style: ["normal", "italic"] });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-eng-mono", display: "swap", weight: ["400", "500", "600"] });

// El icono se declara por convención de archivo (app/icon.svg): Next.js emite
// <link rel="icon" href="/icon.svg?…" type="image/svg+xml" sizes="any">, así el
// navegador no pide /favicon.ico. No se repite en `icons` para evitar etiquetas duplicadas.
export const metadata: Metadata = {
  applicationName: "Robotics Academy",
  title: {
    default: "Robotics Academy",
    template: "%s · Robotics Academy",
  },
  description:
    "Academia de robótica para equipos RoboLine Kids, Rescue Line y Rescue Maze. Demo de fase 1 con datos sintéticos.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0f17" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning className={`${fredoka.variable} ${lexend.variable} ${plexSans.variable} ${plexSerif.variable} ${plexMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + PREFS_INIT_SCRIPT + EXPERIENCE_INIT_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
