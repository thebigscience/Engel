"use client";
/**
 * Laboratorios de electrónica: divisor de voltaje, PWM y ultrasonido. La interfaz solo
 * presenta; los cálculos vienen de simulators/{divider,pwm,ultrasonic}.ts (probados).
 */
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui";
import { computeDivider } from "@/simulators/divider";
import { dutyFromAnalogWrite, pwmAverage, pwmRms, pwmSamples } from "@/simulators/pwm";
import { HCSR04_RANGE_CM, echoMicros, median, simulateReadings, speedOfSound } from "@/simulators/ultrasonic";
import { LabLayout, Readout, Slider, fmt } from "./controls";
import s from "./labs.module.css";

export function DividerLab() {
  const [vin, setVin] = useState(5);
  const [r1, setR1] = useState(10);
  const [r2, setR2] = useState(10);
  const [loaded, setLoaded] = useState(false);
  const [rl, setRl] = useState(10);
  const r = computeDivider({ vin, r1: r1 * 1000, r2: r2 * 1000, rl: loaded ? rl * 1000 : undefined });
  const ok = !("error" in r);
  return (
    <LabLayout
      controls={
        <>
          <Slider id="vin" label="Fuente Vin" unit="V" min={0} max={12} step={0.1} value={vin} onChange={setVin} />
          <Slider id="r1" label="R1 (arriba)" unit="kΩ" min={0.1} max={100} step={0.1} value={r1} onChange={setR1} />
          <Slider id="r2" label="R2 (abajo)" unit="kΩ" min={0.1} max={100} step={0.1} value={r2} onChange={setR2} />
          <label className={s.check}>
            <input type="checkbox" checked={loaded} onChange={(e) => setLoaded(e.target.checked)} />
            Conectar una carga RL en paralelo con R2
          </label>
          {loaded ? <Slider id="rl" label="Carga RL" unit="kΩ" min={0.1} max={1000} step={0.1} value={rl} onChange={setRl} /> : null}
        </>
      }
      view={
        <svg viewBox="0 0 320 220" className={s.svg} role="img" aria-label={`Divisor: Vin ${vin} V, R1 ${r1} kΩ, R2 ${r2} kΩ${loaded ? `, carga ${rl} kΩ` : ""}. Vout ${ok ? fmt(r.vout) : "—"} V.`}>
          <g className={s.wire}>
            <path d="M40 30H140V50M140 100V120M140 170V190H40V30" />
            <path d="M140 120H220V40M220 40H260" />
            {loaded ? <path d="M220 120H260V135M260 165V190H140" /> : null}
          </g>
          <circle cx="40" cy="110" r="18" className={s.part} />
          <text x="40" y="115" textAnchor="middle" className={s.label}>
            {vin} V
          </text>
          <rect x="128" y="50" width="24" height="50" rx="3" className={s.part} />
          <text x="160" y="80" className={s.label}>
            R1 {r1} kΩ
          </text>
          <rect x="128" y="120" width="24" height="50" rx="3" className={s.part} />
          <text x="160" y="150" className={s.label}>
            R2 {r2} kΩ
          </text>
          {loaded ? (
            <>
              <rect x="248" y="135" width="24" height="30" rx="3" className={s.partAccent} />
              <text x="252" y="185" className={s.label}>
                RL
              </text>
            </>
          ) : null}
          <circle cx="220" cy="120" r="4" className={s.node} />
          <text x="228" y="34" className={s.labelStrong}>
            Vout = {ok ? fmt(r.vout) : "—"} V
          </text>
        </svg>
      }
      results={
        ok ? (
          <>
            <Readout
              items={[
                { label: "Vout", value: `${fmt(r.vout, 3)} V`, strong: true },
                { label: "Vout sin carga", value: `${fmt(r.voutUnloaded, 3)} V` },
                { label: "Corriente de la fuente", value: `${fmt(r.current * 1000, 3)} mA` },
                { label: "Corriente en la carga", value: `${fmt(r.loadCurrent * 1000, 3)} mA` },
                { label: "Potencia en R1", value: `${fmt(r.powerR1 * 1000, 2)} mW` },
                { label: "Potencia en R2", value: `${fmt(r.powerR2 * 1000, 2)} mW` },
              ]}
            />
            {loaded ? (
              <p className={s.note}>
                La carga bajó Vout un <strong>{fmt(r.loadingError * 100, 1)} %</strong>. Un divisor solo sirve para señales que casi no consumen corriente,
                no para alimentar motores o servos.
              </p>
            ) : null}
            {r.powerR1 > 0.25 || r.powerR2 > 0.25 ? <StatusBadge tone="warning">Un resistor de 1/4 W se calentaría: más de 250 mW</StatusBadge> : null}
          </>
        ) : (
          <p role="alert">{r.error}</p>
        )
      }
      tryThis={[
        "Con R1 = R2, ¿qué fracción de Vin obtienes? Cambia Vin y comprueba que la fracción no cambia.",
        "Conecta una carga RL igual a R2. ¿Cuánto cae Vout? Ahora usa RL 100 veces mayor que R2.",
        "Para bajar 5 V a 3.3 V (por ejemplo, la señal de eco de un HC-SR04 hacia un ESP32), busca R1 y R2 que den unos 3.3 V.",
      ]}
    />
  );
}

export function PwmLab() {
  const [duty, setDuty] = useState(50);
  const [freq, setFreq] = useState(490);
  const [vHigh, setVHigh] = useState(5);
  const input = { duty: duty / 100, frequencyHz: freq, vHigh };
  const samples = useMemo(() => pwmSamples({ duty: duty / 100, frequencyHz: freq, vHigh }, 3, 100), [duty, freq, vHigh]);
  const avg = pwmAverage(input);
  const rms = pwmRms(input);
  const analog = Math.round((duty / 100) * 255);
  const W = 320;
  const H = 160;
  const tMax = samples.at(-1)?.t ?? 1;
  const X = (t: number) => 30 + (t / tMax) * (W - 40);
  const Y = (v: number) => H - 24 - (v / 5) * (H - 44);
  const d = samples.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join("");
  return (
    <LabLayout
      controls={
        <>
          <Slider id="duty" label="Ciclo de trabajo" unit="%" min={0} max={100} step={1} value={duty} onChange={setDuty} />
          <Slider id="freq" label="Frecuencia" unit="Hz" min={50} max={2000} step={10} value={freq} onChange={setFreq} />
          <div className="field">
            <label htmlFor="lab-vhigh">Nivel alto de la placa</label>
            <select id="lab-vhigh" className="select" value={vHigh} onChange={(e) => setVHigh(Number(e.target.value))}>
              <option value={5}>5 V (Arduino Uno)</option>
              <option value={3.3}>3.3 V (ESP32)</option>
            </select>
          </div>
        </>
      }
      view={
        <svg viewBox={`0 0 ${W} ${H}`} className={s.svg} role="img" aria-label={`Señal PWM de ${duty} % a ${freq} Hz; promedio ${fmt(avg)} V.`}>
          <line x1={30} x2={W - 10} y1={Y(0)} y2={Y(0)} className={s.axis} />
          <text x={24} y={Y(0) + 4} textAnchor="end" className={s.tick}>
            0
          </text>
          <text x={24} y={Y(vHigh) + 4} textAnchor="end" className={s.tick}>
            {vHigh}
          </text>
          <path d={d} className={s.signal} />
          <line x1={30} x2={W - 10} y1={Y(avg)} y2={Y(avg)} className={s.avg} />
          <text x={W - 12} y={Y(avg) - 6} textAnchor="end" className={s.label}>
            promedio {fmt(avg)} V
          </text>
          <text x={W / 2} y={H - 6} textAnchor="middle" className={s.tick}>
            3 periodos = {fmt((3 / freq) * 1000, 2)} ms
          </text>
        </svg>
      }
      results={
        <Readout
          items={[
            { label: "Voltaje promedio", value: `${fmt(avg, 3)} V`, strong: true },
            { label: "Voltaje RMS", value: `${fmt(rms, 3)} V` },
            { label: "Periodo", value: `${fmt(1000 / freq, 3)} ms` },
            { label: "Tiempo en alto", value: `${fmt((duty / 100) * (1000 / freq), 3)} ms` },
            { label: "analogWrite (8 bits)", value: `${analog} → ${fmt(dutyFromAnalogWrite(analog) * 100, 1)} %` },
          ]}
        />
      }
      tryThis={[
        "Pon 0 %, 50 % y 100 %. ¿Cómo se relaciona el promedio con el nivel alto?",
        "Cambia la frecuencia sin cambiar el ciclo de trabajo: ¿cambia el promedio? ¿Qué cambia?",
        "En un Arduino Uno, analogWrite(pin, 128) no da exactamente 50 %: compara 128/255 con 0.5.",
      ]}
    />
  );
}

export function UltrasonicLab() {
  const [dist, setDist] = useState(50);
  const [temp, setTemp] = useState(30);
  const [assumed, setAssumed] = useState(20);
  const [noise, setNoise] = useState(20);
  const [samples, setSamples] = useState(5);
  const [seed, setSeed] = useState(1);
  const readings = useMemo(() => simulateReadings(dist, { tempC: temp, assumedTempC: assumed, noiseUs: noise, seed, samples }), [dist, temp, assumed, noise, seed, samples]);
  const valid = readings.filter((r) => r.measuredCm !== null).map((r) => r.measuredCm!);
  const med = valid.length ? median(valid) : null;
  const inRange = readings[0]?.inRange ?? false;
  const X = (cm: number) => 40 + (Math.min(cm, 450) / 450) * 260;
  return (
    <LabLayout
      controls={
        <>
          <Slider id="dist" label="Distancia real al objeto" unit="cm" min={1} max={450} step={1} value={dist} onChange={setDist} />
          <Slider id="temp" label="Temperatura real del aire" unit="°C" min={-10} max={40} step={1} value={temp} onChange={setTemp} />
          <Slider id="assumed" label="Temperatura que supone el programa" unit="°C" min={-10} max={40} step={1} value={assumed} onChange={setAssumed} />
          <Slider id="noise" label="Ruido del eco (σ)" unit="µs" min={0} max={200} step={5} value={noise} onChange={setNoise} />
          <Slider id="samples" label="Lecturas" min={1} max={9} step={2} value={samples} onChange={setSamples} />
          <button type="button" className="btn btn--secondary" onClick={() => setSeed((x) => x + 1)}>
            Medir otra vez
          </button>
        </>
      }
      view={
        <svg viewBox="0 0 320 140" className={s.svg} role="img" aria-label={`Sensor a la izquierda; objeto a ${dist} cm.${med !== null ? ` Mediana medida ${fmt(med, 1)} cm.` : " Fuera de rango."}`}>
          <rect x="14" y="50" width="26" height="40" rx="4" className={s.part} />
          <circle cx="27" cy="62" r="6" className={s.node} />
          <circle cx="27" cy="78" r="6" className={s.node} />
          <rect x={X(dist)} y="30" width="10" height="80" className={s.partAccent} />
          <line x1={X(HCSR04_RANGE_CM.max)} x2={X(HCSR04_RANGE_CM.max)} y1="22" y2="118" className={s.rangeLine} />
          <text x={X(HCSR04_RANGE_CM.max) - 4} y="18" textAnchor="end" className={s.tick}>
            400 cm
          </text>
          {valid.map((cm, i) => (
            <circle key={i} cx={X(cm)} cy={70 + (i - (valid.length - 1) / 2) * 6} r="3" className={s.dot} />
          ))}
          <text x="160" y="134" textAnchor="middle" className={s.tick}>
            puntos: lecturas · barra: objeto real
          </text>
        </svg>
      }
      results={
        inRange ? (
          <>
            <Readout
              items={[
                { label: "Velocidad del sonido real", value: `${fmt(speedOfSound(temp), 1)} m/s` },
                { label: "Eco ideal (ida y vuelta)", value: `${fmt(echoMicros(dist, temp), 0)} µs` },
                { label: "Mediana medida", value: `${fmt(med ?? NaN, 2)} cm`, strong: true },
                { label: "Error de la mediana", value: `${fmt((med ?? 0) - dist, 2)} cm` },
              ]}
            />
            <p className={s.note}>Lecturas: {valid.map((v) => fmt(v, 1)).join(" · ")} cm</p>
          </>
        ) : (
          <p role="status">Fuera del rango del HC-SR04 (2–400 cm): el módulo no entrega una medición fiable.</p>
        )
      }
      tryThis={[
        "Deja el ruido en 0 y pon 30 °C reales con 20 °C supuestos. El error no desaparece con más lecturas: es sistemático.",
        "Sube el ruido a 150 µs y compara 1 lectura con 9: la mediana se acerca al valor real.",
        "¿Por qué la fórmula divide entre 2? Compara el eco ideal con la distancia.",
      ]}
    />
  );
}
