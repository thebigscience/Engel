import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { classifySupabaseKey, isBrowserSafeKey } from "@/lib/supabase/keys";

const jwt = (role: string) => ["eyJhbGciOiJIUzI1NiJ9", Buffer.from(JSON.stringify({ role, iss: "supabase" })).toString("base64url"), "firma"].join(".");

describe("claves de Supabase", () => {
  it("solo las publicables y las anon pueden ir al navegador", () => {
    expect(classifySupabaseKey("sb_publishable_" + "a".repeat(20))).toBe("publishable");
    expect(classifySupabaseKey(jwt("anon"))).toBe("anon-jwt");
    expect(classifySupabaseKey("sb_secret_" + "a".repeat(20))).toBe("secret");
    expect(classifySupabaseKey(jwt("service_role"))).toBe("service-role-jwt");
    expect(classifySupabaseKey("cualquier-cosa")).toBe("unknown");
    expect(isBrowserSafeKey(jwt("anon"))).toBe(true);
    expect(isBrowserSafeKey("sb_secret_" + "a".repeat(20))).toBe(false);
    expect(isBrowserSafeKey(jwt("service_role"))).toBe(false);
  });

  it("ningún archivo versionado contiene secretos (scripts/check-secrets.mjs)", () => {
    // Lanza si el script sale con código distinto de 0.
    const out = execFileSync("node", ["scripts/check-secrets.mjs"], { encoding: "utf8" });
    expect(out).toMatch(/Sin secretos detectados/);
  });

  it(".env.example solo tiene valores vacíos o de ejemplo", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync(".env.example", "utf8");
    for (const m of text.matchAll(/^[ \t]*([A-Z_]+)[ \t]*=[ \t]*(\S*)/gm)) expect(m[2], m[1]).toMatch(/^$|^<.*>$/);
  });
});
