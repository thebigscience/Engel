import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { THEME_INIT_SCRIPT } from "@/components/shell/theme";
import { PREFS_INIT_SCRIPT } from "@/lib/preferences-init";
import "./globals.css";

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
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + PREFS_INIT_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
