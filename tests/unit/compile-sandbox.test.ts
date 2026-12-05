import { describe, expect, it } from "vitest";
import { MAX_OUTPUT_BYTES, SANDBOX_USER, createOutputCollector, dockerClientEnv, dockerRunArgs, jobName, sandboxDecision } from "@/lib/codegen/compile-sandbox";

/**
 * SCA-23: la compilación de código de alumnos solo se permite dentro de un contenedor con cada
 * medida de aislamiento. Estas pruebas fijan cada medida: quitar una rompe la prueba.
 */
const IMAGE = `robotics-academy/arduino-sandbox@sha256:${"a".repeat(64)}`;
const args = dockerRunArgs({ image: IMAGE, hostSketchDir: "/tmp/ra-sketch-x/sketch", fqbn: "arduino:avr:uno", name: "ra-compile-test" });
const flag = (name: string) => args[args.indexOf(name) + 1];

describe("decisión de aislamiento", () => {
  it("apagada por defecto", () => {
    expect(sandboxDecision({ NODE_ENV: "production" })).toMatchObject({ allowed: false, mode: "off" });
  });

  it("encendida sin entorno aislado no compila", () => {
    expect(sandboxDecision({ ARDUINO_CLI_ENABLE: "1", NODE_ENV: "development" })).toMatchObject({ allowed: false });
  });

  it("en producción la compilación directa en el anfitrión se rechaza", () => {
    expect(sandboxDecision({ ARDUINO_CLI_ENABLE: "1", ARDUINO_SANDBOX: "local-trusted", NODE_ENV: "production" })).toMatchObject({ allowed: false });
    expect(sandboxDecision({ ARDUINO_CLI_ENABLE: "1", ARDUINO_SANDBOX: "local-trusted", NODE_ENV: "development" })).toMatchObject({ allowed: true });
  });

  it("el contenedor exige una imagen fijada por digest", () => {
    expect(sandboxDecision({ ARDUINO_CLI_ENABLE: "1", ARDUINO_SANDBOX: "docker", ARDUINO_SANDBOX_IMAGE: "robotics-academy/arduino-sandbox:latest", NODE_ENV: "production" }).allowed).toBe(false);
    expect(sandboxDecision({ ARDUINO_CLI_ENABLE: "1", ARDUINO_SANDBOX: "docker", ARDUINO_SANDBOX_IMAGE: IMAGE, NODE_ENV: "production" }).allowed).toBe(true);
  });
});

describe("argumentos del contenedor", () => {
  it("sin red", () => expect(flag("--network")).toBe("none"));
  it("sistema de archivos de solo lectura y sketch montado solo lectura", () => {
    expect(args).toContain("--read-only");
    expect(flag("--mount")).toMatch(/,readonly$/);
  });
  it("usuario sin privilegios y sin capacidades", () => {
    expect(flag("--user")).toBe(SANDBOX_USER);
    expect(flag("--cap-drop")).toBe("ALL");
    expect(flag("--security-opt")).toBe("no-new-privileges");
  });
  it("límites de CPU, memoria sin swap y procesos", () => {
    expect(flag("--cpus")).toBe("1");
    expect(flag("--memory")).toBe(flag("--memory-swap"));
    expect(Number(flag("--pids-limit"))).toBeLessThanOrEqual(256);
  });
  it("escritura solo en un tmpfs sin ejecución y efímero", () => {
    expect(flag("--tmpfs")).toMatch(/^\/tmp:rw,noexec,nosuid,size=\d+m$/);
    expect(args).toContain("--rm");
    expect(flag("--build-path")).toBe("/tmp/build");
  });
  it("no pasa variables de entorno al contenedor", () => {
    expect(args).not.toContain("-e");
    expect(args).not.toContain("--env");
    expect(args).not.toContain("--env-file");
  });
  it("no monta el socket de docker ni el directorio del proyecto", () => {
    expect(args.join(" ")).not.toMatch(/docker\.sock|--privileged|--volume|-v /);
  });
});

describe("entorno, salida y nombres", () => {
  it("el cliente docker no recibe secretos del servidor", () => {
    const env = dockerClientEnv({ PATH: "/usr/bin", SUPABASE_SERVICE_ROLE_KEY: "secreto", ANTHROPIC_API_KEY: "secreto", DOCKER_HOST: "unix:///run/docker.sock" } as unknown as NodeJS.ProcessEnv);
    expect(env).toEqual({ PATH: "/usr/bin", DOCKER_HOST: "unix:///run/docker.sock" });
  });

  it("la salida se corta en el límite y avisa una vez", () => {
    const out = createOutputCollector(10);
    out.add("123456");
    out.add("7890ABC");
    out.add("más");
    expect(out.truncated()).toBe(true);
    expect(out.text()).toBe("1234567890\n[salida cortada: superó el límite]");
    expect(MAX_OUTPUT_BYTES).toBeGreaterThan(0);
  });

  it("los nombres de trabajo solo usan caracteres seguros", () => {
    for (let i = 0; i < 20; i++) expect(jobName()).toMatch(/^ra-compile-[a-z0-9]+-[a-z0-9]+$/);
  });
});
