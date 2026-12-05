"use client";
/**
 * Interactivo genérico `model-lab`: dibujo del modelo, resultados y controles. Si el modelo
 * declara un banco de trabajo (`bench`), se usa la interfaz dedicada de ese banco con el mismo
 * estado y el mismo objetivo.
 */
import type { InteractiveBlock } from "@/lib/lessons/types";
import { LabActions, LabFormula, LabOutputs, LabParam, useModelLab } from "./model-lab-core";
import { ModelVisual } from "./model-visuals";
import { Workbench } from "./workbenches";
import s from "./model-lab.module.css";

export function ModelLab({ block }: { block: InteractiveBlock }) {
  const state = useModelLab(block);
  if (!state.ok) {
    return (
      <p role="alert" className={s.error}>
        Este laboratorio está mal configurado ({state.error}). Avísale a tu coach.
      </p>
    );
  }
  const { lab } = state;
  const { model, show } = lab.config;
  if (model.bench) return <Workbench bench={model.bench} lab={lab} />;
  // En los diagramas la parte se elige tocando el dibujo (cada parte es un botón accesible).
  const visibleParams = show.filter((id) => !(model.visual === "diagram" && id === "part"));
  return (
    <div className={s.lab} data-kids={lab.kids ? "true" : undefined} data-status={lab.result.status}>
      <div className={s.stage}>
        <ModelVisual model={model} params={lab.values} result={lab.result} onParam={(id, v) => lab.set({ [id]: v })} />
        <LabOutputs lab={lab} />
        {lab.result.say ? <p className={s.say}>{lab.result.say}</p> : null}
      </div>
      <div className={s.controls}>
        {visibleParams.map((id) => (
          <LabParam key={id} lab={lab} id={id} />
        ))}
        <LabActions lab={lab} />
      </div>
      <LabFormula lab={lab} />
    </div>
  );
}
