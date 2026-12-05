/**
 * Lugares del mundo Kids. Cada capítulo del recorrido es una estación con su glifo (para el mapa)
 * y su escena (para el Inicio). Dibujos originales con los tokens --k-* del tema Kids: trazo de
 * tinta, relleno de color de estación y papel. Son decorativos: el nombre del lugar siempre va
 * en texto junto al dibujo.
 */
import type { PlaceKind } from "./missions";
import { PLACE_COLOR } from "./missions";

const INK = "var(--k-ink)";
const PAPER = "var(--k-paper)";
const line = { stroke: INK, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Glifo de 48×48 de cada lugar. */
function GlyphShape({ kind, color }: { kind: PlaceKind; color: string }) {
  switch (kind) {
    case "robots":
      return (
        <g>
          <path d="M24 9v5" {...line} fill="none" />
          <circle cx="24" cy="8" r="2.5" fill="var(--k-sun)" {...line} />
          <rect x="11" y="14" width="26" height="21" rx="6" fill={color} {...line} />
          <rect x="15.5" y="19" width="17" height="10" rx="4" fill={PAPER} {...line} />
          <circle cx="20.5" cy="24" r="1.8" fill={INK} />
          <circle cx="27.5" cy="24" r="1.8" fill={INK} />
          <path d="M16 35v4M32 35v4" {...line} fill="none" />
        </g>
      );
    case "energia":
      return (
        <g>
          <rect x="15" y="10" width="18" height="30" rx="4" fill={PAPER} {...line} />
          <rect x="20" y="7" width="8" height="4" rx="1.5" fill={INK} />
          <rect x="18" y="24" width="12" height="13" rx="2" fill={color} />
          <path d="M26 14l-5 9h6l-5 9" {...line} fill="none" />
        </g>
      );
    case "programacion":
      return (
        <g>
          <path d="M9 12h16l2 3h12v8H9z" fill={color} {...line} />
          <path d="M14 25h14l2 3h9v8H14z" fill={PAPER} {...line} />
          <path d="M18 31h6" {...line} fill="none" />
          <path d="M14 18h7" stroke={PAPER} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case "electronica":
      return (
        <g>
          {[16, 22, 28, 34].map((x) => (
            <path key={`t${x}`} d={`M${x} 9v5M${x} 34v5`} {...line} fill="none" />
          ))}
          <rect x="11" y="14" width="26" height="20" rx="3" fill={color} {...line} />
          <circle cx="16" cy="19" r="1.8" fill={PAPER} />
          <path d="M20 26h10" stroke={PAPER} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case "mecanica":
      return (
        <g>
          <path
            d="M24 8l3 4.5 5-1.5 1 5.2 5 2-2.2 4.8 2.2 4.8-5 2-1 5.2-5-1.5L24 40l-3-4.5-5 1.5-1-5.2-5-2 2.2-4.8L10 20.2l5-2 1-5.2 5 1.5z"
            fill={color}
            {...line}
          />
          <circle cx="24" cy="24" r="5.5" fill={PAPER} {...line} />
        </g>
      );
    case "sensores":
      return (
        <g>
          <rect x="9" y="12" width="30" height="16" rx="4" fill={color} {...line} />
          <circle cx="18" cy="20" r="4" fill={PAPER} {...line} />
          <circle cx="30" cy="20" r="4" fill={INK} {...line} />
          <path d="M16 31l-3 7M24 31v7M32 31l3 7" {...line} fill="none" strokeDasharray="2 3" />
        </g>
      );
    case "pista":
      return (
        <g>
          <path d="M8 36c8-2 6-16 16-16s8-12 16-12" fill="none" stroke={PAPER} strokeWidth="11" strokeLinecap="round" />
          <path d="M8 36c8-2 6-16 16-16s8-12 16-12" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="24" cy="20" r="5" fill={color} {...line} />
        </g>
      );
    case "construccion":
      return (
        <g>
          <path d="M14 34l12-12" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M14 34l12-12" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M26 22a7 7 0 1 0 6-11l-4 4-3-1-1-3 4-4a7 7 0 0 0-8 9" fill={PAPER} {...line} />
          <circle cx="14" cy="34" r="3.5" fill={PAPER} {...line} />
        </g>
      );
    case "final":
      return (
        <g>
          <path d="M15 40V9" {...line} fill="none" />
          <path d="M15 10h20l-4 6 4 6H15z" fill={color} {...line} />
          <path d="M19 10h4v4h-4zM27 10h4v4h-4zM23 14h4v4h-4zM19 18h4v4h-4zM27 18h4v4h-4z" fill={PAPER} />
          <path d="M9 40h14" {...line} fill="none" />
        </g>
      );
  }
}

export function PlaceGlyph({ kind, size = 40 }: { kind: PlaceKind; size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
      <GlyphShape kind={kind} color={PLACE_COLOR[kind]} />
    </svg>
  );
}

/**
 * Escena del lugar para el Inicio: una mesa de trabajo con el glifo grande y elementos del
 * mismo mundo (cables, engranes, cinta de pista…). Decorativa.
 */
export function PlaceScene({ kind }: { kind: PlaceKind }) {
  const color = PLACE_COLOR[kind];
  return (
    <svg viewBox="0 0 320 220" width="100%" height="100%" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      {/* Cielo y suelo del taller */}
      <rect x="0" y="0" width="320" height="220" rx="28" fill="var(--k-sky)" />
      <circle cx="262" cy="52" r="22" fill="var(--k-sun)" opacity="0.9" />
      <path d="M0 160c60-14 120-14 180-4s100 8 140-2v66H0z" fill="var(--k-grass)" />
      {/* Tablero perforado del taller, al fondo */}
      <rect x="40" y="26" width="168" height="92" rx="10" fill="color-mix(in srgb, var(--k-paper) 70%, var(--k-sky))" stroke={INK} strokeWidth="2" opacity="0.9" />
      {[0, 1, 2, 3, 4, 5, 6].flatMap((c) => [0, 1, 2].map((r) => <circle key={`h${c}-${r}`} cx={58 + c * 22} cy={46 + r * 26} r="2" fill={INK} opacity="0.25" />))}
      <ellipse cx="160" cy="151" rx="58" ry="6" fill="var(--k-shadow)" opacity="0.5" />
      {/* Mesa */}
      <rect x="64" y="150" width="192" height="12" rx="6" fill={PAPER} {...line} />
      <path d="M84 162v40M236 162v40" {...line} fill="none" />
      <SceneProps kind={kind} color={color} />
      {/* El lugar, en grande, sobre la mesa */}
      <g transform="translate(119 82) scale(1.7)">
        <GlyphShape kind={kind} color={color} />
      </g>
    </svg>
  );
}

function SceneProps({ kind, color }: { kind: PlaceKind; color: string }) {
  switch (kind) {
    case "energia":
      return <path d="M40 150c0-30 20-30 30-50s-6-34 20-40" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />;
    case "mecanica":
      return (
        <g transform="translate(212 104) scale(0.9)">
          <GlyphShape kind="mecanica" color="var(--k-metal)" />
        </g>
      );
    case "pista":
    case "final":
      return <path d="M10 196c60-24 120 6 180-10s90-20 124-14" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />;
    case "programacion":
      return (
        <g>
          <rect x="216" y="112" width="44" height="14" rx="4" fill={color} {...line} />
          <rect x="224" y="128" width="44" height="14" rx="4" fill={PAPER} {...line} />
        </g>
      );
    case "electronica":
      return <path d="M60 140h30v-20h20M258 140h-26v-16" fill="none" stroke="var(--k-copper)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
    case "sensores":
      return <rect x="70" y="190" width="180" height="10" rx="5" fill={INK} />;
    case "construccion":
      return (
        <g>
          <rect x="214" y="120" width="34" height="30" rx="4" fill="var(--k-metal)" {...line} />
          <path d="M222 120v-8h18v8" {...line} fill="none" />
        </g>
      );
    case "robots":
    default:
      return <circle cx="236" cy="136" r="12" fill={color} {...line} />;
  }
}

/**
 * Edificio de cada estación para el mapa (96×80): cada lugar tiene su silueta, no el mismo marco
 * con otro icono. Fábrica con techo de sierra y chimenea; laboratorio de electricidad con
 * pararrayos y batería; taller de programación con pantalla de bloques; laboratorio de
 * electrónica como un chip; taller de motores con portón y engrane; estación de sensores como
 * torre con ojos; pista experimental con arco de meta; centro de construcción con grúa; final
 * con podio. Decorativos: el nombre va en texto debajo.
 */
export function PlaceBuilding({ kind }: { kind: PlaceKind }) {
  const color = PLACE_COLOR[kind];
  return (
    <svg viewBox="0 0 96 80" width="96" height="80" aria-hidden="true" focusable="false" className="place-building">
      <ellipse cx="48" cy="75" rx="40" ry="4.5" fill="var(--k-shadow)" />
      <Building kind={kind} color={color} />
    </svg>
  );
}

function Building({ kind, color }: { kind: PlaceKind; color: string }) {
  switch (kind) {
    case "robots":
      return (
        <g>
          <rect x="66" y="14" width="9" height="26" fill={PAPER} {...line} />
          <path d="M14 74V36l14-10v10l14-10v10l14-10v10l14-10v48z" fill={color} {...line} />
          {[22, 38, 54].map((x) => (
            <rect key={x} x={x} y="46" width="10" height="10" rx="2" fill={PAPER} {...line} />
          ))}
          <rect x="70" y="52" width="12" height="22" rx="2" fill={PAPER} {...line} />
          <circle cx="70.5" cy="8" r="4" fill="var(--k-metal)" opacity="0.8" />
        </g>
      );
    case "energia":
      return (
        <g>
          <path d="M48 6v12" {...line} fill="none" />
          <path d="M44 6h8" {...line} fill="none" />
          <path d="M22 74V30l26-14 26 14v44z" fill={color} {...line} />
          <rect x="34" y="40" width="28" height="22" rx="3" fill={PAPER} {...line} />
          <rect x="44" y="37" width="8" height="4" rx="1" fill={INK} />
          <path d="M50 44l-5 8h6l-5 8" {...line} fill="none" />
          <path d="M10 74V50M6 54h8M6 60h8" {...line} fill="none" />
          <path d="M86 74V50M82 54h8M82 60h8" {...line} fill="none" />
        </g>
      );
    case "programacion":
      return (
        <g>
          <rect x="14" y="16" width="68" height="46" rx="6" fill={color} {...line} />
          <rect x="20" y="22" width="56" height="32" rx="3" fill={PAPER} {...line} />
          <rect x="25" y="27" width="22" height="7" rx="2" fill="var(--k-sun)" />
          <rect x="31" y="36" width="26" height="7" rx="2" fill={color} />
          <rect x="31" y="45" width="18" height="5" rx="2" fill="var(--k-electronics)" />
          <path d="M38 62v8h20v-8" fill={PAPER} {...line} />
          <path d="M30 74h36" {...line} fill="none" />
        </g>
      );
    case "electronica":
      return (
        <g>
          {[24, 36, 48, 60, 72].map((x) => (
            <path key={x} d={`M${x} 22v-8`} {...line} fill="none" />
          ))}
          <rect x="16" y="22" width="64" height="52" rx="5" fill={color} {...line} />
          <rect x="30" y="34" width="36" height="24" rx="3" fill="#1f2937" {...line} />
          <circle cx="24" cy="30" r="2.5" fill={PAPER} />
          <path d="M22 66h16M58 66h16" stroke="var(--k-copper)" strokeWidth="3" strokeLinecap="round" />
          <rect x="42" y="60" width="12" height="14" rx="2" fill={PAPER} {...line} />
        </g>
      );
    case "mecanica":
      return (
        <g>
          <path d="M12 74V34l36-18 36 18v40z" fill={color} {...line} />
          <rect x="24" y="44" width="34" height="30" rx="2" fill={PAPER} {...line} />
          {[50, 56, 62, 68].map((y) => (
            <path key={y} d={`M24 ${y}h34`} stroke={INK} strokeWidth="1.5" opacity="0.5" />
          ))}
          <g transform="translate(60 36) scale(0.5)">
            <path
              d="M24 8l3 4.5 5-1.5 1 5.2 5 2-2.2 4.8 2.2 4.8-5 2-1 5.2-5-1.5L24 40l-3-4.5-5 1.5-1-5.2-5-2 2.2-4.8L10 20.2l5-2 1-5.2 5 1.5z"
              fill="var(--k-sun)"
              {...line}
            />
            <circle cx="24" cy="24" r="5.5" fill={PAPER} {...line} />
          </g>
        </g>
      );
    case "sensores":
      return (
        <g>
          <path d="M38 74l4-44h12l4 44z" fill={PAPER} {...line} />
          <path d="M40 52h16M39 63h18" {...line} fill="none" />
          <rect x="24" y="10" width="48" height="22" rx="8" fill={color} {...line} />
          <circle cx="38" cy="21" r="6" fill={PAPER} {...line} />
          <circle cx="58" cy="21" r="6" fill={INK} {...line} />
          <path d="M30 38l-8 12M66 38l8 12" stroke={color} strokeWidth="3" strokeDasharray="2 4" strokeLinecap="round" />
        </g>
      );
    case "pista":
      return (
        <g>
          <path d="M4 72c20-8 36-2 48-6s26-10 40-6" fill="none" stroke={PAPER} strokeWidth="12" strokeLinecap="round" />
          <path d="M4 72c20-8 36-2 48-6s26-10 40-6" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M18 66V22M78 60V22" {...line} fill="none" strokeWidth="4" />
          <rect x="14" y="14" width="68" height="16" rx="4" fill={color} {...line} />
          {[22, 34, 46, 58, 70].map((x, i) => (
            <rect key={x} x={x} y={i % 2 ? 22 : 16} width="6" height="6" fill={PAPER} />
          ))}
        </g>
      );
    case "construccion":
      return (
        <g>
          <path d="M22 74V12" {...line} fill="none" strokeWidth="4" />
          <path d="M22 12h56" {...line} fill="none" strokeWidth="4" />
          <path d="M22 26l14-14M36 12l-14 26" {...line} fill="none" />
          <path d="M66 12v20" {...line} fill="none" />
          <rect x="58" y="32" width="16" height="10" rx="2" fill={color} {...line} />
          <rect x="40" y="52" width="40" height="22" rx="3" fill={color} {...line} />
          <rect x="48" y="58" width="10" height="8" rx="1.5" fill={PAPER} {...line} />
          <rect x="62" y="58" width="10" height="8" rx="1.5" fill={PAPER} {...line} />
          <path d="M14 74h22" {...line} fill="none" />
        </g>
      );
    case "final":
      return (
        <g>
          <rect x="34" y="40" width="28" height="34" fill={color} {...line} />
          <rect x="10" y="52" width="24" height="22" fill={PAPER} {...line} />
          <rect x="62" y="58" width="24" height="16" fill={PAPER} {...line} />
          <path d="M48 40V14" {...line} fill="none" />
          <path d="M48 14h18l-4 5 4 5H48z" fill="var(--k-sun)" {...line} />
          <circle cx="48" cy="56" r="6" fill="var(--k-sun)" {...line} />
        </g>
      );
  }
}
