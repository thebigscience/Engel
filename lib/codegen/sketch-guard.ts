/**
 * Revisión de un sketch antes de dárselo a arduino-cli en el servidor.
 *
 * Compilar no ejecuta el programa, pero el preprocesador y el ensamblador sí pueden leer archivos
 * del equipo anfitrión: `#include "/ruta"`, `asm(".incbin ...")`, `#pragma GCC dependency`,
 * `__has_include`, o un `#include MACRO` armado con `##`. Por eso se usa una lista blanca:
 * - solo `#include <Arduino.h|Servo.h|Wire.h|SPI.h>`;
 * - solo las directivas define, undef, if, ifdef, ifndef, elif, else, endif;
 * - prohibidos asm, _Pragma, __has_include, ##, dígrafos (%:) y trigrafos (??x), y literales R"...";
 * - límites de tamaño.
 * Las continuaciones de línea (barra invertida + salto) se unen antes de revisar, igual que hace el
 * preprocesador, para que no oculten una directiva.
 */
export const MAX_SKETCH_BYTES = 20_000;
export const MAX_SKETCH_LINES = 600;
export const ALLOWED_INCLUDES = ["Arduino.h", "Servo.h", "Wire.h", "SPI.h"] as const;
const ALLOWED_DIRECTIVES = new Set(["define", "undef", "if", "ifdef", "ifndef", "elif", "else", "endif"]);
const FORBIDDEN_IDENTIFIERS = ["asm", "__asm", "__asm__", "_Pragma", "__has_include", "__has_include_next", "__FILE__", "__BASE_FILE__", "__FILE_NAME__", "__COUNTER__"];

/** Quita comentarios y el contenido de cadenas y caracteres, conservando los saltos de línea. */
export function stripCommentsAndStrings(src: string): string {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    const n = src[i + 1];
    if (c === "/" && n === "/") {
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && n === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
        if (src[i] === "\n") out += "\n";
        i++;
      }
      i += 2;
      out += " ";
    } else if (c === '"' || c === "'") {
      out += c + c;
      i++;
      while (i < src.length && src[i] !== c && src[i] !== "\n") i += src[i] === "\\" ? 2 : 1;
      i++;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

export interface GuardResult {
  ok: boolean;
  problems: string[];
}

export function checkSketch(source: string): GuardResult {
  const problems: string[] = [];
  const bytes = new TextEncoder().encode(source).length;
  if (bytes > MAX_SKETCH_BYTES) problems.push(`El programa ocupa ${bytes} bytes; el máximo es ${MAX_SKETCH_BYTES}.`);
  const joined = source.replace(/\\\r?\n/g, "");
  const lines = joined.split(/\r?\n/);
  if (lines.length > MAX_SKETCH_LINES) problems.push(`El programa tiene ${lines.length} líneas; el máximo es ${MAX_SKETCH_LINES}.`);
  if (/\bR"/.test(joined) || /\b(?:u8|u|U|L)R"/.test(joined)) problems.push("No se permiten literales de cadena «crudos» (R\"…\").");
  if (/\?\?[=/'()!<>\-]/.test(joined)) problems.push("No se permiten trigrafos (??=, ??/, …).");

  const code = stripCommentsAndStrings(joined);
  if (code.includes("%:")) problems.push("No se permite el dígrafo %: (equivale a #).");
  if (code.includes("##")) problems.push("No se permite pegar símbolos con ## en macros.");
  for (const id of FORBIDDEN_IDENTIFIERS) {
    if (new RegExp(`(^|[^A-Za-z0-9_])${id}(?![A-Za-z0-9_])`).test(code)) problems.push(`No se permite «${id}».`);
  }

  const codeLines = code.split(/\r?\n/);
  codeLines.forEach((line, idx) => {
    const m = /^\s*#\s*([A-Za-z_]*)/.exec(line);
    if (!m) return;
    const directive = m[1]!;
    const where = `línea ${idx + 1}`;
    if (directive === "include") {
      // Se revisa sobre el texto original (sin quitar cadenas) para ver la forma exacta.
      const original = lines[idx] ?? "";
      const inc = /^\s*#\s*include\s*<([A-Za-z0-9_.]+)>\s*(?:\/\/.*)?$/.exec(original);
      if (!inc || !(ALLOWED_INCLUDES as readonly string[]).includes(inc[1]!)) {
        problems.push(`${where}: solo se permite #include <${ALLOWED_INCLUDES.join(">, <")}>.`);
      }
    } else if (!ALLOWED_DIRECTIVES.has(directive)) {
      problems.push(`${where}: la directiva #${directive || "(vacía)"} no está permitida.`);
    }
  });
  return { ok: problems.length === 0, problems: [...new Set(problems)] };
}

/** Quita rutas del servidor de la salida del compilador antes de mostrarla. */
export function sanitizeCompilerOutput(text: string, tempDir: string, maxChars = 8000): string {
  const variants = [tempDir, tempDir.replace(/\\/g, "/"), tempDir.replace(/\//g, "\\")];
  let out = text;
  for (const v of variants) if (v) out = out.split(v).join("<sketch>");
  // Rutas absolutas restantes (núcleos y herramientas instaladas): se acortan al nombre de archivo.
  out = out.replace(/(?:[A-Za-z]:)?[\\/](?:[^\s:"'<>|]+[\\/])+([^\s:"'<>|\\/]+)/g, "…/$1");
  return out.length > maxChars ? out.slice(0, maxChars) + "\n[salida recortada]" : out;
}
