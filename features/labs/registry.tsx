"use client";
/** Une cada id del catálogo de laboratorios con su componente interactivo. */
import type { ComponentType } from "react";
import { DividerLab, PwmLab, UltrasonicLab } from "./ElectronicsLabs";
import { DiffDriveLab, GearsLab } from "./MechanicsLabs";

const LAB_COMPONENTS: Record<string, ComponentType> = {
  "ohm-divisor": DividerLab,
  pwm: PwmLab,
  ultrasonido: UltrasonicLab,
  engranajes: GearsLab,
  diferencial: DiffDriveLab,
};

export function LabRunner({ id }: { id: string }) {
  const C = LAB_COMPONENTS[id];
  return C ? <C /> : null;
}
