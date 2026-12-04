/**
 * Chispa: robot personal del alumno Kids. Cada misión superada le añade una pieza real
 * (cuerpo, ojos LED, antena…). Las piezas aún no ganadas se dibujan como plano punteado,
 * para que el alumno vea qué le falta construir. Personaje y dibujo originales.
 */
import type { RobotPart } from "@/lib/lessons/types";

interface ChispaProps {
  parts: readonly RobotPart[];
  /** Fuerza el estado de los ojos (por defecto: encendidos si tiene la pieza "eyes"). */
  eyesLit?: boolean;
  wave?: boolean;
  size?: number;
  title?: string;
  /** Color del cuerpo elegido por el alumno (avatar). */
  color?: string;
}

const INK = "var(--ill-ink)";
const BLUEPRINT = { fill: "none", stroke: "var(--ill-soft)", strokeWidth: 2, strokeDasharray: "5 5" } as const;
const SOLID = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;

export function Chispa({ parts, eyesLit, wave = false, size = 200, title, color = "var(--kids)" }: ChispaProps) {
  const has = (p: RobotPart) => parts.includes(p);
  const lit = eyesLit ?? has("eyes");

  return (
    <svg
      viewBox="0 0 200 220"
      width={size}
      height={(size * 220) / 200}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className="chispa"
    >
      {/* Antena con LED protegido */}
      {has("antenna") ? (
        <g>
          <path d="M100 46V20" {...SOLID} fill="none" />
          <circle cx="100" cy="16" r="12" fill="var(--ill-led)" opacity="0.3" />
          <circle cx="100" cy="16" r="6" fill="var(--ill-led)" stroke={INK} strokeWidth={2} />
        </g>
      ) : (
        <g {...BLUEPRINT}>
          <path d="M100 46V22" />
          <circle cx="100" cy="16" r="6" />
        </g>
      )}

      {/* Cabeza */}
      {has("body") ? (
        <rect x="46" y="46" width="108" height="70" rx="18" fill="var(--surface)" {...SOLID} />
      ) : (
        <rect x="46" y="46" width="108" height="70" rx="18" {...BLUEPRINT} />
      )}

      {/* Ojos LED */}
      <g>
        {lit ? (
          <>
            <circle cx="78" cy="80" r="17" fill="var(--ill-led)" opacity="0.3" />
            <circle cx="122" cy="80" r="17" fill="var(--ill-led)" opacity="0.3" />
          </>
        ) : null}
        <circle cx="78" cy="80" r="10" fill={lit ? "var(--ill-led)" : "var(--ill-part)"} stroke={INK} strokeWidth={2.5} />
        <circle cx="122" cy="80" r="10" fill={lit ? "var(--ill-led)" : "var(--ill-part)"} stroke={INK} strokeWidth={2.5} />
      </g>
      <path d="M88 102q12 7 24 0" fill="none" {...SOLID} />

      {/* Cuerpo */}
      {has("body") ? (
        <g>
          <rect x="56" y="122" width="88" height="62" rx="14" fill={color} {...SOLID} />
          <rect x="80" y="136" width="40" height="26" rx="5" fill="var(--ill-board)" stroke={INK} strokeWidth={2} />
          <circle cx="92" cy="149" r="3" fill={INK} />
          <circle cx="108" cy="149" r="3" fill={INK} />
        </g>
      ) : (
        <rect x="56" y="122" width="88" height="62" rx="14" {...BLUEPRINT} />
      )}

      {/* Brazos */}
      {has("body") ? (
        <g fill="none" {...SOLID}>
          <path d="M56 140q-18 4-22 22" />
          <path d={wave ? "M144 140q20-6 22-30" : "M144 140q18 4 22 22"} />
        </g>
      ) : null}

      {/* Sensores de línea */}
      {has("sensors") ? (
        <g>
          <rect x="74" y="184" width="52" height="8" rx="3" fill="var(--ill-chip)" />
          <circle cx="86" cy="196" r="3" fill="var(--kids)" />
          <circle cx="100" cy="196" r="3" fill="var(--kids)" />
          <circle cx="114" cy="196" r="3" fill="var(--kids)" />
        </g>
      ) : (
        <rect x="74" y="186" width="52" height="8" rx="3" {...BLUEPRINT} />
      )}

      {/* Ruedas */}
      {has("wheels") ? (
        <g>
          <circle cx="56" cy="190" r="16" fill="var(--ill-part)" {...SOLID} />
          <circle cx="144" cy="190" r="16" fill="var(--ill-part)" {...SOLID} />
          <circle cx="56" cy="190" r="4" fill={INK} />
          <circle cx="144" cy="190" r="4" fill={INK} />
        </g>
      ) : (
        <g {...BLUEPRINT}>
          <circle cx="56" cy="190" r="16" />
          <circle cx="144" cy="190" r="16" />
        </g>
      )}
    </svg>
  );
}
