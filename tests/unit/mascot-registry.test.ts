import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MASCOT_ASSET_NOTES, MASCOT_ASSETS } from "@/lib/mascot/assets.generated";
import { MAX_MASCOT_PX } from "@/features/mascot/LearningMascot";
import { MASCOT_STATES, STATE_ALT, mascotAsset, mascotFor, mascotForContext, registryRefs } from "@/lib/mascot/registry";

const pub = (src: string) => join(process.cwd(), "public", src);

describe("registro de Engel y Axel", () => {
  it("cada recurso publicado existe en public/ y pesa lo que dice el registro", () => {
    for (const a of MASCOT_ASSETS) {
      expect(existsSync(pub(a.src)), a.src).toBe(true);
      expect(statSync(pub(a.src)).size, a.src).toBe(a.bytes);
    }
  });

  it("solo publica primaria (Engel) y secundaria (Axel); nunca referencias ni la alternativa rosa", () => {
    for (const a of MASCOT_ASSETS) {
      expect(a.src).toMatch(/^\/mascotas\/(primaria|secundaria)\/(acciones|animaciones|avatar|expresiones|poses|robotica|vistas)\/[a-z0-9_]+\.webp$/);
      expect(a.src).not.toMatch(/referencia|alternativa|lamina/);
      expect(a.character).toBe(a.src.includes("/primaria/") ? "engel" : "axel");
    }
  });

  it("cada referencia del registro resuelve a un recurso publicado", () => {
    for (const { character, ref } of registryRefs()) {
      expect(mascotAsset(character, ref[0], ref[1]), `${character} ${ref.join("/")}`).toBeDefined();
    }
  });

  it("los dos personajes tienen los 15 estados con imagen fija y texto alternativo", () => {
    expect(MASCOT_STATES).toHaveLength(15);
    for (const c of ["engel", "axel"] as const) {
      for (const st of MASCOT_STATES) {
        const r = mascotFor(c, st);
        expect(r.still.character).toBe(c);
        expect(r.still.kind).not.toBe("animacion");
        if (r.motion) expect(r.motion.kind).toBe("animacion");
        expect(STATE_ALT[st].length).toBeGreaterThan(0);
      }
    }
  });

  it("las animaciones son ligeras y tienen duración para detenerse solas", () => {
    const anims = MASCOT_ASSETS.filter((a) => a.kind === "animacion");
    expect(anims.length).toBeGreaterThan(0);
    for (const a of anims) {
      expect(a.bytes, a.src).toBeLessThan(350 * 1024);
      expect(a.durationMs ?? 0, a.src).toBeGreaterThan(0);
      // Nunca se escala por encima del original.
      expect(a.width).toBeLessThanOrEqual(256);
    }
  });

  it("las imágenes fijas no se agrandaron por encima de la resolución del kit (384 px)", () => {
    for (const a of MASCOT_ASSETS.filter((x) => x.kind !== "animacion")) expect(a.width, a.src).toBeLessThanOrEqual(384);
  });

  it("ninguna imagen fija se muestra más grande de lo que su resolución permite a 2x", () => {
    for (const a of MASCOT_ASSETS.filter((x) => x.kind !== "animacion")) expect(a.width, a.src).toBeGreaterThanOrEqual(2 * MAX_MASCOT_PX);
  });

  it("los duplicados exactos del kit se publican una sola vez y resuelven al original", () => {
    const dups = MASCOT_ASSET_NOTES.filter((n) => "dup" in n);
    expect(dups.length).toBeGreaterThan(0);
    // Ejemplo del kit: «secundaria/acciones/saludar» es el mismo archivo que «poses/saludando».
    expect(mascotAsset("axel", "acciones", "saludar")?.src).toBe(mascotAsset("axel", "poses", "saludando")?.src);
    const hashes = MASCOT_ASSETS.map((a) => a.sourceSha256);
    expect(new Set(hashes).size).toBe(hashes.length);
  });

  it("los contextos de robótica usan la ilustración temática de cada personaje", () => {
    expect(mascotForContext("engel", "electronica")?.name).toBe("conectar_electronica");
    expect(mascotForContext("axel", "cad")?.name).toBe("disenando");
    // Engel no tiene ilustración de CAD: no se inventa una.
    expect(mascotForContext("engel", "cad")).toBeUndefined();
  });
});
