/**
 * DATOS DEMO SINTÉTICOS — fase 1.
 * No representan alumnos reales ni el progreso guardado en este navegador.
 * Los identificadores (K-01, L-02…) son seudónimos generados para la demostración.
 * En fase 2 se sustituyen por datos autorizados con roles y RLS.
 */

import type { RouteId } from "./routes";

export type MasteryLevel = 0 | 1 | 2 | 3;

export const MASTERY_LEVELS: Record<
  MasteryLevel,
  { label: string; short: string; description: string }
> = {
  0: { label: "Sin evidencia", short: "—", description: "Aún no hay intentos registrados." },
  1: { label: "En práctica", short: "Práctica", description: "Hay intentos con errores pendientes de revisar." },
  2: { label: "Resuelto", short: "Resuelto", description: "Resolvió los ejercicios con apoyo o pistas." },
  3: { label: "Dominio", short: "Dominio", description: "Superó el reto de transferencia sin ayuda." },
};

export interface DemoTeam {
  id: string;
  name: string;
  route: RouteId;
  competencies: string[];
  /** Fila por alumno: un nivel por competencia, en el mismo orden. */
  mastery: { member: string; levels: MasteryLevel[] }[];
}

export type TaskState = "abierta" | "cerrada";

export interface DemoTask {
  id: string;
  teamId: string;
  title: string;
  due: string;
  state: TaskState;
  submitted: number;
  lessonRoute?: RouteId;
}

export type EvidenceStatus = "pendiente" | "revisada" | "cambios";

export const EVIDENCE_STATUS_LABELS: Record<EvidenceStatus, string> = {
  pendiente: "Pendiente de revisión",
  revisada: "Revisada",
  cambios: "Requiere cambios",
};

export interface DemoEvidence {
  id: string;
  teamId: string;
  member: string;
  taskId: string;
  kind: string;
  summary: string;
  status: EvidenceStatus;
}

export const DEMO_TEAMS: DemoTeam[] = [
  {
    id: "kids-demo",
    name: "Equipo Kids (demo)",
    route: "kids",
    competencies: ["Partes del robot", "Circuito cerrado", "Proteger el LED", "Secuencias"],
    mastery: [
      { member: "K-01", levels: [3, 2, 1, 0] },
      { member: "K-02", levels: [2, 3, 2, 1] },
      { member: "K-03", levels: [2, 1, 0, 0] },
      { member: "K-04", levels: [3, 3, 3, 2] },
    ],
  },
  {
    id: "line-demo",
    name: "Equipo Line (demo)",
    route: "line",
    competencies: ["Unidades SI", "Ley de Ohm", "Potencia", "Predecir y comprobar", "Multímetro"],
    mastery: [
      { member: "L-01", levels: [3, 3, 2, 2, 0] },
      { member: "L-02", levels: [2, 1, 1, 0, 0] },
      { member: "L-03", levels: [3, 2, 2, 3, 1] },
    ],
  },
  {
    id: "maze-demo",
    name: "Equipo Maze (demo)",
    route: "maze",
    competencies: ["Ohm y unidades", "Límites de operación", "Niveles lógicos", "Diagrama de bloques"],
    mastery: [
      { member: "M-01", levels: [3, 2, 1, 2] },
      { member: "M-02", levels: [2, 2, 0, 1] },
    ],
  },
];

export const DEMO_TASKS: DemoTask[] = [
  {
    id: "t-kids-led",
    teamId: "kids-demo",
    title: "Lección: enciende un LED sin quemarlo",
    due: "Semana 1 de la demo",
    state: "abierta",
    submitted: 2,
    lessonRoute: "kids",
  },
  {
    id: "t-kids-partes",
    teamId: "kids-demo",
    title: "Dibuja tu robot y señala sus partes",
    due: "Semana 1 de la demo",
    state: "cerrada",
    submitted: 4,
  },
  {
    id: "t-line-led",
    teamId: "line-demo",
    title: "Lección: LED y resistencia limitadora",
    due: "Semana 1 de la demo",
    state: "abierta",
    submitted: 1,
    lessonRoute: "line",
  },
  {
    id: "t-line-bitacora",
    teamId: "line-demo",
    title: "Bitácora: tabla de corrientes para tres resistencias",
    due: "Semana 2 de la demo",
    state: "abierta",
    submitted: 2,
  },
  {
    id: "t-maze-led",
    teamId: "maze-demo",
    title: "Nivelación: LED y resistencia",
    due: "Semana 1 de la demo",
    state: "abierta",
    submitted: 1,
    lessonRoute: "maze",
  },
  {
    id: "t-maze-bloques",
    teamId: "maze-demo",
    title: "Diagrama de bloques de subsistemas",
    due: "Semana 2 de la demo",
    state: "abierta",
    submitted: 0,
  },
];

export const DEMO_EVIDENCE: DemoEvidence[] = [
  {
    id: "e1",
    teamId: "kids-demo",
    member: "K-04",
    taskId: "t-kids-led",
    kind: "Reto de lección",
    summary: "Eligió 330 Ω y explicó por qué el LED no se quema.",
    status: "revisada",
  },
  {
    id: "e2",
    teamId: "kids-demo",
    member: "K-02",
    taskId: "t-kids-led",
    kind: "Reto de lección",
    summary: "Cerró el circuito; dudó sobre la polaridad del LED.",
    status: "pendiente",
  },
  {
    id: "e3",
    teamId: "kids-demo",
    member: "K-01",
    taskId: "t-kids-partes",
    kind: "Dibujo",
    summary: "Identificó sensores y motores; faltó la batería.",
    status: "cambios",
  },
  {
    id: "e4",
    teamId: "line-demo",
    member: "L-03",
    taskId: "t-line-led",
    kind: "Reto de lección",
    summary: "Predijo 13.6 mA para 5 V y 220 Ω; coincidió con la simulación.",
    status: "pendiente",
  },
  {
    id: "e5",
    teamId: "line-demo",
    member: "L-01",
    taskId: "t-line-bitacora",
    kind: "Bitácora",
    summary: "Tabla completa; confundió mA y A en una fila.",
    status: "cambios",
  },
  {
    id: "e6",
    teamId: "line-demo",
    member: "L-03",
    taskId: "t-line-bitacora",
    kind: "Bitácora",
    summary: "Tabla con unidades correctas y conclusión sobre potencia.",
    status: "revisada",
  },
  {
    id: "e7",
    teamId: "maze-demo",
    member: "M-01",
    taskId: "t-maze-led",
    kind: "Reto de lección",
    summary: "Detectó la sobrecorriente con 100 Ω a 9 V y propuso otro valor.",
    status: "pendiente",
  },
];

export function tasksForRoute(route: RouteId): DemoTask[] {
  const team = DEMO_TEAMS.find((t) => t.route === route);
  return team ? DEMO_TASKS.filter((task) => task.teamId === team.id) : [];
}
