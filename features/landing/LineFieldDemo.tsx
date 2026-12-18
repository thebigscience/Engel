"use client";
/**
 * Portada: un robot de Rescue Line recorre la pista y muestra lo que leen sus cinco sensores.
 * El modelo está en lib/landing/line-field.ts. Se pausa con un botón, fuera de la pantalla, con
 * la pestaña oculta y, si la persona prefiere menos movimiento, no arranca solo.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FIELD, ROBOT_SCALE, robotAt, SENSOR_SPACING, TAPE_HALF_WIDTH, TAPE_PATH, TRACK_LENGTH } from "@/lib/landing/line-field";
import s from "./line-field.module.css";

const SPEED = 105; // unidades por segundo ≈ 16 cm/s
const START = 560; // una curva: las lecturas de los lados son distintas desde el primer cuadro
const REDUCE = "(prefers-reduced-motion: reduce)";

const shade = (r: number) => Math.round(20 + r * 225);

function subscribeReduce(onChange: () => void) {
  const m = matchMedia(REDUCE);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}

export function LineFieldDemo() {
  const reduced = useSyncExternalStore(subscribeReduce, () => matchMedia(REDUCE).matches, () => true);
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !reduced;
  const [dist, setDist] = useState(START);
  const [visible, setVisible] = useState(true);
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e?.isIntersecting ?? true));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden) setDist((d) => (d + SPEED * dt) % TRACK_LENGTH);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, visible]);

  const st = robotAt(dist);
  const { center, heading, readings } = st;
  return (
    <figure className={s.demo} ref={box}>
      <svg
        className={s.field}
        viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
        role="img"
        aria-label="Pista de Rescue Line vista desde arriba: un robot sigue la cinta negra sobre baldosas blancas y cruza un hueco de la línea."
      >
        <rect width={FIELD.width} height={FIELD.height} className={s.floor} />
        {[1, 2].map((i) => (
          <line key={`v${i}`} x1={i * FIELD.tile} y1={0} x2={i * FIELD.tile} y2={FIELD.height} className={s.seam} />
        ))}
        <line x1={0} y1={FIELD.tile} x2={FIELD.width} y2={FIELD.tile} className={s.seam} />
        <path d={TAPE_PATH} className={s.tape} strokeWidth={TAPE_HALF_WIDTH * 2} />
        <g transform={`translate(${center.x.toFixed(2)} ${center.y.toFixed(2)}) rotate(${heading.toFixed(2)}) scale(${ROBOT_SCALE})`} className={s.robot}>
          <rect x={-14} y={-27} width={20} height={8} rx={2} className={s.wheel} />
          <rect x={-14} y={19} width={20} height={8} rx={2} className={s.wheel} />
          <rect x={-24} y={-19} width={44} height={38} rx={7} className={s.body} />
          <rect x={-16} y={-11} width={22} height={22} rx={4} className={s.board} />
          <rect x={21} y={-19} width={10} height={38} rx={2} className={s.bar} />
          {readings.map((r, i) => (
            <circle key={i} cx={26} cy={(i - 2) * SENSOR_SPACING} r={2.8} className={r < 0.5 ? s.ledOn : s.ledOff} />
          ))}
        </g>
      </svg>
      <div className={s.panel}>
        <ol className={s.readings} aria-label="Lecturas de los cinco sensores de reflectancia">
          {readings.map((r, i) => {
            const pct = Math.round(r * 100);
            return (
              <li key={i} className={s.reading}>
                {/* El tono que ve el sensor: blanco sobre el piso, casi negro sobre la cinta. */}
                <span className={s.swatch} aria-hidden="true" style={{ background: `rgb(${shade(r)} ${shade(r)} ${shade(r) - 4})` }} data-line={r < 0.5 || undefined} />
                <span className={s.value}>{String(pct).padStart(2, "0")} %</span>
                <span className={s.label}>S{i + 1}</span>
              </li>
            );
          })}
        </ol>
        <button type="button" className={s.toggle} onClick={() => setChoice(!playing)}>
          {playing ? "Pausar" : "Reproducir"}
        </button>
      </div>
      <figcaption className={s.caption}>
        Lo que lee un robot seguidor de línea: la cinta negra refleja poco y el piso blanco mucho. Modelo simplificado; en Rescue Line
        programas tú cómo responde.
      </figcaption>
    </figure>
  );
}
