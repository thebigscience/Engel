// Uso: node scripts/completion.mjs — imprime el avance derivado de docs/COMPLETION_MATRIX.md.
// Duplica a propósito el analizador de lib/meta/completion.ts (sin compilar TS); la prueba
// tests/unit/completion-matrix.test.ts comprueba que ambos coinciden.
import { readFileSync } from "node:fs";

const md = readFileSync(new URL("../docs/COMPLETION_MATRIX.md", import.meta.url), "utf8");
const rows = [];
for (const line of md.split(/\r?\n/)) {
  if (!line.startsWith("| ")) continue;
  const cells = line.split("|").slice(1, -1).map((c) => c.trim());
  if (cells.length < 6 || cells[0] === "ID" || /^-+$/.test(cells[0])) continue;
  rows.push({ id: cells[0], phase: cells[1], status: cells[5] });
}
const byStatus = {};
const byPhase = {};
for (const r of rows) {
  byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
  byPhase[r.phase] ??= { total: 0, verified: 0 };
  byPhase[r.phase].total++;
  if (r.status === "VERIFIED") byPhase[r.phase].verified++;
}
const verified = byStatus.VERIFIED ?? 0;
console.log(`Funcionalidades: ${rows.length} · VERIFIED: ${verified} · ${((verified / rows.length) * 100).toFixed(1)} %`);
console.log("Por estado:", byStatus);
for (const [phase, p] of Object.entries(byPhase)) console.log(`  Fase ${phase}: ${p.verified}/${p.total}`);
