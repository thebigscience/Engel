/**
 * Cuentas de estudiante administradas por el coach (32.3, 32.8, 32.11): usuarios, contraseñas
 * generadas, validación, importación CSV, límite de intentos y redirecciones seguras.
 */
import { describe, expect, it } from "vitest";
import {
  generatePassword,
  isTechnicalEmail,
  normalizeUsername,
  parseCsv,
  studentsFromCsv,
  suggestUsername,
  technicalEmail,
  TECHNICAL_DOMAIN,
  USERNAME_RE,
  validateStudent,
} from "@/lib/auth/accounts";
import { createLimiter } from "@/lib/auth/rate-limit";
import { safeNext } from "@/lib/auth/redirect";
import { review } from "@/features/coach/students/BulkImport";

describe("usuarios", () => {
  it("normaliza acentos, espacios y mayúsculas", () => {
    expect(normalizeUsername("  María José  ")).toBe("maria.jose");
    expect(normalizeUsername("Ñandú_01")).toBe("nandu_01");
    expect(normalizeUsername("..ana--")).toBe("ana");
  });

  it("sugiere nombre.apellido y numera si ya existe", () => {
    expect(suggestUsername("Ana", "Ejemplo Prueba", new Set())).toBe("ana.ejemplo");
    expect(suggestUsername("Ana", "Ejemplo", new Set(["ana.ejemplo"]))).toBe("ana.ejemplo2");
    expect(suggestUsername("Ana", "Ejemplo", new Set(["ana.ejemplo", "ana.ejemplo2"]))).toBe("ana.ejemplo3");
    expect(USERNAME_RE.test(suggestUsername("Al", undefined, new Set()))).toBe(true);
  });

  it("el correo técnico usa un dominio reservado sin buzón", () => {
    expect(TECHNICAL_DOMAIN.endsWith(".invalid")).toBe(true);
    expect(technicalEmail("Ana.Ejemplo")).toBe(`ana.ejemplo@${TECHNICAL_DOMAIN}`);
    expect(isTechnicalEmail(technicalEmail("x.y"))).toBe(true);
    expect(isTechnicalEmail("coach@ejemplo.org")).toBe(false);
  });
});

describe("contraseñas generadas", () => {
  it("tienen el formato palabra-palabra-palabra-NN y no se repiten", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const p = generatePassword();
      expect(p).toMatch(/^[a-z]+-[a-z]+-[a-z]+-[1-9][0-9]$/);
      expect(p.length).toBeGreaterThanOrEqual(8);
      seen.add(p);
    }
    expect(seen.size).toBeGreaterThan(295);
  });
});

describe("validación del alta", () => {
  const base = { displayName: "Ana", familyName: "Ejemplo", ageBand: "primaria" as const, routes: ["kids" as const] };

  it("completa usuario y contraseña si faltan", () => {
    const v = validateStudent(base, new Set());
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.value.username).toBe("ana.ejemplo");
      expect(v.value.passwordGenerated).toBe(true);
    }
  });

  it("rechaza usuario duplicado, contraseña corta, sin ruta y nivel inválido", () => {
    const v = validateStudent({ ...base, username: "ana.ejemplo", password: "corta", routes: [], ageBand: "kinder" as never }, new Set(["ana.ejemplo"]));
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.errors).toHaveLength(4);
  });

  it("no pide correo ni datos personales extra", () => {
    const v = validateStudent({ displayName: "Luis", ageBand: "secundaria", routes: ["line"] }, new Set());
    expect(v.ok).toBe(true);
    if (v.ok) expect(Object.keys(v.value).sort()).toEqual(["ageBand", "displayName", "familyName", "passwordGenerated", "password", "routes", "status", "teamId", "username"].sort());
  });
});

describe("importación CSV", () => {
  it("lee comas, punto y coma, comillas y BOM", () => {
    expect(parseCsv('﻿nombre;apellidos\n"Ana; María";Ejemplo\n')).toEqual([
      ["nombre", "apellidos"],
      ["Ana; María", "Ejemplo"],
    ]);
    expect(parseCsv('a,b\n"x ""y""",z')).toEqual([
      ["a", "b"],
      ['x "y"', "z"],
    ]);
  });

  it("mapea columnas y rutas, y aplica valores por omisión", () => {
    const { rows, errors } = studentsFromCsv("Nombre,Apellidos,Rutas,Nivel\nAna,Ejemplo,Rescue Line|maze,secundaria\nLuis,Muestra,,\n", { ageBand: "primaria", routes: ["kids"] });
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ displayName: "Ana", routes: ["line", "maze"], ageBand: "secundaria" });
    expect(rows[1]).toMatchObject({ displayName: "Luis", routes: ["kids"], ageBand: "primaria" });
  });

  it("informa rutas desconocidas y la falta de la columna nombre", () => {
    expect(studentsFromCsv("nombre,rutas\nAna,futbol\n").errors[0]?.message).toMatch(/Ruta desconocida/);
    expect(studentsFromCsv("apellidos\nEjemplo\n").errors[0]?.message).toMatch(/nombre/);
  });

  it("la revisión detecta usuarios repetidos y posibles duplicados antes de crear", () => {
    const rows = studentsFromCsv("nombre,apellidos,usuario\nAna,Ejemplo,\nAna,Ejemplo,\nLuis,Muestra,ana.ejemplo\nSofi,Prueba,existente\n", { ageBand: "primaria", routes: ["kids"] }).rows;
    const r = review(rows, new Set(["existente"]));
    expect(r[0]!.username).toBe("ana.ejemplo");
    expect(r[1]!.username).toBe("ana.ejemplo2");
    expect(r[1]!.warnings[0]).toMatch(/duplicado/);
    expect(r[2]!.errors[0]).toMatch(/ya existe/);
    expect(r[3]!.errors[0]).toMatch(/ya existe/);
  });
});

describe("límite de intentos", () => {
  it("bloquea después del máximo y libera al pasar la ventana", () => {
    const l = createLimiter(3, 1000);
    expect([l.hit("u", 0), l.hit("u", 10), l.hit("u", 20), l.hit("u", 30)]).toEqual([true, true, true, false]);
    expect(l.hit("otro", 30)).toBe(true);
    expect(l.hit("u", 1015)).toBe(true);
    l.reset("u");
    expect(l.hit("u", 1016)).toBe(true);
  });
});

describe("redirecciones después de ingresar", () => {
  it("solo acepta rutas internas", () => {
    expect(safeNext("/coach")).toBe("/coach");
    expect(safeNext("/ingresar/restablecer", "/x")).toBe("/ingresar/restablecer");
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, "/a\nb"]) expect(safeNext(bad, "/coach")).toBe("/coach");
  });
});
