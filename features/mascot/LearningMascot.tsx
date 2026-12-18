"use client";

/**
 * Engel (primaria) y Axel (secundaria y preparatoria) en la interfaz.
 *
 * - La imagen fija es la base: el servidor y la primera pintura la muestran siempre, así no hay
 *   diferencias de hidratación ni saltos (el recuadro tiene tamaño fijo).
 * - `animated` pide la animación del estado. Solo se descarga después de hidratar, si el
 *   movimiento no está reducido (sistema o Mi cuenta), y se reproduce `cycles` ciclos (por
 *   omisión 2, menos de 3 s); después vuelve la imagen fija. Mientras se mueve hay un botón para
 *   detenerla. Si la animación no carga, queda la imagen fija; si tampoco, la inicial.
 * - Sin `label` el personaje es decorativo (alt vacío): el texto que lo acompaña ya dice lo
 *   importante. Ninguna expresión es la única señal de acierto o error.
 * - Las imágenes publicadas miden 346 px (el kit llega a 384): no se muestran a más de 172 px, para
 *   que en pantallas de densidad 2x no se estiren.
 */
import Image from "next/image";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/features/lesson-engine/useReducedMotion";
import { CHARACTERS, STATE_ALT, mascotFor, mascotForContext, type MascotCharacter, type MascotState, type RoboticsContext } from "@/lib/mascot/registry";
import s from "./learning-mascot.module.css";

/** Máximo nítido a 2x: 346 px ÷ 2 ≈ 173. */
export const MAX_MASCOT_PX = 172;
const SIZES = { small: 48, medium: 96, large: 160, hero: MAX_MASCOT_PX } as const;

export interface LearningMascotProps {
  character: MascotCharacter;
  state?: MascotState;
  /** Ilustración temática de robótica en lugar de la del estado. */
  context?: RoboticsContext;
  size?: keyof typeof SIZES | number;
  animated?: boolean;
  /** Ciclos de la animación antes de volver a la imagen fija. */
  cycles?: number;
  /** Frase del personaje, en un globo junto a él. */
  message?: ReactNode;
  /** Texto alternativo. Sin él la imagen es decorativa. */
  label?: string;
  /** Carga inmediata (cuando el personaje está en la primera pantalla). */
  priority?: boolean;
  /** row: globo a la derecha; column: debajo; stack: globo encima, como si hablara; auto: row hasta 1100 px y stack desde ahí. */
  layout?: "row" | "column" | "stack" | "auto";
  className?: string;
}

const noop = () => () => {};

export function LearningMascot({
  character,
  state = "idle",
  context,
  size = "medium",
  animated = false,
  cycles = 2,
  message,
  label,
  priority = false,
  layout = "row",
  className,
}: LearningMascotProps) {
  const px = Math.min(MAX_MASCOT_PX, typeof size === "number" ? size : SIZES[size]);
  const resolved = mascotFor(character, state);
  const still = (context && mascotForContext(character, context)) || resolved.still;
  const motion = context ? undefined : resolved.motion;
  const key = `${character}:${context ?? state}`;

  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const reduced = usePrefersReducedMotion();
  const [stopped, setStopped] = useState<string | null>(null);
  const [broken, setBroken] = useState<{ motion?: string; still?: string }>({});

  const playing = Boolean(animated && motion && hydrated && !reduced && stopped !== key && broken.motion !== key);

  useEffect(() => {
    if (!playing || !motion?.durationMs) return;
    const t = window.setTimeout(() => setStopped(key), motion.durationMs * Math.max(1, cycles));
    return () => window.clearTimeout(t);
  }, [playing, motion, cycles, key]);

  const name = CHARACTERS[character].name;
  const alt = label ?? "";
  const showStill = broken.still !== key;

  return (
    <div className={`${s.root} ${className ?? ""}`} data-layout={layout} data-character={character} data-state={context ?? state}>
      <div className={s.frame} style={{ ["--mascot-px" as string]: `${px}px` }}>
        {playing && motion ? (
          <Image
            key={`m-${key}`}
            src={motion.src}
            width={px}
            height={px}
            alt={alt}
            unoptimized
            className={s.img}
            onError={() => setBroken((b) => ({ ...b, motion: key }))}
          />
        ) : showStill ? (
          <Image
            key={`s-${key}`}
            src={still.src}
            width={px}
            height={px}
            alt={alt}
            unoptimized
            priority={priority}
            loading={priority ? undefined : "lazy"}
            className={s.img}
            onError={() => setBroken((b) => ({ ...b, still: key }))}
          />
        ) : (
          <span className={s.fallback} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
            {name[0]}
          </span>
        )}
        {playing ? (
          <button type="button" className={s.pause} onClick={() => setStopped(key)} aria-label={`Detener la animación de ${name}`}>
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <rect x="2" y="1.5" width="2.6" height="9" rx="1" fill="currentColor" />
              <rect x="7.4" y="1.5" width="2.6" height="9" rx="1" fill="currentColor" />
            </svg>
          </button>
        ) : null}
      </div>
      {message ? (
        <div className={s.bubble}>
          <span className={s.name}>{name}</span>
          <p className={s.message}>{message}</p>
        </div>
      ) : null}
    </div>
  );
}

/** Texto alternativo estándar: «Engel saluda», «Axel analiza los datos». */
export function mascotAlt(character: MascotCharacter, state: MascotState): string {
  return `${CHARACTERS[character].name} ${STATE_ALT[state]}`;
}
