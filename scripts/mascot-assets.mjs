// Prepara los recursos de Engel y Axel a partir del kit original (no lo modifica).
// Uso: node scripts/mascot-assets.mjs <carpeta Engel_Kit_Plataforma>
//
// Qué hace, por recurso del manifest del kit:
// - Solo primaria/ y secundaria/: las referencias, láminas y la alternativa rosa no se publican.
// - Excluye los recursos con defectos que no se pueden corregir sin redibujar (EXCLUDED).
// - Imágenes fijas: limpia el halo (alfa < 48 → 0; motas sueltas de menos de 12 px fuera; el color
//   de los píxeles del borde se toma del interior opaco vecino, sin cambiar la forma), quita los fragmentos de figuras vecinas de la
//   lámina que quedaron en el recorte (FRAGMENTS: lado revisado a mano; se quitan los componentes
//   conexos que quedan por completo de ese lado de la figura principal) y recorta el margen
//   transparente con el mismo recuadro para todo el grupo (personaje, tipo), para que cambiar de
//   expresión no mueva al personaje. No se escala hacia arriba: 384 px es la resolución del kit.
// - Animaciones: solo WebP con alfa, recodificadas a 256 px con su ritmo original. Los GIF del kit
//   tienen fondo claro y no se publican.
// - Duplicados exactos (mismo SHA-256 de origen) se publican una sola vez.
// Escribe public/mascotas/… y lib/mascot/assets.generated.ts (con el SHA-256 del original).
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const kit = process.argv[2];
if (!kit) throw new Error("Falta la carpeta del kit (Engel_Kit_Plataforma).");
const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "public", "mascotas");
const CHARACTER = { primaria: "engel", secundaria: "axel" };

/** Defectos vistos al revisar cada recurso sobre fondo gris. */
const EXCLUDED = {
  "primaria/robotica/trabajo_equipo.png": "Recorte cortado por abajo con texto ilegible de la lámina.",
  "primaria/animaciones/celebracion_original.webp": "Fondo integrado; no tiene alfa.",
  "primaria/animaciones/caminar_ciclo.webp": "Secuencia aproximada de poses recortadas; el movimiento salta.",
  "primaria/avatar/retrato_referencia.jpg": "Retrato de referencia con fondo.",
  "secundaria/avatar/retrato_referencia.jpg": "Retrato de referencia con fondo.",
};

/** Recortes con un trozo de la figura vecina de la lámina, y de qué lado quedó. */
const FRAGMENTS = {
  "primaria/robotica/resolver_reto.png": "right",
  "primaria/poses/pensando.png": "left",
  "primaria/poses/mostrando_codigo.png": "left",
  "primaria/acciones/senalar.png": "left",
};

/** Componentes sueltos más pequeños que esto son motas del fondo, no partes del personaje. */
const SPECK_PX = 12;

const manifest = JSON.parse(readFileSync(join(kit, "manifest.json"), "utf8"));
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");

rmSync(OUT, { recursive: true, force: true });
const records = [];
const seen = new Map();

/** Alfa limpio y fragmentos del borde fuera. Devuelve el buffer RGBA y el recuadro ocupado. */
async function clean(file, side) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 48) data[i] = 0;
  const label = new Int32Array(w * h).fill(-1);
  const comps = [];
  for (let s = 0; s < w * h; s++) {
    if (label[s] !== -1 || data[s * 4 + 3] === 0) continue;
    const id = comps.length;
    const c = { area: 0, x0: w, x1: 0, px: [] };
    const stack = [s];
    label[s] = id;
    while (stack.length) {
      const p = stack.pop();
      c.area++;
      c.px.push(p);
      const x = p % w;
      c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x);
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h || Math.abs((q % w) - x) > 1) continue;
        if (label[q] === -1 && data[q * 4 + 3] > 0) { label[q] = id; stack.push(q); }
      }
    }
    comps.push(c);
  }
  const main = comps.reduce((m, c) => (c.area > m.area ? c : m), comps[0]);
  let removed = 0;
  const outer = (c) => c !== main && (side === "left" ? c.x1 < main.x0 : side === "right" ? c.x0 > main.x1 : false);
  for (const c of comps) if (outer(c)) { for (const p of c.px) data[p * 4 + 3] = 0; removed += c.area; }
  // Motas sueltas del recorte (menos de SPECK_PX píxeles): restos del fondo de la lámina.
  let specks = 0;
  for (const c of comps) if (c !== main && !outer(c) && c.area < SPECK_PX) { for (const p of c.px) data[p * 4 + 3] = 0; specks += c.area; }
  const fringe = defringe(data, w, h);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let p = 0; p < w * h; p++) if (data[p * 4 + 3]) { const x = p % w, y = (p / w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { data, w, h, box: { x0, y0, x1, y1 }, removed, specks, fringe };
}

/**
 * Quita el halo claro del recorte sin inventar forma: cada píxel del borde (a 2 px o menos de la
 * transparencia) toma el color medio de los píxeles opacos del interior que tiene a 2 px. El alfa
 * no cambia; solo el color contaminado por el fondo claro de la lámina.
 */
function defringe(data, w, h) {
  const R = 2;
  const transparentNear = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] !== 0) continue;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy >= 0 && yy < h && xx >= 0 && xx < w) transparentNear[yy * w + xx] = 1;
        }
    }
  const src = Uint8Array.from(data);
  let changed = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (!transparentNear[p] || src[p * 4 + 3] === 0) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const yy = y + dy, xx = x + dx;
          if (yy < 0 || yy >= h || xx < 0 || xx >= w) continue;
          const q = yy * w + xx;
          if (transparentNear[q] || src[q * 4 + 3] !== 255) continue;
          r += src[q * 4]; g += src[q * 4 + 1]; b += src[q * 4 + 2]; n++;
        }
      if (!n) continue;
      data[p * 4] = Math.round(r / n); data[p * 4 + 1] = Math.round(g / n); data[p * 4 + 2] = Math.round(b / n);
      changed++;
    }
  return changed;
}

const statics = [];
for (const a of manifest.assets) {
  const src = a.file;
  const path = join(kit, src);
  if (!(a.variant in CHARACTER)) continue;
  if (EXCLUDED[src]) { records.push({ skip: src, why: EXCLUDED[src] }); continue; }
  if (src.endsWith(".gif")) continue;
  const hash = sha(path);
  if (seen.has(hash)) { records.push({ dup: src, of: seen.get(hash) }); continue; }
  seen.set(hash, src);
  if (a.type === "animacion") {
    const out = src.replace(/\.webp$/, ".webp");
    mkdirSync(dirname(join(OUT, out)), { recursive: true });
    const meta = await sharp(path, { animated: true }).metadata();
    const size = Math.min(256, meta.width);
    await sharp(path, { animated: true }).resize(size, size).webp({ quality: 72, alphaQuality: 80, effort: 6, loop: meta.loop ?? 0, delay: meta.delay }).toFile(join(OUT, out));
    const gif = join(kit, src.replace(/\.webp$/, ".gif"));
    records.push({
      character: CHARACTER[a.variant], kind: "animacion", name: a.name, src: `/mascotas/${out}`, width: size, height: size,
      bytes: statSync(join(OUT, out)).size, frames: meta.pages, durationMs: (meta.delay ?? []).reduce((s, d) => s + d, 0),
      source: src, sourceBytes: statSync(path).size, sourceGifBytes: statSync(gif).size, sourceSha256: hash,
    });
  } else {
    statics.push({ a, src, path, hash, ...(await clean(path, FRAGMENTS[src])) });
  }
}

// Recuadro común por personaje y tipo, con 6 px de aire; cuadrado para no deformar.
const groups = new Map();
for (const s of statics) {
  const k = `${s.a.variant}/${s.a.type}`;
  const g = groups.get(k) ?? { x0: 1e9, y0: 1e9, x1: -1, y1: -1 };
  g.x0 = Math.min(g.x0, s.box.x0); g.y0 = Math.min(g.y0, s.box.y0); g.x1 = Math.max(g.x1, s.box.x1); g.y1 = Math.max(g.y1, s.box.y1);
  groups.set(k, g);
}
for (const s of statics) {
  const g = groups.get(`${s.a.variant}/${s.a.type}`);
  const side = Math.min(s.w, Math.max(g.x1 - g.x0, g.y1 - g.y0) + 13);
  const cx = (g.x0 + g.x1) / 2, cy = (g.y0 + g.y1) / 2;
  const left = Math.max(0, Math.min(s.w - side, Math.round(cx - side / 2)));
  const top = Math.max(0, Math.min(s.h - side, Math.round(cy - side / 2)));
  const out = s.src.replace(/\.png$/, ".webp");
  mkdirSync(dirname(join(OUT, out)), { recursive: true });
  await sharp(s.data, { raw: { width: s.w, height: s.h, channels: 4 } })
    .extract({ left, top, width: side, height: side })
    .webp({ quality: 86, alphaQuality: 90, effort: 6 })
    .toFile(join(OUT, out));
  records.push({
    character: CHARACTER[s.a.variant], kind: s.a.type, name: s.a.name, src: `/mascotas/${out}`, width: side, height: side,
    bytes: statSync(join(OUT, out)).size, source: s.src, sourceBytes: statSync(s.path).size, sourceSha256: s.hash,
    ...(s.removed ? { removedPx: s.removed } : {}),
  });
}

const assets = records.filter((r) => r.src).sort((x, y) => x.src.localeCompare(y.src));
const notes = records.filter((r) => !r.src);
writeFileSync(
  join(root, "lib", "mascot", "assets.generated.ts"),
  `// Generado por scripts/mascot-assets.mjs desde el kit Engel_Kit_Plataforma. No editar a mano.\n` +
    `import type { MascotAsset, MascotAssetNote } from "./types";\n\n` +
    `export const MASCOT_ASSETS: readonly MascotAsset[] = ${JSON.stringify(assets, null, 2)};\n\n` +
    `export const MASCOT_ASSET_NOTES: readonly MascotAssetNote[] = ${JSON.stringify(notes, null, 2)};\n`,
);
const total = assets.reduce((s, r) => s + r.bytes, 0);
const src = assets.reduce((s, r) => s + r.sourceBytes, 0);
console.log(`Publicados ${assets.length} (${(total / 1048576).toFixed(2)} MB; originales ${(src / 1048576).toFixed(2)} MB). Excluidos ${notes.filter((n) => n.skip).length}, duplicados ${notes.filter((n) => n.dup).length}.`);
for (const r of assets.filter((r) => r.removedPx)) console.log(`  fragmentos quitados: ${r.source} (${r.removedPx} px)`);
for (const r of assets.filter((r) => r.kind === "animacion")) console.log(`  ${r.source}: ${(r.sourceBytes / 1024) | 0} KB webp, ${(r.sourceGifBytes / 1024) | 0} KB gif → ${(r.bytes / 1024) | 0} KB, ${r.frames} cuadros, ${r.durationMs} ms`);
