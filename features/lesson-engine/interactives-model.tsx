"use client";
/**
 * Interactivo genérico `model-lab`: dibujo del modelo, resultados y controles. Si el modelo
 * declara un banco de trabajo (`bench`), se usa la interfaz dedicada de ese banco con el mismo
 * estado y el mismo objetivo.
 */
import type { InteractiveBlock } from "@/lib/lessons/types";
import { LabActions, LabFormula, LabOutputs, LabParam, useModelLab, type ModelLabState } from "./model-lab-core";
import { ModelVisual } from "./model-visuals";
import { KidsSorter } from "./kids/KidsSorter";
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
  // Kids: clasificar de una tarjeta a la vez en lugar de una fila de botones por elemento.
  if (lab.kids && model.visual === "sorter") return <KidsSorter lab={lab} />;
  // En los diagramas la parte se elige tocando el dibujo (cada parte es un botón accesible).
  const visibleParams = show.filter((id) => !(model.visual === "diagram" && id === "part"));
  return (
    <div className={s.lab} data-kids={lab.kids ? "true" : undefined} data-status={lab.result.status}>
      <div className={s.stage}>
        <ModelVisual model={model} params={lab.values} result={lab.result} onParam={(id, v) => lab.set({ [id]: v })} kids={lab.kids} />
        {lab.kids && model.visual === "diagram" ? <KidsPartCard lab={lab} /> : <LabOutputs lab={lab} />}
        {lab.result.say ? <p className={s.say}>{lab.result.say}</p> : null}
      </div>
      <div className={s.controls}>
        {visibleParams.map((id) => (
          <LabParam key={id} lab={lab} id={id} />
        ))}
        <LabActions lab={lab} />
      </div>
      {/* En Kids la cuenta del modelo va en «Para saber más», al final del paso. */}
      {lab.kids ? null : <LabFormula lab={lab} />}
    </div>
  );
}

/**
 * Kids, diagramas: en lugar de una tabla «Parte / Qué hace / ¿Es esa?» (texto enorme en celdas,
 * y un «esa no es» en rojo antes de comprobar), una tarjeta con la parte tocada y lo que hace.
 * Si es la correcta lo dice «¡Comprobar!», como en las demás actividades.
 */
function KidsPartCard({ lab }: { lab: ModelLabState }) {
  const text = (id: string) => lab.result.outputs.find((o) => o.id === id)?.text ?? "";
  const picked = (lab.values.part ?? -1) >= 0;
  return (
    <div className={s.partCard} aria-live="polite">
      {picked ? (
        <>
          <strong>{text("sel")}</strong>
          <p>{text("desc")}</p>
        </>
      ) : (
        <p>Toca una parte del dibujo para saber qué hace.</p>
      )}
    </div>
  );
}
