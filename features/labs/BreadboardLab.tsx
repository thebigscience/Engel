"use client";
/**
 * Laboratorio de protoboard: montar resistores, LED, cables, botones y un potenciómetro en una
 * protoboard de media medida y medir con un multímetro (V, A, Ω). Toda la electricidad viene de
 * simulators/breadboard.ts (análisis nodal probado); aquí solo se dibuja y se interactúa.
 */
import { useId, useMemo, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from "react";
import {
  COLUMNS,
  LEAD_COUNT,
  LED_COLORS,
  PRESETS,
  RESISTOR_VALUES,
  ROWS,
  leadsOf,
  measureCurrent,
  measureResistance,
  measureVoltage,
  nodeLabel,
  nodeOf,
  parseHole,
  solveCircuit,
  type Circuit,
  type LedColor,
  type MeterReading,
  type Part,
  type PartKind,
  type Rail,
  type Row,
} from "@/simulators/breadboard";
import b from "./breadboard.module.css";
import s from "./labs.module.css";

// ---------- Geometría del dibujo ----------
const P = 16;
const X0 = 70;
const BOARD_ROWS: (Row | Rail)[] = ["TP", "TN", ...ROWS, "BP", "BN"];
const ROW_Y: Record<Row | Rail, number> = {
  TP: 22,
  TN: 38,
  a: 66,
  b: 82,
  c: 98,
  d: 114,
  e: 130,
  f: 162,
  g: 178,
  h: 194,
  i: 210,
  j: 226,
  BP: 254,
  BN: 270,
};
const W = X0 + (COLUMNS - 1) * P + 26;
const H = 292;
const hx = (col: number) => X0 + (col - 1) * P;
function holeXY(id: string): [number, number] {
  const h = parseHole(id)!;
  return [hx(h.col), ROW_Y[h.row]];
}
const RAIL_NAME: Record<Rail, string> = { TP: "riel + de arriba", TN: "riel − de arriba", BP: "riel + de abajo", BN: "riel − de abajo" };
function holeName(id: string): string {
  const h = parseHole(id)!;
  return h.kind === "rail" ? `${RAIL_NAME[h.row as Rail]}, columna ${h.col}` : `${h.row}${h.col}`;
}

// ---------- Pantalla táctil ----------
const COARSE = "(pointer: coarse)";
function subscribeCoarse(onChange: () => void) {
  const m = matchMedia(COARSE);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}

// ---------- Formato ----------
function si(value: number, unit: string): string {
  if (!Number.isFinite(value)) return "OL";
  const a = Math.abs(value);
  const scales: [number, string][] = [
    [1e6, "M"],
    [1e3, "k"],
    [1, ""],
    [1e-3, "m"],
    [1e-6, "µ"],
  ];
  const [k, p] = a < 1e-9 ? [1, ""] : (scales.find(([f]) => a >= f) ?? [1e-6, "µ"]);
  const n = value / k;
  const d = Math.abs(n) >= 100 ? 1 : Math.abs(n) >= 10 ? 2 : 3;
  return `${n.toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d })} ${p}${unit}`;
}
const ohmsLabel = (r: number) => (r >= 1000 ? `${r / 1000} kΩ` : `${r} Ω`);

const KIND_LABEL: Record<PartKind, string> = { resistor: "Resistor", led: "LED", wire: "Cable", button: "Botón", pot: "Potenciómetro" };
const PREFIX: Record<PartKind, string> = { resistor: "R", led: "LED", wire: "W", button: "SW", pot: "P" };
const LEAD_NAMES: Record<PartKind, string[]> = {
  resistor: ["pata 1", "pata 2"],
  led: ["ánodo (+, pata larga)", "cátodo (−, pata corta)"],
  wire: ["un extremo", "el otro extremo"],
  button: ["pata 1", "pata 2"],
  pot: ["extremo 1", "cursor (pata central)", "extremo 2"],
};

type Tool = { mode: "place"; kind: PartKind } | { mode: "probe"; probe: "red" | "black" };
type MeterMode = "V" | "A" | "Ω";

function nextId(parts: Part[], kind: PartKind): string {
  const used = new Set(parts.map((p) => p.id));
  for (let i = 1; ; i++) if (!used.has(`${PREFIX[kind]}${i}`)) return `${PREFIX[kind]}${i}`;
}

function buildPart(kind: PartKind, id: string, holes: string[], opts: { ohms: number; color: LedColor }): Part {
  switch (kind) {
    case "resistor":
      return { id, kind, ohms: opts.ohms, a: holes[0]!, b: holes[1]! };
    case "led":
      return { id, kind, color: opts.color, anode: holes[0]!, cathode: holes[1]! };
    case "wire":
      return { id, kind, a: holes[0]!, b: holes[1]! };
    case "button":
      return { id, kind, pressed: false, a: holes[0]!, b: holes[1]! };
    case "pot":
      return { id, kind, ohms: 10_000, wiper: 0.5, a: holes[0]!, w: holes[1]!, b: holes[2]! };
  }
}

function clone(c: Circuit): Circuit {
  return { ...c, parts: c.parts.map((p) => ({ ...p })) };
}

export function BreadboardLab() {
  const uid = useId();
  const [circuit, setCircuit] = useState<Circuit>(() => clone(PRESETS[0]!.circuit));
  const [tool, setTool] = useState<Tool>({ mode: "place", kind: "resistor" });
  const [ohms, setOhms] = useState<number>(220);
  const [color, setColor] = useState<LedColor>("rojo");
  const [pending, setPending] = useState<string[]>([]);
  const [cursor, setCursor] = useState<[number, number]>([2, 5]);
  const [meter, setMeter] = useState<MeterMode>("V");
  const [red, setRed] = useState<string>("c5");
  const [black, setBlack] = useState<string>("TN1");
  const [ammeterPart, setAmmeterPart] = useState<string>("R1");
  const [message, setMessage] = useState<string>("");
  /** Tamaño del tablero: «auto» lo decide la pantalla (más grande con pantalla táctil). */
  const [zoom, setZoom] = useState<"auto" | "in" | "out">("auto");
  const coarse = useSyncExternalStore(subscribeCoarse, () => matchMedia(COARSE).matches, () => false);
  const large = zoom === "in" || (zoom === "auto" && coarse);

  const sol = useMemo(() => solveCircuit(circuit), [circuit]);
  const occupied = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of circuit.parts) for (const l of leadsOf(p)) m.set(l.hole, p.id);
    return m;
  }, [circuit]);

  const reading: MeterReading =
    meter === "V" ? measureVoltage(circuit, sol, red, black) : meter === "A" ? measureCurrent(sol, ammeterPart) : measureResistance(circuit, red, black);

  const cursorHole = `${BOARD_ROWS[cursor[0]]}${cursor[1]}`;
  const instruction =
    tool.mode === "probe"
      ? `Elige el agujero para la punta ${tool.probe === "red" ? "roja" : "negra"}.`
      : `Coloca ${LEAD_NAMES[tool.kind][pending.length]} de ${KIND_LABEL[tool.kind]}${tool.kind === "resistor" ? ` ${ohmsLabel(ohms)}` : tool.kind === "led" ? ` ${LED_COLORS[color].label.toLowerCase()}` : ""}: elige un agujero.`;

  function update(f: (c: Circuit) => void) {
    setCircuit((prev) => {
      const next = clone(prev);
      f(next);
      return next;
    });
  }

  function pickTool(t: Tool) {
    setTool(t);
    setPending([]);
    setMessage("");
  }

  function choose(hole: string) {
    if (tool.mode === "probe") {
      if (tool.probe === "red") setRed(hole);
      else setBlack(hole);
      setMessage(`Punta ${tool.probe === "red" ? "roja" : "negra"} en ${holeName(hole)} (${nodeLabel(nodeOf(hole))}).`);
      return;
    }
    const owner = occupied.get(hole);
    if (owner) return setMessage(`El agujero ${holeName(hole)} ya tiene una pata de ${owner}. Cada agujero admite una sola pata.`);
    if (pending.includes(hole)) return setMessage("Ese agujero ya lo elegiste para otra pata.");
    const holes = [...pending, hole];
    if (holes.length < LEAD_COUNT[tool.kind]) {
      setPending(holes);
      setMessage(`${LEAD_NAMES[tool.kind][holes.length - 1]} en ${holeName(hole)}.`);
      return;
    }
    const id = nextId(circuit.parts, tool.kind);
    update((c) => c.parts.push(buildPart(tool.kind, id, holes, { ohms, color })));
    setPending([]);
    if (tool.kind !== "wire") setAmmeterPart(id);
    setMessage(`${id} colocado entre ${holes.map(holeName).join(" y ")}.`);
  }

  /**
   * Con el dedo, el primer toque solo marca el agujero (y dice cuál es); el segundo toque en el
   * mismo agujero lo elige. Así un toque un poco desviado no coloca una pata donde no era.
   */
  function tapHole(e: MouseEvent<SVGRectElement>, ri: number, col: number, id: string) {
    const touch = (e.nativeEvent as PointerEvent).pointerType === "touch";
    const already = cursor[0] === ri && cursor[1] === col;
    setCursor([ri, col]);
    if (touch && !already) {
      setMessage(`Agujero ${holeName(id)}. Toca otra vez para elegirlo.`);
      return;
    }
    choose(id);
  }

  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    const [r, c] = cursor;
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      setCursor([Math.min(BOARD_ROWS.length - 1, Math.max(0, r + m[0])), Math.min(COLUMNS, Math.max(1, c + m[1]))]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(cursorHole);
    } else if (e.key === "Escape" && pending.length) {
      setPending([]);
      setMessage("Colocación cancelada.");
    }
  }

  const cursorOwner = occupied.get(cursorHole);
  const cursorText = `Cursor en ${holeName(cursorHole)}, ${nodeLabel(nodeOf(cursorHole))}${cursorOwner ? `, ocupado por ${cursorOwner}` : ", libre"}.`;
  const shorted = sol.warnings.some((w) => w.code === "corto");

  return (
    <div className={b.lab}>
      <section className={b.toolbar} aria-labelledby={`${uid}-tools`}>
        <h2 id={`${uid}-tools`} className={s.h2}>
          Componentes
        </h2>
        <div className={b.tools} role="group" aria-label="Herramienta">
          {(Object.keys(KIND_LABEL) as PartKind[]).map((k) => (
            <button key={k} type="button" className={b.chip} aria-pressed={tool.mode === "place" && tool.kind === k} onClick={() => pickTool({ mode: "place", kind: k })}>
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <div className={b.options}>
          <div className="field">
            <label htmlFor={`${uid}-ohms`}>Valor del resistor</label>
            <select id={`${uid}-ohms`} className="select" value={ohms} onChange={(e) => setOhms(Number(e.target.value))}>
              {RESISTOR_VALUES.map((r) => (
                <option key={r} value={r}>
                  {ohmsLabel(r)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-color`}>Color del LED</label>
            <select id={`${uid}-color`} className="select" value={color} onChange={(e) => setColor(e.target.value as LedColor)}>
              {(Object.keys(LED_COLORS) as LedColor[]).map((k) => (
                <option key={k} value={k}>
                  {LED_COLORS[k].label} (Vf típica {LED_COLORS[k].vf} V)
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={b.presets}>
          <span className={b.presetsLabel}>Circuitos de ejemplo</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={b.chip}
              title={p.description}
              onClick={() => {
                setCircuit(clone(p.circuit));
                setPending([]);
                const first = p.circuit.parts.find((x) => x.kind !== "wire");
                if (first) setAmmeterPart(first.id);
                setMessage(`${p.label}: ${p.description}`);
              }}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              update((c) => (c.parts = []));
              setPending([]);
              setMessage("Protoboard vacía.");
            }}
          >
            Vaciar protoboard
          </button>
        </div>
      </section>

      <section className={b.boardWrap} aria-labelledby={`${uid}-board`}>
        <h2 id={`${uid}-board`} className="visually-hidden">
          Protoboard
        </h2>
        <p className={b.instruction}>{instruction}</p>
        <div className={b.zoomRow}>
          <button type="button" className="btn btn--ghost" onClick={() => setZoom(large ? "out" : "in")}>
            {large ? "Tablero más pequeño" : "Tablero más grande"}
          </button>
        </div>
        <div className={b.scroll}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className={b.board}
            data-zoom={zoom}
            role="application"
            aria-roledescription="protoboard"
            aria-label="Protoboard de 30 columnas. Usa las flechas para recorrer los agujeros y Enter para elegir uno; Escape cancela."
            aria-describedby={`${uid}-cursor`}
            tabIndex={0}
            onKeyDown={onKey}
          >
            <rect x={X0 - 22} y={6} width={W - X0 + 14} height={H - 12} rx={8} className={b.body} />
            <rect x={X0 - 22} y={140} width={W - X0 + 14} height={12} className={b.channel} />
            <line x1={X0 - 8} x2={W - 14} y1={13} y2={13} className={b.railPlus} />
            <line x1={X0 - 8} x2={W - 14} y1={47} y2={47} className={b.railMinus} />
            <line x1={X0 - 8} x2={W - 14} y1={245} y2={245} className={b.railPlus} />
            <line x1={X0 - 8} x2={W - 14} y1={279} y2={279} className={b.railMinus} />
            <text x={hx(COLUMNS) + 12} y={ROW_Y.TP + 4} textAnchor="middle" className={b.railLabel}>
              +
            </text>
            <text x={hx(COLUMNS) + 12} y={ROW_Y.TN + 4} textAnchor="middle" className={b.railLabel}>
              −
            </text>
            <text x={hx(COLUMNS) + 12} y={ROW_Y.BP + 4} textAnchor="middle" className={b.railLabel}>
              +
            </text>
            <text x={hx(COLUMNS) + 12} y={ROW_Y.BN + 4} textAnchor="middle" className={b.railLabel}>
              −
            </text>
            {ROWS.map((r) => (
              <text key={r} x={X0 - 14} y={ROW_Y[r] + 3} textAnchor="middle" className={b.rowLabel}>
                {r}
              </text>
            ))}
            {[1, 5, 10, 15, 20, 25, 30].map((c) => (
              <text key={c} x={hx(c)} y={ROW_Y.a - 9} textAnchor="middle" className={b.rowLabel}>
                {c}
              </text>
            ))}

            {/* Fuente: alimenta solo los rieles de arriba. */}
            <g aria-hidden="true">
              <rect x={4} y={14} width={38} height={32} rx={4} className={circuit.supplyOn ? b.supplyOn : b.supplyOff} />
              <text x={23} y={34} textAnchor="middle" className={b.supplyText}>
                {circuit.supplyVolts} V
              </text>
              <path d={`M42 ${ROW_Y.TP}H${hx(1) - 5}`} className={b.leadPlus} />
              <path d={`M42 ${ROW_Y.TN}H${hx(1) - 5}`} className={b.leadMinus} />
            </g>

            {BOARD_ROWS.map((row, ri) =>
              Array.from({ length: COLUMNS }, (_, i) => {
                const col = i + 1;
                const id = `${row}${col}`;
                const isCursor = cursor[0] === ri && cursor[1] === col;
                return (
                  <g key={id}>
                    {/* Zona de toque: toda la celda alrededor del agujero, no solo el punto. */}
                    <rect x={hx(col) - P / 2} y={ROW_Y[row] - P / 2} width={P} height={P} className={b.hit} data-hole={id} onClick={(e) => tapHole(e, ri, col, id)} />
                    <rect x={hx(col) - 4} y={ROW_Y[row] - 4} width={8} height={8} rx={1.5} className={pending.includes(id) ? b.holePending : isCursor ? b.holeCursor : b.hole} />
                  </g>
                );
              }),
            )}

            {circuit.parts.map((p) => (
              <PartShape key={p.id} part={p} brightness={sol.parts.get(p.id)?.brightness ?? 0} damaged={sol.warnings.some((w) => w.part === p.id && w.code === "led-sobrecorriente")} />
            ))}

            {meter !== "A" ? (
              <g aria-hidden="true">
                <Probe hole={red} tone="red" />
                <Probe hole={black} tone="black" />
              </g>
            ) : null}
          </svg>
        </div>
        <div className={b.picker}>
          <div className="field">
            <label htmlFor={`${uid}-fila`}>Fila</label>
            <select id={`${uid}-fila`} className="select" value={cursor[0]} onChange={(e) => setCursor([Number(e.target.value), cursor[1]])}>
              {BOARD_ROWS.map((row, ri) => (
                <option key={row} value={ri}>
                  {row in RAIL_NAME ? RAIL_NAME[row as Rail] : row}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-col`}>Columna</label>
            <select id={`${uid}-col`} className="select" value={cursor[1]} onChange={(e) => setCursor([cursor[0], Number(e.target.value)])}>
              {Array.from({ length: COLUMNS }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn--secondary" onClick={() => choose(cursorHole)}>
            {tool.mode === "probe" ? `Poner la punta en ${holeName(cursorHole)}` : `Elegir ${holeName(cursorHole)}`}
          </button>
        </div>
        <p id={`${uid}-cursor`} className={b.status} aria-live="polite">
          {message || cursorText}
        </p>
      </section>

      <section className={b.meter} aria-labelledby={`${uid}-meter`}>
        <h2 id={`${uid}-meter`} className={s.h2}>
          Multímetro
        </h2>
        <div className={b.tools} role="radiogroup" aria-label="Función del multímetro">
          {(["V", "A", "Ω"] as MeterMode[]).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={meter === m} className={b.chip} onClick={() => setMeter(m)}>
              {m === "V" ? "Voltaje (V)" : m === "A" ? "Corriente (A)" : "Resistencia (Ω)"}
            </button>
          ))}
        </div>
        <output className={b.display} data-error={!reading.ok || undefined} aria-live="polite">
          {reading.ok ? si(reading.value, reading.unit) : "- - -"}
        </output>
        {reading.ok && reading.note ? <p className={b.note}>{reading.note}</p> : null}
        {!reading.ok ? <p className={b.note}>{reading.message}</p> : null}
        {meter === "A" ? (
          <div className="field">
            <label htmlFor={`${uid}-amm`}>Amperímetro en serie con</label>
            <select id={`${uid}-amm`} className="select" value={ammeterPart} onChange={(e) => setAmmeterPart(e.target.value)}>
              {circuit.parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} ({KIND_LABEL[p.kind]})
                </option>
              ))}
            </select>
            <p className={b.note}>En un circuito real hay que abrir el camino e intercalar el amperímetro; nunca se conecta en paralelo.</p>
          </div>
        ) : (
          <div className={b.probes}>
            <button type="button" className={b.chip} aria-pressed={tool.mode === "probe" && tool.probe === "red"} onClick={() => pickTool({ mode: "probe", probe: "red" })}>
              <span className={b.dotRed} aria-hidden="true" /> Punta roja: {holeName(red)}
            </button>
            <button type="button" className={b.chip} aria-pressed={tool.mode === "probe" && tool.probe === "black"} onClick={() => pickTool({ mode: "probe", probe: "black" })}>
              <span className={b.dotBlack} aria-hidden="true" /> Punta negra: {holeName(black)}
            </button>
          </div>
        )}
        <fieldset className={b.supply}>
          <legend>Fuente</legend>
          <div className="field">
            <label htmlFor={`${uid}-v`}>Voltaje</label>
            <select id={`${uid}-v`} className="select" value={circuit.supplyVolts} onChange={(e) => update((c) => (c.supplyVolts = Number(e.target.value)))}>
              <option value={3.3}>3.3 V</option>
              <option value={5}>5 V</option>
              <option value={9}>9 V</option>
            </select>
          </div>
          <label className={s.check}>
            <input type="checkbox" checked={circuit.supplyOn} onChange={(e) => update((c) => (c.supplyOn = e.target.checked))} />
            Fuente encendida
          </label>
          <p className={b.note}>
            Corriente de la fuente: <span className="mono">{si(sol.supplyCurrent, "A")}</span>
          </p>
        </fieldset>
      </section>

      <section className={b.parts} aria-labelledby={`${uid}-parts`}>
        <h2 id={`${uid}-parts`} className={s.h2}>
          Montaje y lecturas
        </h2>
        {sol.warnings.length ? (
          <ul className={b.warnings} role={shorted ? "alert" : undefined}>
            {sol.warnings.map((w, i) => (
              <li key={i} data-code={w.code}>
                {w.message}
              </li>
            ))}
          </ul>
        ) : null}
        {circuit.parts.length ? (
          <div className={b.tableWrap} role="region" tabIndex={0} aria-label="Componentes colocados">
            <table className="data-table">
              <caption className="visually-hidden">Componentes colocados con su corriente, voltaje y potencia</caption>
              <thead>
                <tr>
                  <th scope="col">Componente</th>
                  <th scope="col">Patas</th>
                  <th scope="col">Corriente</th>
                  <th scope="col">Voltaje</th>
                  <th scope="col">Potencia</th>
                  <th scope="col">
                    <span className="visually-hidden">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {circuit.parts.map((p) => {
                  const r = sol.parts.get(p.id);
                  return (
                    <tr key={p.id}>
                      <th scope="row">
                        {p.id} <span className={b.kind}>{describe(p)}</span>
                      </th>
                      <td className="mono">{leadsOf(p).map((l) => l.hole).join(" · ")}</td>
                      <td className="mono">{r ? si(r.current, "A") : "—"}</td>
                      <td className="mono">{r ? si(r.voltage, "V") : "—"}</td>
                      <td className="mono">{r ? si(r.power, "W") : "—"}</td>
                      <td>
                        <div className={b.rowActions}>
                          {p.kind === "button" ? (
                            <button type="button" className="btn btn--ghost" aria-pressed={p.pressed} onClick={() => update((c) => ((c.parts.find((x) => x.id === p.id) as typeof p).pressed = !p.pressed))}>
                              {p.pressed ? "Soltar" : "Pulsar"}
                            </button>
                          ) : null}
                          {p.kind === "pot" ? (
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.01}
                              value={p.wiper}
                              aria-label={`Cursor de ${p.id}`}
                              aria-valuetext={`${Math.round(p.wiper * 100)} % desde el extremo 1`}
                              onChange={(e) => update((c) => ((c.parts.find((x) => x.id === p.id) as typeof p).wiper = Number(e.target.value)))}
                            />
                          ) : null}
                          <button type="button" className="btn btn--ghost" aria-label={`Quitar ${p.id}`} onClick={() => update((c) => (c.parts = c.parts.filter((x) => x.id !== p.id)))}>
                            Quitar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={b.note}>La protoboard está vacía. Elige un componente y luego los agujeros de sus patas, o carga un circuito de ejemplo.</p>
        )}
      </section>

      <section className={s.try} aria-labelledby={`${uid}-try`}>
        <h2 id={`${uid}-try`} className={s.h2}>
          Prueba esto
        </h2>
        <ul>
          <li>Carga «LED con 220 Ω» y mide la corriente con el amperímetro en serie con R1. Compárala con (5 − 2) / 220.</li>
          <li>Carga «LED sin resistencia» y lee la corriente de la fuente. ¿Por qué el LED necesita la resistencia?</li>
          <li>Con «Divisor 10 k / 10 k», pon la punta roja en la tira del punto medio y la negra en el riel −. Luego apaga la fuente y mide la resistencia entre esos mismos puntos.</li>
          <li>Carga «Rieles de abajo sin unir». Mide el voltaje en el riel + de abajo y arréglalo con dos cables.</li>
          <li>Coloca un resistor con las dos patas en la misma tira de 5 agujeros. ¿Qué dice el aviso?</li>
        </ul>
      </section>
    </div>
  );
}

function describe(p: Part): string {
  switch (p.kind) {
    case "resistor":
      return `resistor ${ohmsLabel(p.ohms)}`;
    case "led":
      return `LED ${LED_COLORS[p.color].label.toLowerCase()}`;
    case "wire":
      return "cable";
    case "button":
      return p.pressed ? "botón pulsado" : "botón suelto";
    case "pot":
      return `potenciómetro ${ohmsLabel(p.ohms)}`;
  }
}

function Probe({ hole, tone }: { hole: string; tone: "red" | "black" }) {
  const [x, y] = holeXY(hole);
  const dx = tone === "red" ? -10 : 10;
  return (
    <g className={tone === "red" ? b.probeRed : b.probeBlack}>
      <line x1={x} y1={y} x2={x + dx} y2={y - 16} />
      <circle cx={x} cy={y} r={3.2} />
    </g>
  );
}

function PartShape({ part, brightness, damaged }: { part: Part; brightness: number; damaged: boolean }) {
  const leads = leadsOf(part).map((l) => holeXY(l.hole));
  const [x1, y1] = leads[0]!;
  const [x2, y2] = leads[leads.length - 1]!;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  switch (part.kind) {
    case "wire":
      return <path d={`M${x1} ${y1}Q${mx} ${my - 14} ${x2} ${y2}`} className={b.wire} aria-hidden="true" />;
    case "resistor":
      return (
        <g aria-hidden="true">
          <line x1={x1} y1={y1} x2={x2} y2={y2} className={b.lead} />
          <rect x={mx - 10} y={my - 5} width={20} height={10} rx={4} transform={`rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI} ${mx} ${my})`} className={b.resistor} />
          <circle cx={x1} cy={y1} r={2.4} className={b.pin} />
          <circle cx={x2} cy={y2} r={2.4} className={b.pin} />
        </g>
      );
    case "led":
      return (
        <g aria-hidden="true">
          <line x1={x1} y1={y1} x2={mx} y2={my} className={b.lead} />
          <line x1={x2} y1={y2} x2={mx} y2={my} className={b.lead} />
          {brightness > 0 ? <circle cx={mx} cy={my} r={9 + 6 * brightness} className={b.glow} data-color={part.color} opacity={0.25 + 0.5 * brightness} /> : null}
          <circle cx={mx} cy={my} r={7} className={b.led} data-color={part.color} data-on={brightness > 0 || undefined} data-damaged={damaged || undefined} />
          <text x={x1} y={y1 - 6} textAnchor="middle" className={b.pinLabel}>
            +
          </text>
          <circle cx={x1} cy={y1} r={2.4} className={b.pin} />
          <circle cx={x2} cy={y2} r={2.4} className={b.pin} />
        </g>
      );
    case "button":
      return (
        <g aria-hidden="true">
          <line x1={x1} y1={y1} x2={x2} y2={y2} className={b.lead} />
          <rect x={mx - 8} y={my - 8} width={16} height={16} rx={3} className={b.button} data-pressed={part.pressed || undefined} />
          <circle cx={x1} cy={y1} r={2.4} className={b.pin} />
          <circle cx={x2} cy={y2} r={2.4} className={b.pin} />
        </g>
      );
    case "pot": {
      const [wx, wy] = leads[1]!;
      return (
        <g aria-hidden="true">
          <rect x={Math.min(x1, x2) - 6} y={Math.min(y1, wy, y2) - 22} width={Math.abs(x2 - x1) + 12} height={16} rx={4} className={b.pot} />
          {leads.map(([x, y], i) => (
            <g key={i}>
              <line x1={x} y1={y} x2={x} y2={Math.min(y1, wy, y2) - 6} className={b.lead} />
              <circle cx={x} cy={y} r={2.4} className={b.pin} />
            </g>
          ))}
          <circle cx={Math.min(x1, x2) + part.wiper * Math.abs(x2 - x1)} cy={Math.min(y1, wy, y2) - 14} r={3} className={b.potKnob} />
          <text x={wx} y={Math.min(y1, wy, y2) - 26} textAnchor="middle" className={b.pinLabel}>
            {part.id}
          </text>
        </g>
      );
    }
  }
}
