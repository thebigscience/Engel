import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LedSimulator } from "@/features/lesson/LedSimulator";

function current() {
  return screen.getByTestId("readout-current").textContent;
}

describe("LedSimulator (técnico)", () => {
  it("calcula 13.64 mA con 5 V y 220 Ω", () => {
    render(<LedSimulator audience="tecnico" />);
    fireEvent.change(screen.getByLabelText("Valor exacto (V)"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Resistencia R (Ω)"), { target: { value: "220" } });
    expect(current()).toBe("13.64 mA");
    expect(screen.getByTestId("readout-state")).toHaveTextContent("Encendido");
    expect(screen.queryByTestId("overcurrent-warning")).toBeNull();
  });

  it("muestra 0 mA por debajo de Vf", () => {
    render(<LedSimulator audience="tecnico" />);
    fireEvent.change(screen.getByLabelText("Valor exacto (V)"), { target: { value: "1.5" } });
    expect(current()).toBe("0.00 mA");
    expect(screen.getByTestId("readout-state")).toHaveTextContent("Apagado");
    expect(screen.getByTestId("circuit-diagram")).toHaveAttribute("data-led-state", "off");
  });

  it("advierte sobrecorriente y el reset restablece valores", () => {
    render(<LedSimulator audience="tecnico" />);
    fireEvent.change(screen.getByLabelText("Valor exacto (V)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "100 Ω" }));
    expect(current()).toBe("70.00 mA");
    expect(screen.getByRole("alert")).toHaveTextContent(/supera el límite supuesto de 20 mA/);
    expect(screen.getByRole("button", { name: "100 Ω" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Restablecer valores" }));
    expect(current()).toBe("3.00 mA");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rechaza R no positiva y voltaje fuera de rango con mensajes accesibles", () => {
    render(<LedSimulator audience="tecnico" />);
    const r = screen.getByLabelText("Resistencia R (Ω)");
    fireEvent.change(r, { target: { value: "0" } });
    expect(r).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("La resistencia debe ser mayor que 0 Ω.")).toBeInTheDocument();
    expect(current()).toBe("—");

    const v = screen.getByLabelText("Valor exacto (V)");
    fireEvent.change(r, { target: { value: "220" } });
    fireEvent.change(v, { target: { value: "12" } });
    expect(v).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("El voltaje debe estar entre 0 y 9 V.")).toBeInTheDocument();
  });

  it("el deslizador de voltaje está etiquetado y limitado a 0–9 V", () => {
    render(<LedSimulator audience="tecnico" />);
    const slider = screen.getByRole("slider", { name: /Voltaje de la fuente/ });
    expect(slider).toHaveAttribute("min", "0");
    expect(slider).toHaveAttribute("max", "9");
    fireEvent.change(slider, { target: { value: "7" } });
    expect(current()).toBe("5.00 mA"); // (7 − 2) / 1000 Ω
  });
});

describe("LedSimulator (Kids)", () => {
  it("usa presets de resistencia y texto adaptado", () => {
    render(<LedSimulator audience="kids" />);
    const group = screen.getByRole("group", { name: "Elige una resistencia" });
    fireEvent.click(within(group).getByRole("button", { name: "100 Ω" }));
    fireEvent.change(screen.getByRole("slider", { name: /Fuerza de la pila/ }), { target: { value: "9" } });
    expect(screen.getByTestId("readout-state")).toHaveTextContent("¡Demasiada corriente!");
    expect(screen.getByRole("alert")).toHaveTextContent("¡Cuidado!");
    expect(screen.queryByLabelText("Resistencia R (Ω)")).toBeNull();
  });
});
