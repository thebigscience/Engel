// Hoja de contacto para aprobar a Engel y Axel: todas las imágenes fijas publicadas de cada
// personaje, sobre fondo claro y oscuro, con su nombre. Uso: node scripts/mascot-sheet.mjs
// Escribe docs/marca/engel-hoja.jpg y docs/marca/axel-hoja.jpg desde public/mascotas.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "docs", "marca");
const src = readFileSync(join(root, "lib", "mascot", "assets.generated.ts"), "utf8");
const assets = JSON.parse(src.split("MASCOT_ASSETS: readonly MascotAsset[] = ")[1].split(";\n")[0]).filter((a) => a.kind !== "animacion");

const TILE = 172;
const LABEL = 34;
const COLS = 8;
const BG = { claro: "#f4f5f7", oscuro: "#1b1f27" };
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

mkdirSync(OUT, { recursive: true });
for (const character of ["engel", "axel"]) {
  const list = assets.filter((a) => a.character === character).sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
  const rows = Math.ceil(list.length / COLS);
  const W = COLS * TILE;
  const H = rows * 2 * (TILE + LABEL);
  const layers = [];
  for (const [i, a] of list.entries()) {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const img = await sharp(join(root, "public", a.src)).resize(TILE - 16, TILE - 16, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
    for (const [k, theme] of ["claro", "oscuro"].entries()) {
      const top = (row * 2 + k) * (TILE + LABEL);
      const fg = theme === "claro" ? "#1b1f27" : "#f4f5f7";
      const tile = await sharp({ create: { width: TILE, height: TILE + LABEL, channels: 4, background: BG[theme] } })
        .composite([
          { input: img, left: 8, top: 8 },
          { input: Buffer.from(`<svg width="${TILE}" height="${LABEL}"><text x="${TILE / 2}" y="20" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="${fg}" text-anchor="middle">${esc(`${a.kind}/${a.name}`)}</text></svg>`), left: 0, top: TILE },
        ])
        .png()
        .toBuffer();
      layers.push({ input: tile, left: col * TILE, top });
    }
  }
  const file = join(OUT, `${character}-hoja.jpg`);
  await sharp({ create: { width: W, height: H, channels: 4, background: "#ffffff" } }).composite(layers).flatten({ background: "#ffffff" }).jpeg({ quality: 86, mozjpeg: true }).toFile(file);
  console.log(`${file}: ${list.length} imágenes`);
}
