"use client";
/**
 * Bancos de trabajo de las lecciones prioritarias. Cada banco es la interfaz dedicada de un
 * modelo de simulators/models/workbench.ts: comparte con model-lab el estado guardado, la
 * comprobación del objetivo y los eventos, y cambia solo cómo se explora el modelo.
 */
import type { BenchId } from "@/simulators/models";
import type { ModelLabState } from "../model-lab-core";
import { ConvolutionBench } from "./ConvolutionBench";
import { KalmanBench } from "./KalmanBench";
import { PidBench } from "./PidBench";
import { SlamBench } from "./SlamBench";

export function Workbench({ bench, lab }: { bench: BenchId; lab: ModelLabState }) {
  switch (bench) {
    case "convolution":
      return <ConvolutionBench lab={lab} />;
    case "pid":
      return <PidBench lab={lab} />;
    case "kalman":
      return <KalmanBench lab={lab} />;
    case "grid-slam":
      return <SlamBench lab={lab} />;
  }
}
