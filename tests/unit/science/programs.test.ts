/**
 * Referencia de los trazados de programas (simulators/models/programs.ts).
 *
 * Cada esperado sale de ejecutar a mano el código que ve el estudiante, con la semántica de
 * Arduino C++ (int de 16 bits, división entera que trunca), Python o Git. Los resultados solo
 * existen al terminar, así que se pide un paso mayor que el último.
 */
import { describe, expect, it } from "vitest";
import { run, txt as txtAt, val as valAt } from "./ref";

const END = { step: 400 };
const val = (id: string, p: Record<string, number>, out: string) => valAt(id, { ...p, ...END }, out);
const txt = (id: string, p: Record<string, number>, out: string) => txtAt(id, { ...p, ...END }, out);
const consoleOf = (id: string, p: Record<string, number>) => String(run(id, { ...p, ...END }).draw!.console);

describe("todos los trazados terminan dentro del deslizador de 120 pasos", () => {
  it("el peor caso de cada programa cabe", () => {
    // Peores casos medidos sobre la rejilla de entradas; el mayor es caminos(3, 3): 39 llamadas × 2 pasos.
    for (const [id, p] of [
      ["prog-recursion", { f: 3, c: 3 }],
      ["prog-loops", { N: 5, d0: 40 }],
      ["prog-serial", { drop: -1 }],
    ] as const) {
      expect(val(id, p, "steps")).toBeLessThanOrEqual(120);
      expect(val(id, p, "done")).toBe(1);
    }
  });
  it("antes de terminar los resultados no tienen valor", () => {
    expect(Number.isNaN(valAt("prog-recursion", { f: 2, c: 2, step: 3 }, "total"))).toBe(true);
  });
});

describe("prog-sequence · instrucciones en orden", () => {
  it("avanzar 2 al este, girar a la izquierda, 1 al norte, girar a la derecha y avanzar fin al este", () => {
    expect(val("prog-sequence", { fin: 1 }, "x")).toBe(3); // 2 + 1
    expect(val("prog-sequence", { fin: 1 }, "y")).toBe(1);
    expect(val("prog-sequence", { fin: 4 }, "x")).toBe(6);
    expect(val("prog-sequence", { fin: 0 }, "x")).toBe(2);
  });
});

describe("prog-variables · tipos de Arduino", () => {
  it("int, float y división entera", () => {
    expect(val("prog-variables", { v0: 100, lectura: 511 }, "velocidad")).toBe(150);
    expect(val("prog-variables", { v0: 100, lectura: 511 }, "voltaje")).toBeCloseTo(2.497556, 5); // 511·5/1023
    expect(val("prog-variables", { v0: 100, lectura: 511 }, "mitad")).toBe(255); // 511/2 = 255.5 → 255
    expect(val("prog-variables", { v0: 100, lectura: 1023 }, "voltaje")).toBeCloseTo(5, 12);
  });
  it("min() limita a VEL_MAX = 255", () => {
    expect(val("prog-variables", { v0: 250 }, "limitada")).toBe(255); // 300 → 255
    expect(val("prog-variables", { v0: 100 }, "limitada")).toBe(150);
  });
});

describe("prog-conditionals · solo se ejecuta la primera rama verdadera", () => {
  it("lectura > umbral: enciende el LED (línea 4)", () => {
    expect(val("prog-conditionals", { lectura: 600, umbral: 500 }, "branch")).toBe(4);
    expect(val("prog-conditionals", { lectura: 600, umbral: 500 }, "led")).toBe(1);
  });
  it("entre umbral − 100 y umbral: imprime una vez", () => {
    expect(val("prog-conditionals", { lectura: 450, umbral: 500 }, "branch")).toBe(6);
    expect(val("prog-conditionals", { lectura: 450, umbral: 500 }, "printed")).toBe(1);
    expect(consoleOf("prog-conditionals", { lectura: 450, umbral: 500 })).toBe("cerca del borde");
  });
  it("igual al umbral no es mayor: no está en línea", () => {
    expect(val("prog-conditionals", { lectura: 500, umbral: 500 }, "led")).toBe(0);
    expect(val("prog-conditionals", { lectura: 400, umbral: 500 }, "branch")).toBe(8); // 400 > 400 es falso
  });
});

describe("prog-logic · tabla de verdad", () => {
  it("las cuatro combinaciones de sensores y la línea perdida", () => {
    expect(txt("prog-logic", { izq: 1, der: 1 }, "accion")).toBe("intersección");
    expect(txt("prog-logic", { izq: 1, der: 0 }, "accion")).toBe("girar izquierda");
    expect(txt("prog-logic", { izq: 0, der: 1 }, "accion")).toBe("girar derecha");
    expect(txt("prog-logic", { izq: 0, der: 0, perdida: 0 }, "accion")).toBe("recto");
    expect(txt("prog-logic", { izq: 0, der: 0, perdida: 1 }, "accion")).toBe("buscar línea");
    // con los dos sensores en negro gana && aunque la línea esté «perdida»
    expect(txt("prog-logic", { izq: 1, der: 1, perdida: 1 }, "accion")).toBe("intersección");
  });
});

describe("prog-loops · for y while", () => {
  it("for repite N veces; while resta 5 mientras distancia > 10", () => {
    // 25 → 20 → 15 → 10: tres avances, se detiene en 10
    expect(val("prog-loops", { N: 3, d0: 25 }, "parpadeos")).toBe(3);
    expect(val("prog-loops", { N: 3, d0: 25 }, "avances")).toBe(3);
    expect(val("prog-loops", { N: 3, d0: 25 }, "distancia")).toBe(10);
    // 23 → 18 → 13 → 8
    expect(val("prog-loops", { N: 0, d0: 23 }, "avances")).toBe(3);
    expect(val("prog-loops", { N: 0, d0: 23 }, "distancia")).toBe(8);
  });
  it("si la condición es falsa desde el principio, el cuerpo no se ejecuta", () => {
    expect(val("prog-loops", { N: 0, d0: 10 }, "parpadeos")).toBe(0);
    expect(val("prog-loops", { N: 0, d0: 10 }, "avances")).toBe(0);
  });
});

describe("prog-functions · parámetros, locales y globales", () => {
  it("corregir(e) = base − kp·e", () => {
    expect(val("prog-functions", { err: 4, kp: 5 }, "izq")).toBe(130); // 150 − 20
    expect(val("prog-functions", { err: 4, kp: 5 }, "der")).toBe(170); // 150 + 20
    expect(val("prog-functions", { err: 0, kp: 5 }, "izq")).toBe(150);
  });
  it("la pila muestra la llamada mientras está activa", () => {
    expect(run("prog-functions", { err: 4, kp: 5, step: 2 }).draw!.stack).toBe("loop()|corregir(4, 5)");
  });
});

describe("prog-arrays · máximo de cinco lecturas", () => {
  it("encuentra el índice del mayor", () => {
    expect(val("prog-arrays", { s0: 120, s1: 300, s2: 900, s3: 450, s4: 100 }, "indice")).toBe(2);
    expect(val("prog-arrays", { s0: 120, s1: 300, s2: 900, s3: 450, s4: 100 }, "maximo")).toBe(900);
  });
  it("con empate se queda el primero (usa > estricto)", () => {
    expect(val("prog-arrays", { s0: 700, s1: 700, s2: 0, s3: 0, s4: 0 }, "indice")).toBe(0);
  });
  it("si todas valen 0, maximo e indice no cambian", () => {
    expect(val("prog-arrays", { s0: 0, s1: 0, s2: 0, s3: 0, s4: 0 }, "indice")).toBe(0);
    expect(val("prog-arrays", { s0: 0, s1: 0, s2: 0, s3: 0, s4: 0 }, "maximo")).toBe(0);
  });
});

describe("prog-matrix · recorrer una matriz 3 × 4", () => {
  it("cuenta 9 celdas libres y lee mapa[fila][col]", () => {
    // paredes: (0,1), (1,1), (1,3) → 12 − 3 = 9
    expect(val("prog-matrix", { fila: 0, col: 0 }, "libres")).toBe(9);
    expect(val("prog-matrix", { fila: 1, col: 3 }, "celda")).toBe(1);
    expect(val("prog-matrix", { fila: 2, col: 3 }, "celda")).toBe(0);
  });
});

describe("prog-recursion · caminos en una cuadrícula", () => {
  it("caminos(f, c) = C(f + c, f) y hace 2·C(f + c, f) − 1 llamadas", () => {
    expect(val("prog-recursion", { f: 2, c: 2 }, "total")).toBe(6);
    expect(val("prog-recursion", { f: 2, c: 2 }, "llamadas")).toBe(11);
    expect(val("prog-recursion", { f: 3, c: 3 }, "total")).toBe(20);
    expect(val("prog-recursion", { f: 3, c: 3 }, "llamadas")).toBe(39);
    expect(val("prog-recursion", { f: 3, c: 1 }, "total")).toBe(4);
  });
  it("caso base: una sola llamada", () => {
    expect(val("prog-recursion", { f: 0, c: 3 }, "total")).toBe(1);
    expect(val("prog-recursion", { f: 0, c: 3 }, "llamadas")).toBe(1);
  });
});

describe("prog-fsm · máquina de estados", () => {
  it("obstáculo, línea, sin línea, línea → SEGUIR con 4 transiciones", () => {
    // SEGUIR→EVADIR→SEGUIR→BUSCAR→SEGUIR
    expect(txt("prog-fsm", { seq: 0 }, "final")).toBe("SEGUIR");
    expect(val("prog-fsm", { seq: 0 }, "cambios")).toBe(4);
  });
  it("en BUSCAR un obstáculo no cambia el estado", () => {
    // SEGUIR→BUSCAR, (obstáculo: sigue BUSCAR), →SEGUIR
    expect(txt("prog-fsm", { seq: 1 }, "final")).toBe("SEGUIR");
    expect(val("prog-fsm", { seq: 1 }, "cambios")).toBe(2);
  });
  it("línea en SEGUIR no cambia nada; el obstáculo final lleva a EVADIR", () => {
    expect(txt("prog-fsm", { seq: 2 }, "final")).toBe("EVADIR");
    expect(val("prog-fsm", { seq: 2 }, "cambios")).toBe(1);
  });
});

describe("prog-millis · delay() frente a millis() en 2 s", () => {
  it("con delay(500) cada vuelta dura 500 ms: 4 lecturas y 4 parpadeos (t = 0, 500, 1000, 1500)", () => {
    expect(val("prog-millis", { mode: 0 }, "lecturas")).toBe(4);
    expect(val("prog-millis", { mode: 0 }, "parpadeos")).toBe(4);
  });
  it("con millis(): una lectura cada 20 ms (2000/20 = 100) y parpadeos en 500, 1000 y 1500 ms", () => {
    expect(val("prog-millis", { mode: 1 }, "lecturas")).toBe(100);
    // tLed empieza en 0 y la condición es millis() − tLed ≥ 500: el primero llega a los 500 ms
    expect(val("prog-millis", { mode: 1 }, "parpadeos")).toBe(3);
  });
});

describe("prog-interrupt · pulsos perdidos sin interrupción", () => {
  it("400 pulsos/s durante 30 ms = 12 pulsos por vuelta; en 6 vueltas, 72", () => {
    expect(val("prog-interrupt", { isr: 1, rate: 400 }, "reales")).toBe(72);
    expect(val("prog-interrupt", { isr: 1, rate: 400 }, "pulsos")).toBe(72);
    expect(val("prog-interrupt", { isr: 1, rate: 400 }, "perdidos")).toBe(0);
  });
  it("leyendo el pin una vez por vuelta solo cuenta 6: se pierde el 91.7 %", () => {
    expect(val("prog-interrupt", { isr: 0, rate: 400 }, "pulsos")).toBe(6);
    expect(val("prog-interrupt", { isr: 0, rate: 400 }, "perdidos")).toBeCloseTo((100 * 66) / 72, 9);
  });
});

describe("prog-debug · error de límites en un for", () => {
  it("i de 1 a 4 se salta lecturas[0] y lee lecturas[4], fuera del arreglo", () => {
    // 520 + 480 + 510 + 30 000 (valor basura fijo) = 31 510, cabe en un int de 16 bits; 31 510/4 = 7877
    expect(val("prog-debug", { fix: 0 }, "promedio")).toBe(7877);
    expect(val("prog-debug", { fix: 0 }, "ok")).toBe(0);
    expect(val("prog-debug", { fix: 0 }, "promedio")).toBeLessThanOrEqual(32_767);
  });
  it("i de 0 a 3: (500 + 520 + 480 + 510)/4 = 2010/4 = 502 con división entera", () => {
    expect(val("prog-debug", { fix: 1 }, "promedio")).toBe(502);
    expect(val("prog-debug", { fix: 1 }, "ok")).toBe(1);
  });
});

describe("prog-unit-test · pruebas que detectan un límite inferior mal puesto", () => {
  it("con LIMITE_INF = −255, limitar(−20) devuelve −20 y falla una prueba", () => {
    expect(val("prog-unit-test", { low: -255 }, "pasaron")).toBe(2);
    expect(val("prog-unit-test", { low: -255 }, "fallaron")).toBe(1);
    expect(consoleOf("prog-unit-test", { low: -255 })).toContain("✘ limitar(-20) devolvió -20, se esperaba 0");
  });
  it("con 0 pasan las tres; con 10 vuelve a fallar", () => {
    expect(val("prog-unit-test", { low: 0 }, "pasaron")).toBe(3);
    expect(val("prog-unit-test", { low: 10 }, "fallaron")).toBe(1);
  });
});

describe("prog-serial · leer un mensaje carácter por carácter", () => {
  it("el mensaje completo da L = 120", () => {
    expect(val("prog-serial", { drop: -1 }, "valid")).toBe(1);
    expect(val("prog-serial", { drop: -1 }, "L")).toBe(120);
    expect(consoleOf("prog-serial", { drop: -1 })).toBe("motores: L=120 R=80");
  });
  it("perder la «L» o la coma invalida el mensaje", () => {
    expect(val("prog-serial", { drop: 0 }, "valid")).toBe(0);
    expect(val("prog-serial", { drop: 5 }, "valid")).toBe(0); // "L:120R:80"
  });
  it("perder un dígito da un mensaje con formato válido pero con un valor equivocado", () => {
    // "L:20,R:80": sin una suma de verificación el error pasa desapercibido
    expect(val("prog-serial", { drop: 2 }, "valid")).toBe(1);
    expect(val("prog-serial", { drop: 2 }, "L")).toBe(20);
  });
});

describe("prog-oop · cada objeto guarda su propio estado", () => {
  it("constrain(v, −255, 255) por motor", () => {
    expect(val("prog-oop", { vel: 200 }, "izq")).toBe(200);
    expect(val("prog-oop", { vel: 200 }, "der")).toBe(-200);
    expect(val("prog-oop", { vel: 300 }, "izq")).toBe(255);
    expect(val("prog-oop", { vel: 300 }, "der")).toBe(-255);
  });
});

describe("prog-python · lista por comprensión y división real", () => {
  it("filtra los −1 y promedia: (42 + 40 + 44 + 41)/4 = 41.75", () => {
    expect(val("prog-python", { l0: 42, l1: -1, l2: 40, l3: 44, l4: 41 }, "promedio")).toBeCloseTo(41.75, 12);
    // 41.75 es exacto en binario; f"{x:.1f}" redondea la mitad al dígito par → "41.8"
    expect(consoleOf("prog-python", { l0: 42, l1: -1, l2: 40, l3: 44, l4: 41 })).toBe("promedio = 41.8");
  });
  it("si todas son inválidas Python lanza ZeroDivisionError", () => {
    expect(consoleOf("prog-python", { l0: -1, l1: -1, l2: -1, l3: -1, l4: -1 })).toBe("ZeroDivisionError: division by zero");
  });
});

describe("git-history · ramas y fusión", () => {
  it("sin conflicto: 3 commits + 1 de fusión con dos padres", () => {
    expect(val("git-history", { conflict: 0 }, "commits")).toBe(4);
    expect(val("git-history", { conflict: 0 }, "merged")).toBe(1);
    expect(consoleOf("git-history", { conflict: 0 }).split("\n").at(-1)).toBe("c4(c3+c2) merge pid");
  });
  it("el commit de la rama pid parte del primero", () => {
    expect(consoleOf("git-history", { conflict: 0 }).split("\n")[1]).toBe("c2(c1) control PID");
  });
  it("con conflicto la fusión queda pendiente", () => {
    expect(val("git-history", { conflict: 1 }, "commits")).toBe(3);
    expect(val("git-history", { conflict: 1 }, "merged")).toBe(0);
  });
});

describe("complexity · crecimiento al duplicar n", () => {
  it("lineal ×2, cuadrática ≈ ×4, binaria +1 comparación", () => {
    expect(val("complexity", { n: 100, algo: 0 }, "ops")).toBe(100);
    expect(val("complexity", { n: 100, algo: 0 }, "ratio")).toBeCloseTo(2, 12);
    // n(n − 1)/2: 4950 → 19 900; razón 4.0202
    expect(val("complexity", { n: 100, algo: 2 }, "ops")).toBe(4950);
    expect(val("complexity", { n: 100, algo: 2 }, "ratio")).toBeCloseTo(19900 / 4950, 9);
    // peor caso de la búsqueda binaria: ⌊log₂ n⌋ + 1 = 7 para 100 y 8 para 200
    expect(val("complexity", { n: 100, algo: 1 }, "ops")).toBe(7);
    expect(val("complexity", { n: 100, algo: 1 }, "ops2")).toBe(8);
    expect(val("complexity", { n: 1, algo: 1 }, "ops")).toBe(1);
  });
});
