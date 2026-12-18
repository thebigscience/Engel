/**
 * Identificadores de ilustraciones disponibles para el contenido. Los dibujos (SVG propios)
 * están en features/lesson-engine/illustrations.tsx, tipados con este mismo listado: si
 * falta un dibujo, TypeScript falla; si el contenido usa un id inexistente, falla el validador.
 */
export const ILLUSTRATION_IDS = [
  "chispa-hello",
  "chispa-dark-eyes",
  "card-sensor",
  "card-controller",
  "card-motor",
  "sense-loop",
  "machine-blender",
  "machine-vacuum",
  "machine-bike",
  "card-battery",
  "card-wire",
  "card-led",
  "card-switch",
  "card-resistor",
  "open-vs-closed",
  "mini-open",
  "mini-closed",
  "mini-closed-off",
  "mini-reversed",
  "line-follow",
  "traffic-light",
  "assembly-order",
  "log-page",
  "cad-part",
  "code-modules",
  "library-stack",
  "camera-frames",
  "ground-clearance",
  "service-access",
  "dict-map",
  "ram-vs-flash",
  "ros-topics",
  "ethics-questions",
] as const;

export type IllustrationId = (typeof ILLUSTRATION_IDS)[number];

export function isIllustrationId(value: string): value is IllustrationId {
  return (ILLUSTRATION_IDS as readonly string[]).includes(value);
}
