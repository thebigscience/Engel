/**
 * Aislamiento de la compilación Arduino (SCA-23, F4-ARDUINO).
 *
 * El filtro de texto (sketch-guard) reduce lo que el preprocesador puede leer, pero no es un
 * sandbox. Para compilar código de alumnos el servidor exige un contenedor efímero con:
 *
 * | Medida                         | Cómo                                                        |
 * |--------------------------------|-------------------------------------------------------------|
 * | Proceso aislado                | `docker run --rm` por trabajo, nombre único                 |
 * | Usuario sin privilegios        | `--user 65534:65534` (nobody), `--cap-drop ALL`,            |
 * |                                | `--security-opt no-new-privileges`                          |
 * | Sistema de archivos restringido| `--read-only`; el sketch se monta solo lectura; la salida    |
 * |                                | de compilación va a un tmpfs `noexec` de 128 MB; solo el    |
 * |                                | .hex final se copia a una carpeta temporal propia (/out)    |
 * | Sin secretos                   | el contenedor no recibe variables de entorno del servidor;  |
 * |                                | el cliente docker se llama con un entorno mínimo            |
 * | Sin red                        | `--network none`                                            |
 * | CPU                            | `--cpus 1`                                                  |
 * | Memoria                        | `--memory 768m --memory-swap 768m` (sin swap)               |
 * | Procesos                       | `--pids-limit 128`                                          |
 * | Tiempo                         | límite del servidor; al vencer, `docker kill`               |
 * | Salida                         | se corta en MAX_OUTPUT_BYTES                                |
 * | Limpieza                       | `--rm` y borrado de la carpeta temporal del anfitrión       |
 *
 * La imagen se construye con infra/arduino-sandbox/Dockerfile (núcleo arduino:avr instalado al
 * construir; en ejecución no hay red) y se fija por digest en ARDUINO_SANDBOX_IMAGE.
 *
 * Modos (variable ARDUINO_SANDBOX):
 * - `docker`: el único modo permitido para código de alumnos.
 * - `local-trusted`: arduino-cli directo en el anfitrión, para que la persona administradora
 *   pruebe en su propia máquina. Se rechaza si NODE_ENV=production.
 * - sin valor: la compilación queda apagada.
 */

export type SandboxMode = "docker" | "local-trusted" | "off";

export const MAX_OUTPUT_BYTES = 200_000;
export const SANDBOX_LIMITS = { cpus: "1", memory: "768m", pids: 128, tmpfsMb: 128 } as const;
export const SANDBOX_USER = "65534:65534";
/** Una imagen fijada por digest: `nombre@sha256:<64 hex>`. */
const PINNED_IMAGE = /^[a-z0-9][a-z0-9._/-]*@sha256:[0-9a-f]{64}$/;

export interface SandboxDecision {
  mode: SandboxMode;
  /** Si es false, `reason` explica por qué no se compila. */
  allowed: boolean;
  reason: string;
}

export function sandboxDecision(env: NodeJS.ProcessEnv): SandboxDecision {
  if (env.ARDUINO_CLI_ENABLE !== "1") {
    return { mode: "off", allowed: false, reason: "La compilación real está apagada en este servidor (ARDUINO_CLI_ENABLE no vale 1)." };
  }
  const mode = env.ARDUINO_SANDBOX;
  if (mode === "docker") {
    const image = env.ARDUINO_SANDBOX_IMAGE ?? "";
    if (!PINNED_IMAGE.test(image)) {
      return { mode: "docker", allowed: false, reason: "Falta ARDUINO_SANDBOX_IMAGE fijada por digest (nombre@sha256:…)." };
    }
    return { mode: "docker", allowed: true, reason: "Compilación en contenedor aislado." };
  }
  if (mode === "local-trusted") {
    if (env.NODE_ENV === "production") {
      return { mode: "local-trusted", allowed: false, reason: "En producción solo se compila dentro del contenedor aislado (ARDUINO_SANDBOX=docker)." };
    }
    return { mode: "local-trusted", allowed: true, reason: "Compilación directa en el equipo de quien administra; no apta para alumnos." };
  }
  return { mode: "off", allowed: false, reason: "No hay entorno aislado configurado (ARDUINO_SANDBOX)." };
}

export interface DockerJob {
  image: string;
  /** Carpeta del anfitrión con sketch/sketch.ino. */
  hostSketchDir: string;
  fqbn: string;
  name: string;
  /** Carpeta temporal del anfitrión donde arduino-cli deja el .hex (--output-dir). */
  hostOutputDir?: string;
}

/** Argumentos de `docker run`. Pura, para probar cada medida. */
export function dockerRunArgs(job: DockerJob): string[] {
  return [
    "run",
    "--rm",
    "--name",
    job.name,
    "--network",
    "none",
    "--read-only",
    "--user",
    SANDBOX_USER,
    "--cap-drop",
    "ALL",
    "--security-opt",
    "no-new-privileges",
    "--pids-limit",
    String(SANDBOX_LIMITS.pids),
    "--cpus",
    SANDBOX_LIMITS.cpus,
    "--memory",
    SANDBOX_LIMITS.memory,
    "--memory-swap",
    SANDBOX_LIMITS.memory,
    "--tmpfs",
    `/tmp:rw,noexec,nosuid,size=${SANDBOX_LIMITS.tmpfsMb}m`,
    "--mount",
    `type=bind,src=${job.hostSketchDir},dst=/sketch/sketch,readonly`,
    ...(job.hostOutputDir ? ["--mount", `type=bind,src=${job.hostOutputDir},dst=/out`] : []),
    "--workdir",
    "/tmp",
    job.image,
    "arduino-cli",
    "compile",
    "--fqbn",
    job.fqbn,
    "--no-color",
    "--build-path",
    "/tmp/build",
    ...(job.hostOutputDir ? ["--output-dir", "/out"] : []),
    "/sketch/sketch",
  ];
}

/** Nombre único y seguro para el contenedor. */
export function jobName(random: () => number = Math.random): string {
  return `ra-compile-${Date.now().toString(36)}-${Math.floor(random() * 36 ** 6).toString(36)}`;
}

/** Entorno del cliente docker: solo lo necesario para encontrarlo; ningún secreto del servidor. */
export function dockerClientEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const keep = ["PATH", "Path", "SystemRoot", "HOME", "USERPROFILE", "DOCKER_HOST", "DOCKER_CONTEXT"];
  const out: Record<string, string> = {};
  for (const k of keep) if (env[k]) out[k] = env[k]!;
  return out as NodeJS.ProcessEnv;
}

/** Acumula salida sin pasar del límite y avisa una sola vez si se cortó. */
export function createOutputCollector(limit = MAX_OUTPUT_BYTES) {
  let text = "";
  let truncated = false;
  return {
    add(chunk: Buffer | string) {
      if (truncated) return;
      const s = typeof chunk === "string" ? chunk : chunk.toString("utf8");
      if (text.length + s.length > limit) {
        text += s.slice(0, Math.max(0, limit - text.length));
        text += "\n[salida cortada: superó el límite]";
        truncated = true;
      } else text += s;
    },
    text: () => text,
    truncated: () => truncated,
  };
}
