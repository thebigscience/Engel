/**
 * Pantallas del coach con la API simulada: analítica del grupo (alertas, ejercicios difíciles,
 * avance por lección), revisión de evidencias con la rúbrica e historial del alumno.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  teams: vi.fn(),
  analytics: vi.fn(),
  evidence: vi.fn(),
  review: vi.fn(),
}));
vi.mock("@/features/coach/students/api", () => ({ coachApi: api }));

import { EvidenceReview } from "@/features/coach/EvidenceReview";
import { GroupAnalytics } from "@/features/coach/GroupAnalytics";
import { StudentHistory } from "@/features/coach/StudentHistory";

const A = "00000000-0000-4000-8000-0000000000a1";
const B = "00000000-0000-4000-8000-0000000000a2";
const LESSON = "led-y-resistencia";
const recent = new Date(Date.now() - 86_400_000).toISOString();

const attempt = (user_id: string, correct: boolean) => ({ user_id, type: "exercise_attempted", lesson_id: LESSON, block_id: "ex1", data: { correct }, client_at: recent });

beforeEach(() => {
  vi.clearAllMocks();
  // jsdom no implementa <dialog> modal: basta con abrirlo y cerrarlo.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
  api.teams.mockResolvedValue([{ id: "t1", name: "Línea A", route: "line", season: null, archivedAt: null, students: 1 }]);
});

describe("analítica del grupo", () => {
  it("muestra a quién apoyar, el ejercicio con menos aciertos y el avance por lección", async () => {
    api.analytics.mockResolvedValue({
      students: [
        { id: A, name: "Ana Ejemplo", username: "ana.ejemplo" },
        { id: B, name: "Beto Prueba", username: "beto.prueba" },
      ],
      events: [...[false, false, false, false, true].map((c) => attempt(A, c)), { user_id: A, type: "lesson_completed", lesson_id: LESSON, block_id: null, data: null, client_at: recent }],
      truncated: false,
      dias: 30,
    });
    render(<GroupAnalytics />);
    const apoyo = await screen.findByRole("region", { name: "Quién podría necesitar apoyo" });
    const rows = within(apoyo).getAllByRole("row").slice(1);
    expect(rows.map((r) => r.querySelector("td")!.textContent)).toEqual(["Ana Ejemplo", "Beto Prueba"]);
    expect(rows[0]!.textContent).toContain("Acierta menos del 60 %");
    expect(rows[1]!.textContent).toContain("Todavía no empieza");
    const dificiles = screen.getByRole("region", { name: "Ejercicios con menos aciertos" });
    expect(within(dificiles).getAllByRole("row")[1]!.textContent).toContain("20 %");
    expect(screen.getByRole("region", { name: "Avance por lección" }).textContent).toContain("20 %");
    expect(api.analytics).toHaveBeenLastCalledWith("", 30);

    fireEvent.change(screen.getByLabelText("Grupo"), { target: { value: "t1" } });
    await waitFor(() => expect(api.analytics).toHaveBeenLastCalledWith("t1", 30));
  });

  it("explica el error del servidor en lugar de quedarse cargando", async () => {
    api.analytics.mockRejectedValue(new Error("El servidor no tiene configurada la clave administrativa (SUPABASE_SECRET_KEY)."));
    render(<GroupAnalytics />);
    expect((await screen.findByRole("alert")).textContent).toContain("SUPABASE_SECRET_KEY");
  });
});

describe("revisión de evidencias", () => {
  const item = {
    id: "e1",
    owner_id: A,
    kind: "foto",
    storage_path: `${A}/x.jpg`,
    caption: "Mi puente H",
    lesson_id: null,
    created_at: recent,
    student: "Ana Ejemplo",
    url: "https://firmada.test/x.jpg",
    review: null,
  };

  it("pide todos los criterios y envía la revisión con su comentario", async () => {
    api.evidence.mockResolvedValue([item]);
    api.review.mockResolvedValue({ ok: true });
    render(<EvidenceReview />);
    fireEvent.click(await screen.findByRole("button", { name: "Revisar" }));
    const dialog = screen.getByRole("dialog");
    for (const [criterion, level] of [
      ["Funcionamiento", "Logrado"],
      ["Proceso", "En desarrollo"],
      ["Explicación", "Logrado"],
      ["Seguridad y orden", "Destacado"],
    ] as const) {
      const group = within(dialog).getByRole("group", { name: criterion });
      fireEvent.click(within(group).getByRole("radio", { name: new RegExp(level) }));
    }
    expect(dialog.textContent).toContain("Nivel global: 3 · Logrado");
    fireEvent.change(within(dialog).getByLabelText(/Comentario/), { target: { value: "Mide la corriente antes de conectar el motor." } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Guardar revisión" }));
    await waitFor(() =>
      expect(api.review).toHaveBeenCalledWith("e1", { funcionamiento: 3, proceso: 2, explicacion: 3, seguridad: 4 }, "Mide la corriente antes de conectar el motor."),
    );
  });

  it("sin evidencias dice de dónde llegan", async () => {
    api.evidence.mockResolvedValue([]);
    render(<EvidenceReview />);
    expect((await screen.findByText(/todavía no suben evidencias/)).textContent).toContain("Mis proyectos");
  });
});

describe("historial del alumno", () => {
  it("lista cada intento con su resultado, del más reciente al más antiguo", () => {
    const events = [
      { ...attempt(A, false), client_at: "2026-12-10T10:00:00Z" },
      { ...attempt(A, true), client_at: "2026-12-10T10:05:00Z" },
      { ...attempt(B, true), client_at: "2026-12-10T10:06:00Z" },
    ];
    render(<StudentHistory events={events} studentId={A} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]!.textContent).toContain("correcto");
    expect(items[1]!.textContent).toContain("incorrecto");
  });
});
