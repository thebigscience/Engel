/**
 * F4-EXPORT en la Arena Kids: guardar un programa de bloques y volver a abrirlo.
 * Los programas de prueba se escriben a mano y se comprueban con el mismo intérprete de la arena.
 */
import { describe, expect, it } from "vitest";
import {
  KIDS_PROGRAM_FORMAT,
  MAX_KIDS_BLOCKS,
  MAX_KIDS_DEPTH,
  kidsProgramFileName,
  kidsProgramToFile,
  parseKidsProgramFile,
} from "@/lib/codegen/kids-program-file";
import { KIDS_LEVELS, runProgram, type Block } from "@/simulators/blocks";

const level = (id: string) => KIDS_LEVELS.find((l) => l.id === id)!;
const file = (levelId: string, program: unknown, extra: Record<string, unknown> = {}) => JSON.stringify({ format: KIDS_PROGRAM_FORMAT, version: 1, level: levelId, program, ...extra });

/** Soluciones escritas a mano para cada nivel. */
const SOLUTIONS: Record<string, Block[]> = {
  "k1-recto": [{ op: "avanzar" }, { op: "avanzar" }],
  "k2-esquina": [{ op: "avanzar" }, { op: "avanzar" }, { op: "derecha" }, { op: "avanzar" }, { op: "avanzar" }],
  "k3-escalera": [{ op: "avanzar" }, { op: "repetir", times: 3, body: [{ op: "derecha" }, { op: "avanzar" }, { op: "izquierda" }, { op: "avanzar" }] }],
  "k4-luces": [{ op: "avanzar" }, { op: "luz" }, { op: "avanzar" }, { op: "avanzar" }, { op: "luz" }, { op: "avanzar" }],
  "k5-sensor": [{ op: "hasta-meta", body: [{ op: "si-camino", then: [{ op: "avanzar" }], else: [{ op: "derecha" }] }] }],
};

describe("archivos de programa de la Arena Kids", () => {
  it("guardar y abrir devuelve el mismo nivel y el mismo programa, que sigue llegando a la meta", () => {
    for (const l of KIDS_LEVELS) {
      const program = SOLUTIONS[l.id]!;
      expect(runProgram(l, program).outcome, l.id).toBe("meta");
      const back = parseKidsProgramFile(kidsProgramToFile(l, program));
      expect(back.ok, l.id).toBe(true);
      if (!back.ok) continue;
      expect(back.level.id).toBe(l.id);
      expect(back.program).toEqual(program);
      expect(runProgram(back.level, back.program).outcome).toBe("meta");
    }
  });

  it("el nombre del archivo lleva el nivel y la fecha, nada del alumno", () => {
    expect(kidsProgramFileName(level("k3-escalera"), new Date(2026, 11, 5))).toBe("arena-kids_k3-escalera_2026-12-05.json");
  });

  it("rechaza JSON roto, otro formato, otra versión y niveles que la arena no tiene", () => {
    expect(parseKidsProgramFile("{").ok).toBe(false);
    expect(parseKidsProgramFile(JSON.stringify({ format: "robotics-academy/programa-bloques", version: 1, level: "k1-recto", program: [] })).ok).toBe(false);
    expect(parseKidsProgramFile(file("k1-recto", [{ op: "avanzar" }], { version: 2 })).ok).toBe(false);
    expect(parseKidsProgramFile(file("k9-inventado", [{ op: "avanzar" }])).ok).toBe(false);
    // Una lección que solo ofrece el nivel 1 no abre un programa del nivel 3.
    const r = parseKidsProgramFile(file("k3-escalera", SOLUTIONS["k3-escalera"]), [level("k1-recto")]);
    expect(r.ok).toBe(false);
  });

  it("rechaza bloques fuera de la paleta del nivel y bloques desconocidos", () => {
    const r = parseKidsProgramFile(file("k1-recto", [{ op: "avanzar" }, { op: "derecha" }]));
    expect(r).toEqual({ ok: false, error: "El nivel «Camino recto» no tiene el bloque «derecha»." });
    expect(parseKidsProgramFile(file("k5-sensor", [{ op: "eval", code: "x" }])).ok).toBe(false);
    expect(parseKidsProgramFile(file("k3-escalera", [null])).ok).toBe(false);
    expect(parseKidsProgramFile(file("k3-escalera", { op: "avanzar" })).ok).toBe(false);
  });

  it("rechaza repeticiones fuera de 1 a 9 y listas internas mal formadas", () => {
    for (const times of [0, 10, 2.5, "3", -1]) {
      expect(parseKidsProgramFile(file("k3-escalera", [{ op: "repetir", times, body: [{ op: "avanzar" }] }])).ok, String(times)).toBe(false);
    }
    expect(parseKidsProgramFile(file("k3-escalera", [{ op: "repetir", times: 2, body: "avanzar" }])).ok).toBe(false);
    expect(parseKidsProgramFile(file("k5-sensor", [{ op: "si-camino", then: [] }])).ok).toBe(false);
  });

  it("descarta propiedades desconocidas en lugar de copiarlas", () => {
    const r = parseKidsProgramFile(file("k3-escalera", [{ op: "avanzar", __proto__x: 1, extra: "x" }, { op: "repetir", times: 2, body: [], onclick: "x" }]));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.program).toEqual([{ op: "avanzar" }, { op: "repetir", times: 2, body: [] }]);
  });

  it("limita el número de bloques, el anidamiento, el tamaño y rechaza un programa vacío", () => {
    const many = Array.from({ length: MAX_KIDS_BLOCKS + 1 }, () => ({ op: "avanzar" }));
    expect(parseKidsProgramFile(file("k3-escalera", many)).ok).toBe(false);
    expect(parseKidsProgramFile(file("k3-escalera", many.slice(0, MAX_KIDS_BLOCKS))).ok).toBe(true);
    let deep: Block = { op: "avanzar" };
    for (let i = 0; i <= MAX_KIDS_DEPTH; i++) deep = { op: "repetir", times: 2, body: [deep] };
    expect(parseKidsProgramFile(file("k3-escalera", [deep])).ok).toBe(false);
    expect(parseKidsProgramFile(file("k1-recto", [], { pad: "x".repeat(60_000) })).ok).toBe(false);
    expect(parseKidsProgramFile(file("k1-recto", []))).toEqual({ ok: false, error: "El programa está vacío." });
  });
});
