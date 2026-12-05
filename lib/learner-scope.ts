/**
 * Alumnos de este navegador (SCA-14). Un equipo comparte a menudo una computadora: cada alumno
 * necesita su propio avance, laboratorios, intentos y bitácora sin ver los del otro.
 *
 * - Sin cuenta, cada alumno es un perfil local con un alias generado (animal y color). No se
 *   pide nombre ni ningún dato personal.
 * - Con sesión de Supabase, el espacio es el de la cuenta (`acct-<id>`), separado de los
 *   perfiles locales y de otras cuentas.
 * - El perfil «principal» usa las claves sin sufijo: así el avance guardado antes de que
 *   existieran perfiles sigue siendo de quien lo hizo, sin migración destructiva.
 *
 * Solo los datos del alumno llevan alcance. Tema, movimiento reducido, ruta elegida y la sesión
 * son del dispositivo.
 *
 * Este módulo no depende de React ni de lib/storage para poder usarse desde ambos lados.
 */

export const LEARNERS_KEY = "robotics-academy:learners:v1";
export const DEFAULT_LEARNER = "principal";

/** Prefijos de los datos que pertenecen a un alumno. */
export const SCOPED_PREFIXES = [
  "robotics-academy:lesson:",
  "robotics-academy:progress:",
  "robotics-academy:events:",
  "robotics-academy:arena-",
  "robotics-academy:kids-robot:",
  "robotics-academy:kids:",
  "robotics-academy:engineering-log:",
  "robotics-academy:robots:",
  "robotics-academy:editor:",
  "robotics-academy:lab:",
] as const;

const SEP = "@";
const ID = /^[a-z0-9-]{1,48}$/;

export interface Learner {
  id: string;
  alias: string;
  createdAt: string;
}

export interface LearnerRegistry {
  /** Perfil local activo. */
  active: string;
  learners: Learner[];
  /** Cuenta con sesión iniciada en este navegador, si la hay: manda sobre el perfil local. */
  account: string | null;
}

export const PRINCIPAL: Learner = { id: DEFAULT_LEARNER, alias: "Perfil principal", createdAt: "1970-01-01T00:00:00.000Z" };
export const INITIAL_REGISTRY: LearnerRegistry = { active: DEFAULT_LEARNER, learners: [PRINCIPAL], account: null };

export function isScopedKey(key: string): boolean {
  return SCOPED_PREFIXES.some((p) => key.startsWith(p));
}

/** Datos dañados o de otra versión: se vuelve al perfil principal, sin romper la página. */
export function parseRegistry(raw: string | null): LearnerRegistry {
  if (!raw) return INITIAL_REGISTRY;
  try {
    const x = JSON.parse(raw) as Partial<LearnerRegistry>;
    const learners = Array.isArray(x.learners)
      ? x.learners.filter((l): l is Learner => !!l && typeof l.id === "string" && ID.test(l.id) && typeof l.alias === "string" && typeof l.createdAt === "string")
      : [];
    if (!learners.some((l) => l.id === DEFAULT_LEARNER)) learners.unshift(PRINCIPAL);
    const active = typeof x.active === "string" && learners.some((l) => l.id === x.active) ? x.active : DEFAULT_LEARNER;
    const account = typeof x.account === "string" && /^[0-9a-f-]{8,64}$/i.test(x.account) ? x.account.toLowerCase() : null;
    return { active, learners, account };
  } catch {
    return INITIAL_REGISTRY;
  }
}

/** Dueño de los datos en este momento. */
export function ownerOf(registry: LearnerRegistry): string {
  return registry.account ? `acct-${registry.account}` : registry.active;
}

/** Clave física para una clave lógica y un dueño. */
export function scopeKey(key: string, owner: string): string {
  if (!isScopedKey(key) || owner === DEFAULT_LEARNER) return key;
  return `${key}${SEP}${owner}`;
}

/** Clave lógica si la física pertenece al dueño; null si es de otro alumno. */
export function logicalKey(physical: string, owner: string): string | null {
  const at = physical.lastIndexOf(SEP);
  const scoped = at > 0 && isScopedKey(physical.slice(0, at));
  if (owner === DEFAULT_LEARNER) return scoped ? null : physical;
  if (!isScopedKey(physical)) return physical; // datos del dispositivo: visibles para todos
  return scoped && physical.slice(at + 1) === owner ? physical.slice(0, at) : null;
}

/** Claves físicas de un dueño (para borrar un perfil). */
export function physicalKeysOf(keys: readonly string[], owner: string): string[] {
  return keys.filter((k) => isScopedKey(k) && logicalKey(k, owner) !== null);
}

const ANIMALS = ["Ajolote", "Colibrí", "Jaguar", "Tortuga", "Búho", "Delfín", "Zorro", "Lince", "Quetzal", "Tlacuache"] as const;
const COLORS = ["azul", "verde", "naranja", "morado", "rojo", "dorado", "turquesa", "plateado"] as const;

/** Alias sin datos personales; evita repetir uno que ya exista. */
export function newLearner(registry: LearnerRegistry, random: () => number = Math.random, now = new Date()): Learner {
  const taken = new Set(registry.learners.map((l) => l.alias));
  let alias = "";
  for (let i = 0; i < 40 && (!alias || taken.has(alias)); i++) {
    alias = `${ANIMALS[Math.floor(random() * ANIMALS.length)]} ${COLORS[Math.floor(random() * COLORS.length)]}`;
  }
  if (taken.has(alias)) alias = `${alias} ${registry.learners.length + 1}`;
  const id = `l-${Math.floor(random() * 36 ** 8).toString(36).padStart(8, "0")}`;
  return { id, alias, createdAt: now.toISOString() };
}
