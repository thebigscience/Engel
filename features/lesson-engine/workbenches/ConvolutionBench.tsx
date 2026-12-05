"use client";
/**
 * Banco de convolución: imagen de entrada, kernel editable, imagen filtrada y el cálculo del
 * píxel elegido (vecinos × pesos). El píxel se elige tocando cualquiera de las dos imágenes,
 * con las flechas del teclado sobre la imagen de entrada o con los controles de columna y
 * renglón.
 */
import { useMemo, type KeyboardEvent } from "react";
import { BORDERS, IMG_H, IMG_W, OUT_MODES, PRESETS, PROBE_EDGE, PROBE_FLAT, runConvolution } from "@/simulators/workbench/convolution";
import { LabActions, LabFormula, LabOutputs, LabParam, type ModelLabState } from "../model-lab-core";
import w from "./workbench.module.css";

const CELL = 16;
const fmt = (n: number, d = 2) => (Number(n.toFixed(d)) || 0).toLocaleString("es-MX", { maximumFractionDigits: d });

function gray(v: number) {
  const g = Math.round(Math.min(255, Math.max(0, v)));
  return `rgb(${g} ${g} ${g})`;
}

function Pixels({ values, signed, sel, label, onPick, onKey, probes }: { values: readonly number[]; signed: boolean; sel: { x: number; y: number }; label: string; onPick: (x: number, y: number) => void; onKey?: (e: KeyboardEvent) => void; probes: boolean }) {
  const maxAbs = signed ? Math.max(1, ...values.map(Math.abs)) : 255;
  const size = IMG_W * CELL;
  return (
    <svg viewBox={`-2 -2 ${size + 4} ${IMG_H * CELL + 4}`} className={w.svg} role="img" aria-label={label} tabIndex={onKey ? 0 : undefined} onKeyDown={onKey}>
      {values.map((v, i) => {
        const x = i % IMG_W;
        const y = Math.floor(i / IMG_W);
        return <rect key={i} x={x * CELL} y={y * CELL} width={CELL} height={CELL} fill={gray(signed ? 128 + (v / maxAbs) * 127 : v)} onClick={() => onPick(x, y)} />;
      })}
      {probes
        ? [PROBE_EDGE, PROBE_FLAT].map((p, i) => <circle key={i} cx={(p.x + 0.5) * CELL} cy={(p.y + 0.5) * CELL} r={3} className={w.robot} />)
        : null}
      <rect x={(sel.x - 1) * CELL} y={(sel.y - 1) * CELL} width={3 * CELL} height={3 * CELL} className={w.window} />
      <rect x={sel.x * CELL} y={sel.y * CELL} width={CELL} height={CELL} className={w.selection} />
    </svg>
  );
}

export function ConvolutionBench({ lab }: { lab: ModelLabState }) {
  const { values, config } = lab;
  const run = useMemo(() => runConvolution(values), [values]);
  const sel = { x: Math.round(values.x ?? 0), y: Math.round(values.y ?? 0) };
  const canPick = config.show.includes("x") && config.show.includes("y");
  const editable = [0, 1, 2, 3, 4, 5, 6, 7, 8].every((i) => config.show.includes(`k${i}`));
  const presetShown = config.show.includes("preset");
  const mode = values.mode ?? 0;
  const pick = (x: number, y: number) => {
    if (canPick) lab.set({ x, y });
  };
  const onKey = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || !canPick) return;
    e.preventDefault();
    lab.set({ x: Math.min(IMG_W - 1, Math.max(0, sel.x + d[0]!)), y: Math.min(IMG_H - 1, Math.max(0, sel.y + d[1]!)) });
  };
  const choosePreset = (v: number) => {
    const p = PRESETS.find((x) => x.value === v);
    if (!p) return lab.set({ preset: 0 });
    lab.set({ preset: v, div: p.div, ...Object.fromEntries(p.k.map((k, i) => [`k${i}`, k])) });
  };
  const editWeight = (i: number, raw: string) => {
    const n = Number(raw);
    if (raw === "" || !Number.isFinite(n)) return;
    lab.set({ preset: 0, div: run.div, ...Object.fromEntries(run.k.map((k, j) => [`k${j}`, j === i ? n : k])), [`k${i}`]: n });
  };
  const products = run.k.map((k, i) => k * run.neighbors[i]!);
  const where = `píxel (${sel.x}, ${sel.y})`;
  const signed = mode === 2;
  const conversion =
    mode === 2 ? "se guarda con signo" : mode === 1 ? `|${fmt(run.rawValue)}| recortado a 0–255 = ${run.value}` : `recortado a 0–255 = ${run.value}${run.rawValue < 0 ? " (los negativos se vuelven 0)" : run.rawValue > 255 ? " (lo que pasa de 255 se queda en 255)" : ""}`;

  return (
    <div className={w.bench} data-kids={lab.kids ? "true" : undefined}>
      <div className={w.panels}>
        <section className={w.panel} aria-labelledby={`${lab.uid}-in`}>
          <p id={`${lab.uid}-in`} className={w.panelTitle}>
            Imagen de entrada (sintética)
          </p>
          <Pixels values={run.img} signed={false} sel={sel} probes label={`Imagen de 12 por 12 píxeles: piso claro y una línea oscura inclinada. Seleccionado el ${where}, valor ${run.img[sel.y * IMG_W + sel.x]}.${canPick ? " Usa las flechas para mover la selección." : ""}`} onPick={pick} onKey={onKey} />
          <p className={w.panelNote}>El recuadro punteado son los 9 vecinos que usa el kernel. Los puntos azules son los píxeles de prueba del reto.</p>
        </section>
        <section className={w.panel} aria-labelledby={`${lab.uid}-k`}>
          <p id={`${lab.uid}-k`} className={w.panelTitle}>
            Kernel 3×3 {run.div !== 1 ? `÷ ${run.div}` : ""}
          </p>
          <div className={w.kernel} role="group" aria-label="Pesos del kernel, por renglón">
            {run.k.map((k, i) => (
              <input
                key={i}
                type="number"
                min={-8}
                max={8}
                step={1}
                value={k}
                readOnly={!editable}
                aria-label={`Peso renglón ${Math.floor(i / 3) + 1}, columna ${(i % 3) + 1}`}
                onChange={(e) => editWeight(i, e.target.value)}
              />
            ))}
          </div>
          {presetShown ? (
            <div className={w.presets} role="group" aria-label="Kernels conocidos">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" className={w.chip} aria-pressed={values.preset === p.value} onClick={() => choosePreset(p.value)}>
                  {p.label}
                </button>
              ))}
            </div>
          ) : null}
          <p className={w.panelNote}>{run.preset ? run.preset.what : "Kernel personalizado."} Suma de pesos ÷ divisor = {fmt(run.gain, 3)}.</p>
          {editable ? <LabParam lab={lab} id="div" /> : null}
        </section>
        <section className={w.panel} aria-labelledby={`${lab.uid}-out`}>
          <p id={`${lab.uid}-out`} className={w.panelTitle}>
            Imagen filtrada
          </p>
          <Pixels values={signed ? run.raw : run.shown} signed={signed} sel={sel} probes={false} label={`Resultado del filtro. En el ${where} vale ${signed ? fmt(run.rawValue) : run.value}. ${fmt(run.clipped, 0)} % de los píxeles quedaron recortados.`} onPick={pick} />
          <p className={w.panelNote}>{signed ? "Gris medio = 0; más claro, positivo; más oscuro, negativo." : `${fmt(run.clipped, 0)} % de los píxeles se recortaron a 0 o 255.`}</p>
        </section>
      </div>

      <section className={w.panel} aria-labelledby={`${lab.uid}-calc`}>
        <p id={`${lab.uid}-calc`} className={w.panelTitle}>
          Cálculo en el {where}
        </p>
        <table className={w.calc}>
          <caption className={w.panelNote} style={{ textAlign: "left" }}>
            Cada casilla: vecino × peso
          </caption>
          <tbody>
            {[0, 1, 2].map((r) => (
              <tr key={r}>
                {[0, 1, 2].map((c) => {
                  const i = r * 3 + c;
                  return (
                    <td key={c}>
                      {run.neighbors[i]} × {run.k[i]} = {products[i]}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className={w.calcResult}>
          Suma = {products.reduce((a, b) => a + b, 0)}
          {run.div !== 1 ? ` ÷ ${run.div} = ${fmt(run.rawValue)}` : ""}; {conversion}.
        </p>
      </section>

      <LabOutputs lab={lab} />

      <div className={w.groups}>
        {canPick ? (
          <fieldset className={w.group}>
            <legend>Píxel</legend>
            <LabParam lab={lab} id="x" />
            <LabParam lab={lab} id="y" />
          </fieldset>
        ) : null}
        {config.show.includes("border") || config.show.includes("mode") ? (
          <fieldset className={w.group}>
            <legend>Bordes y tipo de salida</legend>
            <LabParam lab={lab} id="border" />
            <LabParam lab={lab} id="mode" />
            <p className={w.panelNote}>
              En OpenCV: {BORDERS.find((b) => b.value === (values.border ?? 0))?.cv}; salida {OUT_MODES.find((m) => m.value === mode)?.label.toLowerCase()}.
            </p>
          </fieldset>
        ) : null}
      </div>

      <div className={w.footer}>
        <LabActions lab={lab} />
      </div>
      <LabFormula lab={lab} />
    </div>
  );
}
