"use client";
/**
 * Bloques → C++ de Arduino. El código se genera con lib/codegen/arduino.ts y solo se declara
 * «compilado» si arduino-cli lo compiló en el servidor (/api/compilar). Si el servidor no tiene el
 * compilador, la interfaz lo dice y ofrece copiar o descargar el código para el Arduino IDE.
 *
 * F4-EXPORT: los bloques se guardan en este navegador, se descargan como .json y se abren desde un
 * archivo (validado en lib/codegen/program-file.ts); el C++ se descarga como .ino.
 * F4-SERIAL: el monitor serie ejecuta los bloques en un robot virtual (lib/codegen/virtual-run.ts).
 *
 * Este componente solo se monta en el cliente (pestaña que no es la inicial de CodeLab), por eso
 * lee el borrador al crear el estado.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { BLOCK_LABELS, EXAMPLE_PROGRAMS, LINE_SENSORS, generateSketch, validateProgram, type ArduinoBlock, type ArduinoOp, type ArduinoProgram } from "@/lib/codegen/arduino";
import { MAX_PROGRAM_BYTES, parseProgramFile, programSlug, programToFile } from "@/lib/codegen/program-file";
import { downloadText, readTextFile } from "@/lib/download";
import { learnerStorage } from "@/lib/storage";
import { CodeEditor } from "./CodeEditor";
import { SerialMonitor } from "./SerialMonitor";
import s from "./code.module.css";

const DRAFT_KEY = "robotics-academy:editor:ino:v1";
const DEFAULT_EXAMPLE = EXAMPLE_PROGRAMS[1]!;

function readDraft(): { program: ArduinoProgram; name: string } {
  try {
    const raw = learnerStorage.getItem(DRAFT_KEY);
    const parsed = raw ? parseProgramFile(raw) : null;
    if (parsed?.ok) return { program: parsed.program, name: parsed.name || "Mi programa" };
  } catch {
    /* sin almacenamiento o borrador dañado: se usa el ejemplo */
  }
  return { program: clone(DEFAULT_EXAMPLE.program), name: DEFAULT_EXAMPLE.label };
}

type Slot = "setup" | "loop" | "entonces" | "sino" | "cuerpo";
/** Camino a una lista: ["loop"] o ["loop", 2, "entonces"], etc. */
type ListPath = (Slot | number)[];

const NEW_BLOCK: Record<ArduinoOp, () => ArduinoBlock> = {
  motores: () => ({ op: "motores", izquierdo: 120, derecho: 120 }),
  detener: () => ({ op: "detener" }),
  frenar: () => ({ op: "frenar" }),
  esperar: () => ({ op: "esperar", ms: 500 }),
  led: () => ({ op: "led", encendido: true }),
  imprimir: () => ({ op: "imprimir", texto: "Hola" }),
  "imprimir-sensor": () => ({ op: "imprimir-sensor", sensor: 3 }),
  "si-sensor": () => ({ op: "si-sensor", sensor: 3, comparador: ">", umbral: 600, entonces: [], sino: [] }),
  repetir: () => ({ op: "repetir", veces: 3, cuerpo: [] }),
};

const KIND: Record<ArduinoOp, "accion" | "control" | "salida"> = {
  motores: "accion",
  detener: "accion",
  frenar: "accion",
  esperar: "control",
  led: "salida",
  imprimir: "salida",
  "imprimir-sensor": "salida",
  "si-sensor": "control",
  repetir: "control",
};

const SLOT_LABEL: Record<Slot, string> = { setup: "setup()", loop: "loop()", entonces: "entonces", sino: "si no", cuerpo: "repetir" };

function clone(p: ArduinoProgram): ArduinoProgram {
  return structuredClone(p);
}

function listAt(p: ArduinoProgram, path: ListPath): ArduinoBlock[] {
  let list: ArduinoBlock[] = p[path[0] as "setup" | "loop"];
  for (let i = 1; i < path.length; i += 2) {
    const b = list[path[i] as number] as Record<string, unknown>;
    list = b[path[i + 1] as string] as ArduinoBlock[];
  }
  return list;
}

type Compiler = { state: "checking" } | { state: "available"; version: string } | { state: "unavailable"; reason: string };
type CompileResult = { ok: boolean; output: string; summary: string | null; hex?: string | null } | { error: string; problems: string[] };

export function ArduinoLab() {
  const uid = useId();
  const [initial] = useState(readDraft);
  const [program, setProgram] = useState<ArduinoProgram>(initial.program);
  const [name, setName] = useState(initial.name);
  const [fileMessage, setFileMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [compiler, setCompiler] = useState<Compiler>({ state: "checking" });
  const [compiling, setCompiling] = useState(false);
  const [compiled, setCompiled] = useState<{ code: string; result: CompileResult } | null>(null);
  const [copied, setCopied] = useState(false);

  const problems = useMemo(() => validateProgram(program), [program]);
  const sketch = useMemo(() => generateSketch(program), [program]);

  // Cada cambio de los bloques se guarda en el espacio del alumno.
  useEffect(() => {
    try {
      learnerStorage.setItem(DRAFT_KEY, programToFile(program, name));
    } catch {
      /* sin almacenamiento: el programa vive solo en esta pestaña */
    }
  }, [program, name]);

  async function openFile(file: File | undefined) {
    setFileMessage(null);
    if (!file) return;
    const read = await readTextFile(file, MAX_PROGRAM_BYTES);
    if (!read.ok) return setFileMessage({ tone: "error", text: read.error });
    const parsed = parseProgramFile(read.text);
    if (!parsed.ok) return setFileMessage({ tone: "error", text: `No se abrió ${file.name}: ${parsed.error}` });
    setProgram(parsed.program);
    setName(parsed.name || file.name.replace(/\.json$/i, ""));
    setFileMessage({ tone: "ok", text: `Abierto: ${file.name}.` });
  }

  useEffect(() => {
    let alive = true;
    fetch("/api/compilar", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ available: boolean; version?: string; reason?: string }>)
      .then((a) => alive && setCompiler(a.available ? { state: "available", version: a.version ?? "" } : { state: "unavailable", reason: a.reason ?? "Compilación no disponible." }))
      .catch(() => alive && setCompiler({ state: "unavailable", reason: "No se pudo consultar el servidor de compilación." }));
    return () => {
      alive = false;
    };
  }, []);

  function update(f: (p: ArduinoProgram) => void) {
    setProgram((prev) => {
      const next = clone(prev);
      f(next);
      return next;
    });
  }

  async function compile() {
    setCompiling(true);
    try {
      const r = await fetch("/api/compilar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: sketch, fqbn: "arduino:avr:uno" }) });
      const body = (await r.json()) as CompileResult & { error?: string; problems?: string[] };
      setCompiled({ code: sketch, result: r.ok ? body : { error: body.error ?? `Error ${r.status}`, problems: body.problems ?? [] } });
    } catch {
      setCompiled({ code: sketch, result: { error: "No se pudo contactar al servidor.", problems: [] } });
    } finally {
      setCompiling(false);
    }
  }

  const stale = compiled && compiled.code !== sketch;
  const res = compiled && !stale ? compiled.result : null;

  return (
    <div className={s.panel}>
      <section className={s.card} aria-labelledby={`${uid}-blocks`}>
        <h2 id={`${uid}-blocks`} className={s.h2}>
          Bloques
        </h2>
        <div className={s.chips} role="group" aria-label="Programas de ejemplo">
          {EXAMPLE_PROGRAMS.map((e) => (
            <button
              key={e.id}
              type="button"
              className={s.chip}
              onClick={() => {
                setProgram(clone(e.program));
                setName(e.label);
                setFileMessage(null);
              }}
            >
              {e.label}
            </button>
          ))}
        </div>
        <p className={s.note}>
          Robot del constructor: Arduino UNO R3, driver TB6612FNG y {LINE_SENSORS.length} sensores de línea en {LINE_SENSORS.join(", ")}. Velocidades de −255 a 255; lecturas de 0
          a 1023.
        </p>
        {(["setup", "loop"] as const).map((root) => (
          <BlockList key={root} program={program} path={[root]} update={update} depth={0} />
        ))}
        {problems.length ? (
          <ul className={s.problems} role="alert">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : null}
        <label className={s.nameField}>
          Nombre del programa
          <input type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={s.actions}>
          <button type="button" className="btn btn--secondary" onClick={() => downloadText(`${programSlug(name)}.json`, programToFile(program, name), "application/json")}>
            Descargar bloques (.json)
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
            Abrir bloques
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            aria-label="Archivo de bloques"
            tabIndex={-1}
            onChange={(e) => {
              void openFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <p className={s.note}>Los bloques se guardan solos en este navegador. Descárgalos para llevarlos a otra computadora.</p>
        {fileMessage ? (
          <p className={s.status} data-tone={fileMessage.tone} role="status">
            {fileMessage.text}
          </p>
        ) : null}
      </section>

      <section className={s.card} aria-labelledby={`${uid}-cpp`}>
        <h2 id={`${uid}-cpp`} className={s.h2}>
          C++ generado
        </h2>
        <CodeEditor value={sketch} language="cpp" label="Código C++ generado a partir de los bloques" readOnly minLines={18} />
        <div className={s.actions}>
          <button type="button" className="btn btn--primary" onClick={compile} disabled={compiler.state !== "available" || compiling || problems.length > 0}>
            {compiling ? "Compilando…" : "Compilar con arduino-cli"}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(sketch);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Copiado" : "Copiar código"}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            disabled={problems.length > 0}
            onClick={() => downloadText(`${programSlug(name)}.ino`, sketch, "text/plain")}
          >
            Descargar .ino
          </button>
        </div>
        <p className={s.note}>
          El Arduino IDE abre un .ino solo si está dentro de una carpeta con el mismo nombre: guarda {programSlug(name)}.ino en una carpeta {programSlug(name)}.
        </p>
        <p className={s.status} data-tone={compiler.state === "available" ? "ok" : compiler.state === "checking" ? undefined : "warn"} role="status">
          {compiler.state === "checking"
            ? "Consultando si este servidor puede compilar…"
            : compiler.state === "available"
              ? `Compilación real disponible: ${compiler.version}, placa arduino:avr:uno. No necesitas una placa: el monitor serie prueba el programa en un robot virtual. Si tienes un Arduino Uno, puedes cargar el .hex o abrir el código en el Arduino IDE.`
              : `${compiler.reason} El código no se ha compilado: cópialo al Arduino IDE para verificarlo y subirlo.`}
        </p>
        {stale ? <p className={s.note}>Cambiaste los bloques después de compilar; vuelve a compilar.</p> : null}
        {res ? (
          "error" in res ? (
            <div className={s.status} data-tone="error" role="alert">
              <p className={s.prompt}>{res.error}</p>
              {res.problems.length ? (
                <ul className={s.problems}>
                  {res.problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <>
              <p className={s.status} data-tone={res.ok ? "ok" : "error"} role="status">
                {res.ok ? `Compiló sin errores con arduino-cli. ${res.summary ?? ""}` : "arduino-cli encontró errores:"}
              </p>
              {res.output ? (
                <pre className={s.console} tabIndex={0} aria-label="Mensajes del compilador">
                  {res.output}
                </pre>
              ) : null}
              {res.ok && res.hex ? (
                <p className={s.note}>
                  <button type="button" className="btn btn--secondary" onClick={() => downloadHex(res.hex!)}>
                    Descargar programa compilado (.hex)
                  </button>{" "}
                  Opcional, solo si tienes un Arduino Uno: cárgalo por USB con avrdude, o abre el código en el Arduino IDE y súbelo desde ahí. Hazlo con tu coach.
                </p>
              ) : null}
            </>
          )
        ) : null}
      </section>

      <SerialMonitor program={program} disabled={problems.length > 0} />
    </div>
  );
}

function BlockList({ program, path, update, depth }: { program: ArduinoProgram; path: ListPath; update: (f: (p: ArduinoProgram) => void) => void; depth: number }) {
  const uid = useId();
  const [adding, setAdding] = useState<ArduinoOp>("motores");
  const list = listAt(program, path);
  const slot = path[path.length - 1] as Slot;
  const nestedAllowed = depth < 3;
  const options = (Object.keys(BLOCK_LABELS) as ArduinoOp[]).filter((op) => nestedAllowed || (op !== "si-sensor" && op !== "repetir"));
  const where = path.length === 1 ? SLOT_LABEL[slot] : `«${SLOT_LABEL[slot]}»`;
  return (
    <div className={depth ? s.nested : undefined}>
      <span className={s.slotLabel}>{path.length === 1 ? (slot === "setup" ? "Al encender: setup()" : "Se repite siempre: loop()") : SLOT_LABEL[slot]}</span>
      {list.length ? (
        <ol className={s.blocks}>
          {list.map((b, i) => (
            <li key={i} className={s.block} data-kind={KIND[b.op]}>
              <BlockRow block={b} index={i} count={list.length} path={path} update={update} />
              {b.op === "si-sensor" ? (
                <>
                  <BlockList program={program} path={[...path, i, "entonces"]} update={update} depth={depth + 1} />
                  <BlockList program={program} path={[...path, i, "sino"]} update={update} depth={depth + 1} />
                </>
              ) : b.op === "repetir" ? (
                <BlockList program={program} path={[...path, i, "cuerpo"]} update={update} depth={depth + 1} />
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      <div className={s.adder}>
        <select id={`${uid}-add`} aria-label={`Bloque para agregar en ${where}`} value={adding} onChange={(e) => setAdding(e.target.value as ArduinoOp)}>
          {options.map((op) => (
            <option key={op} value={op}>
              {BLOCK_LABELS[op]}
            </option>
          ))}
        </select>
        <button type="button" className={s.iconBtn} onClick={() => update((p) => listAt(p, path).push(NEW_BLOCK[options.includes(adding) ? adding : "motores"]()))}>
          Agregar en {SLOT_LABEL[slot]}
        </button>
      </div>
    </div>
  );
}

function BlockRow({ block, index, count, path, update }: { block: ArduinoBlock; index: number; count: number; path: ListPath; update: (f: (p: ArduinoProgram) => void) => void }) {
  const edit = (f: (b: ArduinoBlock) => void) => update((p) => f(listAt(p, path)[index]!));
  const num = (label: string, value: number, min: number, max: number, set: (b: ArduinoBlock, v: number) => void) => (
    <label>
      {label}{" "}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(v)) edit((b) => set(b, Math.min(max, Math.max(min, Math.round(v)))));
        }}
      />
    </label>
  );
  const sensorSelect = (value: number, set: (b: ArduinoBlock, v: number) => void) => (
    <label>
      sensor{" "}
      <select value={value} onChange={(e) => edit((b) => set(b, Number(e.target.value)))}>
        {LINE_SENSORS.map((pin, i) => (
          <option key={pin} value={i + 1}>
            {i + 1} ({pin})
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className={s.blockHead}>
      <span className={s.blockName}>{BLOCK_LABELS[block.op].replace(/ \(.*\)$|…$/, "")}</span>
      {block.op === "motores" ? (
        <>
          {num("izquierdo", block.izquierdo, -255, 255, (b, v) => b.op === "motores" && (b.izquierdo = v))}
          {num("derecho", block.derecho, -255, 255, (b, v) => b.op === "motores" && (b.derecho = v))}
        </>
      ) : null}
      {block.op === "esperar" ? num("ms", block.ms, 0, 60_000, (b, v) => b.op === "esperar" && (b.ms = v)) : null}
      {block.op === "led" ? (
        <select aria-label="Estado del LED" value={block.encendido ? "1" : "0"} onChange={(e) => edit((b) => b.op === "led" && (b.encendido = e.target.value === "1"))}>
          <option value="1">encendido</option>
          <option value="0">apagado</option>
        </select>
      ) : null}
      {block.op === "imprimir" ? (
        <input type="text" aria-label="Texto a escribir" maxLength={60} value={block.texto} onChange={(e) => edit((b) => b.op === "imprimir" && (b.texto = e.target.value))} />
      ) : null}
      {block.op === "imprimir-sensor" ? sensorSelect(block.sensor, (b, v) => b.op === "imprimir-sensor" && (b.sensor = v)) : null}
      {block.op === "si-sensor" ? (
        <>
          {sensorSelect(block.sensor, (b, v) => b.op === "si-sensor" && (b.sensor = v))}
          <select aria-label="Comparación" value={block.comparador} onChange={(e) => edit((b) => b.op === "si-sensor" && (b.comparador = e.target.value as "<" | ">"))}>
            <option value=">">mayor que</option>
            <option value="<">menor que</option>
          </select>
          {num("umbral", block.umbral, 0, 1023, (b, v) => b.op === "si-sensor" && (b.umbral = v))}
        </>
      ) : null}
      {block.op === "repetir" ? num("veces", block.veces, 1, 1000, (b, v) => b.op === "repetir" && (b.veces = v)) : null}
      <span className={s.blockTools}>
        <button type="button" className={s.iconBtn} aria-label={`Subir bloque ${index + 1}`} disabled={index === 0} onClick={() => update((p) => { const l = listAt(p, path); [l[index - 1], l[index]] = [l[index]!, l[index - 1]!]; })}>
          ↑
        </button>
        <button type="button" className={s.iconBtn} aria-label={`Bajar bloque ${index + 1}`} disabled={index === count - 1} onClick={() => update((p) => { const l = listAt(p, path); [l[index + 1], l[index]] = [l[index]!, l[index + 1]!]; })}>
          ↓
        </button>
        <button type="button" className={s.iconBtn} aria-label={`Quitar bloque ${index + 1}`} onClick={() => update((p) => void listAt(p, path).splice(index, 1))}>
          ✕
        </button>
      </span>
    </div>
  );
}

function downloadHex(hex: string) {
  const url = URL.createObjectURL(new Blob([hex], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "programa-uno.hex";
  a.click();
  URL.revokeObjectURL(url);
}
