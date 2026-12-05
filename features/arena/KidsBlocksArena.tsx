"use client";
/**
 * Arena Kids: programación con bloques grandes, sin escribir. Se toca un bloque para
 * agregarlo al programa (o dentro del bloque contenedor seleccionado). Al pulsar «Ir»
 * el intérprete (simulators/blocks.ts) calcula la traza completa y la interfaz la
 * reproduce paso a paso, resaltando el bloque que se ejecuta. El robot hace exactamente
 * lo que dice el programa, incluso chocar.
 */
import {
  MAX_KIDS_PROGRAM_BYTES,
  kidsProgramFileName,
  kidsProgramToFile,
  parseKidsProgramFile,
} from "@/lib/codegen/kids-program-file";
import { downloadText, readTextFile } from "@/lib/download";
import { learnerStorage } from "@/lib/storage";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  KIDS_LEVELS,
  countBlocks,
  parseLevel,
  runProgram,
  type Block,
  type Level,
  type RunResult,
} from "@/simulators/blocks";
import k from "./kids.module.css";

type Op = Block["op"];
/** Ruta a una lista de bloques: índices alternando bloque y rama ("body", "then", "else"). */
type Slot = (number | "body" | "then" | "else")[];

const STORAGE = "robotics-academy:arena-kids:v1";

const LABEL: Record<Op, string> = {
  avanzar: "Avanzar",
  izquierda: "Girar izquierda",
  derecha: "Girar derecha",
  luz: "Encender luz",
  repetir: "Repetir",
  "si-camino": "¿Hay camino?",
  "hasta-meta": "Hasta la meta",
};

function newBlock(op: Op): Block {
  switch (op) {
    case "repetir":
      return { op, times: 2, body: [] };
    case "si-camino":
      return { op, then: [], else: [] };
    case "hasta-meta":
      return { op, body: [] };
    default:
      return { op } as Block;
  }
}

function getList(program: Block[], slot: Slot): Block[] {
  let list = program;
  for (let i = 0; i < slot.length; i += 2) {
    const b = list[slot[i] as number] as Record<string, unknown> | undefined;
    if (!b) return program;
    list = b[slot[i + 1] as string] as Block[];
  }
  return list;
}

/** Copia inmutable del programa aplicando `fn` a la lista indicada por `slot`. */
function editList(
  program: Block[],
  slot: Slot,
  fn: (list: Block[]) => Block[],
): Block[] {
  if (slot.length === 0) return fn(program);
  const [i, branch, ...rest] = slot as [
    number,
    "body" | "then" | "else",
    ...Slot,
  ];
  return program.map((b, j) => {
    if (j !== i) return b;
    const child = (b as Record<string, unknown>)[branch] as Block[];
    return { ...b, [branch]: editList(child, rest, fn) } as Block;
  });
}

const sameSlot = (a: Slot, b: Slot) =>
  a.length === b.length && a.every((x, i) => x === b[i]);
/** La ruta de ejecución del intérprete ([0, 2] o [1, 0|1, ...]) a índices de bloque. */
function pathKey(path: number[]): string {
  return path.join(".");
}

function loadSolved(): string[] {
  try {
    const raw =
      typeof window === "undefined"
        ? null
        : learnerStorage.getItem(STORAGE);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v)
      ? v.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

/**
 * `levels` limita los niveles (una lección usa uno solo); `onSolved` avisa al motor de
 * lecciones cuando el robot llega a la meta. Sin `levels` es la arena completa.
 */
export function KidsBlocksArena({
  levels,
  onSolved,
}: {
  levels?: readonly string[];
  onSolved?: (levelId: string, blocksUsed: number) => void;
} = {}) {
  const LEVELS = useMemo(
    () =>
      levels ? KIDS_LEVELS.filter((l) => levels.includes(l.id)) : KIDS_LEVELS,
    [levels],
  );
  const [levelIdx, setLevelIdx] = useState(0);
  const level = LEVELS[levelIdx] ?? KIDS_LEVELS[0]!;
  const [program, setProgram] = useState<Block[]>([]);
  const [slot, setSlot] = useState<Slot>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [cursor, setCursor] = useState(-1);
  const [solved, setSolved] = useState<string[]>([]);
  const [fileMessage, setFileMessage] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Guardar y abrir archivos solo en la arena completa; una lección usa un nivel fijo. */
  const withFiles = !levels;

  // Niveles resueltos guardados en el navegador (se leen al montar, no en el render del servidor).
  useEffect(() => {
    const id = requestAnimationFrame(() => setSolved(loadSolved()));
    return () => cancelAnimationFrame(id);
  }, []);

  // Reproducción de la traza.
  useEffect(() => {
    if (!result || cursor >= result.trace.length - 1) return;
    const t = setTimeout(() => setCursor((c) => c + 1), cursor < 0 ? 150 : 420);
    return () => clearTimeout(t);
  }, [result, cursor]);

  const playing = result !== null && cursor < result.trace.length - 1;
  const finished = result !== null && cursor >= result.trace.length - 1;

  useEffect(() => {
    if (!finished || !result || result.outcome !== "meta") return;
    onSolved?.(level.id, result.blocksUsed);
    const id = requestAnimationFrame(() =>
      setSolved((prev) => {
        if (prev.includes(level.id)) return prev;
        const next = [...prev, level.id];
        try {
          learnerStorage.setItem(STORAGE, JSON.stringify(next));
        } catch {
          /* sin almacenamiento: queda en esta visita */
        }
        return next;
      }),
    );
    return () => cancelAnimationFrame(id);
  }, [finished, result, level.id, onSolved]);

  function chooseLevel(i: number) {
    setLevelIdx(i);
    setFileMessage(null);
    setProgram([]);
    setSlot([]);
    setResult(null);
    setCursor(-1);
  }
  function edit(next: Block[]) {
    setProgram(next);
    setResult(null);
    setCursor(-1);
  }
  function add(op: Op) {
    edit(editList(program, slot, (l) => [...l, newBlock(op)]));
  }
  function remove(at: Slot, i: number) {
    edit(editList(program, at, (l) => l.filter((_, j) => j !== i)));
    // Si se borra el contenedor seleccionado (o uno que lo contiene), vuelve al nivel principal.
    const prefix = [...at, i];
    if (slot.length >= prefix.length && prefix.every((x, j) => slot[j] === x))
      setSlot([]);
  }
  function setTimes(at: Slot, i: number, delta: number) {
    edit(
      editList(program, at, (l) =>
        l.map((b, j) =>
          j === i && b.op === "repetir"
            ? { ...b, times: Math.min(9, Math.max(1, b.times + delta)) }
            : b,
        ),
      ),
    );
  }
  function saveFile() {
    const text = kidsProgramToFile(level, program);
    // Se guarda solo lo que la arena puede volver a abrir.
    const check = parseKidsProgramFile(text, LEVELS);
    if (!check.ok)
      return setFileMessage({
        tone: "error",
        text: `No se guardó: ${check.error}`,
      });
    const name = kidsProgramFileName(level);
    downloadText(name, text, "application/json");
    setFileMessage({ tone: "ok", text: `Guardado como ${name}.` });
  }
  async function openFile(file: File | undefined) {
    setFileMessage(null);
    if (!file) return;
    const read = await readTextFile(file, MAX_KIDS_PROGRAM_BYTES);
    if (!read.ok) return setFileMessage({ tone: "error", text: read.error });
    const parsed = parseKidsProgramFile(read.text, LEVELS);
    if (!parsed.ok)
      return setFileMessage({
        tone: "error",
        text: `No se abrió ${file.name}: ${parsed.error}`,
      });
    const i = LEVELS.findIndex((l) => l.id === parsed.level.id);
    setLevelIdx(i);
    setProgram(parsed.program);
    setSlot([]);
    setResult(null);
    setCursor(-1);
    setFileMessage({
      tone: "ok",
      text: `Abierto: nivel ${i + 1}, «${parsed.level.title}».`,
    });
  }
  function go() {
    setResult(runProgram(level, program));
    setCursor(-1);
  }

  const world = useMemo(() => parseLevel(level), [level]);
  const step = result && cursor >= 0 ? result.trace[cursor] : null;
  const robot = step ?? {
    x: world.start.x,
    y: world.start.y,
    heading: world.start.heading,
    lit: [] as string[],
    kind: "move" as const,
  };
  const activePath = step ? pathKey(step.path) : null;
  const target = getList(program, slot);
  const used = countBlocks(program);

  return (
    <div className={k.arena}>
      {LEVELS.length > 1 ? (
        <nav className={k.levels} aria-label="Niveles">
          {LEVELS.map((l, i) => (
            <button
              key={l.id}
              type="button"
              className={k.levelBtn}
              aria-current={i === levelIdx ? "step" : undefined}
              aria-label={`Nivel ${i + 1}: ${l.title}${solved.includes(l.id) ? ", resuelto" : ""}`}
              onClick={() => chooseLevel(i)}
            >
              <span className={k.levelNum}>{i + 1}</span>
              {solved.includes(l.id) ? <Star small /> : null}
            </button>
          ))}
        </nav>
      ) : null}

      <div className={k.board}>
        <Board
          level={level}
          robot={robot}
          crashed={finished && result?.outcome === "choque"}
        />
        <p className={k.hint}>{level.hint}</p>
      </div>

      <section className={k.editor} aria-label="Tu programa">
        <div
          className={k.palette}
          role="group"
          aria-label="Bloques disponibles: toca uno para agregarlo"
        >
          {level.palette.map((op) => (
            <button
              key={op}
              type="button"
              className={k.blockBtn}
              data-op={op}
              onClick={() => add(op)}
              disabled={playing}
            >
              <BlockIcon op={op} />
              <span>{LABEL[op]}</span>
            </button>
          ))}
        </div>

        <div className={k.program}>
          <List
            blocks={program}
            at={[]}
            slot={slot}
            setSlot={setSlot}
            activePath={activePath}
            pathPrefix={[]}
            onRemove={remove}
            onTimes={setTimes}
            disabled={playing}
          />
          {program.length === 0 ? (
            <p className={k.empty}>Toca un bloque de arriba para empezar.</p>
          ) : null}
        </div>

        <div className={k.actions}>
          <button
            type="button"
            className={k.go}
            onClick={go}
            disabled={program.length === 0 || playing}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" fill="currentColor" />
            </svg>
            Ir
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => (setResult(null), setCursor(-1))}
            disabled={!result}
          >
            Regresar a la salida
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => (edit([]), setSlot([]))}
            disabled={program.length === 0 || playing}
          >
            Borrar todo
          </button>
          <span
            className={k.counter}
            aria-label={`${used} ${used === 1 ? "bloque usado" : "bloques usados"}${level.par ? `, reto: ${level.par}` : ""}`}
          >
            {used}
            {level.par ? <span className={k.par}> / {level.par}</span> : null}
          </span>
        </div>
        {withFiles ? (
          <div className={k.files}>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={saveFile}
              disabled={program.length === 0 || playing}
            >
              Guardar mi programa
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => fileRef.current?.click()}
              disabled={playing}
            >
              Abrir un programa guardado
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              aria-label="Archivo de programa de la Arena Kids"
              tabIndex={-1}
              onChange={(e) => {
                void openFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {fileMessage ? (
              <p
                className={k.fileMessage}
                data-tone={fileMessage.tone}
                role={fileMessage.tone === "error" ? "alert" : "status"}
              >
                {fileMessage.text}
              </p>
            ) : null}
          </div>
        ) : null}
        {slot.length > 0 ? (
          <p className={k.into}>
            Los bloques nuevos entran en «{LABEL[getParentOp(program, slot)]}».{" "}
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setSlot([])}
            >
              Agregar al programa principal
            </button>
          </p>
        ) : null}
        <p
          role="status"
          aria-live="polite"
          className={k.status}
          data-outcome={finished ? result?.outcome : undefined}
        >
          {finished && result ? (
            <Outcome
              result={result}
              par={level.par}
              next={
                levelIdx < LEVELS.length - 1
                  ? () => chooseLevel(levelIdx + 1)
                  : null
              }
            />
          ) : null}
        </p>
        {target.length === 0 && slot.length > 0 ? (
          <p className={k.empty}>
            Este bloque está vacío: toca bloques para llenarlo.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function getParentOp(program: Block[], slot: Slot): Op {
  const parentSlot = slot.slice(0, -2);
  const list = getList(program, parentSlot);
  return list[slot.at(-2) as number]?.op ?? "repetir";
}

function Outcome({
  result,
  par,
  next,
}: {
  result: RunResult;
  par?: number;
  next: (() => void) | null;
}) {
  if (result.outcome === "meta")
    return (
      <>
        <strong>¡Llegaste!</strong>
        {par && result.blocksUsed <= par
          ? " Con pocos bloques: ¡reto cumplido!"
          : ""}{" "}
        {next ? (
          <button type="button" className="btn btn--primary" onClick={next}>
            Siguiente nivel
          </button>
        ) : null}
      </>
    );
  if (result.outcome === "choque")
    return (
      <strong>¡Pum! El robot chocó con un muro. Revisa tus bloques.</strong>
    );
  if (result.outcome === "limite")
    return <strong>El robot no paró nunca. ¿Tu bucle tiene salida?</strong>;
  return (
    <strong>
      {result.starsLit < result.starsTotal
        ? "Faltan luces por encender."
        : "El robot se detuvo antes de la meta."}
    </strong>
  );
}

function List({
  blocks,
  at,
  slot,
  setSlot,
  activePath,
  pathPrefix,
  onRemove,
  onTimes,
  disabled,
}: {
  blocks: Block[];
  at: Slot;
  slot: Slot;
  setSlot: (s: Slot) => void;
  activePath: string | null;
  pathPrefix: number[];
  onRemove: (at: Slot, i: number) => void;
  onTimes: (at: Slot, i: number, d: number) => void;
  disabled: boolean;
}) {
  return (
    <ol className={k.list}>
      {blocks.map((b, i) => {
        const path = [...pathPrefix, i];
        const active = activePath === pathKey(path);
        const container = (
          branch: "body" | "then" | "else",
          label: ReactNode,
          branchPath: number[],
        ) => {
          const s: Slot = [...at, i, branch];
          const selected = sameSlot(s, slot);
          return (
            <div className={k.inner} data-selected={selected || undefined}>
              <button
                type="button"
                className={k.innerHead}
                onClick={() => setSlot(selected ? [] : s)}
                aria-pressed={selected}
                disabled={disabled}
              >
                {label}
              </button>
              <List
                blocks={(b as Record<string, unknown>)[branch] as Block[]}
                at={s}
                slot={slot}
                setSlot={setSlot}
                activePath={activePath}
                pathPrefix={branchPath}
                onRemove={onRemove}
                onTimes={onTimes}
                disabled={disabled}
              />
            </div>
          );
        };
        return (
          <li
            key={i}
            className={k.item}
            data-op={b.op}
            data-active={active || undefined}
          >
            <div className={k.itemHead}>
              <BlockIcon op={b.op} />
              <span className={k.itemLabel}>{LABEL[b.op]}</span>
              {b.op === "repetir" ? (
                <span className={k.times} role="group" aria-label="Veces">
                  <button
                    type="button"
                    onClick={() => onTimes(at, i, -1)}
                    disabled={disabled || b.times <= 1}
                    aria-label="Una vez menos"
                  >
                    −
                  </button>
                  <span aria-live="polite">{b.times}×</span>
                  <button
                    type="button"
                    onClick={() => onTimes(at, i, 1)}
                    disabled={disabled || b.times >= 9}
                    aria-label="Una vez más"
                  >
                    +
                  </button>
                </span>
              ) : null}
              <button
                type="button"
                className={k.remove}
                onClick={() => onRemove(at, i)}
                disabled={disabled}
                aria-label={`Quitar ${LABEL[b.op]}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  aria-hidden="true"
                >
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            {b.op === "repetir" || b.op === "hasta-meta"
              ? container("body", "Toca aquí para meter bloques", path)
              : null}
            {b.op === "si-camino" ? (
              <>
                {container("then", "Sí hay camino", [...path, 0])}
                {container("else", "No hay camino", [...path, 1])}
              </>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function BlockIcon({ op }: { op: Op }) {
  const common = {
    width: 26,
    height: 26,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (op) {
    case "avanzar":
      return (
        <svg {...common}>
          <path d="M12 20V5M6 11l6-6 6 6" />
        </svg>
      );
    case "izquierda":
      return (
        <svg {...common}>
          <path d="M18 20v-7a4 4 0 0 0-4-4H6M10 5L6 9l4 4" />
        </svg>
      );
    case "derecha":
      return (
        <svg {...common}>
          <path d="M6 20v-7a4 4 0 0 1 4-4h8M14 5l4 4-4 4" />
        </svg>
      );
    case "luz":
      return (
        <svg {...common}>
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
        </svg>
      );
    case "repetir":
      return (
        <svg {...common}>
          <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" />
        </svg>
      );
    case "si-camino":
      return (
        <svg {...common}>
          <path d="M12 21v-8M12 13L6 6M12 13l6-7M4 6h4M16 6h4" />
        </svg>
      );
    case "hasta-meta":
      return (
        <svg {...common}>
          <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
        </svg>
      );
  }
}

function Star({ small = false }: { small?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={small ? 14 : 22}
      height={small ? 14 : 22}
      aria-hidden="true"
    >
      <path
        d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"
        fill="currentColor"
      />
    </svg>
  );
}

function Board({
  level,
  robot,
  crashed,
}: {
  level: Level;
  robot: { x: number; y: number; heading: number; lit: string[] };
  crashed: boolean;
}) {
  const C = 56;
  const rows = level.rows;
  const W = rows[0]!.length * C;
  const H = rows.length * C;
  const goal = findChar(rows, "M");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={k.boardSvg}
      role="img"
      aria-label={`Tablero del nivel ${level.title}. Robot en la columna ${robot.x + 1}, fila ${robot.y + 1}.`}
    >
      {rows.map((row, y) =>
        [...row].map((ch, x) => (
          <rect
            key={`${x},${y}`}
            x={x * C}
            y={y * C}
            width={C}
            height={C}
            className={ch === "#" ? k.wall : k.floor}
            rx={ch === "#" ? 0 : 6}
          />
        )),
      )}
      {goal ? (
        <g
          transform={`translate(${goal.x * C + C / 2} ${goal.y * C + C / 2})`}
          className={k.goal}
        >
          <path d="M-10 16V-16M-10 -16h20l-5 7 5 7h-20" />
        </g>
      ) : null}
      {rows.map((row, y) =>
        [...row].map((ch, x) =>
          ch === "*" ? (
            <g
              key={`s${x},${y}`}
              transform={`translate(${x * C + C / 2 - 14} ${y * C + C / 2 - 14})`}
              className={robot.lit.includes(`${x},${y}`) ? k.starOn : k.starOff}
            >
              <svg width="28" height="28" viewBox="0 0 24 24">
                <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" />
              </svg>
            </g>
          ) : null,
        ),
      )}
      <g
        className={k.robot}
        data-crashed={crashed || undefined}
        style={{
          transform: `translate(${robot.x * C + C / 2}px, ${robot.y * C + C / 2}px) rotate(${robot.heading * 90}deg)`,
        }}
      >
        <rect
          x={-18}
          y={-18}
          width={36}
          height={36}
          rx={9}
          className={k.robotBody}
        />
        <circle cx={-7} cy={-6} r={3.5} className={k.robotEye} />
        <circle cx={7} cy={-6} r={3.5} className={k.robotEye} />
        <path d="M-8 -22 L0 -30 L8 -22" className={k.robotNose} />
      </g>
    </svg>
  );
}

function findChar(rows: string[], ch: string): { x: number; y: number } | null {
  for (let y = 0; y < rows.length; y++) {
    const x = rows[y]!.indexOf(ch);
    if (x >= 0) return { x, y };
  }
  return null;
}
