/**
 * Afirmaciones técnicas de las actividades de clasificación y diagramas (content/activities).
 *
 * Estas actividades no calculan nada: su fundamento son datos de hojas de datos y propiedades
 * de materiales. Aquí cada dato que el alumno lee se contrasta con el valor de la fuente citada
 * (transcrito abajo con su origen) o con la aritmética que lo produce. Las actividades puramente
 * conceptuales (qué es un robot, requisitos, símbolos) no tienen cantidades y no están aquí:
 * siguen pendientes de revisión de un especialista.
 */
import { describe, expect, it } from "vitest";
import { defaults, type Model } from "@/simulators/models";
import { getModel } from "@/lib/lessons/model-registry";

function model(id: string): Model {
  const m = getModel(id);
  if (!m) throw new Error(`Actividad inexistente: ${id}`);
  return m;
}

/** Todo el texto que ve el alumno: enunciado, nota, partes con su descripción y elementos. */
function text(id: string): string {
  const m = model(id);
  const parts: string[] = [...m.formula, m.assumptions];
  for (const p of m.params) parts.push(p.label, ...(p.choices ?? []).map((c) => c.label));
  if (m.visual === "diagram") {
    const n = m.params.find((p) => p.id === "part")!.max + 1;
    for (let i = 0; i < n; i++) parts.push(String(m.compute({ ...defaults(m), part: i }).outputs.find((o) => o.id === "desc")!.text));
  } else {
    // el porqué de cada elemento aparece cuando todos están colocados
    parts.push(String(m.compute(Object.fromEntries(m.params.map((p) => [p.id, 0]))).draw!.why));
  }
  return parts.join("\n");
}

/** Grupo correcto de cada elemento de un clasificador, deducido de la propia calificación. */
function sorted(id: string): Record<string, string> {
  const m = model(id);
  const res: Record<string, string> = {};
  const base = Object.fromEntries(m.params.map((p) => [p.id, -1]));
  for (const p of m.params) {
    for (const c of p.choices!) {
      const r = m.compute({ ...base, [p.id]: c.value });
      if (r.outputs.find((o) => o.id === "correct")!.value === 1) res[p.label] = c.label;
    }
  }
  return res;
}

const has = (id: string, ...snippets: string[]) => {
  const t = text(id);
  for (const s of snippets) expect(t, `${id} debe decir «${s}»`).toContain(s);
};

// --- Fuentes -------------------------------------------------------------------------------
// Arduino UNO R3, ficha técnica oficial (docs.arduino.cc): 14 E/S digitales (6 PWM),
// 6 entradas analógicas, ADC de 10 bits, 16 MHz, entrada recomendada 7–12 V.
const UNO = { digital: 14, pwm: 6, analog: 6, adcBits: 10, mhz: 16, vin: [7, 12] };
// ATmega328P, hoja de datos de Microchip: Flash 32 KB, SRAM 2 KB, EEPROM 1 KB; pull-up interno
// RPU de 20 a 50 kΩ.
const M328P = { flashKB: 32, sramKB: 2, eepromKB: 1, rpu: [20, 50] };
// TB6612FNG, hoja de datos de Toshiba: VM máx. absoluto 15 V, recomendado 4.5–13.5 V;
// VCC 2.7–5.5 V; Iout 1.2 A promedio / 3.2 A pico; Ron (alto + bajo) típica 0.5 Ω.
const TB = { vmAbs: 15, vm: [4.5, 13.5], vcc: [2.7, 5.5], iAvg: 1.2, iPeak: 3.2, ron: 0.5 };
// L298, hoja de datos de STMicroelectronics: VS hasta 46 V; caída total VCEsat(H) + VCEsat(L)
// a 1 A de 1.80 V (típ.) a 3.2 V (máx.).
const L298 = { vs: 46, drop1A: [1.8, 3.2] };
// TCRT5000, hoja de datos de Vishay: emisor de 950 nm. Límite del visible ≈ 780 nm (CIE).
const TCRT = { nm: 950, visibleMax: 780 };
// Raspberry Pi 4/5, documentación oficial: conector GPIO de 40 pines a 3.3 V, sin ADC.
const RPI = { pins: 40, logic: 3.3 };
// Resistividad a 20 °C (CRC Handbook of Chemistry and Physics), en Ω·m.
const RHO: Record<string, number> = {
  acero: 1.43e-7,
  cobre: 1.68e-8,
  aluminio: 2.65e-8,
  "cuproníquel (moneda)": 3.8e-7,
  hule: 1e13,
  "plástico (acrílico)": 1e14,
  "madera seca": 1e14,
  vidrio: 1e11,
};

describe("k-arduino-pins y e-mcu · Arduino UNO R3 y ATmega328P", () => {
  it("los números de pines coinciden con la ficha oficial", () => {
    has("k-arduino-pins", `${UNO.digital} E/S digitales`, `${UNO.pwm} con PWM`, `${UNO.analog} entradas analógicas de ${UNO.adcBits} bits`);
    has("k-arduino-pins", `Pines 0–${UNO.digital - 1}`, `A0–A${UNO.analog - 1}`, `Jack ${UNO.vin[0]}–${UNO.vin[1]} V`);
  });
  it("un ADC de 10 bits da 2¹⁰ = 1024 niveles: de 0 a 1023", () => {
    const top = 2 ** UNO.adcBits - 1;
    expect(top).toBe(1023);
    has("k-arduino-pins", `0 a ${top}`);
    has("e-mcu", `ADC ${UNO.adcBits} bits`, `0 a ${top}`);
  });
  it("memorias y reloj del ATmega328P", () => {
    has("e-mcu", `Flash ${M328P.flashKB} KB`, `SRAM ${M328P.sramKB} KB`, `EEPROM ${M328P.eepromKB} KB`, `${UNO.mhz} MHz`, "8 bits");
  });
  it("e-schematic: pull-up interno de 20 a 50 kΩ; con 10 kΩ externo el botón consume 5 V/10 kΩ = 0.5 mA", () => {
    has("e-schematic", `${M328P.rpu[0]} a ${M328P.rpu[1]} kΩ`, "R 10 kΩ", "VCC 5 V");
    expect(5 / 10e3).toBeCloseTo(0.5e-3, 12);
  });
});

describe("k-tb6612 y e-driver-compare · drivers de motor", () => {
  it("rangos del TB6612FNG", () => {
    has("k-tb6612", `hasta ${TB.vm[1]} V`, `${TB.vcc[0]} a ${TB.vcc[1]} V`, `VM ≤ ${TB.vmAbs} V absoluto`, `${TB.vm[0]}–${TB.vm[1]} V recomendado`);
  });
  it("cada dato del comparador está en el driver correcto", () => {
    const s = sorted("e-driver-compare");
    expect(s[`Usa MOSFET con ≈${TB.ron} Ω en conducción (alto + bajo)`]).toBe("TB6612FNG");
    expect(s[`Voltaje de motor de hasta ${L298.vs} V`]).toBe("L298N");
    expect(s[`Voltaje de motor recomendado de ${TB.vm[0]} a ${TB.vm[1]} V`]).toBe("TB6612FNG");
    expect(s[`${TB.iAvg} A promedio y ${TB.iPeak} A pico por canal`]).toBe("TB6612FNG");
    expect(s[`Pierde de ${L298.drop1A[0]} a ${L298.drop1A[1]} V a 1 A en los transistores`]).toBe("L298N");
  });
  it("calor a 1 A: L298 1.8–3.2 W (P = V·I) frente a 0.5 W del TB6612 (P = I²·R)", () => {
    // el texto dice «2 a 3 W por puente»: dentro del intervalo de la hoja de datos
    expect(L298.drop1A[0]! * 1).toBeLessThanOrEqual(2);
    expect(L298.drop1A[1]! * 1).toBeGreaterThanOrEqual(3);
    expect(1 ** 2 * TB.ron).toBeCloseTo(0.5, 12);
    has("e-driver-compare", "2 a 3 W por puente");
  });
});

describe("k-tcrt · sensor de reflexión", () => {
  it("emite a 950 nm: infrarrojo, fuera del visible (> 780 nm)", () => {
    has("k-tcrt", `${TCRT.nm} nm`, "invisible");
    expect(TCRT.nm).toBeGreaterThan(TCRT.visibleMax);
  });
});

describe("e-rpi y e-mcu-vs-pc · computadora de placa", () => {
  it("GPIO de 40 pines a 3.3 V, sin ADC", () => {
    has("e-rpi", `GPIO ${RPI.pins} pines`, `${RPI.logic} V`, "No tiene ADC");
  });
  it("el ADC integrado se clasifica en el microcontrolador, coherente con lo anterior", () => {
    const s = sorted("e-mcu-vs-pc");
    expect(s["Tiene ADC integrado para sensores analógicos"]).toBe("Microcontrolador (Arduino, ESP32)");
    expect(s["Ejecuta Linux con varios programas a la vez"]).toBe("Computadora (Raspberry Pi)");
  });
});

describe("k-breadboard · protoboard de 830 puntos", () => {
  it("63 columnas × 10 agujeros + 4 rieles × 50 = 830", () => {
    expect(63 * 10 + 4 * 50).toBe(830);
    has("k-breadboard", "830 puntos", "5 agujeros");
  });
});

describe("k-conductors · conductores y aislantes por su resistividad", () => {
  // conductor: ρ < 10⁻⁵ Ω·m (metales); aislante: ρ > 10⁶ Ω·m
  const material: Record<string, string> = {
    "Clip de metal": "acero",
    "Goma de borrar": "hule",
    "Papel aluminio": "aluminio",
    "Regla de plástico": "plástico (acrílico)",
    Moneda: "cuproníquel (moneda)",
    "Palito de madera seco": "madera seca",
    "Cable de cobre pelado": "cobre",
    "Vaso de vidrio": "vidrio",
  };
  it("cada objeto está en el grupo que dicta la resistividad de su material", () => {
    const s = sorted("k-conductors");
    expect(Object.keys(s).sort()).toEqual(Object.keys(material).sort());
    for (const [obj, mat] of Object.entries(material)) {
      const rho = RHO[mat]!;
      expect(rho < 1e-5 || rho > 1e6).toBe(true);
      expect(s[obj], obj).toBe(rho < 1e-5 ? "Conductor" : "Aislante");
    }
  });
});

describe("k-data-types · tipo de cada valor", () => {
  const infer = (label: string) => {
    const v = label.split(": ").at(-1)!.split("?").at(-1)!.trim().replace(/ (cm|°C)$/, "");
    if (/^(sí|no)$/.test(v)) return "Verdadero o falso";
    if (/^-?\d+$/.test(v)) return "Entero";
    if (/^-?\d+\.\d+$/.test(v)) return "Con decimales";
    return "Texto";
  };
  it("la regla de tipos coincide con la clasificación", () => {
    const s = sorted("k-data-types");
    expect(Object.keys(s).length).toBe(7);
    for (const [label, cat] of Object.entries(s)) expect(cat, label).toBe(infer(label));
  });
});

describe("k-safety · temperaturas del cautín", () => {
  it("«más de 300 °C»: por encima de la fusión de la soldadura (Sn63Pb37 183 °C; SAC305 217–220 °C)", () => {
    has("k-safety", "más de 300 °C");
    expect(300).toBeGreaterThan(220);
    const s = sorted("k-safety");
    expect(s["Tocar la punta del cautín"]).toBe("Riesgo: avisa a un adulto");
    expect(s["Unir con un cable los dos polos de la batería"]).toBe("Riesgo: avisa a un adulto");
  });
});

describe("e-scope · punta ×10", () => {
  it("9 MΩ en la punta con 1 MΩ de entrada: 1 MΩ/(9 MΩ + 1 MΩ) = 1/10", () => {
    expect(1e6 / (9e6 + 1e6)).toBeCloseTo(0.1, 12);
    has("e-scope", "Divide la señal entre 10");
  });
});

describe("e-drawing · cotas, escala y tolerancia", () => {
  it("Ø3 ±0.1 admite de 2.9 a 3.1 mm; escala 1:2 dibuja la mitad", () => {
    expect(3 - 0.1).toBeCloseTo(2.9, 12);
    expect(3 + 0.1).toBeCloseTo(3.1, 12);
    has("e-drawing", "Ø3 ±0.1", "entre 2.9 y 3.1 mm", "Escala 1:2", "mitad");
  });
});
