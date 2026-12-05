/**
 * Mascota acompañante (capa de identidad, ver content/mascot.ts).
 *
 * Dibujo original de Chispa como acompañante: un pequeño robot que flota (no tiene ruedas, para
 * no confundirse con el robot seguidor que el alumno construye), con una pantalla por cara que
 * cambia de expresión. Cada estado tiene un gesto y, cuando ayuda a entenderlo, un objeto
 * (lupa, foco, matraz, llave). La única animación es una entrada breve al cambiar de estado; se
 * omite con movimiento reducido. Nada se anima en bucle.
 */
import { ACTIVE_MASCOT, MOOD_LABEL, type MascotMood } from "@/content/mascot";
import styles from "./mascot.module.css";

const INK = "var(--k-ink, #1c2a48)";
const SCREEN = "#1c2a48";
const GLOW = "#8fe7f2";
const SUN = "var(--k-sun, #ffc23d)";
const BODY = "var(--k-paper, #fffdf8)";

interface MascotProps {
  mood?: MascotMood;
  size?: number;
  /** Variante sobria para secundaria y preparatoria: sin objetos ni gestos grandes. */
  discreet?: boolean;
  /** Si se omite, la mascota es decorativa (aria-hidden). */
  label?: string;
  className?: string;
}

export function Mascot({ mood = "saludo", size = 120, discreet = false, label, className }: MascotProps) {
  const name = ACTIVE_MASCOT.name;
  const a11y = label ?? undefined;
  return (
    <svg
      viewBox="0 0 160 160"
      width={size}
      height={size}
      role={a11y ? "img" : undefined}
      aria-label={a11y}
      aria-hidden={a11y ? undefined : true}
      className={`${styles.mascot} ${className ?? ""}`}
      data-mood={mood}
      data-mascot={ACTIVE_MASCOT.id}
      key={mood}
    >
      {a11y ? <title>{`${name} ${MOOD_LABEL[mood]}`}</title> : null}
      {/* Sombra: flota sobre el suelo */}
      <ellipse cx="80" cy="148" rx="30" ry="5" fill="var(--k-shadow, rgb(28 42 72 / 0.12))" />
      <g transform={mood === "curiosidad" && !discreet ? "rotate(-6 80 90)" : undefined}>
      <g className={styles.body}>
        <Antenna mood={mood} discreet={discreet} />
        <Arms mood={discreet ? "explicacion" : mood} />
        {/* Cuerpo y pantalla */}
        <rect x="32" y="40" width="96" height="92" rx="36" fill={BODY} stroke={INK} strokeWidth="3.5" />
        <rect x="44" y="54" width="72" height="48" rx="18" fill={SCREEN} />
        <Face mood={mood} />
        <circle cx="80" cy="118" r="4" fill={SUN} stroke={INK} strokeWidth="2" />
      </g>
      </g>
      {!discreet ? <Prop mood={mood} /> : null}
    </svg>
  );
}

function Antenna({ mood, discreet }: { mood: MascotMood; discreet: boolean }) {
  const bright = !discreet && (mood === "descubrimiento" || mood === "celebracion" || mood === "saludo");
  return (
    <g>
      <path d="M80 40V24" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="M80 9l3.2 7.2 7.8.8-5.9 5.2 1.8 7.6L80 25.8 73.1 29.8l1.8-7.6L69 17l7.8-.8z"
        fill={SUN}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {bright ? <circle cx="80" cy="19" r="15" fill={SUN} opacity="0.25" /> : null}
    </g>
  );
}

/** Ojos y boca en la pantalla. */
function Face({ mood }: { mood: MascotMood }) {
  const eye = { stroke: GLOW, strokeWidth: 4.5, strokeLinecap: "round" as const, fill: "none" };
  const L = 66;
  const R = 94;
  const Y = 76;
  const happy = (
    <>
      <path d={`M${L - 7} ${Y + 3}q7-9 14 0`} {...eye} />
      <path d={`M${R - 7} ${Y + 3}q7-9 14 0`} {...eye} />
    </>
  );
  const round = (r = 6) => (
    <>
      <circle cx={L} cy={Y} r={r} fill={GLOW} />
      <circle cx={R} cy={Y} r={r} fill={GLOW} />
    </>
  );
  let eyes;
  let mouth = <path d="M72 91q8 6 16 0" {...eye} strokeWidth={3.5} />;
  switch (mood) {
    case "saludo":
    case "celebracion":
      eyes = happy;
      mouth = <path d="M70 89q10 9 20 0" {...eye} strokeWidth={3.5} />;
      break;
    case "curiosidad":
      eyes = (
        <>
          <circle cx={L} cy={Y} r={7.5} fill={GLOW} />
          <circle cx={R} cy={Y} r={5} fill={GLOW} />
        </>
      );
      mouth = <circle cx="80" cy="92" r="3.5" fill={GLOW} />;
      break;
    case "concentracion":
    case "construccion":
      eyes = (
        <>
          <path d={`M${L - 7} ${Y}h14`} {...eye} />
          <path d={`M${R - 7} ${Y}h14`} {...eye} />
          <path d={`M${L - 8} ${Y - 9}l14 3`} {...eye} strokeWidth={3} />
          <path d={`M${R + 8} ${Y - 9}l-14 3`} {...eye} strokeWidth={3} />
        </>
      );
      mouth = <path d="M74 92h12" {...eye} strokeWidth={3.5} />;
      break;
    case "descubrimiento":
      eyes = (
        <>
          <Sparkle x={L} y={Y} />
          <Sparkle x={R} y={Y} />
        </>
      );
      mouth = <ellipse cx="80" cy="92" rx="6" ry="5" fill={GLOW} />;
      break;
    case "pensamiento":
      eyes = (
        <>
          <circle cx={L + 2} cy={Y - 4} r={5.5} fill={GLOW} />
          <circle cx={R + 2} cy={Y - 4} r={5.5} fill={GLOW} />
        </>
      );
      mouth = <path d="M74 92q6-3 12 0" {...eye} strokeWidth={3.5} />;
      break;
    case "duda":
      eyes = (
        <>
          <circle cx={L} cy={Y} r={6.5} fill={GLOW} />
          <path d={`M${R - 7} ${Y}h14`} {...eye} />
          <path d={`M${R - 7} ${Y - 10}l14-3`} {...eye} strokeWidth={3} />
        </>
      );
      mouth = <path d="M73 93q4-4 7 0t7 0" {...eye} strokeWidth={3} />;
      break;
    case "error":
      eyes = round(6);
      mouth = <path d="M71 93q4-4 9 0t9 0" {...eye} strokeWidth={3.5} />;
      break;
    case "ayuda":
    case "explicacion":
    case "experimento":
    default:
      eyes = round(6);
  }
  return (
    <g>
      {eyes}
      {mouth}
    </g>
  );
}

function Sparkle({ x, y }: { x: number; y: number }) {
  return <path d={`M${x} ${y - 8}l2.4 5.6 5.6 2.4-5.6 2.4L${x} ${y + 8}l-2.4-5.6-5.6-2.4 5.6-2.4z`} fill={GLOW} />;
}

function Arms({ mood }: { mood: MascotMood }) {
  const arm = { stroke: INK, strokeWidth: 3.5, strokeLinecap: "round" as const, fill: "none" };
  const hand = (x: number, y: number) => <circle cx={x} cy={y} r="6" fill={BODY} stroke={INK} strokeWidth="3" />;
  switch (mood) {
    case "saludo":
      return (
        <g>
          <path d="M34 96q-14 8-14 22" {...arm} />
          {hand(20, 120)}
          <path d="M126 92q16-8 18-28" {...arm} />
          {hand(144, 62)}
        </g>
      );
    case "celebracion":
      return (
        <g>
          <path d="M34 92q-16-8-18-28" {...arm} />
          {hand(16, 62)}
          <path d="M126 92q16-8 18-28" {...arm} />
          {hand(144, 62)}
        </g>
      );
    case "ayuda":
      return (
        <g>
          <path d="M34 98q-16 0-22 10" {...arm} />
          {hand(12, 110)}
          <path d="M126 98q16 0 22 10" {...arm} />
          {hand(148, 110)}
        </g>
      );
    case "explicacion":
      return (
        <g>
          <path d="M34 96q-14 8-14 22" {...arm} />
          {hand(20, 120)}
          <path d="M126 96q18-2 24-14" {...arm} />
          {hand(150, 80)}
        </g>
      );
    case "pensamiento":
      return (
        <g>
          <path d="M34 96q-14 8-14 22" {...arm} />
          {hand(20, 120)}
          <path d="M126 100q14 6 6 16q-10 4-30 0" {...arm} />
          {hand(100, 116)}
        </g>
      );
    default:
      return (
        <g>
          <path d="M34 96q-14 8-14 22" {...arm} />
          {hand(20, 120)}
          <path d="M126 96q14 8 14 22" {...arm} />
          {hand(140, 120)}
        </g>
      );
  }
}

/** Objeto que acompaña al gesto. */
function Prop({ mood }: { mood: MascotMood }) {
  const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (mood) {
    case "curiosidad":
      return (
        <g>
          <circle cx="140" cy="112" r="11" fill="#e8f6fb" {...line} />
          <path d="M148 120l8 8" {...line} strokeWidth={4.5} />
        </g>
      );
    case "descubrimiento":
      return (
        <g>
          <path d="M130 38a12 12 0 1 1 16 0c-2 2-3 4-3 7h-10c0-3-1-5-3-7z" fill={SUN} {...line} />
          <path d="M134 50h8" {...line} />
        </g>
      );
    case "pensamiento":
      return (
        <g fill={INK}>
          <circle cx="122" cy="30" r="3" />
          <circle cx="133" cy="24" r="4" />
          <circle cx="146" cy="16" r="5" />
        </g>
      );
    case "duda":
      return (
        <text x="134" y="44" fontSize="30" fontWeight="700" fill={INK} fontFamily="var(--font-display, sans-serif)">
          ?
        </text>
      );
    case "error":
      return <path d="M126 58q5 8 0 12q-5-4 0-12z" fill="#8fd3f4" {...line} strokeWidth={2} />;
    case "celebracion":
      return (
        <g {...line} strokeWidth={3.5}>
          <path d="M20 30l6 6" stroke="#2e9e5b" />
          <path d="M136 22l-4 8" stroke="#c4411d" />
          <path d="M150 44l-8 2" stroke="#5b4bd6" />
        </g>
      );
    case "experimento":
      return (
        <g>
          <path d="M136 98v12l-8 14h24l-8-14V98z" fill="#e8f6fb" {...line} />
          <path d="M131 118h18l3 6h-24z" fill="#7fd1a1" />
          <path d="M134 98h12" {...line} />
        </g>
      );
    case "construccion":
      return (
        <g>
          <path d="M138 104l14-14" {...line} strokeWidth={5} />
          <path d="M150 84a7 7 0 1 0 6 10l-4-1-2-4z" fill={BODY} {...line} />
        </g>
      );
    default:
      return null;
  }
}
