"use client";
/**
 * Dibujos de anatomía de componentes para la experiencia «Explora la pieza» (SCA-04).
 *
 * SVG originales, dibujados en código con los tokens Kids. Cada parte está en un grupo con
 * `data-part`; la parte elegida se resalta y las demás se atenúan. Los dibujos representan las
 * piezas de forma genérica: muestran zonas y funciones (según la hoja de datos o la documentación
 * oficial, docs/SCIENTIFIC_REFERENCES.md), no la posición física de cada pin de un módulo comercial.
 */
import type { ReactNode } from "react";
import type { AnatomyId } from "@/content/curriculum/kids-experiences";
import s from "./anatomy.module.css";

type Part = (id: string, node: ReactNode) => ReactNode;

const DRAWINGS: Record<AnatomyId, (p: Part) => ReactNode> = {
  robot: (p) => (
    <>
      {p(
        "estructura",
        <>
          <rect x="70" y="70" width="180" height="96" rx="14" className={s.body} />
          <rect x="82" y="150" width="156" height="10" rx="4" className={s.dark} />
        </>,
      )}
      {p(
        "alimentacion",
        <>
          <rect x="88" y="120" width="70" height="30" rx="5" className={s.battery} />
          <rect x="94" y="126" width="12" height="18" rx="2" className={s.light} />
          <rect x="110" y="126" width="12" height="18" rx="2" className={s.light} />
          <rect x="126" y="126" width="12" height="18" rx="2" className={s.light} />
          <rect x="142" y="126" width="12" height="18" rx="2" className={s.light} />
        </>,
      )}
      {p(
        "controlador",
        <>
          <rect x="166" y="82" width="70" height="52" rx="5" className={s.pcb} />
          <rect x="190" y="98" width="26" height="18" rx="2" className={s.chip} />
          <rect x="170" y="84" width="62" height="5" className={s.pins} />
        </>,
      )}
      {p(
        "actuadores",
        <>
          <rect x="40" y="112" width="30" height="58" rx="9" className={s.tire} />
          <circle cx="55" cy="141" r="8" className={s.hub} />
          <rect x="250" y="112" width="30" height="58" rx="9" className={s.tire} />
          <circle cx="265" cy="141" r="8" className={s.hub} />
          <rect x="72" y="92" width="34" height="20" rx="4" className={s.motor} />
          <rect x="214" y="140" width="34" height="20" rx="4" className={s.motor} />
        </>,
      )}
      {p(
        "sensores",
        <>
          <rect x="120" y="48" width="80" height="18" rx="4" className={s.pcb} />
          <circle cx="140" cy="57" r="5" className={s.dark} />
          <circle cx="160" cy="57" r="5" className={s.dark} />
          <circle cx="180" cy="57" r="5" className={s.dark} />
        </>,
      )}
    </>
  ),
  "motor-dc": (p) => (
    <>
      <rect x="60" y="50" width="170" height="120" rx="20" className={s.shell} />
      {p(
        "iman",
        <>
          <rect x="74" y="64" width="40" height="92" rx="6" className={s.magnetN} />
          <rect x="176" y="64" width="40" height="92" rx="6" className={s.magnetS} />
          <text x="94" y="114" className={s.mark}>N</text>
          <text x="196" y="114" className={s.mark}>S</text>
        </>,
      )}
      {p(
        "bobina",
        <>
          <rect x="122" y="70" width="46" height="80" rx="8" className={s.copper} />
          {[78, 88, 98, 108, 118, 128, 138].map((y) => (
            <line key={y} x1="124" y1={y} x2="166" y2={y + 4} className={s.wire} />
          ))}
        </>,
      )}
      {p(
        "conmutador",
        <>
          <rect x="232" y="96" width="18" height="28" rx="3" className={s.copper} />
          <line x1="232" y1="110" x2="250" y2="110" className={s.gap} />
        </>,
      )}
      {p(
        "escobillas",
        <>
          <rect x="236" y="80" width="10" height="16" rx="2" className={s.dark} />
          <rect x="236" y="124" width="10" height="16" rx="2" className={s.dark} />
          <line x1="241" y1="80" x2="241" y2="62" className={s.lead} />
          <line x1="241" y1="140" x2="241" y2="160" className={s.lead} />
        </>,
      )}
      {p("eje", <rect x="20" y="104" width="44" height="12" rx="4" className={s.metal} />)}
    </>
  ),
  led: (p) => (
    <>
      {p(
        "lente",
        <>
          <path d="M120 120 V70 a40 40 0 0 1 80 0 V120 z" className={s.lens} />
          <path d="M112 120 h96 v12 h-90 z" className={s.lens} />
        </>,
      )}
      {p(
        "chip",
        <>
          <path d="M146 104 h22 l-6 -14 h-10 z" className={s.metal} />
          <rect x="152" y="84" width="10" height="8" className={s.chipLit} />
        </>,
      )}
      {p("anodo", <rect x="136" y="132" width="8" height="74" rx="2" className={s.metal} />)}
      {p(
        "catodo",
        <>
          <rect x="176" y="132" width="8" height="54" rx="2" className={s.metal} />
          <line x1="208" y1="120" x2="208" y2="132" className={s.flat} />
        </>,
      )}
      <text x="128" y="222" className={s.small}>+</text>
      <text x="176" y="200" className={s.small}>−</text>
    </>
  ),
  protoboard: (p) => (
    <>
      <rect x="20" y="30" width="280" height="160" rx="10" className={s.board} />
      {p(
        "rieles",
        <>
          {[44, 56, 164, 176].map((y, i) => (
            <g key={y}>
              <line x1="40" y1={y} x2="280" y2={y} className={i % 2 === 0 ? s.railPos : s.railNeg} />
              {Array.from({ length: 16 }, (_, k) => (
                <rect key={k} x={44 + k * 15} y={y - 3} width="6" height="6" className={s.hole} />
              ))}
            </g>
          ))}
        </>,
      )}
      {p(
        "filas",
        <>
          {Array.from({ length: 16 }, (_, k) => (
            <g key={k}>
              <rect x={42 + k * 15} y="68" width="10" height="38" rx="2" className={s.strip} />
              <rect x={42 + k * 15} y="114" width="10" height="38" rx="2" className={s.strip} />
              {[0, 1, 2, 3, 4].map((r) => (
                <rect key={r} x={44 + k * 15} y={70 + r * 7} width="6" height="5" className={s.hole} />
              ))}
              {[0, 1, 2, 3, 4].map((r) => (
                <rect key={`b${r}`} x={44 + k * 15} y={116 + r * 7} width="6" height="5" className={s.hole} />
              ))}
            </g>
          ))}
        </>,
      )}
      {p("canal", <rect x="36" y="106" width="248" height="8" rx="2" className={s.channel} />)}
    </>
  ),
  "arduino-uno": (p) => (
    <>
      <rect x="30" y="40" width="260" height="150" rx="10" className={s.pcbBoard} />
      {p("usb", <rect x="14" y="58" width="44" height="34" rx="3" className={s.metal} />)}
      {p("jack", <rect x="14" y="140" width="40" height="34" rx="4" className={s.dark} />)}
      {p(
        "digitales",
        <>
          <rect x="120" y="46" width="160" height="12" rx="2" className={s.header} />
          {Array.from({ length: 14 }, (_, k) => (
            <rect key={k} x={124 + k * 11} y="49" width="6" height="6" className={s.pinHole} />
          ))}
        </>,
      )}
      {p(
        "energia",
        <>
          <rect x="118" y="172" width="70" height="12" rx="2" className={s.header} />
          {Array.from({ length: 6 }, (_, k) => (
            <rect key={k} x={122 + k * 11} y="175" width="6" height="6" className={s.pinHole} />
          ))}
        </>,
      )}
      {p(
        "analogicos",
        <>
          <rect x="200" y="172" width="70" height="12" rx="2" className={s.header} />
          {Array.from({ length: 6 }, (_, k) => (
            <rect key={k} x={204 + k * 11} y="175" width="6" height="6" className={s.pinHole} />
          ))}
        </>,
      )}
      {p(
        "mcu",
        <>
          <rect x="160" y="110" width="110" height="30" rx="3" className={s.chip} />
          {Array.from({ length: 14 }, (_, k) => (
            <rect key={k} x={164 + k * 7.6} y="104" width="3" height="6" className={s.metal} />
          ))}
          {Array.from({ length: 14 }, (_, k) => (
            <rect key={`b${k}`} x={164 + k * 7.6} y="140" width="3" height="6" className={s.metal} />
          ))}
        </>,
      )}
      {p(
        "reset",
        <>
          <rect x="72" y="50" width="20" height="20" rx="3" className={s.metal} />
          <circle cx="82" cy="60" r="6" className={s.button} />
        </>,
      )}
    </>
  ),
  tb6612: (p) => (
    <>
      <rect x="70" y="30" width="180" height="170" rx="10" className={s.pcbBoard} />
      <rect x="128" y="88" width="64" height="54" rx="4" className={s.chip} />
      {p(
        "control",
        <>
          <rect x="40" y="46" width="40" height="40" rx="4" className={s.header} />
          <text x="44" y="70" className={s.tag}>A</text>
        </>,
      )}
      {p(
        "controlb",
        <>
          <rect x="40" y="94" width="40" height="40" rx="4" className={s.header} />
          <text x="44" y="118" className={s.tag}>B</text>
        </>,
      )}
      {p("stby", <rect x="40" y="142" width="40" height="18" rx="4" className={s.header} />)}
      {p(
        "salidas",
        <>
          <rect x="240" y="46" width="40" height="88" rx="4" className={s.header} />
          <path d="M280 70 h20 M280 110 h20" className={s.lead} />
        </>,
      )}
      {p("alim", <rect x="240" y="142" width="40" height="48" rx="4" className={s.header} />)}
    </>
  ),
  tcrt5000: (p) => (
    <>
      <rect x="90" y="40" width="140" height="90" rx="10" className={s.dark} />
      {p(
        "emisor",
        <>
          <circle cx="130" cy="85" r="24" className={s.irEmitter} />
          <path d="M130 112 L118 190 M130 112 L142 190" className={s.beam} />
        </>,
      )}
      {p("separador", <rect x="156" y="46" width="8" height="78" className={s.metal} />)}
      {p(
        "receptor",
        <>
          <circle cx="190" cy="85" r="24" className={s.irReceiver} />
          <path d="M178 190 L190 112 M202 190 L190 112" className={s.beamBack} />
        </>,
      )}
      {p(
        "pines",
        <>
          {[110, 128, 192, 210].map((x) => (
            <rect key={x} x={x} y="130" width="6" height="34" className={s.metal} />
          ))}
        </>,
      )}
      <rect x="40" y="190" width="240" height="14" rx="3" className={s.floor} />
    </>
  ),
};

export function Anatomy({ component, active, title }: { component: AnatomyId; active: string | null; title: string }) {
  const part: Part = (id, node) => (
    <g key={id} data-part={id} className={s.part} data-state={active === null ? undefined : active === id ? "on" : "off"}>
      {node}
    </g>
  );
  return (
    <svg viewBox="0 0 320 230" className={s.svg} role="img" aria-label={title}>
      {DRAWINGS[component](part)}
    </svg>
  );
}
