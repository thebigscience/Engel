/**
 * F2-RETENTION (parte local): exportar, importar y borrar los datos de un alumno en este
 * navegador sin tocar los de otros perfiles ni los ajustes del dispositivo.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_LEARNER, LEARNERS_KEY, scopeKey } from "@/lib/learner-scope";
import { MAX_IMPORT_ENTRIES, buildExport, collectLearnerData, deletionKeys, exportFileName, parseExport, summarize } from "@/lib/local-data";

const PREFS = "robotics-academy:prefs:v1";
const EVENTS = "robotics-academy:events:v1";
const LESSON = "robotics-academy:lesson:v2:kids-ruedas";
const ARENA = "robotics-academy:arena-line:v1";

let store: Map<string, string>;
const keys = () => [...store.keys()];
const read = (k: string) => store.get(k) ?? null;

beforeEach(() => {
  store = new Map([
    [PREFS, '{"theme":"dark"}'],
    [LEARNERS_KEY, '{"active":"principal"}'],
    [EVENTS, "[1]"],
    [LESSON, '{"step":3}'],
    [scopeKey(EVENTS, "l-otro"), "[2]"],
    [scopeKey(ARENA, "l-otro"), '{"tries":4}'],
  ]);
});

describe("exportar", () => {
  it("el perfil principal exporta sus claves, no las de otro perfil ni las del dispositivo", () => {
    expect(collectLearnerData(keys(), read, DEFAULT_LEARNER)).toEqual({ [EVENTS]: "[1]", [LESSON]: '{"step":3}' });
  });

  it("otro perfil exporta con claves lógicas, sin el sufijo del perfil", () => {
    expect(collectLearnerData(keys(), read, "l-otro")).toEqual({ [ARENA]: '{"tries":4}', [EVENTS]: "[2]" });
  });

  it("el archivo lleva formato, versión, fecha y alias, y vuelve a leerse igual", () => {
    const now = new Date("2026-12-05T10:00:00Z");
    const data = buildExport(collectLearnerData(keys(), read, DEFAULT_LEARNER), "Ajolote azul", now);
    const back = parseExport(JSON.stringify(data));
    expect(back).toEqual({ ok: true, data });
    expect(exportFileName("Búho dorado", now)).toBe("robotics-academy-buho-dorado-2026-12-05.json");
    expect(exportFileName("", now)).toBe("robotics-academy-perfil-2026-12-05.json");
  });

  it("el resumen agrupa por tipo de dato y omite los vacíos", () => {
    expect(summarize({ [EVENTS]: "", [LESSON]: "", [ARENA]: "" })).toEqual([
      { label: "Lecciones en curso", count: 1 },
      { label: "Registro de actividad", count: 1 },
      { label: "Intentos en las arenas", count: 1 },
    ]);
  });
});

describe("importar: el archivo no es confiable", () => {
  const valid = (entries: Record<string, unknown>) => JSON.stringify({ format: "robotics-academy/datos-del-alumno", version: 1, exportedAt: "2026-12-05T00:00:00Z", alias: "x", entries });

  it("rechaza JSON roto, otro formato y otra versión", () => {
    expect(parseExport("{roto").ok).toBe(false);
    expect(parseExport("[]").ok).toBe(false);
    expect(parseExport(JSON.stringify({ format: "otra-app", version: 1, entries: {} })).ok).toBe(false);
    expect(parseExport(JSON.stringify({ format: "robotics-academy/datos-del-alumno", version: 2, entries: {} })).ok).toBe(false);
  });

  it("rechaza claves que no son datos del alumno: preferencias, perfiles o claves de otro perfil", () => {
    expect(parseExport(valid({ [PREFS]: "{}" })).ok).toBe(false);
    expect(parseExport(valid({ [LEARNERS_KEY]: "{}" })).ok).toBe(false);
    expect(parseExport(valid({ [`${EVENTS}@l-otro`]: "[]" })).ok).toBe(false);
    expect(parseExport(valid({ "otra-app:token": "x" })).ok).toBe(false);
  });

  it("rechaza valores que no son texto y demasiadas entradas", () => {
    expect(parseExport(valid({ [EVENTS]: { a: 1 } })).ok).toBe(false);
    const many = Object.fromEntries(Array.from({ length: MAX_IMPORT_ENTRIES + 1 }, (_, i) => [`robotics-academy:lab:${i}`, "1"]));
    expect(parseExport(valid(many)).ok).toBe(false);
  });

  it("acepta una exportación válida y descarta una fecha inválida sin fallar", () => {
    const r = parseExport(JSON.stringify({ format: "robotics-academy/datos-del-alumno", version: 1, exportedAt: "ayer", alias: 7, entries: { [EVENTS]: "[]" } }));
    expect(r).toEqual({ ok: true, data: { format: "robotics-academy/datos-del-alumno", version: 1, exportedAt: "", alias: "", entries: { [EVENTS]: "[]" } } });
  });
});

describe("borrar", () => {
  it("borrar al perfil principal deja intactos al otro perfil, los ajustes y la lista de perfiles", () => {
    deletionKeys(keys(), DEFAULT_LEARNER).forEach((k) => store.delete(k));
    expect(collectLearnerData(keys(), read, DEFAULT_LEARNER)).toEqual({});
    expect(store.get(PREFS)).toBe('{"theme":"dark"}');
    expect(store.has(LEARNERS_KEY)).toBe(true);
    expect(collectLearnerData(keys(), read, "l-otro")).toEqual({ [ARENA]: '{"tries":4}', [EVENTS]: "[2]" });
  });

  it("borrar otro perfil no toca al principal", () => {
    deletionKeys(keys(), "l-otro").forEach((k) => store.delete(k));
    expect(collectLearnerData(keys(), read, "l-otro")).toEqual({});
    expect(collectLearnerData(keys(), read, DEFAULT_LEARNER)).toEqual({ [EVENTS]: "[1]", [LESSON]: '{"step":3}' });
  });
});
