// Servicio de compilación Arduino para el sitio en Vercel (ver README.md de esta carpeta).
//
// Uso, en la máquina con Docker y la imagen del compilador aislado ya construida:
//   COMPILE_SERVICE_TOKEN=... ARDUINO_CLI_ENABLE=1 ARDUINO_SANDBOX=docker \
//   ARDUINO_SANDBOX_IMAGE=robotics-academy/arduino-sandbox@sha256:... \
//   NODE_ENV=production node infra/compile-service/server.mjs
//
// Escucha en 127.0.0.1:8787 por defecto: se publica detrás de un proxy con HTTPS.
// Toda la lógica está en lib/codegen (compile-service.ts, compile-server.ts, compile-sandbox.ts).
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("../..", import.meta.url)).replace(/[\/]$/, "");
const jiti = createJiti(import.meta.url, { alias: { "@": root } });
const { handleServiceRequest, MAX_BODY_BYTES } = await jiti.import("../../lib/codegen/compile-service.ts");
const { compileSketch, compilerAvailability } = await jiti.import("../../lib/codegen/compile-server.ts");

const token = process.env.COMPILE_SERVICE_TOKEN ?? "";
if (token.length < 32) {
  console.error("COMPILE_SERVICE_TOKEN debe tener al menos 32 caracteres.");
  process.exit(1);
}
if (process.env.ARDUINO_SANDBOX !== "docker") {
  console.error("Este servicio compila código de estudiantes: exige ARDUINO_SANDBOX=docker.");
  process.exit(1);
}

const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? "127.0.0.1";

const server = createServer((req, res) => {
  let size = 0;
  const chunks = [];
  let tooBig = false;
  req.on("data", (c) => {
    size += c.length;
    if (size > MAX_BODY_BYTES) tooBig = true;
    else chunks.push(c);
  });
  req.on("end", async () => {
    const path = new URL(req.url ?? "/", "http://servicio").pathname;
    const out = tooBig
      ? { status: 413, body: { error: "El programa es demasiado grande." } }
      : await handleServiceRequest(
          {
            method: req.method ?? "GET",
            path,
            authorization: req.headers.authorization,
            contentType: req.headers["content-type"],
            body: Buffer.concat(chunks).toString("utf8"),
          },
          { token, availability: compilerAvailability, compile: compileSketch },
        );
    // Registro mínimo: sin código, sin cabeceras, sin IP.
    console.log(`${new Date().toISOString()} ${req.method} ${path} ${out.status}`);
    res.writeHead(out.status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    res.end(JSON.stringify(out.body));
  });
});

server.requestTimeout = 170_000;
server.listen(port, host, () => console.log(`Servicio de compilación en http://${host}:${port}`));
