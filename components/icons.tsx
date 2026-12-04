import type { ReactNode, SVGProps } from "react";

/**
 * Iconografía propia: trazos de 1.75 px sobre retícula de 24 px, extremos redondeados.
 * Decorativos por defecto (aria-hidden); el texto adyacente aporta el significado.
 */

export type IconName =
  | "home"
  | "academy"
  | "labs"
  | "robot"
  | "arena"
  | "library"
  | "portfolio"
  | "settings"
  | "coach"
  | "sun"
  | "moon"
  | "menu"
  | "close"
  | "arrow-right"
  | "arrow-left"
  | "lock"
  | "check"
  | "check-circle"
  | "circle-dashed"
  | "progress"
  | "bolt"
  | "code"
  | "gear"
  | "radar"
  | "clock"
  | "flag"
  | "alert"
  | "info"
  | "clipboard"
  | "grid"
  | "table"
  | "folder";

const paths: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5" />
      <path d="M6 9v10h12V9" />
      <path d="M10 19v-5h4v5" />
    </>
  ),
  academy: (
    <>
      <path d="M12 4 3 8.5l9 4.5 9-4.5L12 4Z" />
      <path d="M6.5 10.5v4.5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3v-4.5" />
      <path d="M21 8.5V14" />
    </>
  ),
  labs: (
    <>
      <path d="M9.5 3.5h5" />
      <path d="M10.5 3.5v5.2L5 18.2A1.5 1.5 0 0 0 6.3 20.5h11.4a1.5 1.5 0 0 0 1.3-2.3l-5.5-9.5V3.5" />
      <path d="M7.6 14h8.8" />
    </>
  ),
  robot: (
    <>
      <rect x="5" y="8" width="14" height="11" rx="2.5" />
      <path d="M12 8V4.5" />
      <circle cx="12" cy="4" r="1" />
      <circle cx="9.5" cy="13" r="1.2" />
      <circle cx="14.5" cy="13" r="1.2" />
      <path d="M3 12.5v3M21 12.5v3" />
    </>
  ),
  arena: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </>
  ),
  library: (
    <>
      <path d="M5 4.5h4v15H5zM10 4.5h4v15h-4z" />
      <path d="m15.2 5.3 3.8-1 3.1 14.4-3.9 1z" />
    </>
  ),
  portfolio: (
    <>
      <rect x="3.5" y="7" width="17" height="12.5" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3.5 12.5h17" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" />
    </>
  ),
  coach: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" />
      <circle cx="17" cy="9.5" r="2.3" />
      <path d="M16.3 14.4c2.3.2 3.8 1.8 4.2 4.1" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  moon: <path d="M19.5 14.6A7.5 7.5 0 0 1 9.4 4.5a7.5 7.5 0 1 0 10.1 10.1Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  "arrow-right": <path d="M5 12h14m-5-5 5 5-5 5" />,
  "arrow-left": <path d="M19 12H5m5-5-5 5 5 5" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.2 12.3 2.6 2.6 5-5.3" />
    </>
  ),
  "circle-dashed": (
    <path d="M12 3.5a8.5 8.5 0 0 1 3 .55M18.9 7a8.5 8.5 0 0 1 1.5 4M20 15.4a8.5 8.5 0 0 1-2.6 3.3M13.9 20.3a8.5 8.5 0 0 1-3.8 0M6.6 18.7A8.5 8.5 0 0 1 4 15.4M3.6 11A8.5 8.5 0 0 1 5.1 7M9 4.05a8.5 8.5 0 0 1 3-.55" />
  ),
  progress: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
    </>
  ),
  bolt: <path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12L13 3Z" />,
  code: <path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 5l-3 14" />,
  gear: (
    <>
      <circle cx="12" cy="12" r="2.6" />
      <path d="M10.4 3.5h3.2l.5 2.3 1.6.9 2.2-.8 1.6 2.8-1.7 1.6v1.8l1.7 1.6-1.6 2.8-2.2-.8-1.6.9-.5 2.3h-3.2l-.5-2.3-1.6-.9-2.2.8-1.6-2.8 1.7-1.6v-1.8L4.5 8.7l1.6-2.8 2.2.8 1.6-.9.5-2.3Z" />
    </>
  ),
  radar: (
    <>
      <path d="M12 12 18.5 5.5" />
      <path d="M20.5 12A8.5 8.5 0 1 1 12 3.5" />
      <path d="M16.5 12A4.5 4.5 0 1 1 12 7.5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  flag: (
    <>
      <path d="M5.5 21V4" />
      <path d="M5.5 4.5h11l-2 3.75 2 3.75h-11" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4 2.8 19.5h18.4L12 4Z" />
      <path d="M12 10v4M12 16.8v.2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8v.2" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5.5" y="5" width="13" height="15.5" rx="2" />
      <path d="M9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
      <path d="M9 11h6M9 15h4" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  table: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10" />
    </>
  ),
  folder: <path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />,
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
  label?: string;
}

export function Icon({ name, size = 20, label, className, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={["icon", className].filter(Boolean).join(" ")}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false" className="brand-mark">
      <rect x="1" y="1" width="30" height="30" rx="8" className="brand-mark__bg" />
      <path d="M9 21.5V12a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v9.5" className="brand-mark__line" />
      <path d="M7 21.5h18" className="brand-mark__line" />
      <circle cx="13" cy="14.5" r="1.6" className="brand-mark__dot" />
      <circle cx="19" cy="14.5" r="1.6" className="brand-mark__dot" />
      <path d="M16 9V6" className="brand-mark__line" />
    </svg>
  );
}
