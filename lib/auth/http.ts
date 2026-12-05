import "server-only";
import { NextResponse } from "next/server";
import { sameOrigin } from "./guard";

const NO_STORE = { "Cache-Control": "no-store" };

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

/** Dirección del cliente para el límite de intentos (detrás de un proxy, la primera de la lista). */
export function clientAddress(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/** Lee un JSON del mismo origen; null si no lo es. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!sameOrigin(request)) return null;
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return null;
  try {
    const v = (await request.json()) as unknown;
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export { safeNext } from "./redirect";
