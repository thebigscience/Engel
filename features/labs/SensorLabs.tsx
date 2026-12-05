"use client";
/**
 * Laboratorios de sensores y señales: calibración de reflectancia y osciloscopio didáctico.
 * La interfaz solo presenta; las lecturas y las mediciones vienen de
 * simulators/reflectance.ts y simulators/scope.ts (probados).
 */
import { useEffect, useMemo, useState } from "react";
import { usePrefersReducedMotion } from "@/features/lesson-engine/useReducedMotion";
import { StatusBadge } from "@/components/ui";
import { mulberry32 } from "@/simulators/random";
import {
  ADC_MAX,
  DEFAULT_REFLECTANCE,
  captureSurface,
  decideCalibrated,
  decideRaw,
  lineEstimateCm,
  makeSensors,
  normalize,
  readBar,
  truthUnder,
  type Calibration,
  type Decision,
  type Wiring,
} from "@/simulators/reflectance";
import { sensorOffsets } from "@/simulators/line-follower";
import {
  DEFAULT_SIGNAL,
  DIVS_X,
  DIVS_Y,
  TIME_PER_DIV,
  VOLTS_PER_DIV,
  acquire,
  measure,
  rcSteadyState,
  type Edge,
  type SignalKind,
  type SignalParams,
} from "@/simulators/scope";
import { distanceFromEcho, echoMicros } from "@/simulators/ultrasonic";
import { LabLayout, Readout, Slider, fmt, signed } from "./controls";
import s from "./labs.module.css";

const DECISION_TEXT: Record<Decision, string> = { linea: "línea", piso: "piso", "sin-contraste": "sin contraste" };

type Mode = "unico" | "calibrado";

export function ReflectanceLab() {
  const [lineCm, setLineCm] = useState(0);
  const [wiring, setWiring] = useState<Wiring>("negro-alto");
  const [ambient, setAmbient] = useState(0.05);
  const [variation, setVariation] = useState(20);
  const [noise, setNoise] = useState(DEFAULT_REFLECTANCE.noise);
  const [seed, setSeed] = useState(3);
  const [reads, setReads] = useState(0);
  const [mode, setMode] = useState<Mode>("unico");
  const [threshold, setThreshold] = useState(512);
  const [lineIsAbove, setLineIsAbove] = useState(true);
  const [white, setWhite] = useState<{ values: number[]; key: string } | null>(null);
  const [black, setBlack] = useState<{ values: number[]; key: string } | null>(null);

  const setup = { ...DEFAULT_REFLECTANCE, wiring, ambient, noise };
  const units = useMemo(() => makeSensors(setup.count, variation / 100, seed), [setup.count, variation, seed]);
  // La calibración vale para un juego de sensores, un cableado y una luz ambiente.
  const key = `${wiring}|${ambient}|${variation}|${seed}|${noise}`;
  const raw = useMemo(
    () => readBar({ ...DEFAULT_REFLECTANCE, wiring, ambient, noise }, units, lineCm / 100, mulberry32(seed * 7919 + reads)),
    [wiring, ambient, noise, units, lineCm, seed, reads],
  );
  const truth = truthUnder(setup, lineCm / 100);
  const calibration: Calibration | null = white && black ? { white: white.values, black: black.values } : null;
  const stale = (white !== null && white.key !== key) || (black !== null && black.key !== key);

  const decisions: Decision[] = raw.map((r, i) =>
    mode === "unico" ? decideRaw(r, threshold, lineIsAbove) : calibration ? decideCalibrated(r, calibration.white[i]!, calibration.black[i]!) : "sin-contraste",
  );
  const normalized = calibration ? raw.map((r, i) => normalize(r, calibration.white[i]!, calibration.black[i]!)) : null;
  const hits = decisions.filter((d, i) => d === truth[i]).length;
  const estimate = normalized ? lineEstimateCm(normalized, setup) : null;

  function measure(surface: "piso" | "cinta") {
    const values = captureSurface(setup, units, surface, seed * 31 + (surface === "piso" ? 1 : 2));
    if (surface === "piso") setWhite({ values, key });
    else setBlack({ values, key });
  }

  // Dibujo: 3000 px por metro alrededor del centro.
  const PX = 3000;
  const cx = 160;
  const xs = sensorOffsets(setup.count, setup.spacing).map((y) => cx - y * PX);
  const tapeX = cx - (lineCm / 100) * PX;
  const tapeW = setup.tapeWidth * PX;
  const barTop = 86;
  const barH = 110;
  const Yc = (counts: number) => barTop + barH - (counts / ADC_MAX) * barH;
  const label = `Barra de ${setup.count} sensores sobre el piso; cinta a ${signed(lineCm)} cm del centro. Decisiones: ${decisions
    .map((d, i) => `sensor ${i + 1} ${DECISION_TEXT[d]}${d === truth[i] ? "" : " (equivocado)"}`)
    .join(", ")}.`;

  return (
    <LabLayout
      controls={
        <>
          <Slider id="linea" label="Posición de la cinta (+ = izquierda)" unit="cm" min={-3} max={3} step={0.1} value={lineCm} onChange={setLineCm} />
          <div className="field">
            <label htmlFor="lab-cableado">Cableado del sensor</label>
            <select id="lab-cableado" className="select" value={wiring} onChange={(e) => setWiring(e.target.value as Wiring)}>
              <option value="negro-alto">Negro lee alto (R a Vcc)</option>
              <option value="blanco-alto">Blanco lee alto (R a GND)</option>
            </select>
          </div>
          <Slider id="ambiente" label="Luz infrarroja ambiente" unit="0–1" min={0} max={0.6} step={0.05} value={ambient} onChange={setAmbient} />
          <Slider id="variacion" label="Diferencia entre sensores" unit="± %" min={0} max={50} step={5} value={variation} onChange={setVariation} />
          <Slider id="ruido" label="Ruido del ADC (σ)" unit="cuentas" min={0} max={40} step={1} value={noise} onChange={setNoise} />
          <div className={s.row}>
            <button type="button" className="btn btn--secondary" onClick={() => setReads((r) => r + 1)}>
              Leer otra vez
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setSeed((x) => x + 1)}>
              Otro juego de sensores
            </button>
          </div>
          <fieldset className={s.stage}>
            <legend>Cómo decide el programa</legend>
            <label className={s.check}>
              <input type="radio" name="modo" checked={mode === "unico"} onChange={() => setMode("unico")} />
              Un umbral para todos los sensores
            </label>
            <label className={s.check}>
              <input type="radio" name="modo" checked={mode === "calibrado"} onChange={() => setMode("calibrado")} />
              Calibrado: blanco y negro de cada sensor
            </label>
            {mode === "unico" ? (
              <>
                <Slider id="umbral" label="Umbral" unit="cuentas" min={0} max={ADC_MAX} step={1} value={threshold} onChange={setThreshold} />
                <div className="field">
                  <label htmlFor="lab-sentido">Es línea si la lectura es…</label>
                  <select id="lab-sentido" className="select" value={lineIsAbove ? "mayor" : "menor"} onChange={(e) => setLineIsAbove(e.target.value === "mayor")}>
                    <option value="mayor">mayor que el umbral</option>
                    <option value="menor">menor que el umbral</option>
                  </select>
                </div>
              </>
            ) : (
              <div className={s.row}>
                <button type="button" className="btn btn--secondary" onClick={() => measure("piso")}>
                  Medir blanco (barra sobre el piso)
                </button>
                <button type="button" className="btn btn--secondary" onClick={() => measure("cinta")}>
                  Medir negro (barra sobre la cinta)
                </button>
              </div>
            )}
          </fieldset>
        </>
      }
      view={
        <svg viewBox="0 0 320 228" className={s.svg} role="img" aria-label={label}>
          <rect x={10} y={8} width={300} height={56} rx={6} className={s.floor} />
          <rect x={tapeX - tapeW / 2} y={8} width={tapeW} height={56} className={s.tape} />
          {xs.map((x, i) => (
            <g key={i}>
              <circle cx={x} cy={36} r={setup.spot * PX} className={s.spot} />
              <text x={x} y={80} textAnchor="middle" className={s.tick}>
                S{i + 1}
              </text>
              <rect x={x - 8} y={barTop} width={16} height={barH} className={s.barTrack} />
              <rect x={x - 8} y={Yc(raw[i]!)} width={16} height={barTop + barH - Yc(raw[i]!)} className={decisions[i] === truth[i] ? s.barOk : s.barBad} />
              {mode === "calibrado" && calibration ? (
                <line x1={x - 12} x2={x + 12} y1={Yc((calibration.white[i]! + calibration.black[i]!) / 2)} y2={Yc((calibration.white[i]! + calibration.black[i]!) / 2)} className={s.thresholdLine} />
              ) : null}
              <text x={x} y={barTop + barH + 14} textAnchor="middle" className={decisions[i] === truth[i] ? s.label : s.labelBad}>
                {decisions[i] === "sin-contraste" ? "—" : DECISION_TEXT[decisions[i]!]}
              </text>
            </g>
          ))}
          {mode === "unico" ? <line x1={14} x2={306} y1={Yc(threshold)} y2={Yc(threshold)} className={s.thresholdLine} /> : null}
          <text x={14} y={barTop + 8} className={s.tick}>
            1023
          </text>
          <text x={14} y={barTop + barH} className={s.tick}>
            0
          </text>
        </svg>
      }
      results={
        <>
          <Readout
            items={[
              { label: "Sensores que deciden bien", value: `${hits} de ${setup.count}`, strong: true },
              { label: "Cinta real", value: `${signed(lineCm)} cm` },
              { label: "Cinta estimada (calibrado)", value: estimate === null ? "—" : `${signed(estimate)} cm` },
            ]}
          />
          {mode === "calibrado" && !calibration ? <p className={s.note}>Mide el blanco y el negro para calibrar.</p> : null}
          {mode === "calibrado" && stale ? (
            <StatusBadge tone="warning">Cambiaste el cableado, la luz, el ruido o los sensores: la calibración ya no vale. Mide otra vez.</StatusBadge>
          ) : null}
          <div className={s.tableWrap} role="region" tabIndex={0} aria-label="Lecturas por sensor">
            <table className="data-table">
              <caption className="visually-hidden">Lecturas por sensor</caption>
              <thead>
                <tr>
                  <th scope="col">Sensor</th>
                  <th scope="col">Blanco</th>
                  <th scope="col">Negro</th>
                  <th scope="col">Lectura</th>
                  <th scope="col">Normalizada</th>
                  <th scope="col">Decide</th>
                  <th scope="col">Debajo hay</th>
                </tr>
              </thead>
              <tbody>
                {raw.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">S{i + 1}</th>
                    <td className="mono">{white ? fmt(white.values[i]!, 0) : "—"}</td>
                    <td className="mono">{black ? fmt(black.values[i]!, 0) : "—"}</td>
                    <td className="mono">{r}</td>
                    <td className="mono">{normalized && Number.isFinite(normalized[i]) ? fmt(normalized[i]!, 2) : "—"}</td>
                    <td>{DECISION_TEXT[decisions[i]!]}</td>
                    <td>{DECISION_TEXT[truth[i]!]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      }
      tryThis={[
        "Pon la diferencia entre sensores en 50 % y la luz ambiente en 0.5. Busca un umbral único que funcione para los cinco sensores. Luego calibra y compara.",
        "Cambia el cableado a «el blanco lee alto». ¿Qué le pasa a tu umbral único? ¿Qué cambia en la calibración después de medir otra vez?",
        "Sube la luz ambiente al máximo: el blanco se pega a 0 o a 1023 y el contraste baja. Por eso los sensores se tapan de la luz.",
        "Con la calibración, mueve la cinta poco a poco: la posición estimada sigue a la real aunque ningún sensor esté justo encima.",
      ]}
    />
  );
}

// ---------------------------------------------------------------------------

const SIGNAL_NAMES: Record<SignalKind, string> = {
  pwm: "PWM de un pin del Arduino",
  rc: "PWM filtrado con R y C",
  seno: "Senoidal de un generador",
  eco: "Eco del sensor HC-SR04",
};

/** Tiempo legible con la unidad adecuada. */
export function formatTime(seconds: number, d = 2): string {
  const a = Math.abs(seconds);
  if (a >= 1) return `${fmt(seconds, d)} s`;
  if (a >= 1e-3) return `${fmt(seconds * 1e3, d)} ms`;
  return `${fmt(seconds * 1e6, d)} µs`;
}

export function ScopeLab() {
  const [p, setP] = useState<SignalParams>(DEFAULT_SIGNAL);
  const [tDiv, setTDiv] = useState(TIME_PER_DIV.indexOf(500e-6)); // 500 µs/div: ~2.5 periodos a 490 Hz
  const [vDiv, setVDiv] = useState(VOLTS_PER_DIV.indexOf(1));
  const [ground, setGround] = useState(-3); // posición de 0 V en divisiones desde el centro
  const [level, setLevel] = useState(2.5);
  const [edge, setEdge] = useState<Edge>("subida");
  const [shot, setShot] = useState(0);
  const [running, setRunning] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setShot((x) => x + 1), 400);
    return () => window.clearInterval(id);
  }, [running]);

  const timePerDiv = TIME_PER_DIV[tDiv]!;
  const voltsPerDiv = VOLTS_PER_DIV[vDiv]!;
  // Cada adquisición empieza en un instante distinto (como un osciloscopio que redibuja).
  const capture = useMemo(
    () => acquire(p, { timePerDiv, trigger: { level, edge } }, { searchFrom: shot * 0.0137, seed: shot + 1 }),
    [p, timePerDiv, level, edge, shot],
  );
  const m = measure(capture.samples);
  const set = (patch: Partial<SignalParams>) => setP((x) => ({ ...x, ...patch }));

  const W = 300;
  const H = 240;
  const DX = W / DIVS_X;
  const DY = H / DIVS_Y;
  const ox = 10;
  const oy = 10;
  const Y = (v: number) => oy + H / 2 - (ground + v / voltsPerDiv) * DY;
  const X = (t: number) => ox + (t / (timePerDiv * DIVS_X)) * W;
  const d = capture.samples.map((q, i) => `${i ? "L" : "M"}${X(q.t).toFixed(1)} ${Math.min(oy + H, Math.max(oy, Y(q.v))).toFixed(1)}`).join("");
  const rc = p.kind === "rc" ? rcSteadyState(p) : null;
  const label = `Pantalla del osciloscopio: ${SIGNAL_NAMES[p.kind]}, ${formatTime(timePerDiv, 0)} por división y ${fmt(voltsPerDiv, 1)} V por división. ${
    capture.triggered ? "Disparo estable." : "Sin disparo: la imagen no se estabiliza."
  } Vpp ${fmt(m.vpp, 2)} V.`;

  return (
    <LabLayout
      controls={
        <>
          <div className="field">
            <label htmlFor="lab-senal">Señal en la punta</label>
            <select id="lab-senal" className="select" value={p.kind} onChange={(e) => set({ kind: e.target.value as SignalKind })}>
              {(Object.keys(SIGNAL_NAMES) as SignalKind[]).map((k) => (
                <option key={k} value={k}>
                  {SIGNAL_NAMES[k]}
                </option>
              ))}
            </select>
          </div>
          {p.kind === "pwm" || p.kind === "rc" ? (
            <>
              <Slider id="f" label="Frecuencia" unit="Hz" min={50} max={2000} step={10} value={p.freqHz} onChange={(v) => set({ freqHz: v })} />
              <Slider id="d" label="Ciclo de trabajo" unit="%" min={0} max={100} step={1} value={Math.round(p.duty * 100)} onChange={(v) => set({ duty: v / 100 })} />
            </>
          ) : null}
          {p.kind === "rc" ? (
            <>
              <Slider id="r" label="R" unit="kΩ" min={0.1} max={100} step={0.1} value={p.rOhm / 1000} onChange={(v) => set({ rOhm: v * 1000 })} />
              <Slider id="c" label="C" unit="µF" min={0.01} max={10} step={0.01} value={p.cFarad * 1e6} onChange={(v) => set({ cFarad: v * 1e-6 })} />
            </>
          ) : null}
          {p.kind === "seno" ? (
            <>
              <Slider id="fs" label="Frecuencia" unit="Hz" min={10} max={5000} step={10} value={p.freqHz} onChange={(v) => set({ freqHz: v })} />
              <Slider id="a" label="Amplitud" unit="V" min={0} max={5} step={0.1} value={p.amplitude} onChange={(v) => set({ amplitude: v })} />
              <Slider id="o" label="Nivel medio (offset)" unit="V" min={-2.5} max={5} step={0.1} value={p.offset} onChange={(v) => set({ offset: v })} />
            </>
          ) : null}
          {p.kind === "eco" ? (
            <>
              <Slider id="dist" label="Distancia al objeto" unit="cm" min={2} max={400} step={1} value={p.distanceCm} onChange={(v) => set({ distanceCm: v })} />
              <Slider id="temp" label="Temperatura del aire" unit="°C" min={-10} max={40} step={1} value={p.tempC} onChange={(v) => set({ tempC: v })} />
            </>
          ) : null}
          <Slider id="ruido" label="Ruido en la señal (σ)" unit="V" min={0} max={0.5} step={0.01} value={p.noise} onChange={(v) => set({ noise: v })} />
          <fieldset className={s.stage}>
            <legend>Osciloscopio</legend>
            <div className="field">
              <label htmlFor="lab-tdiv">Tiempo por división</label>
              <select id="lab-tdiv" className="select" value={tDiv} onChange={(e) => setTDiv(Number(e.target.value))}>
                {TIME_PER_DIV.map((t, i) => (
                  <option key={t} value={i}>
                    {formatTime(t, 0)}/div
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="lab-vdiv">Voltios por división</label>
              <select id="lab-vdiv" className="select" value={vDiv} onChange={(e) => setVDiv(Number(e.target.value))}>
                {VOLTS_PER_DIV.map((v, i) => (
                  <option key={v} value={i}>
                    {fmt(v, v < 1 ? 1 : 0)} V/div
                  </option>
                ))}
              </select>
            </div>
            <Slider id="gnd" label="Posición de 0 V (divisiones desde el centro)" min={-4} max={4} step={1} value={ground} onChange={setGround} />
            <Slider id="nivel" label="Nivel de disparo" unit="V" min={-2.5} max={6} step={0.1} value={level} onChange={setLevel} />
            <div className="field">
              <label htmlFor="lab-flanco">Flanco de disparo</label>
              <select id="lab-flanco" className="select" value={edge} onChange={(e) => setEdge(e.target.value as Edge)}>
                <option value="subida">De subida</option>
                <option value="bajada">De bajada</option>
              </select>
            </div>
            <div className={s.row}>
              <button type="button" className="btn btn--secondary" onClick={() => setShot((x) => x + 1)}>
                Adquirir otra vez
              </button>
              {reduced ? null : (
                <button type="button" className="btn btn--ghost" aria-pressed={running} onClick={() => setRunning((r) => !r)}>
                  {running ? "Detener" : "Correr"}
                </button>
              )}
            </div>
          </fieldset>
        </>
      }
      view={
        <svg viewBox={`0 0 ${W + 20} ${H + 52}`} className={s.svgScope} role="img" aria-label={label}>
          <rect x={ox} y={oy} width={W} height={H} className={s.scopeScreen} />
          {Array.from({ length: DIVS_X + 1 }, (_, i) => (
            <line key={`x${i}`} x1={ox + i * DX} x2={ox + i * DX} y1={oy} y2={oy + H} className={i === DIVS_X / 2 ? s.scopeAxis : s.scopeGrid} />
          ))}
          {Array.from({ length: DIVS_Y + 1 }, (_, i) => (
            <line key={`y${i}`} x1={ox} x2={ox + W} y1={oy + i * DY} y2={oy + i * DY} className={i === DIVS_Y / 2 ? s.scopeAxis : s.scopeGrid} />
          ))}
          <path d={d} className={s.scopeTrace} />
          {Y(0) >= oy && Y(0) <= oy + H ? (
            <path d={`M${ox - 8} ${Y(0) - 5} l7 5 l-7 5 z`} className={s.scopeMarker} />
          ) : null}
          {Y(level) >= oy && Y(level) <= oy + H ? <path d={`M${ox + W + 8} ${Y(level) - 5} l-7 5 l7 5 z`} className={s.scopeTrig} /> : null}
          <path d={`M${ox + DX - 5} ${oy - 8} h10 l-5 7 z`} className={s.scopeTrig} />
          <text x={ox} y={oy + H + 18} className={s.tick}>
            {formatTime(timePerDiv, 0)}/div · {fmt(voltsPerDiv, voltsPerDiv < 1 ? 1 : 0)} V/div
          </text>
          <text x={ox + W} y={oy + H + 18} textAnchor="end" className={capture.triggered ? s.tick : s.labelBad}>
            {capture.triggered ? "Disparo: estable" : "Sin disparo"}
          </text>
          <text x={ox} y={oy + H + 36} className={s.tick}>
            ▸ 0 V · ◂ nivel de disparo · ▾ instante de disparo
          </text>
        </svg>
      }
      results={
        <>
          <Readout
            items={[
              { label: "Vmáx", value: `${fmt(m.vMax, 3)} V` },
              { label: "Vmín", value: `${fmt(m.vMin, 3)} V` },
              { label: "Vpp", value: `${fmt(m.vpp, 3)} V`, strong: true },
              { label: "Promedio en pantalla", value: `${fmt(m.vMean, 3)} V` },
              { label: "Frecuencia", value: m.period ? `${fmt(1 / m.period, 1)} Hz` : "—" },
              { label: "Tiempo en alto", value: m.highTime ? formatTime(m.highTime, 1) : "—" },
            ]}
          />
          {!capture.triggered ? (
            <StatusBadge tone="warning">El nivel de disparo no cruza la señal: ajústalo entre su mínimo y su máximo.</StatusBadge>
          ) : null}
          {m.period === null ? <p className={s.note}>Para medir la frecuencia deben verse al menos dos flancos de subida: aumenta el tiempo por división.</p> : null}
          {rc ? (
            <p className={s.note}>
              Teoría: τ = R·C = {formatTime(rc.tau, 2)}; en régimen permanente la salida oscila entre {fmt(rc.vMin, 3)} V y {fmt(rc.vMax, 3)} V (rizado{" "}
              {fmt(rc.vMax - rc.vMin, 3)} V) alrededor de D·Valto = {fmt(p.duty * p.vHigh, 3)} V.
            </p>
          ) : null}
          {p.kind === "eco" ? (
            <p className={s.note}>
              Eco ideal: {formatTime(echoMicros(p.distanceCm, p.tempC) / 1e6, 1)}.{" "}
              {m.highTime ? `Con el tiempo medido, d = c·t/2 = ${fmt(distanceFromEcho(m.highTime * 1e6, p.tempC), 1)} cm.` : "Ajusta el tiempo por división hasta ver el pulso completo."}
            </p>
          ) : null}
        </>
      }
      tryThis={[
        "Con el PWM, sube el nivel de disparo por encima de 5 V y pulsa «Correr»: sin disparo la imagen salta. Regrésalo a 2.5 V.",
        "Cambia a «PWM filtrado» con R = 10 kΩ y C = 1 µF. Sube C a 10 µF: el rizado baja, pero la salida tarda más en seguir un cambio.",
        "Con el eco del HC-SR04 a 50 cm, mide el tiempo en alto y calcula la distancia. ¿Qué escala de tiempo deja ver el pulso completo?",
        "El promedio en pantalla del PWM depende de cuántos periodos ves: compara 500 µs/div con 10 ms/div.",
      ]}
    />
  );
}
