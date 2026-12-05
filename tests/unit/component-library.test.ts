import { fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import {
  COMPONENTS,
  TB6612_TRUTH_TABLE,
  getComponent,
  normalizeSearch,
  searchComponents,
  tb6612Row,
} from "@/content/components";
import { LAB_PAGES } from "@/content/lab-pages";
import { LESSONS } from "@/content/lessons";
import { LibraryBrowser } from "@/features/library/LibraryBrowser";

describe("Biblioteca: cada dato tiene fuente", () => {
  it("los ids son únicos y cada ficha tiene al menos una fuente https", () => {
    expect(new Set(COMPONENTS.map((c) => c.id)).size).toBe(COMPONENTS.length);
    for (const c of COMPONENTS) {
      expect(c.sources.length, c.id).toBeGreaterThan(0);
      for (const s of c.sources) {
        expect(s.url, `${c.id}/${s.id}`).toMatch(/^https:\/\//);
        expect(s.edition.trim(), `${c.id}/${s.id}`).not.toBe("");
        expect(s.short.trim(), `${c.id}/${s.id}`).not.toBe("");
      }
    }
  });

  it("cada especificación cita una fuente de su propia ficha y la sección", () => {
    for (const c of COMPONENTS) {
      const ids = new Set(c.sources.map((s) => s.id));
      expect(c.specs.length, c.id).toBeGreaterThan(0);
      for (const spec of c.specs) {
        expect(ids.has(spec.source), `${c.id}: ${spec.label}`).toBe(true);
        expect(spec.where.trim(), `${c.id}: ${spec.label}`).not.toBe("");
      }
      // Ninguna fuente queda sin usar.
      for (const id of ids) expect(c.specs.some((s) => s.source === id), `${c.id}: ${id}`).toBe(true);
    }
  });

  it("cada ficha tiene señales, orden de pines explicado y precauciones", () => {
    for (const c of COMPONENTS) {
      expect(c.signals.length, c.id).toBeGreaterThan(0);
      expect(c.pinOrder.length, c.id).toBeGreaterThan(20);
      expect(c.cautions.length, c.id).toBeGreaterThan(0);
    }
  });

  it("los enlaces relacionados apuntan a laboratorios, lecciones o herramientas que existen", () => {
    const labs = new Set(LAB_PAGES.map((p) => `/labs/${p.id}`));
    const lessons = new Set(LESSONS.map((l) => `/lecciones/${l.id}`));
    const tools = new Set(["/robots"]);
    for (const c of COMPONENTS) {
      for (const r of c.related) expect(labs.has(r.href) || lessons.has(r.href) || tools.has(r.href), `${c.id} → ${r.href}`).toBe(true);
    }
  });

  it("los datos clave coinciden con lo leído en las hojas", () => {
    const value = (id: string, label: string) => getComponent(id)?.specs.find((s) => s.label === label)?.value;
    expect(value("hc-sr04", "Rango")).toBe("2 cm a 400 cm");
    expect(value("arduino-uno-r3", "Corriente DC por pin de E/S")).toBe("20 mA");
    expect(value("tcs34725", "Dirección I²C")).toBe("0x29");
    expect(value("tcrt5000", "Emisor: corriente directa máx.")).toBe("60 mA");
    expect(value("esp32-wroom-32", "Alimentación del módulo")).toBe("3,0–3,6 V");
  });
});

describe("Biblioteca: búsqueda", () => {
  it("sin consulta devuelve todo", () => {
    expect(searchComponents("")).toHaveLength(COMPONENTS.length);
    expect(searchComponents("   ")).toHaveLength(COMPONENTS.length);
  });

  it("ignora acentos y mayúsculas", () => {
    expect(normalizeSearch("Ultrasónico")).toBe("ultrasonico");
    expect(searchComponents("ULTRASONICO").map((c) => c.id)).toEqual(["hc-sr04"]);
  });

  it("encuentra por nombre de señal", () => {
    expect(searchComponents("sda").map((c) => c.id)).toEqual(["tcs34725"]);
    expect(searchComponents("PWMA").map((c) => c.id)).toEqual(["tb6612fng"]);
  });

  it("todas las palabras deben coincidir", () => {
    expect(searchComponents("motor puente").map((c) => c.id)).toEqual(["tb6612fng"]);
    expect(searchComponents("motor ultrasonico")).toEqual([]);
  });

  it("filtra por tipo", () => {
    expect(searchComponents("", "placa").map((c) => c.id)).toEqual(["arduino-uno-r3", "esp32-wroom-32"]);
    expect(searchComponents("i2c", "potencia")).toEqual([]);
  });
});

describe("TB6612FNG: tabla de verdad", () => {
  const levels = ["H", "L"] as const;

  it("ninguna combinación de entradas coincide con dos filas", () => {
    for (const a of levels)
      for (const b of levels)
        for (const p of levels)
          for (const s of levels) {
            const matches = TB6612_TRUTH_TABLE.filter(
              (r) =>
                (r.in1 === "X" || r.in1 === a) && (r.in2 === "X" || r.in2 === b) && (r.pwm === "X" || r.pwm === p) && r.stby === s,
            );
            expect(matches.length, `${a}${b}${p}${s}`).toBeLessThanOrEqual(1);
          }
  });

  it("la única combinación que la hoja no lista es IN1 = IN2 = L con PWM = L", () => {
    const missing: string[] = [];
    for (const a of levels)
      for (const b of levels)
        for (const p of levels)
          for (const s of levels) if (!tb6612Row(a, b, p, s)) missing.push(`${a}${b}${p}${s}`);
    expect(missing).toEqual(["LLLH"]);
  });

  it("sentido, freno, paro y standby", () => {
    expect(tb6612Row("H", "L", "H", "H")?.mode).toBe("Horario (CW)");
    expect(tb6612Row("L", "H", "H", "H")?.mode).toBe("Antihorario (CCW)");
    expect(tb6612Row("H", "L", "L", "H")?.mode).toBe("Freno corto");
    expect(tb6612Row("L", "L", "H", "H")).toMatchObject({ out1: "OFF", out2: "OFF" });
    expect(tb6612Row("H", "L", "H", "L")?.mode).toBe("Standby");
  });
});

describe("Biblioteca: listado interactivo", () => {
  it("filtra al escribir, muestra el estado vacío y lo restablece", () => {
    render(createElement(LibraryBrowser));
    expect(screen.getByText(`${COMPONENTS.length} fichas`)).toBeInTheDocument();
    const input = screen.getByLabelText("Buscar componente");
    fireEvent.change(input, { target: { value: "echo" } });
    expect(screen.getByText(`1 de ${COMPONENTS.length} fichas`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "HC-SR04" })).toHaveAttribute("href", "/biblioteca/hc-sr04");
    fireEvent.change(input, { target: { value: "xyz" } });
    expect(screen.getByText("Ninguna ficha coincide")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver todas las fichas" }));
    expect(screen.getByText(`${COMPONENTS.length} fichas`)).toBeInTheDocument();
  });

  it("el filtro de tipo queda marcado con aria-pressed", () => {
    render(createElement(LibraryBrowser));
    const sensores = screen.getByRole("button", { name: "Sensores" });
    fireEvent.click(sensores);
    expect(sensores).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(`3 de ${COMPONENTS.length} fichas`)).toBeInTheDocument();
  });
});

describe("PWM del UNO: biblioteca y lección dicen lo mismo", () => {
  const spec = (label: string) => getComponent("arduino-uno-r3")!.specs.find((s) => s.label === label)!;

  it("las frecuencias salen de la configuración del núcleo (16 MHz, divisor 64)", () => {
    const fast = 16e6 / (64 * 256);
    expect(fast).toBeCloseTo(976.6, 1);
    // Fase correcta: el contador sube y baja; el periodo casi se duplica.
    expect(fast / 2).toBeGreaterThan(480);
    expect(fast / 2).toBeLessThan(500);
    expect(spec("Frecuencia del PWM").value).toBe("≈ 977 Hz en D5 y D6; ≈ 490 Hz en D3, D9, D10 y D11");
    expect(getComponent("arduino-uno-r3")!.notStated.join(" ")).not.toMatch(/PWM/);
  });

  it("la lección eng-pwm usa los mismos pines y frecuencias y cita sus fuentes", () => {
    const lesson = LESSONS.find((l) => l.id === "eng-pwm")!;
    const callout = lesson.steps.flatMap((s) => s.blocks).find((b) => b.id === "co-pines") as { body: string };
    expect(callout.body).toContain("D3, D5, D6, D9, D10 y D11");
    expect(callout.body).toContain("≈ 977 Hz");
    expect(callout.body).toContain("f ≈ 490 Hz");
    expect(callout.body).not.toContain("980 Hz");
    const urls = lesson.references.map((r) => r.url).filter(Boolean);
    expect(urls).toContain("https://github.com/arduino/ArduinoCore-avr/blob/master/cores/arduino/wiring.c");
    expect(urls).toContain("https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf");
  });
});
