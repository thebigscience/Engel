/** Formato numérico determinista (es-MX usa punto decimal). */

function trimNumber(value: number, maxDecimals: number): string {
  return String(Number(value.toFixed(maxDecimals)));
}

export function formatmA(currentmA: number, decimals = 2): string {
  return `${currentmA.toFixed(decimals)} mA`;
}

export function formatVolts(volts: number, decimals = 1): string {
  return `${volts.toFixed(decimals)} V`;
}

export function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) return `${trimNumber(ohms / 1_000_000, 2)} MΩ`;
  if (ohms >= 1000) return `${trimNumber(ohms / 1000, 2)} kΩ`;
  return `${trimNumber(ohms, 2)} Ω`;
}

export function formatmW(powermW: number): string {
  return `${powermW.toFixed(1)} mW`;
}

/** Interpreta texto de un campo numérico. Acepta coma decimal. Devuelve NaN si no es un número. */
export function parseDecimal(text: string): number {
  const normalized = text.trim().replace(",", ".");
  if (normalized === "" || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(normalized)) return Number.NaN;
  return Number(normalized);
}
