"use client";
/**
 * Interactivos de lección basados en los simuladores de fase 4/6:
 * - kids-blocks: un nivel de la Arena Kids; se logra cuando el robot llega a la meta.
 * - divider-designer: elegir R1 y R2 (serie E12) para obtener un voltaje objetivo, con o
 *   sin carga. El veredicto lo da el modelo (simulators/divider.ts), no la interfaz.
 */
import { useCallback, useId, useRef, useState } from "react";
import { KidsBlocksArena } from "@/features/arena/KidsBlocksArena";
import { signed } from "@/features/labs/controls";
import { KIDS_LEVELS } from "@/simulators/blocks";
import { computeDivider } from "@/simulators/divider";
import { E12_VALUES, dividerMeetsGoal, readDividerGoal } from "@/lib/lessons/interactive-goals";
import type { InteractiveBlock } from "@/lib/lessons/types";
import { useRuntime } from "./runtime";
import styles from "./engine.module.css";

export function KidsBlocks({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, simEvent } = useRuntime();
  const levelId = typeof block.config.level === "string" ? block.config.level : KIDS_LEVELS[0]!.id;
  const achieved = stateOf(block.id)?.correct ?? false;
  const sent = useRef(achieved);
  const onSolved = useCallback(
    (id: string, blocksUsed: number) => {
      if (sent.current) return;
      sent.current = true;
      respond(block, { kind: "interactive", value: { achieved: true, summary: `nivel:${id};bloques:${blocksUsed}` } }, { correct: true, message: "" });
      simEvent(block, "simulator_experiment_completed", { blocks: blocksUsed });
    },
    [block, respond, simEvent],
  );
  return <KidsBlocksArena levels={[levelId]} onSolved={onSolved} />;
}

const formatOhms = (r: number) => (r >= 1000 ? `${(r / 1000).toLocaleString("es-MX")} kΩ` : `${r} Ω`);

export function DividerDesigner({ block }: { block: InteractiveBlock }) {
  const { respond, stateOf, param, simEvent } = useRuntime();
  const goal = readDividerGoal(block.config);
  const [r1, setR1] = useState(1000);
  const [r2, setR2] = useState(1000);
  const [checked, setChecked] = useState<{ ok: boolean; vout: number } | null>(null);
  const achieved = stateOf(block.id)?.correct ?? false;
  const started = useRef(false);
  const id = useId();
  const live = computeDivider({ vin: goal.vin, r1, r2, rl: goal.load });
  const vout = "error" in live ? NaN : live.vout;
  const err = (vout - goal.target) / goal.target;

  function pick(which: "r1" | "r2", value: number) {
    if (!started.current) {
      started.current = true;
      simEvent(block, "simulator_started");
    }
    if (which === "r1") setR1(value);
    else setR2(value);
    setChecked(null);
    param(block, { [which]: value });
  }

  function check() {
    const res = dividerMeetsGoal(goal, r1, r2);
    setChecked(res);
    respond(
      block,
      { kind: "interactive", value: { achieved: res.ok, summary: `R1:${r1};R2:${r2};Vout:${res.vout.toFixed(3)}` } },
      {
        correct: res.ok,
        message: res.ok
          ? `Vout = ${res.vout.toFixed(2)} V: dentro de ±${Math.round(goal.tolerance * 100)} % de ${goal.target} V.`
          : `Vout = ${res.vout.toFixed(2)} V. Necesitas ${goal.target} V ± ${Math.round(goal.tolerance * 100)} %.`,
      },
    );
    if (res.ok) simEvent(block, "simulator_experiment_completed", { r1, r2 });
  }

  const select = (which: "r1" | "r2", value: number, label: string) => (
    <div className={styles.field}>
      <label htmlFor={`${id}-${which}`}>{label}</label>
      <select id={`${id}-${which}`} className="select" value={value} onChange={(e) => pick(which, Number(e.target.value))}>
        {E12_VALUES.map((v) => (
          <option key={v} value={v}>
            {formatOhms(v)}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className={styles.designLab}>
      <div className={styles.designControls}>
        <p className={styles.muted}>
          Fuente {goal.vin} V · objetivo {goal.target} V ± {Math.round(goal.tolerance * 100)} %{goal.load ? ` · carga conectada de ${formatOhms(goal.load)}` : " · sin carga"}
        </p>
        {select("r1", r1, "R1 (entre la fuente y la salida)")}
        {select("r2", r2, "R2 (entre la salida y GND)")}
        <button type="button" className="btn btn--primary" onClick={check}>
          Comprobar diseño
        </button>
      </div>
      <dl className={styles.meter} aria-live="polite">
        <div>
          <dt>Vout calculado</dt>
          <dd>{Number.isFinite(vout) ? `${vout.toFixed(3)} V` : "—"}</dd>
        </div>
        <div>
          <dt>Diferencia con el objetivo</dt>
          <dd>{Number.isFinite(err) ? `${signed(err * 100, 1)} %` : "—"}</dd>
        </div>
        <div>
          <dt>Corriente de la fuente</dt>
          <dd>{"error" in live ? "—" : `${(live.current * 1000).toFixed(3)} mA`}</dd>
        </div>
      </dl>
      <p role="status" className={styles.muted}>
        {checked ? (checked.ok ? "Diseño correcto." : "Todavía no: ajusta R1 o R2 y vuelve a comprobar.") : achieved ? "Ya lograste este objetivo; puedes seguir explorando." : ""}
      </p>
    </div>
  );
}
