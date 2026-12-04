import { useId } from "react";

/**
 * Ilustración técnica original: plano cenital de un robot diferencial sobre una
 * pista de línea, junto a un tramo de laberinto y un detalle del circuito LED
 * que se estudia en la primera lección (5 V, Vf 2 V, 220 Ω → 13.6 mA).
 * Todos los colores provienen de tokens CSS, por lo que se adapta a claro/oscuro.
 */

const SENSOR_X = [-44, -22, 0, 22, 44];
const TREAD_Y = [-26, -18, -10, -2, 6, 14, 22, 30];
const PIN_X = [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24];

function Wheel({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y={-34} width={18} height={68} rx={5} className="ill-wheel" />
      <path d={TREAD_Y.map((y) => `M${x + 3} ${y} h12`).join(" ")} className="ill-tread" />
    </g>
  );
}

export function RobotBlueprint({ className }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const minorId = `${uid}-minor`;
  const majorId = `${uid}-major`;

  return (
    <svg
      viewBox="0 0 600 440"
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      className={["blueprint", className].filter(Boolean).join(" ")}
      preserveAspectRatio="xMidYMid meet"
    >
      <title id={titleId}>Plano técnico de un robot diferencial</title>
      <desc id={descId}>
        Vista superior de un robot con dos ruedas, cinco sensores de línea, placa controladora y
        batería, siguiendo una pista junto a un tramo de laberinto. Un detalle amplía el circuito del
        LED: fuente de 5 voltios, resistencia de 220 ohmios y LED con caída de 2 voltios, que da una
        corriente de unos 13.6 miliamperios.
      </desc>

      <defs>
        <pattern id={minorId} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" className="ill-grid-minor" />
        </pattern>
        <pattern id={majorId} width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill={`url(#${minorId})`} />
          <path d="M100 0H0V100" className="ill-grid-major" />
        </pattern>
      </defs>

      <rect width="600" height="440" fill={`url(#${majorId})`} className="ill-grid-fill" />

      {/* Marcas de esquina del plano */}
      <path
        d="M12 28V12h16M572 12h16v16M588 412v16h-16M28 428H12v-16"
        className="ill-ink ill-thin"
      />

      {/* Tramo de laberinto (Rescue Maze) */}
      <g className="ill-maze">
        <path d="M36 36H156V126H36Z" className="ill-maze-floor" />
        <path
          d="M36 36H156M36 36V126H96M126 126H156V66M66 36V66H96M96 96H126V66M66 96V126"
          className="ill-maze-wall"
        />
        <rect x="104" y="44" width="14" height="14" rx="2" className="ill-victim" />
      </g>
      <text x="36" y="146" className="ill-label">
        laberinto · 30 cm
      </text>

      {/* Pista de línea (Kids / Line) */}
      <path d="M20 430C110 410 190 320 240 230S360 70 480 34" className="ill-track" />
      <text x="40" y="376" className="ill-label">
        pista de línea
      </text>

      {/* Robot */}
      <g transform="translate(240 230) rotate(29)">
        {/* Huella de los sensores sobre el suelo */}
        <path
          d={SENSOR_X.map((x) => `M${x - 7} -120a7 7 0 1 0 14 0a7 7 0 1 0 -14 0`).join(" ")}
          className="ill-footprint"
        />

        <rect x={-70} y={-90} width={140} height={170} rx={22} className="ill-chassis" />
        <Wheel x={-92} />
        <Wheel x={74} />

        {/* Motores */}
        <rect x={-66} y={-22} width={24} height={44} rx={4} className="ill-part" />
        <rect x={42} y={-22} width={24} height={44} rx={4} className="ill-part" />

        {/* Barra de sensores */}
        <rect x={-58} y={-106} width={116} height={16} rx={4} className="ill-part" />
        {SENSOR_X.map((x) => (
          <circle key={x} cx={x} cy={-98} r={3.5} className="ill-sensor" />
        ))}

        {/* Placa controladora */}
        <rect x={-36} y={-66} width={72} height={52} rx={4} className="ill-board" />
        <rect x={-13} y={-52} width={26} height={24} rx={2} className="ill-chip" />
        <path d={PIN_X.map((x) => `M${x} -61h3`).join(" ")} className="ill-pins" />
        <circle cx={26} cy={-22} r={7} className="ill-led-halo" />
        <circle cx={26} cy={-22} r={3.6} className="ill-led" />

        {/* Cableado */}
        <path
          d="M-28 -14C-34 -6-38-2-42 0M28 -14C34 -6 38-2 42 0M-8 -14V14M8 -14V14"
          className="ill-wire"
        />

        {/* Batería */}
        <rect x={-32} y={14} width={64} height={30} rx={4} className="ill-part" />
        <path d="M-22 29h8M-18 25v8M14 29h8" className="ill-ink ill-thin" />

        {/* Rueda loca */}
        <circle cx={0} cy={62} r={8} className="ill-part" />

        {/* Dirección de avance */}
        <path d="M0 -134V-164M-6 -156l6 -8 6 8" className="ill-accent-stroke" />

        {/* Cotas */}
        <path d="M-92 104H92M-92 98V110M92 98V110" className="ill-dim" />
        <text x={0} y={124} textAnchor="middle" className="ill-label">
          184 mm
        </text>
        <text x={-83} y={-42} textAnchor="middle" className="ill-label">
          Ø 65
        </text>
      </g>

      {/* Llamada al detalle del circuito */}
      <circle cx="273" cy="223" r="12" className="ill-callout-ring" />
      <path d="M283 230 372 300" className="ill-leader" />

      <g>
        <rect x="372" y="244" width="208" height="170" rx="12" className="ill-panel" />
        <text x="386" y="266" className="ill-caption">
          DETALLE · LED DE ESTADO
        </text>

        <path
          d="M400 292V316M400 324V352H556V326M556 308V292H500M440 292H400"
          className="ill-ink"
        />
        <path d="M390 316h20M394 324h12" className="ill-ink ill-thick" />
        <path d="M440 292l5 -8 10 16 10 -16 10 16 10 -16 10 16 5 -8" className="ill-ink" />
        <path d="M546 308h20l-10 18Z" className="ill-led-symbol" />
        <path d="M546 326h20" className="ill-ink" />
        <path d="M570 312l9 -7m-4 0h4v4M572 322l9 -7m-4 0h4v4" className="ill-accent-stroke ill-thin" />

        <text x="412" y="331" className="ill-label">
          5 V
        </text>
        <text x="470" y="280" textAnchor="middle" className="ill-label">
          220 Ω
        </text>
        <text x="540" y="322" textAnchor="end" className="ill-label">
          Vf 2 V
        </text>

        <text x="386" y="382" className="ill-mono">
          I = (5 V − 2 V) / 220 Ω
        </text>
        <text x="386" y="401" className="ill-mono ill-mono-strong">
          ≈ 13.6 mA
        </text>
      </g>
    </svg>
  );
}
