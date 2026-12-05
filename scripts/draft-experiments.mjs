// Uso: node scripts/draft-experiments.mjs
//
// Ayuda de autoría: para cada unidad sin experimento diseñado (declara el «no pertinente» por
// defecto) y con un laboratorio de modelo, propone una predicción calculada con el MISMO modelo
// que usa el alumno (lib/curriculum/experiments.ts → deriveExperiment) y la escribe en
// content/curriculum/experiment-drafts.ts. La lección la publica marcada como «borrador».
//
// Para convertir un borrador en un experimento diseñado, escríbelo en la unidad (campo
// `experiment`) o en un registro de content/curriculum/experiments/ con su `evidence`: desde ese momento el borrador deja de usarse y este script ya no lo genera.
// tests/unit/curriculum-coverage.test.ts comprueba que cada borrador sigue siendo cierto en su
// modelo; si un modelo cambia, vuelve a ejecutar este script.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("..", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@": root.replace(/[\\/]$/, "") } });
const { AUTHORED } = await jiti.import("../content/curriculum/index.ts");
const { NA_EXPERIMENT_DEF } = await jiti.import("../content/curriculum/author.ts");
const { deriveExperiment } = await jiti.import("../lib/curriculum/experiments.ts");

const drafts = {};
for (const spec of AUTHORED) {
  for (const u of spec.units) {
    if (u.experiment !== NA_EXPERIMENT_DEF || "na" in u.sim) continue;
    const d = deriveExperiment(u.sim, spec.track === "kids");
    if (!d) continue;
    drafts[u.id] = { prompt: d.prompt, options: d.options, expected: d.expected, reveal: d.reveal, source: d.source };
  }
}

const ids = Object.keys(drafts).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const body = ids.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(drafts[id])},`).join("\n");
const out = `// Generado por scripts/draft-experiments.mjs. Se reemplaza al volver a ejecutarlo.
// Borradores de experimentos de predicción calculados con el modelo de cada simulador. Para
// diseñar uno, escríbelo en la unidad o en content/curriculum/experiments/: el borrador deja de usarse.
import type { ExperimentDraft } from "@/lib/curriculum/experiments";

export const EXPERIMENT_DRAFTS: Readonly<Record<string, ExperimentDraft>> = {
${body}
};
`;
writeFileSync(new URL("../content/curriculum/experiment-drafts.ts", import.meta.url), out);
console.log(`Borradores: ${ids.length}`);
