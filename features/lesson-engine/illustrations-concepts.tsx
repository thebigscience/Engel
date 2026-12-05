/**
 * Diagramas de conceptos que no tienen simulador (ensamble, documentación, CAD, software,
 * ROS 2, ética). Cumplen el elemento 7-003 «Representación visual» con un esquema propio del
 * concepto, no con un dibujo genérico. Mismo estilo que illustrations.tsx: trazo 2.5 px y
 * colores por variables del tema.
 */
import type { ReactElement } from "react";

const S = { fill: "none", stroke: "var(--ill-ink)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ACCENT = "var(--kids)";
const LABEL = { fontSize: 12, fill: "var(--ill-label)" } as const;
const INK = { fontSize: 12, fill: "var(--ill-ink)" } as const;

function Frame({ w, h }: { w: number; h: number }) {
  return <rect x="0" y="0" width={w} height={h} rx="12" fill="var(--surface-2)" />;
}

function Arrow({ id }: { id: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--ill-ink)" />
      </marker>
    </defs>
  );
}

function Box({ x, y, w, h, label, fill = "var(--ill-part)", bold = false }: { x: number; y: number; w: number; h: number; label: string; fill?: string; bold?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6" {...S} strokeWidth={2} fill={fill} />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" {...INK} fontWeight={bold ? 700 : 400}>
        {label}
      </text>
    </g>
  );
}

function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} {...S} fill="var(--ill-part)" />
      <circle cx={cx} cy={cy} r={2.5} fill="var(--ill-ink)" />
    </g>
  );
}

function Step({ n, x, y, label }: { n: string; x: number; y: number; label: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r="11" fill={ACCENT} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
        {n}
      </text>
      <text x={x + 18} y={y + 4} {...LABEL}>
        {label}
      </text>
    </g>
  );
}

export const CONCEPT_ILLUSTRATIONS = {
  /** 1.2-015: el ensamble va de abajo hacia arriba para no tapar tornillos. */
  "assembly-order": () => (
    <svg viewBox="0 0 360 170" aria-hidden="true">
      <Frame w={360} h={170} />
      <rect x="30" y="112" width="170" height="10" rx="3" {...S} fill="var(--ill-chassis)" />
      <rect x="48" y="122" width="24" height="14" rx="3" {...S} fill="var(--ill-part)" />
      <rect x="158" y="122" width="24" height="14" rx="3" {...S} fill="var(--ill-part)" />
      <Wheel cx={60} cy={140} r={16} />
      <Wheel cx={170} cy={140} r={16} />
      <rect x="80" y="86" width="70" height="24" rx="4" {...S} fill="var(--ill-part)" />
      <rect x="60" y="46" width="110" height="28" rx="4" {...S} fill="var(--ill-board)" />
      <path d="M115 74 V86 M70 74 C52 88 52 104 60 122" {...S} strokeWidth={2} stroke={ACCENT} />
      <Step n="1" x={226} y={140} label="Motores y ruedas" />
      <Step n="2" x={226} y={100} label="Batería" />
      <Step n="3" x={226} y={62} label="Placa" />
      <Step n="4" x={226} y={24} label="Cables al final" />
    </svg>
  ),
  /** 1.7-007: una entrada de bitácora con fecha y cuatro preguntas. */
  "log-page": () => (
    <svg viewBox="0 0 300 180" aria-hidden="true">
      <rect x="40" y="10" width="220" height="160" rx="8" {...S} fill="var(--ill-chassis)" />
      {[30, 70, 110, 150].map((y) => (
        <circle key={y} cx="40" cy={y} r="4" fill="var(--ill-ink)" />
      ))}
      <text x="60" y="34" {...INK} fontWeight={700}>
        10 de marzo
      </text>
      {(
        [
          ["Construí", 62],
          ["Probé", 90],
          ["Falló", 118],
          ["Lo mejoré", 146],
        ] as const
      ).map(([label, y]) => (
        <g key={label}>
          <text x="60" y={y} fontSize="12" fontWeight="700" fill={ACCENT}>
            {label}
          </text>
          <path d={`M136 ${y - 4} H244`} stroke="var(--ill-soft)" strokeWidth={2} strokeDasharray="4 4" />
        </g>
      ))}
    </svg>
  ),
  /** 2.1-001: pieza acotada sobre un sistema de coordenadas. */
  "cad-part": () => (
    <svg viewBox="0 0 340 180" aria-hidden="true">
      <Frame w={340} h={180} />
      {Array.from({ length: 13 }, (_, i) => (
        <path key={`v${i}`} d={`M${30 + i * 22} 16 V160`} stroke="var(--ill-soft)" strokeWidth={0.6} opacity={0.5} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <path key={`h${i}`} d={`M30 ${28 + i * 22} H294`} stroke="var(--ill-soft)" strokeWidth={0.6} opacity={0.5} />
      ))}
      <path d="M30 160 H300 M30 160 V12" {...S} strokeWidth={1.5} />
      <text x="306" y="164" {...LABEL}>
        x
      </text>
      <text x="22" y="12" {...LABEL}>
        y
      </text>
      <rect x="74" y="72" width="176" height="44" rx="6" {...S} fill="var(--ill-board)" />
      <circle cx="96" cy="94" r="6" {...S} fill="var(--surface)" />
      <circle cx="228" cy="94" r="6" {...S} fill="var(--surface)" />
      <path d="M74 126 V140 M250 126 V140 M74 134 H250" stroke={ACCENT} strokeWidth={1.5} />
      <text x="162" y="152" textAnchor="middle" {...LABEL}>
        ancho 80.0 mm
      </text>
      <path d="M96 52 V66 M228 52 V66 M96 58 H228" stroke={ACCENT} strokeWidth={1.5} />
      <text x="162" y="46" textAnchor="middle" {...LABEL}>
        60.0 mm entre agujeros
      </text>
    </svg>
  ),
  /** 2.3-010: el programa principal combina módulos; las dependencias van en un sentido. */
  "code-modules": () => (
    <svg viewBox="0 0 340 170" aria-hidden="true">
      <Arrow id="arr-modules" />
      <Frame w={340} h={170} />
      <Box x={120} y={14} w={100} h={32} label="robot.ino" fill="var(--ill-board)" bold />
      <Box x={14} y={108} w={92} h={32} label="sensores.h" />
      <Box x={124} y={108} w={92} h={32} label="control.h" />
      <Box x={234} y={108} w={92} h={32} label="motores.h" />
      <path d="M170 46 V104" {...S} strokeWidth={2} markerEnd="url(#arr-modules)" />
      <path d="M200 46 L270 104" {...S} strokeWidth={2} markerEnd="url(#arr-modules)" />
      <path d="M124 124 H110" {...S} strokeWidth={2} markerEnd="url(#arr-modules)" />
      <text x="170" y="164" textAnchor="middle" {...LABEL}>
        Cada flecha significa «usa»; nadie usa a robot.ino
      </text>
    </svg>
  ),
  /** 2.3-011: capas entre tu programa y el hardware. */
  "library-stack": () => (
    <svg viewBox="0 0 320 170" aria-hidden="true">
      <Frame w={320} h={170} />
      <Box x={40} y={16} w={240} h={36} label="Tu programa: sensor.read()" fill="var(--ill-board)" bold />
      <Box x={40} y={66} w={240} h={36} label="Librería: Wire.h (I²C)" />
      <Box x={40} y={116} w={240} h={36} label="Hardware: pines SDA y SCL" fill="var(--ill-chassis)" />
    </svg>
  ),
  /** 2.6-035: de la cámara al arreglo de NumPy que procesa OpenCV. */
  "camera-frames": () => (
    <svg viewBox="0 0 360 150" aria-hidden="true">
      <Arrow id="arr-cam" />
      <Frame w={360} h={150} />
      <rect x="16" y="50" width="56" height="50" rx="6" {...S} fill="var(--ill-board)" />
      <circle cx="44" cy="75" r="13" {...S} fill="var(--ill-chip)" />
      <text x="44" y="122" textAnchor="middle" {...LABEL}>
        Cámara
      </text>
      <path d="M74 75 H104" {...S} strokeWidth={2} markerEnd="url(#arr-cam)" />
      <Box x={106} y={56} w={104} h={38} label="capture_array()" />
      <text x="158" y="122" textAnchor="middle" {...LABEL}>
        Picamera2
      </text>
      <path d="M212 75 H242" {...S} strokeWidth={2} markerEnd="url(#arr-cam)" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={248 + i * 8} y={44 + i * 8} width="60" height="44" rx="3" {...S} strokeWidth={1.5} fill="var(--ill-part)" />
      ))}
      <text x="286" y="122" textAnchor="middle" {...LABEL}>
        240 × 320 × 3
      </text>
      <text x="286" y="138" textAnchor="middle" {...LABEL}>
        arreglo de NumPy
      </text>
    </svg>
  ),
  /** 3.1-006: al pasar de rampa a piso, el chasis entre ejes se acerca al suelo. */
  "ground-clearance": () => (
    <svg viewBox="0 0 340 170" aria-hidden="true">
      <Frame w={340} h={170} />
      <path d="M10 150 H170 L330 92" {...S} stroke="var(--ill-track)" />
      <path d="M100 126 L234 102" {...S} strokeWidth={6} stroke="var(--ill-ink)" />
      <Wheel cx={100} cy={138} r={12} />
      <Wheel cx={236} cy={114} r={12} />
      <path d="M170 114 V148" stroke={ACCENT} strokeWidth={2} strokeDasharray="3 3" />
      <text x="170" y="165" textAnchor="middle" fontSize="12" fontWeight="700" fill={ACCENT}>
        despeje h
      </text>
      <path d="M100 96 L236 72" stroke="var(--ill-soft)" strokeWidth={1.5} />
      <text x="168" y="74" textAnchor="middle" {...LABEL}>
        L entre ejes
      </text>
      <text x="290" y="140" textAnchor="middle" {...LABEL}>
        Δθ
      </text>
    </svg>
  ),
  /** 3.1-014: batería en bandeja con conector y sensores con conectores, accesibles desde arriba. */
  "service-access": () => (
    <svg viewBox="0 0 340 170" aria-hidden="true">
      <Arrow id="arr-service" />
      <Frame w={340} h={170} />
      <rect x="30" y="24" width="210" height="122" rx="12" {...S} fill="var(--ill-chassis)" />
      <rect x="60" y="40" width="80" height="44" rx="4" {...S} fill="var(--ill-board)" />
      <text x="100" y="66" textAnchor="middle" {...INK}>
        Placa
      </text>
      <rect x="150" y="96" width="96" height="34" rx="4" {...S} fill="var(--ill-part)" />
      <text x="198" y="117" textAnchor="middle" {...INK}>
        Batería
      </text>
      <path d="M250 113 H296" {...S} strokeWidth={2} stroke={ACCENT} markerEnd="url(#arr-service)" />
      <text x="292" y="100" textAnchor="middle" {...LABEL}>
        sale en 30 s
      </text>
      <rect x="160" y="44" width="20" height="12" rx="2" fill="var(--ill-ink)" />
      <rect x="160" y="64" width="20" height="12" rx="2" fill="var(--ill-ink)" />
      <text x="170" y="92" textAnchor="middle" {...LABEL}>
        conectores
      </text>
    </svg>
  ),
  /** 3.4-006: solo las celdas conocidas se guardan, con la tupla (x, y) como clave. */
  "dict-map": () => (
    <svg viewBox="0 0 360 172" aria-hidden="true">
      <Frame w={360} h={172} />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 20 + (i % 4) * 30;
        const y = 24 + Math.floor(i / 4) * 30;
        const known = [5, 6, 10].includes(i);
        return <rect key={i} x={x} y={y} width="28" height="28" rx="3" stroke="var(--ill-soft)" strokeWidth={1} fill={known ? "var(--ill-board)" : "none"} />;
      })}
      <text x="78" y="162" textAnchor="middle" {...LABEL}>
        Celdas conocidas en azul
      </text>
      <rect x="160" y="22" width="184" height="112" rx="6" {...S} strokeWidth={2} fill="var(--ill-chassis)" />
      {(
        [
          ["(1, 1)", "pared norte"],
          ["(2, 1)", "víctima"],
          ["(2, 2)", "rampa"],
        ] as const
      ).map(([k, v], i) => (
        <g key={k}>
          <text x="174" y={50 + i * 30} fontFamily="var(--font-mono)" {...INK}>
            {k}
          </text>
          <text x="228" y={50 + i * 30} {...LABEL}>
            →
          </text>
          <text x="246" y={50 + i * 30} fontFamily="var(--font-mono)" {...INK}>
            {`"${v}"`}
          </text>
        </g>
      ))}
    </svg>
  ),
  /** 3.4-014: la RAM se borra al apagar; un archivo o la flash conservan el mapa. */
  "ram-vs-flash": () => (
    <svg viewBox="0 0 340 160" aria-hidden="true">
      <Frame w={340} h={160} />
      <rect x="24" y="30" width="130" height="74" rx="8" stroke="var(--ill-ink)" strokeWidth={2} strokeDasharray="6 5" fill="none" />
      <text x="89" y="62" textAnchor="middle" {...INK} fontWeight={700}>
        RAM
      </text>
      <text x="89" y="82" textAnchor="middle" {...LABEL}>
        mapa en memoria
      </text>
      <text x="89" y="130" textAnchor="middle" {...LABEL}>
        Se borra al apagar
      </text>
      <rect x="186" y="30" width="130" height="74" rx="8" {...S} strokeWidth={2} fill="var(--ill-board)" />
      <text x="251" y="62" textAnchor="middle" {...INK} fontWeight={700}>
        Archivo o flash
      </text>
      <text x="251" y="82" textAnchor="middle" fontFamily="var(--font-mono)" {...LABEL}>
        mapa.json
      </text>
      <text x="251" y="130" textAnchor="middle" {...LABEL}>
        Se conserva y se carga
      </text>
    </svg>
  ),
  /** 4.1-020: nodos que publican y se suscriben a tópicos. */
  "ros-topics": () => (
    <svg viewBox="0 0 360 170" aria-hidden="true">
      <Arrow id="arr-ros" />
      <Frame w={360} h={170} />
      {(
        [
          ["cámara", 60, 50],
          ["visión", 180, 50],
          ["navegación", 300, 50],
        ] as const
      ).map(([name, cx, cy]) => (
        <g key={name}>
          <ellipse cx={cx} cy={cy} rx="50" ry="20" {...S} strokeWidth={2} fill="var(--ill-board)" />
          <text x={cx} y={cy + 4} textAnchor="middle" {...INK} fontWeight={700}>
            {name}
          </text>
        </g>
      ))}
      <Box x={70} y={110} w={100} h={30} label="/imagen" />
      <Box x={190} y={110} w={100} h={30} label="/victimas" />
      <path d="M68 70 L108 108" {...S} strokeWidth={2} markerEnd="url(#arr-ros)" />
      <path d="M134 108 L168 72" {...S} strokeWidth={2} markerEnd="url(#arr-ros)" />
      <path d="M192 70 L228 108" {...S} strokeWidth={2} markerEnd="url(#arr-ros)" />
      <path d="M256 108 L290 72" {...S} strokeWidth={2} markerEnd="url(#arr-ros)" />
      <text x="180" y="160" textAnchor="middle" {...LABEL}>
        Nodos (óvalos) publican y se suscriben a tópicos (rectángulos)
      </text>
    </svg>
  ),
  /** 4.1-021: preguntas que se responden antes de construir. */
  "ethics-questions": () => (
    <svg viewBox="0 0 360 170" aria-hidden="true">
      <Frame w={360} h={170} />
      <rect x="22" y="56" width="70" height="56" rx="10" {...S} fill="var(--ill-chassis)" />
      <circle cx="57" cy="72" r="8" {...S} fill="var(--ill-chip)" />
      <path d="M40 112 V126 M74 112 V126" {...S} />
      {(
        [
          ["Seguridad", "¿Puede dañar a alguien?"],
          ["Privacidad", "¿Qué datos guarda y quién los ve?"],
          ["Equidad", "¿Funciona igual para todas las personas?"],
          ["Responsabilidad", "¿Quién responde si falla?"],
        ] as const
      ).map(([title, q], i) => (
        <g key={title}>
          <text x="112" y={34 + i * 36} fontSize="12" fontWeight="700" fill={ACCENT}>
            {title}
          </text>
          <text x="112" y={50 + i * 36} {...LABEL}>
            {q}
          </text>
        </g>
      ))}
    </svg>
  ),
} satisfies Record<string, () => ReactElement>;
