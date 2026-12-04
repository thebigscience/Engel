import { useId } from "react";
import type { LedResult } from "@/simulators/led";
import { formatmA, formatOhms, formatVolts } from "./format";
import styles from "./LedLesson.module.css";

interface CircuitDiagramProps {
  /** Resultado válido del motor, o null si las entradas son inválidas. */
  result: LedResult | null;
  voltageLabel: string;
  resistanceLabel: string;
  forwardVoltage: number;
  description: string;
}

/**
 * Circuito serie ilustrado: fuente → resistencia → LED → retorno.
 * El brillo y la flecha de corriente se derivan del resultado del motor (no es animación decorativa).
 */
export function CircuitDiagram({
  result,
  voltageLabel,
  resistanceLabel,
  forwardVoltage,
  description,
}: CircuitDiagramProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;
  const flowing = result !== null && result.currentmA > 0;
  const overcurrent = result?.state === "overcurrent";
  const glowOpacity = result && flowing ? 0.2 + 0.8 * result.brightness : 0;
  const wireClass = flowing ? `${styles.svgWire} ${styles.svgWireActive}` : styles.svgWire;

  return (
    <svg
      className={styles.circuit}
      viewBox="0 0 360 230"
      role="img"
      aria-labelledby={`${titleId} ${descId}`}
      data-testid="circuit-diagram"
      data-led-state={result ? result.state : "invalid"}
    >
      <title id={titleId}>Circuito en serie: fuente, resistencia y LED</title>
      <desc id={descId}>{description}</desc>

      {/* Cables */}
      <path className={wireClass} d="M60 100 V40 H140" />
      <path className={wireClass} d="M220 40 H300 V94" />
      <path className={wireClass} d="M300 120 V190 H60 V116" />

      {/* Fuente: placa larga (+) y corta (−) */}
      <line className={styles.svgComponent} x1="38" y1="100" x2="82" y2="100" strokeWidth="4" />
      <line className={styles.svgComponent} x1="48" y1="116" x2="72" y2="116" strokeWidth="4" />
      <text className={styles.svgLabelSmall} x="88" y="98">
        +
      </text>
      <text className={styles.svgLabelSmall} x="88" y="122">
        −
      </text>
      <text className={styles.svgLabel} x="8" y="150">
        {voltageLabel}
      </text>

      {/* Resistencia en zigzag */}
      <path className={styles.svgComponent} d="M140 40 l8 -10 l16 20 l16 -20 l16 20 l16 -20 l8 10" fill="none" />
      <text className={styles.svgLabel} x="180" y="72" textAnchor="middle">
        {resistanceLabel}
      </text>

      {/* LED: brillo proporcional a la corriente */}
      <circle className={styles.svgGlow} cx="300" cy="106" r="26" style={{ opacity: glowOpacity }} />
      <polygon
        className={flowing ? `${styles.svgLed} ${styles.svgLedOn}` : styles.svgLed}
        points="288,94 312,94 300,118"
      />
      <line className={styles.svgComponent} x1="286" y1="120" x2="314" y2="120" strokeWidth="3" />
      {flowing && (
        <g className={styles.svgRays} aria-hidden="true">
          <line x1="318" y1="98" x2="332" y2="88" />
          <line x1="320" y1="110" x2="336" y2="106" />
        </g>
      )}
      <text className={styles.svgLabel} x="246" y="140" textAnchor="end">
        LED
      </text>
      <text className={styles.svgLabelSmall} x="246" y="156" textAnchor="end">
        Vf {formatVolts(forwardVoltage)}
      </text>

      {overcurrent && (
        <g className={styles.svgWarn}>
          <polygon points="332,128 348,156 316,156" />
          <text x="332" y="152" textAnchor="middle">
            !
          </text>
        </g>
      )}

      {/* Corriente (sentido convencional) */}
      {flowing && result ? (
        <g>
          <polygon className={styles.svgArrow} points="172,190 186,182 186,198" />
          <text className={styles.svgLabel} x="180" y="218" textAnchor="middle">
            I = {formatmA(result.currentmA)}
          </text>
        </g>
      ) : (
        <text className={styles.svgLabelMuted} x="180" y="218" textAnchor="middle">
          {result ? "Sin corriente" : "Valores inválidos"}
        </text>
      )}
    </svg>
  );
}

export function describeCircuit(result: LedResult | null, audience: "kids" | "tecnico"): string {
  if (!result) return "No se puede calcular: revisa los valores de voltaje y resistencia.";
  const base = `Fuente de ${formatVolts(result.voltage)}, resistencia de ${formatOhms(result.resistance)} y LED con caída de ${formatVolts(result.forwardVoltage)}.`;
  if (result.state === "off") {
    return `${base} ${audience === "kids" ? "El LED está apagado: la pila no empuja lo suficiente." : "El voltaje no supera Vf: no circula corriente y el LED está apagado."}`;
  }
  const current = `Circulan ${formatmA(result.currentmA)}.`;
  if (result.state === "overcurrent") {
    return `${base} ${current} Sobrecorriente: el LED brilla al máximo y podría dañarse.`;
  }
  return `${base} ${current} El LED está encendido.`;
}
