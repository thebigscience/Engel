"use client";

import { useId, useState } from "react";
import { computeLed, LED_LIMITS, type LedValidationError } from "@/simulators/led";
import { CircuitDiagram, describeCircuit } from "./CircuitDiagram";
import { formatmA, formatmW, formatOhms, formatVolts, parseDecimal } from "./format";
import type { Audience } from "./content";
import styles from "./LedLesson.module.css";

export const SIM_INITIAL = { voltage: 5, resistance: 1000 } as const;
export const RESISTANCE_PRESETS = [100, 220, 470, 1000, 10_000] as const;

const ERROR_TEXT: Record<LedValidationError, string> = {
  "voltage-not-number": "Escribe un número para el voltaje.",
  "voltage-out-of-range": `El voltaje debe estar entre ${LED_LIMITS.voltageMin} y ${LED_LIMITS.voltageMax} V.`,
  "resistance-not-number": "Escribe un número para la resistencia.",
  "resistance-not-positive": "La resistencia debe ser mayor que 0 Ω.",
  "forward-voltage-invalid": "La caída del LED configurada no es válida.",
};

interface LedSimulatorProps {
  audience: Audience;
}

export function LedSimulator({ audience }: LedSimulatorProps) {
  const id = useId();
  const kids = audience === "kids";
  const [voltageText, setVoltageText] = useState(String(SIM_INITIAL.voltage));
  const [resistanceText, setResistanceText] = useState(String(SIM_INITIAL.resistance));

  const voltage = parseDecimal(voltageText);
  const resistance = parseDecimal(resistanceText);
  const computation = computeLed({ voltage, resistance });
  const result = computation.ok ? computation.result : null;
  const errors = computation.ok ? [] : computation.errors;
  const voltageError = errors.find((e) => e.startsWith("voltage"));
  const resistanceError = errors.find((e) => e.startsWith("resistance"));
  const sliderVoltage = Number.isFinite(voltage)
    ? Math.min(LED_LIMITS.voltageMax, Math.max(LED_LIMITS.voltageMin, voltage))
    : SIM_INITIAL.voltage;

  const voltageId = `${id}-voltage`;
  const voltageNumberId = `${id}-voltage-number`;
  const voltageErrorId = `${id}-voltage-error`;
  const resistanceId = `${id}-resistance`;
  const resistanceErrorId = `${id}-resistance-error`;
  const presetsLabelId = `${id}-presets`;

  function reset() {
    setVoltageText(String(SIM_INITIAL.voltage));
    setResistanceText(String(SIM_INITIAL.resistance));
  }

  let stateText = "Valores inválidos";
  if (result) {
    if (result.state === "off") stateText = kids ? "Apagado" : "Apagado (V ≤ Vf)";
    else if (result.state === "overcurrent") stateText = kids ? "¡Demasiada corriente!" : "Sobrecorriente";
    else if (result.brightness < 0.15) stateText = kids ? "Encendido, muy tenue" : "Encendido (tenue)";
    else stateText = "Encendido";
  }

  return (
    <div className={styles.sim} data-testid="led-simulator">
      <div className={styles.simDiagram}>
        <CircuitDiagram
          result={result}
          voltageLabel={Number.isFinite(voltage) ? formatVolts(voltage) : "? V"}
          resistanceLabel={Number.isFinite(resistance) && resistance > 0 ? formatOhms(resistance) : "? Ω"}
          forwardVoltage={LED_LIMITS.forwardVoltage}
          description={describeCircuit(result, audience)}
        />
        <p className={styles.simAssumption}>
          {kids
            ? `LED de práctica: usa ${LED_LIMITS.forwardVoltage} V y aguanta hasta ${LED_LIMITS.warningCurrentmA} mA.`
            : `Modelo: I = max(0, (V − Vf) / R), Vf = ${LED_LIMITS.forwardVoltage} V fija, fuente ideal. Aviso por encima de ${LED_LIMITS.warningCurrentmA} mA.`}
        </p>
      </div>

      <div className={styles.simPanel}>
        <div className={styles.control}>
          <label className={styles.controlLabel} htmlFor={voltageId}>
            {kids ? "Fuerza de la pila (voltaje)" : "Voltaje de la fuente V"}
            <span className={styles.controlValue} aria-hidden="true">
              {Number.isFinite(voltage) ? formatVolts(voltage) : "—"}
            </span>
          </label>
          <input
            id={voltageId}
            className={styles.range}
            type="range"
            min={LED_LIMITS.voltageMin}
            max={LED_LIMITS.voltageMax}
            step={0.1}
            value={sliderVoltage}
            aria-valuetext={`${formatVolts(sliderVoltage)}`}
            onChange={(e) => setVoltageText(e.target.value)}
          />
          {!kids && (
            <div className={styles.inlineField}>
              <label htmlFor={voltageNumberId}>Valor exacto (V)</label>
              <input
                id={voltageNumberId}
                className={styles.numberInput}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={voltageText}
                aria-invalid={voltageError ? true : undefined}
                aria-describedby={voltageError ? voltageErrorId : undefined}
                onChange={(e) => setVoltageText(e.target.value)}
              />
            </div>
          )}
          {voltageError && (
            <p id={voltageErrorId} className={styles.fieldError}>
              {ERROR_TEXT[voltageError]}
            </p>
          )}
        </div>

        <div className={styles.control}>
          {!kids && (
            <>
              <label className={styles.controlLabel} htmlFor={resistanceId}>
                Resistencia R (Ω)
              </label>
              <input
                id={resistanceId}
                className={styles.numberInput}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={resistanceText}
                aria-invalid={resistanceError ? true : undefined}
                aria-describedby={resistanceError ? resistanceErrorId : undefined}
                onChange={(e) => setResistanceText(e.target.value)}
              />
              {resistanceError && (
                <p id={resistanceErrorId} className={styles.fieldError}>
                  {ERROR_TEXT[resistanceError]}
                </p>
              )}
            </>
          )}
          <p id={presetsLabelId} className={kids ? styles.controlLabel : styles.presetsLabel}>
            {kids ? "Elige una resistencia" : "Valores comerciales"}
          </p>
          <div className={styles.presets} role="group" aria-labelledby={presetsLabelId}>
            {RESISTANCE_PRESETS.map((value) => {
              const pressed = resistance === value;
              return (
                <button
                  key={value}
                  type="button"
                  className={styles.preset}
                  aria-pressed={pressed}
                  onClick={() => setResistanceText(String(value))}
                >
                  {formatOhms(value)}
                </button>
              );
            })}
          </div>
        </div>

        <dl className={styles.readouts} aria-label="Mediciones">
          <div className={styles.readout}>
            <dt>Corriente I</dt>
            <dd className={styles.readoutValue} data-testid="readout-current">
              {result ? formatmA(result.currentmA) : "—"}
            </dd>
          </div>
          <div className={styles.readout}>
            <dt>Estado del LED</dt>
            <dd className={styles.readoutValue} data-testid="readout-state">
              {stateText}
            </dd>
          </div>
          {!kids && (
            <>
              <div className={styles.readout}>
                <dt>Voltaje en R (V_R)</dt>
                <dd className={styles.readoutValue}>{result ? formatVolts(result.resistorVoltage, 2) : "—"}</dd>
              </div>
              <div className={styles.readout}>
                <dt>Potencia en R</dt>
                <dd className={styles.readoutValue}>{result ? formatmW(result.resistorPowermW) : "—"}</dd>
              </div>
            </>
          )}
        </dl>

        {!kids && result && (
          <p className={styles.formula}>
            I = ({formatVolts(result.voltage)} − {formatVolts(result.forwardVoltage)}) / {formatOhms(result.resistance)}
            {" = "}
            {result.state === "off" ? "0 (V ≤ Vf)" : formatmA(result.currentmA)}
          </p>
        )}

        {result?.state === "overcurrent" && (
          <div className={`${styles.notice} ${styles.noticeDanger}`} role="alert" data-testid="overcurrent-warning">
            <WarningIcon />
            <p>
              <strong>{kids ? "¡Cuidado! " : "Advertencia de sobrecorriente: "}</strong>
              {kids
                ? `Pasan ${formatmA(result.currentmA, 1)} y nuestro LED aguanta hasta ${LED_LIMITS.warningCurrentmA} mA. Un LED de verdad se podría quemar. Usa una resistencia más grande o baja la pila.`
                : `${formatmA(result.currentmA)} supera el límite supuesto de ${LED_LIMITS.warningCurrentmA} mA. Un LED real podría degradarse o dañarse. Aumenta R o reduce V.`}
            </p>
          </div>
        )}

        <p className={styles.srOnly} aria-live="polite" aria-atomic="true">
          {result
            ? `${stateText}. Corriente ${formatmA(result.currentmA)}.`
            : "Valores inválidos, corrige los datos."}
        </p>

        <div className={styles.actions}>
          <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={reset}>
            Restablecer valores
          </button>
          <span className={styles.helpText}>
            Inicial: {formatVolts(SIM_INITIAL.voltage)} y {formatOhms(SIM_INITIAL.resistance)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function WarningIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 3 2 21h20L12 3Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 10v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="18" r="1.2" fill="currentColor" />
    </svg>
  );
}
