import { describe, expect, it } from "vitest";
import { FIELD, GAP, pointAt, reflectanceAt, robotAt, SENSOR_AHEAD, TAPE_HALF_WIDTH, TRACK_LENGTH } from "@/lib/landing/line-field";

/** Pista de la portada: lecturas coherentes con la cinta, el piso y el hueco. */
describe("pista de la portada", () => {
  it("el lazo es cerrado, cabe en la pista y mide entre 5 y 8 baldosas de largo", () => {
    expect(TRACK_LENGTH / FIELD.tile).toBeGreaterThan(5);
    expect(TRACK_LENGTH / FIELD.tile).toBeLessThan(8);
    const a = pointAt(0);
    const b = pointAt(TRACK_LENGTH);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1);
    for (let s = 0; s < TRACK_LENGTH; s += 25) {
      const q = pointAt(s);
      expect(q.x).toBeGreaterThan(30);
      expect(q.x).toBeLessThan(FIELD.width - 30);
      expect(q.y).toBeGreaterThan(30);
      expect(q.y).toBeLessThan(FIELD.height - 30);
    }
  });

  it("sobre la cinta se lee oscuro; lejos de ella, blanco", () => {
    const on = pointAt(400);
    expect(reflectanceAt(on)).toBeCloseTo(0.08, 2);
    expect(reflectanceAt({ x: 300, y: 220 })).toBeCloseTo(0.92, 2);
    // En el borde de la cinta, un valor intermedio.
    const edge = reflectanceAt({ x: on.x, y: on.y + TAPE_HALF_WIDTH });
    expect(edge).toBeGreaterThan(0.3);
    expect(edge).toBeLessThan(0.7);
  });

  it("en el hueco de la línea los cinco sensores ven piso blanco", () => {
    const st = robotAt(GAP.start + GAP.length / 2 - SENSOR_AHEAD);
    for (const r of st.readings) expect(r).toBeGreaterThan(0.85);
  });

  it("siguiendo la línea, algún sensor siempre ve la cinta fuera del hueco", () => {
    for (let s = 0; s < TRACK_LENGTH; s += 10) {
      const ahead = s + SENSOR_AHEAD;
      if (ahead >= GAP.start - 8 && ahead <= GAP.start + GAP.length + 8) continue;
      expect(Math.min(...robotAt(s).readings), `s=${s}`).toBeLessThan(0.5);
    }
  });
});
