/**
 * Lectura de docs/COMPLETION_MATRIX.md. El avance del proyecto se deriva de esta matriz:
 * solo las filas en VERIFIED cuentan como completas.
 */
export const STATUSES = ["NOT_STARTED", "IN_PROGRESS", "IMPLEMENTED", "TESTED", "VERIFIED", "BLOCKED"] as const;
export type Status = (typeof STATUSES)[number];

export interface MatrixRow {
  id: string;
  phase: string;
  feature: string;
  status: string;
}

export function parseMatrix(markdown: string): MatrixRow[] {
  const rows: MatrixRow[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.startsWith("| ")) continue;
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length < 6 || cells[0] === "ID" || /^-+$/.test(cells[0] ?? "")) continue;
    rows.push({ id: cells[0]!, phase: cells[1]!, feature: cells[2]!, status: cells[5]! });
  }
  return rows;
}

export interface CompletionSummary {
  total: number;
  verified: number;
  percent: number;
  byStatus: Record<string, number>;
  byPhase: Record<string, { total: number; verified: number }>;
}

export function summarize(rows: MatrixRow[]): CompletionSummary {
  const byStatus: Record<string, number> = {};
  const byPhase: Record<string, { total: number; verified: number }> = {};
  for (const r of rows) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    const p = (byPhase[r.phase] ??= { total: 0, verified: 0 });
    p.total += 1;
    if (r.status === "VERIFIED") p.verified += 1;
  }
  const verified = byStatus.VERIFIED ?? 0;
  return { total: rows.length, verified, percent: rows.length ? Math.round((verified / rows.length) * 1000) / 10 : 0, byStatus, byPhase };
}
