/**
 * Transmisión por engranajes (simulador `gears`, v1).
 *
 *   relación i = N_conducido / N_conductor
 *   ω_salida = ω_entrada / i
 *   τ_salida = τ_entrada · i · η      (η = eficiencia, 0–1)
 * Origen: los dientes engranados recorren la misma longitud de arco (igual velocidad
 * tangencial en el punto de contacto) y la potencia se conserva salvo pérdidas: P = τ·ω.
 * En un tren compuesto las relaciones se multiplican. Un engrane intermedio (loco) cambia
 * el sentido pero no la relación.
 */
export interface GearStage {
  driver: number;
  driven: number;
}

export function stageRatio({ driver, driven }: GearStage): number {
  if (!(driver > 0 && driven > 0) || !Number.isInteger(driver) || !Number.isInteger(driven)) {
    throw new Error("El número de dientes debe ser un entero positivo");
  }
  return driven / driver;
}

export function trainRatio(stages: readonly GearStage[]): number {
  return stages.reduce((acc, s) => acc * stageRatio(s), 1);
}

export interface TransmissionResult {
  ratio: number;
  outputRpm: number;
  outputTorqueNm: number;
  inputPowerW: number;
  outputPowerW: number;
  /** +1 mismo sentido que la entrada; −1 sentido contrario. */
  direction: 1 | -1;
}

export function transmit(stages: readonly GearStage[], inputRpm: number, inputTorqueNm: number, efficiencyPerStage = 1): TransmissionResult {
  const ratio = trainRatio(stages);
  const eta = efficiencyPerStage ** stages.length;
  const outputRpm = inputRpm / ratio;
  const outputTorqueNm = inputTorqueNm * ratio * eta;
  const toRad = (rpm: number) => (rpm * 2 * Math.PI) / 60;
  return {
    ratio,
    outputRpm,
    outputTorqueNm,
    inputPowerW: inputTorqueNm * toRad(inputRpm),
    outputPowerW: outputTorqueNm * toRad(outputRpm),
    direction: stages.length % 2 === 0 ? 1 : -1,
  };
}

/** Velocidad lineal de una rueda (m/s) a partir de rpm y diámetro (m): v = ω·r. */
export function wheelSpeed(rpm: number, diameterM: number): number {
  return ((rpm * 2 * Math.PI) / 60) * (diameterM / 2);
}

/**
 * Fuerza de empuje máxima de una rueda sin patinar (N): F = τ / r, limitada por la fricción
 * F ≤ μ·N. Devuelve también si la rueda patina.
 */
export function tractionForce(torqueNm: number, diameterM: number, mu: number, normalN: number): { force: number; slips: boolean } {
  const demanded = torqueNm / (diameterM / 2);
  const limit = mu * normalN;
  return { force: Math.min(demanded, limit), slips: demanded > limit };
}
