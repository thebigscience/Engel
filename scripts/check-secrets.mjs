// Detección de secretos. Nunca imprime una clave: solo archivo, línea y tipo.
// Uso:
//   node scripts/check-secrets.mjs            archivos versionados y preparados (git ls-files + staged)
//   node scripts/check-secrets.mjs --build    además .next/ (lo que se sirve o se ejecuta)
//   node scripts/check-secrets.mjs --env      además clasifica .env.local sin mostrar valores
// Sale con código 1 si encuentra algo.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const args = new Set(process.argv.slice(2));
const findings = [];

/** Patrones de secretos. Cada uno con nombre; el valor nunca se muestra. */
const PATTERNS = [
  ["Clave secreta de Supabase (sb_secret_)", /sb_secret_[A-Za-z0-9_-]{12,}/],
  ["Clave privada PEM", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["Clave de API de Anthropic", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["Clave de API de OpenAI", /sk-(?:proj-)?[A-Za-z0-9]{32,}/],
  ["Token de GitHub", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["Clave de AWS", /AKIA[0-9A-Z]{16}/],
];

/** Un JWT con rol service_role es una clave administrativa de Supabase. */
function serviceRoleJwts(text) {
  const out = [];
  for (const m of text.matchAll(/eyJ[A-Za-z0-9_-]{10,}\.([A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g)) {
    try {
      const role = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")).role;
      if (role === "service_role") out.push(m.index);
    } catch {
      /* no es un JWT */
    }
  }
  return out;
}

/** Asignaciones de variables secretas con valor real en archivos de ejemplo o de código. */
const SECRET_ASSIGN = /^[ \t]*(SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY)[ \t]*=[ \t]*\S{8,}/m;

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

function scanText(file, text) {
  for (const [name, re] of PATTERNS) {
    const g = new RegExp(re.source, "g");
    for (const m of text.matchAll(g)) findings.push({ file, line: lineOf(text, m.index), kind: name });
  }
  for (const i of serviceRoleJwts(text)) findings.push({ file, line: lineOf(text, i), kind: "JWT de Supabase con rol service_role" });
  if (/\.env|\.example$/.test(file)) {
    const m = text.match(SECRET_ASSIGN);
    if (m) findings.push({ file, line: lineOf(text, m.index), kind: `Valor real en ${m[1]}` });
    // En el archivo de ejemplo solo puede haber valores vacíos o de ejemplo.
    if (file.endsWith(".env.example")) {
      for (const mm of text.matchAll(/^[ \t]*(NEXT_PUBLIC_[A-Z_]+)[ \t]*=[ \t]*(\S+)/gm)) {
        if (!/^(<.*>|https:\/\/tu-proyecto\.supabase\.co|ejemplo|example)/i.test(mm[2])) {
          findings.push({ file, line: lineOf(text, mm.index), kind: `Valor real en ${mm[1]} (solo se permiten valores de ejemplo)` });
        }
      }
    }
  }
}

const BINARY = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|zip|wasm|glb|pdf|data|mp4)$/i;

function scanFile(file) {
  if (BINARY.test(file) || !existsSync(file)) return;
  const st = statSync(file);
  if (!st.isFile() || st.size > 8 * 1024 * 1024) return;
  scanText(file.replace(/\\/g, "/"), readFileSync(file, "utf8"));
}

function walk(dir) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "cache") continue;
      walk(p);
    } else scanFile(p);
  }
}

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).split("\n").filter(Boolean);
const files = new Set([...git("ls-files"), ...git("diff", "--cached", "--name-only", "--diff-filter=AM")]);
// Este script y su prueba contienen los patrones a propósito.
for (const f of files) if (!/^(scripts\/check-secrets\.mjs|tests\/unit\/secrets\.test\.ts)$/.test(f)) scanFile(f);
if (args.has("--build")) walk(".next");

if (args.has("--env") && existsSync(".env.local")) {
  const { classifySupabaseKey } = await import("../lib/supabase/keys.ts").catch(() => ({ classifySupabaseKey: null }));
  const text = readFileSync(".env.local", "utf8");
  for (const m of text.matchAll(/^[ \t]*(NEXT_PUBLIC_[A-Z_]+)[ \t]*=[ \t]*['"]?([^\s'"]+)/gm)) {
    const kind = classifySupabaseKey ? classifySupabaseKey(m[2]) : m[2].startsWith("sb_secret_") ? "secret" : "?";
    if (kind === "secret" || kind === "service-role-jwt") findings.push({ file: ".env.local", line: lineOf(text, m.index), kind: `Clave ${kind} en variable pública ${m[1]}` });
  }
}

if (findings.length) {
  console.error(`Posibles secretos (${findings.length}). Los valores no se muestran:`);
  for (const f of findings) console.error(`  ${f.file}:${f.line}  ${f.kind}`);
  console.error("Quita el valor, rota la clave si llegó a compartirse y vuelve a compilar.");
  process.exit(1);
}
console.log(`Sin secretos detectados (${files.size} archivos versionados${args.has("--build") ? " y .next/" : ""}${args.has("--env") ? ", .env.local clasificado" : ""}).`);
