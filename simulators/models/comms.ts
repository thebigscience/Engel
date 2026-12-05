/**
 * Comunicación digital y compatibilidad eléctrica: tramas UART, I²C y SPI construidas bit a
 * bit según cada protocolo, niveles lógicos y ruido. Los dibujos son las señales que genera
 * el algoritmo, no imágenes.
 */
import { gaussian, mulberry32 } from "../random";
import { defineModel, flag, out, type Model, type Point, type SeriesSpec } from "./types";

const bitsLsbFirst = (byte: number) => Array.from({ length: 8 }, (_, i) => (byte >> i) & 1);
const bitsMsbFirst = (byte: number) => Array.from({ length: 8 }, (_, i) => (byte >> (7 - i)) & 1);

function stepSeries(id: string, label: string, levels: number[], offset: number, xUnit: string, scale = 1): SeriesSpec {
  const pts: Point[] = [];
  levels.forEach((l, i) => {
    pts.push({ x: i * scale, y: l + offset }, { x: (i + 1) * scale, y: l + offset });
  });
  return { id, label, xLabel: "tiempo", xUnit, yLabel: "nivel", yUnit: "", points: pts, step: true };
}

export const uartFrame = defineModel({
  id: "uart-frame",
  title: "UART: una trama serie asíncrona (8N1)",
  visual: "plot",
  params: [
    { id: "byte", label: "Byte a enviar", unit: "", min: 0, max: 255, step: 1, value: 65 },
    { id: "baud", label: "Velocidad", unit: "baudios", min: 9600, max: 115200, step: 9600, value: 9600, choices: [9600, 19200, 57600, 115200].map((v) => ({ value: v, label: `${v}` })) },
    { id: "parity", label: "Paridad", unit: "", min: 0, max: 2, step: 1, value: 0, choices: [{ value: 0, label: "Sin paridad (8N1)" }, { value: 1, label: "Par (8E1)" }, { value: 2, label: "Impar (8O1)" }] },
  ],
  formula: ["reposo en HIGH; bit de inicio = LOW", "8 bits de datos, el menos significativo primero", "bit de paro = HIGH", "tiempo por bit = 1 / baudios"],
  assumptions: "Ambos lados usan la misma velocidad; si difieren más de unos pocos por ciento, se leen bits equivocados.",
  compute: ({ byte, baud, parity }) => {
    const data = bitsLsbFirst(byte);
    const ones = data.reduce((a, b) => a + b, 0);
    const pbit = parity === 1 ? ones % 2 : parity === 2 ? 1 - (ones % 2) : null;
    const levels = [1, 0, ...data, ...(pbit === null ? [] : [pbit]), 1, 1];
    const bitUs = 1e6 / baud;
    const frameBits = levels.length - 2;
    const char = byte >= 32 && byte < 127 ? String.fromCharCode(byte) : "·";
    return {
      outputs: [
        { id: "char", label: "Carácter ASCII", unit: "", value: byte, text: `'${char}'` },
        out("bits", "Bits por trama", "", frameBits, 0),
        out("bitUs", "Duración de un bit", "µs", bitUs, 2),
        out("rate", "Bytes por segundo (máx.)", "B/s", baud / frameBits, 0),
        { id: "seq", label: "Bits en el cable", unit: "", value: 0, text: levels.slice(1, -1).join(" ") },
      ],
      series: [stepSeries("tx", "TX", levels, 0, "bits")],
    };
  },
});

export const i2cFrame = defineModel({
  id: "i2c-frame",
  title: "I²C: dirección, lectura/escritura y ACK",
  visual: "plot",
  params: [
    { id: "addr", label: "Dirección de 7 bits", unit: "hex", min: 8, max: 119, step: 1, value: 41 },
    { id: "rw", label: "Operación", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Escribir (R/W = 0)" }, { value: 1, label: "Leer (R/W = 1)" }] },
    { id: "present", label: "¿Hay un dispositivo con esa dirección?", unit: "", min: 0, max: 1, step: 1, value: 1, choices: [{ value: 1, label: "Sí: responde ACK" }, { value: 0, label: "No: queda NACK" }] },
  ],
  formula: ["START: SDA baja mientras SCL está en alto", "7 bits de dirección (MSB primero) + bit R/W", "ACK: el esclavo baja SDA en el 9.º pulso", "STOP: SDA sube mientras SCL está en alto"],
  assumptions: "Solo la fase de dirección. Las líneas son de drenaje abierto con resistencias pull-up: el alto lo da la resistencia. 41 = 0x29 es la dirección del TCS34725 (biblioteca).",
  compute: ({ addr, rw, present }) => {
    const bits = [...bitsMsbFirst(addr).slice(1), rw];
    const ack = present ? 0 : 1;
    const sda = [1, 0, ...bits, ack, 0, 1];
    const sclWave: number[] = [];
    const sdaWave: number[] = [];
    sda.forEach((b, i) => {
      if (i === 0 || i === 1 || i >= sda.length - 1) {
        sclWave.push(1, 1);
      } else {
        sclWave.push(0, 1);
      }
      sdaWave.push(b, b);
    });
    const byte = (addr << 1) | rw;
    return {
      outputs: [
        { id: "hex", label: "Dirección", unit: "", value: addr, text: `0x${addr.toString(16).toUpperCase().padStart(2, "0")}` },
        { id: "first", label: "Primer byte en el bus", unit: "", value: byte, text: `0x${byte.toString(16).toUpperCase().padStart(2, "0")} = ${byte.toString(2).padStart(8, "0")}` },
        flag("ack", "Respuesta", Boolean(present), "ACK (alguien contestó)", "NACK (nadie en esa dirección)"),
      ],
      series: [stepSeries("scl", "SCL", sclWave, 1.6, "medio bit"), stepSeries("sda", "SDA", sdaWave, 0, "medio bit")],
      status: present ? "ok" : "warn",
    };
  },
});

export const spiFrame = defineModel({
  id: "spi-frame",
  title: "SPI: reloj, MOSI, MISO y selección",
  visual: "plot",
  params: [
    { id: "mosi", label: "Byte que envía el maestro (MOSI)", unit: "", min: 0, max: 255, step: 1, value: 154 },
    { id: "miso", label: "Byte que responde el esclavo (MISO)", unit: "", min: 0, max: 255, step: 1, value: 60 },
    { id: "f", label: "Frecuencia del reloj", unit: "MHz", min: 0.5, max: 8, step: 0.5, value: 1 },
  ],
  formula: ["CS en LOW selecciona al esclavo", "en cada pulso de SCK se envía un bit en cada sentido (full dúplex)", "modo 0: se lee en el flanco de subida, MSB primero"],
  assumptions: "Modo SPI 0 y MSB primero; otros dispositivos usan otros modos (revisa su hoja).",
  compute: ({ mosi, miso, f }) => {
    const mo = bitsMsbFirst(mosi);
    const mi = bitsMsbFirst(miso);
    const cs = [1, ...mo.flatMap(() => [0, 0]), 1];
    const sck = [0, ...mo.flatMap(() => [0, 1]), 0];
    const mosiW = [0, ...mo.flatMap((b) => [b, b]), 0];
    const misoW = [0, ...mi.flatMap((b) => [b, b]), 0];
    return {
      outputs: [out("t", "Duración de 8 bits", "µs", 8 / f, 2), out("rate", "Velocidad", "kB/s", (f * 1e6) / 8 / 1000, 0)],
      series: [stepSeries("cs", "CS", cs, 4.8, "medio bit"), stepSeries("sck", "SCK", sck, 3.2, "medio bit"), stepSeries("mosi", "MOSI", mosiW, 1.6, "medio bit"), stepSeries("miso", "MISO", misoW, 0, "medio bit")],
    };
  },
});

export const logicLevels = defineModel({
  id: "logic-levels",
  title: "Niveles lógicos entre 3.3 V y 5 V",
  visual: "bars",
  params: [
    { id: "voh", label: "Alto que entrega la salida (VOH)", unit: "V", min: 2.4, max: 5, step: 0.1, value: 3.3 },
    { id: "vih", label: "Alto mínimo que exige la entrada (VIH)", unit: "V", min: 1.5, max: 4, step: 0.1, value: 3.5 },
    { id: "vmax", label: "Máximo que tolera la entrada", unit: "V", min: 3, max: 6, step: 0.1, value: 5.5 },
  ],
  formula: ["compatible si VOH ≥ VIH (el alto se reconoce)", "y VOH ≤ máximo de la entrada (no se daña)", "margen = VOH − VIH"],
  assumptions: "Ejemplo inicial: salida de 3.3 V hacia una entrada que pide 0.7·5 V = 3.5 V (como las entradas del TB6612FNG alimentado a 5 V, según la biblioteca). Los valores reales salen de cada hoja de datos.",
  compute: ({ voh, vih, vmax }) => {
    const recog = voh >= vih;
    const safe = voh <= vmax;
    return { outputs: [out("margin", "Margen de alto", "V", voh - vih, 2), flag("recog", "¿Se reconoce el alto?", recog, "Sí", "No"), flag("safe", "¿Es seguro para la entrada?", safe, "Sí", "No: la daña")], status: recog && safe ? "ok" : "bad" };
  },
});

export const noisySignal = defineModel({
  id: "noise-signal",
  title: "Ruido eléctrico en una lectura",
  visual: "plot",
  params: [
    { id: "motor", label: "Ruido de los motores", unit: "mV", min: 0, max: 400, step: 10, value: 150 },
    { id: "cap", label: "Capacitor de desacoplo", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Sin capacitor" }, { value: 1, label: "Con capacitor cerca del sensor" }] },
    { id: "twist", label: "Cables", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Sueltos y largos" }, { value: 1, label: "Cortos y trenzados con GND" }] },
  ],
  formula: ["lectura = señal + ruido", "cada medida de mitigación divide el ruido acoplado (factores ilustrativos: capacitor ÷4, cableado ÷2)"],
  assumptions: "Datos simulados (semilla fija) con ruido gaussiano y picos a la frecuencia del PWM. Los factores de reducción son ilustrativos: dependen del circuito real.",
  compute: ({ motor, cap, twist }) => {
    const rnd = mulberry32(13);
    const factor = (cap ? 0.25 : 1) * (twist ? 0.5 : 1);
    const pts: Point[] = [];
    let maxDev = 0;
    for (let i = 0; i < 200; i++) {
      const spike = i % 20 === 0 ? 3 : 1;
      const n = (motor / 1000) * factor * gaussian(rnd, 1) * spike;
      maxDev = Math.max(maxDev, Math.abs(n));
      pts.push({ x: i, y: 2.5 + n });
    }
    const counts = Math.round((maxDev / 5) * 1023);
    return { outputs: [out("dev", "Desviación máxima", "mV", maxDev * 1000, 0), out("counts", "Equivale en el ADC a", "cuentas", counts, 0)], series: [{ id: "v", label: "lectura del sensor", xLabel: "muestra", xUnit: "", yLabel: "V", yUnit: "V", points: pts }], status: counts > 20 ? "bad" : counts > 5 ? "warn" : "ok" };
  },
});

export const COMMS_MODELS: Model[] = [uartFrame, i2cFrame, spiFrame, logicLevels, noisySignal];
