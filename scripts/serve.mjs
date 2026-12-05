#!/usr/bin/env node
/**
 * Arranca `next start` (o `next dev` con --dev) fijando el modo de acceso:
 *   node scripts/serve.mjs --demo --port 3002        → demostración sin cuentas (pruebas e2e)
 *   node scripts/serve.mjs --controlled --port 3003  → acceso controlado con Supabase
 * Las variables del proceso tienen prioridad sobre .env.local, que no se modifica.
 */
import { spawn } from "node:child_process";

const args = process.argv.slice(2);
const mode = args.includes("--controlled") ? "controlled" : "demo";
const dev = args.includes("--dev");
const rest = args.filter((a) => !["--demo", "--controlled", "--dev"].includes(a));
const env = { ...process.env };
if (mode === "demo") env.ROBOTICS_ACCESS = "demo";
else delete env.ROBOTICS_ACCESS;

const child = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", dev ? "dev" : "start", "--hostname", "127.0.0.1", ...rest], {
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
