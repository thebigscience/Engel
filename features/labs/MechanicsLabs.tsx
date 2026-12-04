"use client";
/** Laboratorios de mecánica: tren de engranajes y cinemática diferencial (modelos probados). */
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui";
import { bodyVelocity, integrate, turningRadius, type Pose } from "@/simulators/diff-drive";
import { tractionForce, transmit, wheelSpeed, type GearStage } from "@/simulators/gears";
import { LabLayout, Readout, Slider, fmt } from "./controls";
import s from "./labs.module.css";

export function GearsLab() {
  const [stages, setStages] = useState<GearStage[]>([{ driver: 12, driven: 36 }]);
  const [rpm, setRpm] = useState(200);
  const [torque, setTorque] = useState(0.1);
  const [eff, setEff] = useState(0.9);
  const [diam, setDiam] = useState(65);
  const t = transmit(stages, rpm, torque, eff);
  const v = wheelSpeed(t.outputRpm, diam / 1000);
  // Tracción de una rueda que carga 1/4 de un robot de 1 kg, μ = 0.8 (caucho en melamina, orden de magnitud).
  const traction = tractionForce(t.outputTorqueNm, diam / 1000, 0.8, (1 * 9.81) / 4);

  function setStage(i: number, patch: Partial<GearStage>) {
    setStages((st) => st.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }

  // Dibujo: cada engrane con radio ∝ dientes; los ejes compartidos unen etapas.
  const gears: { x: number; y: number; r: number; teeth: number; dir: number }[] = [];
  let x = 20;
  let dir = 1;
  stages.forEach((st, i) => {
    const r1 = st.driver * 1.1;
    const r2 = st.driven * 1.1;
    if (i === 0) {
      x += r1;
      gears.push({ x, y: 80, r: r1, teeth: st.driver, dir });
    } else {
      gears.push({ x, y: 80, r: r1, teeth: st.driver, dir });
    }
    x += r1 + r2;
    dir = -dir;
    gears.push({ x, y: 80, r: r2, teeth: st.driven, dir });
  });
  const width = x + (gears.at(-1)?.r ?? 0) + 20;
  const maxR = Math.max(0, ...gears.map((g) => g.r));

  return (
    <LabLayout
      controls={
        <>
          {stages.map((st, i) => (
            <fieldset key={i} className={s.stage}>
              <legend>Etapa {i + 1}</legend>
              <Slider id={`drv${i}`} label="Dientes del conductor" min={8} max={60} step={1} value={st.driver} onChange={(v) => setStage(i, { driver: v })} />
              <Slider id={`dvn${i}`} label="Dientes del conducido" min={8} max={60} step={1} value={st.driven} onChange={(v) => setStage(i, { driven: v })} />
            </fieldset>
          ))}
          <div className={s.row}>
            <button type="button" className="btn btn--secondary" disabled={stages.length >= 3} onClick={() => setStages((st) => [...st, { driver: 12, driven: 24 }])}>
              Agregar etapa
            </button>
            <button type="button" className="btn btn--ghost" disabled={stages.length <= 1} onClick={() => setStages((st) => st.slice(0, -1))}>
              Quitar etapa
            </button>
          </div>
          <Slider id="rpm" label="Velocidad del motor" unit="rpm" min={0} max={600} step={10} value={rpm} onChange={setRpm} />
          <Slider id="tq" label="Par del motor" unit="N·m" min={0} max={0.5} step={0.01} value={torque} onChange={setTorque} />
          <Slider id="eff" label="Eficiencia por etapa" min={0.5} max={1} step={0.01} value={eff} onChange={setEff} />
          <Slider id="diam" label="Diámetro de la rueda" unit="mm" min={30} max={120} step={1} value={diam} onChange={setDiam} />
        </>
      }
      view={
        <svg viewBox={`0 -${Math.max(0, maxR - 60)} ${Math.max(320, width)} ${170 + 2 * Math.max(0, maxR - 60)}`} className={s.svg} role="img" aria-label={`Tren de ${stages.length} etapas, relación ${fmt(t.ratio)} a 1.`}>
          {gears.map((g, i) => (
            <g key={i}>
              <circle cx={g.x} cy={g.y} r={g.r} className={i === 0 ? s.partAccent : s.part} />
              <circle cx={g.x} cy={g.y} r={3} className={s.node} />
              <text x={g.x} y={i % 2 === 0 ? g.y - g.r - 6 : g.y + g.r + 14} textAnchor="middle" className={s.tick}>
                {g.teeth} d · {g.dir > 0 ? "↻" : "↺"}
              </text>
            </g>
          ))}
        </svg>
      }
      results={
        <>
          <Readout
            items={[
              { label: "Relación total", value: `${fmt(t.ratio, 3)} : 1`, strong: true },
              { label: "Velocidad de salida", value: `${fmt(t.outputRpm, 2)} rpm` },
              { label: "Par de salida", value: `${fmt(t.outputTorqueNm, 3)} N·m` },
              { label: "Potencia entrada → salida", value: `${fmt(t.inputPowerW, 3)} → ${fmt(t.outputPowerW, 3)} W` },
              { label: "Sentido de salida", value: t.direction === 1 ? "Igual que el motor" : "Contrario al motor" },
              { label: "Velocidad lineal del robot", value: `${fmt(v, 3)} m/s` },
            ]}
          />
          {traction.slips ? (
            <StatusBadge tone="warning">La rueda patinaría: pide {fmt(t.outputTorqueNm / (diam / 2000), 2)} N y la fricción da {fmt(traction.force, 2)} N</StatusBadge>
          ) : null}
          <p className={s.note}>Patinaje estimado para un robot de 1 kg con 4 ruedas y μ = 0.8 (orden de magnitud, no medido).</p>
        </>
      }
      tryThis={[
        "12 dientes moviendo 36: ¿cuántas vueltas da el motor por cada vuelta de la rueda? Compara rpm y par de salida.",
        "Agrega una segunda etapa igual. La relación se multiplica: ¿cuánto vale ahora?",
        "Con eficiencia 1 la potencia se conserva; baja la eficiencia y mira dónde se pierde.",
      ]}
    />
  );
}

export function DiffDriveLab() {
  const [vL, setVL] = useState(0.2);
  const [vR, setVR] = useState(0.3);
  const [b, setB] = useState(0.12);
  const [dur, setDur] = useState(4);
  const path = useMemo(() => {
    const pts: Pose[] = [{ x: 0, y: 0, theta: Math.PI / 2 }];
    const dt = 0.02;
    for (let t = 0; t < dur; t += dt) pts.push(integrate(pts.at(-1)!, vL, vR, b, dt));
    return pts;
  }, [vL, vR, b, dur]);
  const { v, omega } = bodyVelocity(vL, vR, b);
  const radius = turningRadius(vL, vR, b);
  const xs = path.map((p) => p.x);
  const ys = path.map((p) => p.y);
  const minX = Math.min(...xs, -0.1);
  const maxX = Math.max(...xs, 0.1);
  const minY = Math.min(...ys, -0.1);
  const maxY = Math.max(...ys, 0.1);
  const span = Math.max(maxX - minX, maxY - minY) * 1.15;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const S = 260 / span;
  const X = (x: number) => 160 + (x - cx) * S;
  const Y = (y: number) => 140 - (y - cy) * S;
  const end = path.at(-1)!;
  const d = path.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join("");
  return (
    <LabLayout
      controls={
        <>
          <Slider id="vl" label="Rueda izquierda vL" unit="m/s" min={-0.5} max={0.5} step={0.01} value={vL} onChange={setVL} />
          <Slider id="vr" label="Rueda derecha vR" unit="m/s" min={-0.5} max={0.5} step={0.01} value={vR} onChange={setVR} />
          <Slider id="b" label="Separación entre ruedas b" unit="m" min={0.05} max={0.3} step={0.01} value={b} onChange={setB} />
          <Slider id="dur" label="Duración" unit="s" min={1} max={20} step={1} value={dur} onChange={setDur} />
        </>
      }
      view={
        <svg viewBox="0 0 320 280" className={s.svg} role="img" aria-label={`Trayectoria durante ${dur} s con vL ${vL} y vR ${vR} m/s.`}>
          <path d={d} className={s.signal} />
          <circle cx={X(0)} cy={Y(0)} r="4" className={s.node} />
          <g transform={`translate(${X(end.x)} ${Y(end.y)}) rotate(${(-end.theta * 180) / Math.PI})`}>
            <path d="M12 0 L-8 -8 L-8 8 Z" className={s.partAccent} />
          </g>
          <text x="8" y="272" className={s.tick}>
            escala: {fmt(span, 2)} m de ancho
          </text>
        </svg>
      }
      results={
        <Readout
          items={[
            { label: "Velocidad lineal v", value: `${fmt(v, 3)} m/s`, strong: true },
            { label: "Velocidad angular ω", value: `${fmt(omega, 3)} rad/s` },
            { label: "Radio de giro", value: Number.isFinite(radius) ? `${fmt(Math.abs(radius), 3)} m` : "Recta (infinito)" },
            { label: "Posición final", value: `(${fmt(end.x, 2)}, ${fmt(end.y, 2)}) m` },
          ]}
        />
      }
      tryThis={[
        "Iguala vL y vR: ¿qué trayectoria sale y cuánto vale ω?",
        "Pon vL = −vR: el robot gira sobre su centro. ¿Cuál es el radio de giro?",
        "Con las mismas velocidades, aumenta b. ¿Gira más o menos? Revisa ω = (vR − vL)/b.",
      ]}
    />
  );
}
