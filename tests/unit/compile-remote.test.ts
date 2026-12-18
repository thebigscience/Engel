// @vitest-environment node
/**
 * Compilación desde Vercel con un servicio externo: configuración segura, clave obligatoria en
 * tiempo constante, el sketch se filtra antes de salir y la respuesta del servicio se valida.
 * Sin Docker ni red: el servicio y fetch son simulados.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dockerRunArgs } from "@/lib/codegen/compile-sandbox";
import { remoteAvailability, remoteCompile, remoteConfig, resetRemoteCache } from "@/lib/codegen/compile-remote";
import { handleServiceRequest, type ServiceDeps } from "@/lib/codegen/compile-service";
import { CompileError, isIntelHex, type CompileResponse } from "@/lib/codegen/compile-types";

const TOKEN = "t".repeat(40);
const CFG = { url: "https://compilar.example.test", token: TOKEN };
const SKETCH = "void setup() {}\nvoid loop() {}\n";
const HEX = ":100000000C945C000C946E000C946E000C946E00CA\n:00000001FF\n";

const okResponse: CompileResponse = { ok: true, output: "Sketch uses 444 bytes (1%) of program storage space.", summary: "Sketch uses 444 bytes (1%) of program storage space.", ms: 900, hex: HEX };

function fetchReturning(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
}

beforeEach(() => resetRemoteCache());

describe("configuración del servicio", () => {
  it("sin URL no hay servicio; https obligatorio salvo localhost; clave larga obligatoria", () => {
    expect(remoteConfig({} as NodeJS.ProcessEnv)).toBeNull();
    expect(remoteConfig({ COMPILE_SERVICE_URL: "http://compilar.example.test", COMPILE_SERVICE_TOKEN: TOKEN } as unknown as NodeJS.ProcessEnv)).toEqual({ error: expect.stringContaining("https") });
    expect(remoteConfig({ COMPILE_SERVICE_URL: "http://localhost:8787", COMPILE_SERVICE_TOKEN: TOKEN } as unknown as NodeJS.ProcessEnv)).toEqual({ url: "http://localhost:8787", token: TOKEN });
    expect(remoteConfig({ COMPILE_SERVICE_URL: "https://compilar.example.test/", COMPILE_SERVICE_TOKEN: "corta" } as unknown as NodeJS.ProcessEnv)).toEqual({ error: expect.stringContaining("COMPILE_SERVICE_TOKEN") });
    expect(remoteConfig({ COMPILE_SERVICE_URL: "https://u:p@compilar.example.test", COMPILE_SERVICE_TOKEN: TOKEN } as unknown as NodeJS.ProcessEnv)).toEqual({ error: expect.any(String) });
    expect(remoteConfig({ COMPILE_SERVICE_URL: "https://compilar.example.test/", COMPILE_SERVICE_TOKEN: TOKEN } as unknown as NodeJS.ProcessEnv)).toEqual(CFG);
  });
});

describe("cliente remoto", () => {
  it("consulta /health con la clave y sin seguir redirecciones", async () => {
    const f = fetchReturning(200, { available: true, version: "contenedor aislado robotics-academy/arduino-sandbox" });
    expect(await remoteAvailability(CFG, f)).toEqual({ available: true, version: "servicio externo · contenedor aislado robotics-academy/arduino-sandbox" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://compilar.example.test/health");
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${TOKEN}`);
    expect(init.redirect).toBe("error");
  });

  it("explica una clave rechazada o un servicio caído", async () => {
    expect(await remoteAvailability(CFG, fetchReturning(401, { error: "No autorizado." }))).toMatchObject({ available: false, reason: expect.stringContaining("clave") });
    resetRemoteCache();
    expect(await remoteAvailability(CFG, vi.fn(async () => Promise.reject(new Error("ECONNREFUSED"))))).toMatchObject({ available: false, reason: expect.stringContaining("contactar") });
  });

  it("el sketch que no pasa el filtro no sale del sitio", async () => {
    const f = fetchReturning(200, okResponse);
    await expect(remoteCompile(CFG, '#include "/etc/passwd"\nvoid setup(){}\nvoid loop(){}', "arduino:avr:uno", f)).rejects.toMatchObject({ status: 400 });
    await expect(remoteCompile(CFG, SKETCH, "esp32:esp32:esp32", f)).rejects.toMatchObject({ status: 400 });
    expect(f).not.toHaveBeenCalled();
  });

  it("devuelve mensajes y .hex; descarta un .hex que no es Intel HEX", async () => {
    expect(await remoteCompile(CFG, SKETCH, "arduino:avr:uno", fetchReturning(200, okResponse))).toEqual(okResponse);
    expect((await remoteCompile(CFG, SKETCH, "arduino:avr:uno", fetchReturning(200, { ...okResponse, hex: "<script>" }))).hex).toBeNull();
  });

  it("propaga los errores del servicio con su estado y rechaza respuestas mal formadas", async () => {
    await expect(remoteCompile(CFG, SKETCH, "arduino:avr:uno", fetchReturning(429, { error: "Hay otra compilación en curso." }))).rejects.toMatchObject({ status: 429, message: "Hay otra compilación en curso." });
    await expect(remoteCompile(CFG, SKETCH, "arduino:avr:uno", fetchReturning(500, { error: "x" }))).rejects.toMatchObject({ status: 502 });
    await expect(remoteCompile(CFG, SKETCH, "arduino:avr:uno", fetchReturning(200, { ok: "sí" }))).rejects.toMatchObject({ status: 502 });
  });
});

describe("servicio de compilación", () => {
  const deps = (over: Partial<ServiceDeps> = {}): ServiceDeps => ({
    token: TOKEN,
    availability: () => ({ available: true, version: "contenedor aislado" }),
    compile: vi.fn(async () => okResponse),
    ...over,
  });
  const req = (over: Partial<Parameters<typeof handleServiceRequest>[0]> = {}) => ({
    method: "POST",
    path: "/compile",
    authorization: `Bearer ${TOKEN}`,
    contentType: "application/json",
    body: JSON.stringify({ code: SKETCH, fqbn: "arduino:avr:uno" }),
    ...over,
  });

  it("sin la clave correcta no compila", async () => {
    const d = deps();
    expect((await handleServiceRequest(req({ authorization: undefined }), d)).status).toBe(401);
    expect((await handleServiceRequest(req({ authorization: `Bearer ${"x".repeat(40)}` }), d)).status).toBe(401);
    expect(d.compile).not.toHaveBeenCalled();
  });

  it("sin clave configurada no atiende", async () => {
    expect((await handleServiceRequest(req(), deps({ token: "" }))).status).toBe(503);
  });

  it("compila y devuelve el resultado; salud con la clave", async () => {
    expect(await handleServiceRequest(req(), deps())).toEqual({ status: 200, body: okResponse });
    expect(await handleServiceRequest(req({ method: "GET", path: "/health", body: "" }), deps())).toEqual({ status: 200, body: { available: true, version: "contenedor aislado" } });
  });

  it("valida tipo, tamaño y forma del cuerpo; traduce los errores de compilación", async () => {
    expect((await handleServiceRequest(req({ contentType: "text/plain" }), deps())).status).toBe(415);
    expect((await handleServiceRequest(req({ body: "x".repeat(70_000) }), deps())).status).toBe(413);
    expect((await handleServiceRequest(req({ body: "{" }), deps())).status).toBe(400);
    expect((await handleServiceRequest(req({ body: "{}" }), deps())).status).toBe(400);
    const busy = deps({ compile: async () => Promise.reject(new CompileError("Hay otra compilación en curso.", 429)) });
    expect(await handleServiceRequest(req(), busy)).toEqual({ status: 429, body: { error: "Hay otra compilación en curso.", problems: [] } });
    expect((await handleServiceRequest(req({ path: "/otra" }), deps())).status).toBe(404);
  });
});

describe("salida del .hex", () => {
  it("el contenedor escribe el .hex en una carpeta propia montada en /out; el sketch sigue de solo lectura", () => {
    const args = dockerRunArgs({ image: `x@sha256:${"a".repeat(64)}`, hostSketchDir: "/tmp/r/sketch", hostOutputDir: "/tmp/r/out", fqbn: "arduino:avr:uno", name: "n" });
    const mounts = args.flatMap((a, i) => (a === "--mount" ? [args[i + 1]] : []));
    expect(mounts).toEqual(["type=bind,src=/tmp/r/sketch,dst=/sketch/sketch,readonly", "type=bind,src=/tmp/r/out,dst=/out"]);
    expect(args[args.indexOf("--output-dir") + 1]).toBe("/out");
    expect(args.at(-1)).toBe("/sketch/sketch");
  });
  it("reconoce Intel HEX y rechaza otra cosa", () => {
    expect(isIntelHex(HEX)).toBe(true);
    expect(isIntelHex(":10000000ZZ\n:00000001FF")).toBe(false);
    expect(isIntelHex(":100000000C945C000C946E000C946E000C946E00CA")).toBe(false);
  });
});
