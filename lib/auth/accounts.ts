/**
 * Cuentas de alumno administradas por el coach (32.3, 32.8). Funciones puras: las usan las rutas
 * de la API del coach (servidor) y la interfaz para validar antes de enviar.
 *
 * - El alumno solo conoce su usuario y su contraseña. Supabase Auth exige un correo: se usa un
 *   identificador técnico en el dominio reservado `.invalid` (RFC 2606), que no tiene buzón y
 *   nunca se muestra.
 * - Las contraseñas no se guardan en ningún lado: Supabase guarda su hash. La inicial solo se ve
 *   en la respuesta de creación o restablecimiento.
 */
import type { RouteId } from "@/content/routes";

export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,31}$/;
export const TECHNICAL_DOMAIN = "alumnos.robotics-academy.invalid";
export const MIN_PASSWORD = 8;

export type AgeBand = "primaria" | "secundaria" | "preparatoria";
export const AGE_BANDS: readonly AgeBand[] = ["primaria", "secundaria", "preparatoria"];

export const ROUTE_NAMES: Record<RouteId, string> = { kids: "RoboLine Kids", line: "Rescue Line", maze: "Rescue Maze" };

export function technicalEmail(username: string): string {
  return `${normalizeUsername(username)}@${TECHNICAL_DOMAIN}`;
}

export function isTechnicalEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.toLowerCase().endsWith(`@${TECHNICAL_DOMAIN}`));
}

/** Minúsculas, sin acentos ni espacios. No valida: usa USERNAME_RE después. */
export function normalizeUsername(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^[._-]+|[._-]+$/g, "");
}

/** nombre.apellido; si ya existe, nombre.apellido2, 3… Nunca usa datos que no dio el coach. */
export function suggestUsername(first: string, last: string | undefined, taken: ReadonlySet<string>): string {
  const firstWord = normalizeUsername(first.split(/\s+/)[0] ?? "");
  const lastWord = normalizeUsername((last ?? "").split(/\s+/)[0] ?? "");
  let base = [firstWord, lastWord].filter(Boolean).join(".").slice(0, 28) || "alumno";
  if (base.length < 3) base = `${base}.ra`;
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const c = `${base}${i}`;
    if (!taken.has(c)) return c;
  }
  throw new Error("No se encontró un nombre de usuario libre.");
}

/** Palabras cortas y fáciles de leer para primaria; sin palabras parecidas entre sí. */
const WORDS = [
  "arco", "bici", "boca", "bote", "cabo", "cama", "casa", "cielo", "cinta", "codo", "copa", "cubo", "dado", "dedo", "duna",
  "faro", "foca", "gato", "gota", "hada", "hielo", "hoja", "isla", "jugo", "kilo", "lago", "lana", "lima", "lobo", "luna",
  "mango", "mapa", "mesa", "mono", "muro", "nube", "nudo", "ola", "oso", "pala", "pato", "perla", "pez", "pino", "pizza",
  "polo", "puma", "queso", "rama", "rana", "rayo", "red", "rio", "roca", "rosa", "rueda", "sapo", "sol", "taco", "taza",
  "techo", "tigre", "tren", "uva", "vaca", "vela", "vino", "yate", "yoyo", "zorro", "ancla", "barco", "bloque", "brujula",
  "cable", "caja", "chispa", "circuito", "cohete", "cometa", "dino", "dron", "engrane", "eje", "foco", "fuente", "globo",
  "imán", "lente", "llave", "motor", "palanca", "panel", "pila", "pinza", "polea", "radar", "resorte", "robot", "sensor",
  "tornillo", "tuerca", "turbina", "volante", "antena", "brazo", "chasis", "codigo", "ruedita", "pista", "meta", "bandera",
].map((w) => w.normalize("NFD").replace(/[̀-ͯ]/g, ""));

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  // Rechazo para evitar sesgo de módulo.
  const limit = Math.floor(0xffffffff / max) * max;
  do crypto.getRandomValues(buf);
  while (buf[0]! >= limit);
  return buf[0]! % max;
}

/**
 * Contraseña inicial: tres palabras y dos cifras («luna-motor-taza-47»): fácil de dictar y
 * copiar para un niño. Con ~120 palabras son unos 27 bits; por eso el inicio de sesión limita
 * los intentos (lib/auth/rate-limit.ts) y el coach puede elegir otra.
 */
export function generatePassword(): string {
  const w = () => WORDS[randomInt(WORDS.length)]!;
  return `${w()}-${w()}-${w()}-${String(randomInt(90) + 10)}`;
}

export interface StudentInput {
  displayName: string;
  familyName?: string;
  username?: string;
  password?: string;
  ageBand: AgeBand;
  teamId?: string;
  routes: RouteId[];
  status?: "active" | "suspended";
}

export interface ValidStudent extends Required<Omit<StudentInput, "familyName" | "teamId">> {
  familyName?: string;
  teamId?: string;
  passwordGenerated: boolean;
}

export type Validation = { ok: true; value: ValidStudent } | { ok: false; errors: string[] };

const ROUTE_SET = new Set<RouteId>(["kids", "line", "maze"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Valida y completa (usuario y contraseña generados si faltan). `taken` incluye los del lote. */
export function validateStudent(input: StudentInput, taken: Set<string>): Validation {
  const errors: string[] = [];
  const displayName = (input.displayName ?? "").trim().replace(/\s+/g, " ");
  const familyName = (input.familyName ?? "").trim().replace(/\s+/g, " ") || undefined;
  if (displayName.length < 1 || displayName.length > 60) errors.push("El nombre debe tener entre 1 y 60 caracteres.");
  if (familyName && familyName.length > 60) errors.push("Los apellidos deben tener como máximo 60 caracteres.");
  const username = input.username ? normalizeUsername(input.username) : suggestUsername(displayName, familyName, taken);
  if (!USERNAME_RE.test(username)) errors.push("El usuario debe tener de 3 a 32 caracteres: letras minúsculas, números, punto, guion o guion bajo.");
  else if (input.username && taken.has(username)) errors.push(`El usuario «${username}» ya existe.`);
  const passwordGenerated = !input.password;
  const password = input.password ?? generatePassword();
  if (password.length < MIN_PASSWORD) errors.push(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
  if (password.length > 72) errors.push("La contraseña debe tener como máximo 72 caracteres.");
  if (!AGE_BANDS.includes(input.ageBand)) errors.push("Elige el nivel educativo: primaria, secundaria o preparatoria.");
  const routes = [...new Set(input.routes ?? [])];
  if (routes.length === 0) errors.push("Habilita al menos una ruta.");
  if (routes.some((r) => !ROUTE_SET.has(r))) errors.push("Ruta desconocida.");
  if (input.teamId && !UUID_RE.test(input.teamId)) errors.push("Equipo no válido.");
  if (errors.length) return { ok: false, errors };
  taken.add(username);
  return {
    ok: true,
    value: { displayName, familyName, username, password, passwordGenerated, ageBand: input.ageBand, teamId: input.teamId, routes, status: input.status ?? "active" },
  };
}

// ---------------------------------------------------------------------------
// CSV de importación masiva
// ---------------------------------------------------------------------------

/** Parte un CSV con comillas; acepta coma o punto y coma (Excel en español usa «;»). */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]!;
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows.map((r) => r.map((c) => c.trim()));
}

const HEADER_ALIASES: Record<string, keyof StudentInput | "ignore"> = {
  nombre: "displayName",
  nombres: "displayName",
  apellidos: "familyName",
  apellido: "familyName",
  usuario: "username",
  "nombre de usuario": "username",
  contrasena: "password",
  "contraseña": "password",
  nivel: "ageBand",
  "nivel educativo": "ageBand",
  ruta: "routes",
  rutas: "routes",
};

const ROUTE_ALIASES: Record<string, RouteId> = {
  kids: "kids",
  "roboline kids": "kids",
  roboline: "kids",
  primaria: "kids",
  line: "line",
  "rescue line": "line",
  maze: "maze",
  "rescue maze": "maze",
};

export interface CsvResult {
  rows: StudentInput[];
  errors: { line: number; message: string }[];
}

/** Columnas: nombre, apellidos, usuario, contraseña, nivel, rutas (separadas por «|» o «/»). */
export function studentsFromCsv(text: string, defaults: { ageBand?: AgeBand; routes?: RouteId[]; teamId?: string } = {}): CsvResult {
  const table = parseCsv(text);
  const errors: CsvResult["errors"] = [];
  if (table.length === 0) return { rows: [], errors: [{ line: 1, message: "El archivo está vacío." }] };
  const header = table[0]!.map((h) => HEADER_ALIASES[h.toLowerCase().normalize("NFC")] ?? "ignore");
  if (!header.includes("displayName")) return { rows: [], errors: [{ line: 1, message: "Falta la columna «nombre»." }] };
  const rows: StudentInput[] = [];
  table.slice(1).forEach((cells, i) => {
    const get = (k: keyof StudentInput) => {
      const idx = header.indexOf(k);
      return idx >= 0 ? (cells[idx] ?? "").trim() : "";
    };
    const band = get("ageBand").toLowerCase() as AgeBand;
    const routeText = get("routes");
    const routes = routeText
      ? routeText
          .split(/[|/]/)
          .map((r) => ROUTE_ALIASES[r.trim().toLowerCase()])
          .filter((r): r is RouteId => Boolean(r))
      : (defaults.routes ?? []);
    if (routeText && routes.length === 0) errors.push({ line: i + 2, message: `Ruta desconocida: «${routeText}».` });
    rows.push({
      displayName: get("displayName"),
      familyName: get("familyName") || undefined,
      username: get("username") || undefined,
      password: get("password") || undefined,
      ageBand: (AGE_BANDS.includes(band) ? band : defaults.ageBand) as AgeBand,
      routes,
      teamId: defaults.teamId,
    });
  });
  return { rows, errors };
}

/** Nivel sugerido por ruta (el coach puede cambiarlo). */
export function defaultAgeBand(route: RouteId): AgeBand {
  return route === "kids" ? "primaria" : "secundaria";
}
