/**
 * Ilustraciones técnicas propias (SVG). Trazo 2.5 px, colores por variables del tema:
 * --ill-ink (tinta), --kids (identidad Kids), --ill-led (luz). Todas son decorativas
 * respecto al texto que las acompaña, salvo cuando el bloque aporta `alt`.
 */
import type { ReactElement } from "react";
import type { IllustrationId } from "@/content/illustrations";
import { Chispa } from "@/features/kids/Chispa";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { CONCEPT_ILLUSTRATIONS } from "./illustrations-concepts";

const S = { fill: "none", stroke: "var(--ill-ink)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ACCENT = "var(--kids)";
const LED = "var(--ill-led)";

function Battery({ x, y, h = 56 }: { x: number; y: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={28} height={h} rx={5} {...S} fill="var(--ill-part)" />
      <rect x={x + 9} y={y - 6} width={10} height={6} rx={1.5} {...S} fill="var(--ill-part)" />
      <text x={x + 14} y={y + 18} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ill-ink)">+</text>
      <text x={x + 14} y={y + h - 8} textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--ill-ink)">−</text>
    </g>
  );
}

function LedGlyph({ x, y, lit, reversed = false }: { x: number; y: number; lit: boolean; reversed?: boolean }) {
  return (
    <g transform={reversed ? `rotate(180 ${x} ${y})` : undefined}>
      {lit ? <circle cx={x} cy={y} r={20} fill={LED} opacity={0.28} /> : null}
      <path d={`M${x - 10} ${y + 6} v-10 a10 10 0 0 1 20 0 v10 z`} {...S} fill={lit ? LED : "var(--ill-part)"} />
      <path d={`M${x - 13} ${y + 6} h26`} {...S} />
      <path d={`M${x - 5} ${y + 6} v14 M${x + 5} ${y + 6} v8`} {...S} />
    </g>
  );
}

function SwitchGlyph({ x, y, closed }: { x: number; y: number; closed: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={3.5} fill="var(--ill-ink)" />
      <circle cx={x + 30} cy={y} r={3.5} fill="var(--ill-ink)" />
      <path d={closed ? `M${x} ${y} L${x + 30} ${y}` : `M${x} ${y} L${x + 26} ${y - 14}`} {...S} stroke={ACCENT} strokeWidth={3} />
    </g>
  );
}

/** Circuito miniatura: lazo pila → interruptor → LED. */
function MiniLoop({ closed, lit, reversed }: { closed: boolean; lit: boolean; reversed?: boolean }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <path d="M30 40 V20 H60 M90 20 H130 V44 M130 76 V100 H30 V80" {...S} />
      <Battery x={16} y={40} h={40} />
      <SwitchGlyph x={60} y={20} closed={closed} />
      <LedGlyph x={130} y={58} lit={lit} reversed={reversed} />
    </svg>
  );
}

function Wheel({ cx, cy, r = 9 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} {...S} fill="var(--ill-part)" />
      <circle cx={cx} cy={cy} r={2.5} fill="var(--ill-ink)" />
    </g>
  );
}

const ILLUSTRATIONS: Record<IllustrationId, () => ReactElement> = {
  ...CONCEPT_ILLUSTRATIONS,
  // Engel acompaña; no es el robot que construye el alumno (ese se dibuja con Chispa/robot-parts).
  // El identificador conserva su nombre histórico porque lo usan las lecciones guardadas.
  "chispa-hello": () => <LearningMascot character="engel" state="greeting" size="hero" animated cycles={1} />,
  "chispa-dark-eyes": () => <Chispa parts={["body"]} eyesLit={false} size={220} />,
  "card-sensor": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <rect x="22" y="30" width="76" height="34" rx="6" {...S} fill="var(--ill-part)" />
      <circle cx="44" cy="47" r="11" {...S} fill="var(--surface)" />
      <circle cx="76" cy="47" r="11" {...S} fill="var(--surface)" />
      <path d="M44 22c-8-8-8-8 0-16M76 22c8-8 8-8 0-16" {...S} stroke={ACCENT} />
    </svg>
  ),
  "card-controller": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <rect x="20" y="18" width="80" height="54" rx="5" {...S} fill="var(--ill-board)" />
      <rect x="46" y="32" width="28" height="26" rx="3" fill="var(--ill-chip)" />
      <path d="M50 28v-6M58 28v-6M66 28v-6M50 62v6M58 62v6M66 62v6" {...S} strokeWidth={2} />
      <circle cx="88" cy="28" r="3" fill={ACCENT} />
    </svg>
  ),
  "card-motor": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <rect x="16" y="32" width="56" height="30" rx="6" {...S} fill="var(--ill-part)" />
      <path d="M72 47h12" {...S} />
      <circle cx="94" cy="47" r="16" {...S} fill="var(--surface)" />
      <path d="M94 31a16 16 0 0 1 14 9" {...S} stroke={ACCENT} />
      <path d="M106 36l2 4-4.5 0.5" {...S} stroke={ACCENT} />
    </svg>
  ),
  "sense-loop": () => (
    <svg viewBox="0 0 360 200" aria-hidden="true">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={ACCENT} />
        </marker>
      </defs>
      <path d="M118 62 Q180 20 242 62" fill="none" stroke={ACCENT} strokeWidth={3} markerEnd="url(#arr)" />
      <path d="M270 120 Q250 175 190 178" fill="none" stroke={ACCENT} strokeWidth={3} markerEnd="url(#arr)" />
      <path d="M150 178 Q98 175 86 122" fill="none" stroke={ACCENT} strokeWidth={3} markerEnd="url(#arr)" />
      <g transform="translate(30 50) scale(0.75)">
        <rect x="22" y="30" width="76" height="34" rx="6" {...S} fill="var(--ill-part)" />
        <circle cx="44" cy="47" r="11" {...S} fill="var(--surface)" />
        <circle cx="76" cy="47" r="11" {...S} fill="var(--surface)" />
      </g>
      <text x="75" y="118" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ill-ink)">Siente</text>
      <g transform="translate(232 44) scale(0.75)">
        <rect x="20" y="18" width="80" height="54" rx="5" {...S} fill="var(--ill-board)" />
        <rect x="46" y="32" width="28" height="26" rx="3" fill="var(--ill-chip)" />
      </g>
      <text x="282" y="118" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ill-ink)">Piensa</text>
      <g transform="translate(130 140) scale(0.6)">
        <rect x="16" y="32" width="56" height="30" rx="6" {...S} fill="var(--ill-part)" />
        <circle cx="94" cy="47" r="16" {...S} fill="var(--surface)" />
      </g>
      <text x="170" y="138" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ill-ink)">Actúa</text>
    </svg>
  ),
  "machine-blender": () => (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <path d="M38 20h44l-6 54H44z" {...S} fill="var(--surface)" />
      <path d="M52 56l16-8M52 48l16 8" {...S} strokeWidth={2} />
      <rect x="36" y="74" width="48" height="30" rx="5" {...S} fill="var(--ill-part)" />
      <circle cx="60" cy="89" r="6" {...S} />
    </svg>
  ),
  "machine-vacuum": () => (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="60" cy="70" rx="42" ry="20" {...S} fill="var(--ill-part)" />
      <path d="M18 70v8a42 20 0 0 0 84 0v-8" {...S} />
      <circle cx="60" cy="64" r="7" {...S} fill="var(--surface)" />
      <circle cx="40" cy="62" r="3" fill={ACCENT} />
      <path d="M86 44c6-6 6-6 0-12M94 48c10-10 10-10 0-20" {...S} stroke={ACCENT} strokeWidth={2} />
    </svg>
  ),
  "machine-bike": () => (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="32" cy="78" r="20" {...S} />
      <circle cx="90" cy="78" r="20" {...S} />
      <path d="M32 78l20-30h30l8 30M52 48l12 30h-32M82 48l-4-12h-8M60 78l-8-30" {...S} />
      <path d="M46 44h12" {...S} />
    </svg>
  ),
  "card-battery": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <Battery x={46} y={20} h={56} />
    </svg>
  ),
  "card-wire": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <path d="M14 60c22 0 22-30 46-30s24 30 46 30" {...S} strokeWidth={4} stroke={ACCENT} />
      <circle cx="14" cy="60" r="4" fill="var(--ill-ink)" />
      <circle cx="106" cy="60" r="4" fill="var(--ill-ink)" />
    </svg>
  ),
  "card-led": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <LedGlyph x={60} y={36} lit />
      <text x={52} y={82} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ill-ink)">+</text>
    </svg>
  ),
  "card-switch": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <path d="M14 52h31M75 52h31" {...S} />
      <SwitchGlyph x={45} y={52} closed={false} />
    </svg>
  ),
  "card-resistor": () => (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <path d="M10 45h22M88 45h22" {...S} />
      <rect x="32" y="33" width="56" height="24" rx="10" {...S} fill="var(--ill-part)" />
      <path d="M44 33v24M54 33v24M64 33v24" stroke={ACCENT} strokeWidth={4} />
      <path d="M76 33v24" stroke="var(--ill-ink)" strokeWidth={4} />
    </svg>
  ),
  "open-vs-closed": () => (
    <svg viewBox="0 0 340 130" aria-hidden="true">
      <g>
        <MiniLoopInline x={0} closed lit />
        <text x="80" y="126" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ill-ink)">Cerrado</text>
      </g>
      <g>
        <MiniLoopInline x={180} closed={false} lit={false} />
        <text x="260" y="126" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ill-ink)">Abierto</text>
      </g>
    </svg>
  ),
  "mini-open": () => <MiniLoop closed={false} lit={false} />,
  "mini-closed": () => <MiniLoop closed lit />,
  // Igual que «mini-closed» pero apagado: para preguntar en cuál va a encender sin mostrarlo.
  "mini-closed-off": () => <MiniLoop closed lit={false} />,
  "mini-reversed": () => <MiniLoop closed lit={false} reversed />,
  "line-follow": () => (
    <svg viewBox="0 0 320 140" aria-hidden="true">
      <rect x="0" y="0" width="320" height="140" rx="12" fill="var(--surface-2)" />
      <path d="M10 110 C80 110 90 40 160 40 S250 100 310 60" fill="none" stroke="var(--ill-track)" strokeWidth={10} strokeLinecap="round" />
      <g transform="translate(138 24)">
        <rect x="0" y="0" width="44" height="32" rx="7" {...S} fill="var(--surface)" />
        <Wheel cx={4} cy={30} r={6} />
        <Wheel cx={40} cy={30} r={6} />
        <circle cx="16" cy="12" r="4" fill={LED} />
        <circle cx="28" cy="12" r="4" fill={LED} />
        <path d="M10 34l-4 10M34 34l4 10" stroke={ACCENT} strokeWidth={2} strokeDasharray="2 3" />
      </g>
    </svg>
  ),  "traffic-light": () => (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <rect x="0" y="0" width="320" height="160" rx="12" fill="var(--surface-2)" />
      {/* Cruce de la maqueta */}
      <path d="M0 128 H320" stroke="var(--ill-track)" strokeWidth={22} />
      <path d="M20 128 H300" stroke="var(--surface-2)" strokeWidth={2.5} strokeDasharray="14 10" />
      {/* Semáforo */}
      <rect x="62" y="96" width="8" height="22" fill="var(--ill-ink)" />
      <rect x="44" y="14" width="44" height="86" rx="10" {...S} fill="var(--ill-board)" />
      <circle cx="66" cy="34" r="9" fill="#dc2626" opacity={0.3} />
      <circle cx="66" cy="57" r="9" fill="#f59e0b" opacity={0.3} />
      <circle cx="66" cy="80" r="11" fill="#16a34a" />
      {/* Cables al Arduino */}
      <path d="M88 40 H128 M88 60 H128 M88 80 H128" {...S} strokeWidth={2} />
      <rect x="128" y="26" width="92" height="64" rx="6" {...S} fill="var(--ill-board)" />
      <rect x="160" y="44" width="30" height="28" rx="3" fill="var(--ill-chip)" />
      {/* Botón del peatón */}
      <path d="M220 58 H252" {...S} strokeWidth={2} />
      <rect x="252" y="42" width="40" height="32" rx="7" {...S} fill="var(--surface)" />
      <circle cx="272" cy="58" r="8" fill={ACCENT} />
    </svg>
  ),
};

function MiniLoopInline({ x, closed, lit }: { x: number; closed: boolean; lit: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M30 40 V20 H60 M90 20 H130 V44 M130 76 V100 H30 V80" {...S} />
      <Battery x={16} y={40} h={40} />
      <SwitchGlyph x={60} y={20} closed={closed} />
      <LedGlyph x={130} y={58} lit={lit} />
    </g>
  );
}

export function Illustration({ id, className }: { id: string; className?: string }) {
  const Draw = ILLUSTRATIONS[id as IllustrationId];
  if (!Draw) return null;
  return (
    <span className={className} data-illustration={id}>
      <Draw />
    </span>
  );
}

export { Battery, LedGlyph, SwitchGlyph, Wheel };
