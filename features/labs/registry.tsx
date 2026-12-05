"use client";
/**
 * Une cada id del catálogo de laboratorios con su componente interactivo. Cada laboratorio se
 * carga en su propio fragmento: la página de un laboratorio no descarga el código de los demás
 * (CodeMirror, el editor de bloques o Vision Studio solo llegan a su propia página).
 */
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function Loading() {
  return (
    <p role="status" className="lab-loading">
      Cargando el laboratorio…
    </p>
  );
}

const LAB_COMPONENTS: Record<string, ComponentType> = {
  protoboard: dynamic(() => import("./BreadboardLab").then((m) => m.BreadboardLab), { loading: Loading }),
  "ohm-divisor": dynamic(() => import("./ElectronicsLabs").then((m) => m.DividerLab), { loading: Loading }),
  pwm: dynamic(() => import("./ElectronicsLabs").then((m) => m.PwmLab), { loading: Loading }),
  "puente-h": dynamic(() => import("./MotorLabs").then((m) => m.HBridgeLab), { loading: Loading }),
  ultrasonido: dynamic(() => import("./ElectronicsLabs").then((m) => m.UltrasonicLab), { loading: Loading }),
  reflectancia: dynamic(() => import("./SensorLabs").then((m) => m.ReflectanceLab), { loading: Loading }),
  osciloscopio: dynamic(() => import("./SensorLabs").then((m) => m.ScopeLab), { loading: Loading }),
  engranajes: dynamic(() => import("./MechanicsLabs").then((m) => m.GearsLab), { loading: Loading }),
  traccion: dynamic(() => import("./MechanicsLabs").then((m) => m.TractionLab), { loading: Loading }),
  diferencial: dynamic(() => import("./MechanicsLabs").then((m) => m.DiffDriveLab), { loading: Loading }),
  vision: dynamic(() => import("./VisionStudio").then((m) => m.VisionStudio), { loading: Loading }),
  // Solo en el cliente: CodeMirror y el worker de Python no funcionan en el servidor, y un
  // HTML prerenderado mostraría botones que aún no responden (los clics antes de hidratar se pierden).
  editor: dynamic(() => import("@/features/code/CodeLab").then((m) => m.CodeLab), { loading: Loading, ssr: false }),
};

export function LabRunner({ id }: { id: string }) {
  const C = LAB_COMPONENTS[id];
  return C ? <C /> : null;
}
