/**
 * Trazado de programas paso a paso.
 *
 * Cada programa se muestra como código (Arduino C++ o Python) y se EJECUTA con un generador
 * equivalente que reporta, en cada instrucción, la línea activa y el valor de sus variables.
 * Es un trazado educativo: NO es un compilador ni un intérprete de C++ o Python, y así se
 * le dice al estudiante. Las entradas (lecturas de sensores, parámetros) son controles.
 */
import { defineModel, flag, out, range, type ModelResult, type ParamSpec } from "./types";

type Val = number | string | boolean | undefined;
export interface TraceStep {
  /** Línea activa (0 = primera). */
  l: number;
  v: Record<string, Val>;
  /** Texto impreso por el programa en este paso. */
  o?: string;
  /** Pila de llamadas (recursión, funciones). */
  stack?: string[];
}

interface TraceDef<K extends string> {
  id: string;
  title: string;
  lang: "cpp" | "python" | "git";
  code: string[];
  inputs: ParamSpec<K>[];
  run: (p: Readonly<Record<K, number>>) => Generator<TraceStep, void, void>;
  /** Resultados finales numéricos que se pueden usar como objetivo. */
  results: (last: TraceStep, all: TraceStep[]) => ModelResult["outputs"];
  formula: string[];
  assumptions: string;
}

const fmtVal = (v: Val) => (v === undefined ? "—" : typeof v === "boolean" ? (v ? "true" : "false") : typeof v === "number" ? String(Number.isInteger(v) ? v : +v.toFixed(3)) : v);

const defined = (v: Record<string, Val>) => Object.entries(v).filter(([, x]) => x !== undefined);

export function traceModel<const K extends string>(def: TraceDef<K>) {
  return defineModel<K | "step">({
    id: def.id,
    title: def.title,
    visual: "code",
    params: [
      ...def.inputs,
      {
        id: "step",
        label: "Paso de ejecución",
        unit: "",
        min: 0,
        max: 120,
        step: 1,
        value: 0,
      },
    ],
    formula: def.formula,
    assumptions: `${def.assumptions} Trazado educativo: el código ${def.lang === "git" ? "de Git" : def.lang === "python" ? "Python" : "Arduino C++"} se ejecuta con un equivalente en el navegador; no es un compilador.`,
    compute: (p) => {
      const all: TraceStep[] = [];
      const gen = def.run(p as Readonly<Record<K, number>>);
      for (let r = gen.next(); !r.done && all.length < 400; r = gen.next()) all.push(r.value);
      const k = Math.min(p.step, all.length - 1);
      const st = all[k]!;
      const output = all
        .slice(0, k + 1)
        .map((s) => s.o)
        .filter(Boolean)
        .join("\n");
      const finished = k === all.length - 1;
      return {
        outputs: [
          out("line", "Línea en ejecución", "", st.l + 1, 0),
          {
            id: "vars",
            label: "Variables",
            unit: "",
            value: Object.keys(st.v).length,
            text:
              defined(st.v)
                .map(([n, v]) => `${n} = ${fmtVal(v)}`)
                .join(" · ") || "—",
          },
          out("steps", "Pasos totales del programa", "", all.length - 1, 0),
          flag("done", "Estado", finished, "Terminó", "Ejecutándose"),
          // Los resultados existen siempre (así un objetivo puede nombrarlos), pero solo tienen
          // valor cuando el programa terminó.
          ...(finished ? def.results(st, all) : def.results(all[all.length - 1]!, all).map((o) => ({ ...o, value: Number.NaN, text: "al terminar" }))),
        ],
        draw: {
          code: def.code.join("\n"),
          line: st.l,
          vars: defined(st.v)
            .map(([n, v]) => `${n}=${fmtVal(v)}`)
            .join("|"),
          console: output,
          stack: (st.stack ?? []).join("|"),
          lang: def.lang,
        },
      };
    },
  });
}

// ---------------------------------------------------------------------------

export const progSequence = traceModel({
  id: "prog-sequence",
  title: "Secuencia de instrucciones de un robot",
  lang: "cpp",
  code: ["// El robot empieza en (0, 0) mirando al este", "avanzar(2);", "girarIzquierda();", "avanzar(1);", "girarDerecha();", "avanzar(PASOS_FINALES);"],
  inputs: [
    {
      id: "fin",
      label: "PASOS_FINALES",
      unit: "celdas",
      min: 0,
      max: 4,
      step: 1,
      value: 1,
    },
  ],
  *run({ fin }) {
    let x = 0;
    let y = 0;
    let dir = 0; // 0 E, 1 N, 2 O, 3 S
    const name = () => ["este", "norte", "oeste", "sur"][dir]!;
    const st = () => ({ x, y, mira: name() });
    yield { l: 0, v: st() };
    const fwd = (n: number) => {
      x += n * [1, 0, -1, 0][dir]!;
      y += n * [0, 1, 0, -1][dir]!;
    };
    fwd(2);
    yield { l: 1, v: st() };
    dir = (dir + 1) % 4;
    yield { l: 2, v: st() };
    fwd(1);
    yield { l: 3, v: st() };
    dir = (dir + 3) % 4;
    yield { l: 4, v: st() };
    fwd(fin);
    yield { l: 5, v: st() };
  },
  results: (s) => [out("x", "Posición final x", "celdas", s.v.x as number, 0), out("y", "Posición final y", "celdas", s.v.y as number, 0)],
  formula: ["las instrucciones se ejecutan una tras otra, en orden", "cambiar el orden cambia el resultado"],
  assumptions: "Robot de cuadrícula: avanzar(n) mueve n celdas en la dirección actual; los giros son de 90°.",
});

export const progVariables = traceModel({
  id: "prog-variables",
  title: "Variables, constantes y tipos de datos",
  lang: "cpp",
  code: [
    "const int VEL_MAX = 255;",
    "int velocidad = VEL_INICIAL;",
    "velocidad = velocidad + 50;",
    "float voltaje = lectura * 5.0 / 1023;",
    "int mitad = lectura / 2;",
    "bool rapido = velocidad > 150;",
    "int limitada = min(velocidad, VEL_MAX);",
  ],
  inputs: [
    {
      id: "v0",
      label: "VEL_INICIAL",
      kids: "Con cuánto empieza velocidad (VEL_INICIAL)",
      unit: "",
      min: 0,
      max: 255,
      step: 5,
      value: 100,
    },
    {
      id: "lectura",
      label: "lectura (analogRead)",
      unit: "",
      min: 0,
      max: 1023,
      step: 1,
      value: 511,
    },
  ],
  *run({ v0, lectura }) {
    const VEL_MAX = 255;
    yield { l: 0, v: { VEL_MAX, lectura } };
    let velocidad = v0;
    yield { l: 1, v: { VEL_MAX, lectura, velocidad } };
    velocidad = velocidad + 50;
    yield { l: 2, v: { VEL_MAX, lectura, velocidad } };
    const voltaje = (lectura * 5.0) / 1023;
    yield { l: 3, v: { VEL_MAX, lectura, velocidad, voltaje } };
    const mitad = Math.trunc(lectura / 2);
    yield { l: 4, v: { VEL_MAX, lectura, velocidad, voltaje, mitad } };
    const rapido = velocidad > 150;
    yield { l: 5, v: { VEL_MAX, lectura, velocidad, voltaje, mitad, rapido } };
    const limitada = Math.min(velocidad, VEL_MAX);
    yield {
      l: 6,
      v: { VEL_MAX, lectura, velocidad, voltaje, mitad, rapido, limitada },
    };
  },
  results: (s) => [
    out("velocidad", "velocidad final", "", s.v.velocidad as number, 0),
    out("voltaje", "voltaje", "V", s.v.voltaje as number, 3),
    out("mitad", "mitad (división entera)", "", s.v.mitad as number, 0),
    out("limitada", "limitada", "", s.v.limitada as number, 0),
  ],
  formula: ["int: entero (la división int/int descarta decimales)", "float: con decimales", "bool: true/false", "const: no puede cambiar"],
  assumptions: "En Arduino UNO int ocupa 16 bits (−32 768 a 32 767) y float 32 bits con unos 6–7 dígitos significativos.",
});

export const progConditionals = traceModel({
  id: "prog-conditionals",
  title: "Comparaciones, booleanos y condicionales",
  lang: "cpp",
  code: [
    "int lectura = analogRead(A0);",
    "bool enLinea = lectura > UMBRAL;",
    "if (enLinea) {",
    "  digitalWrite(LED, HIGH);",
    "} else if (lectura > UMBRAL - 100) {",
    '  Serial.println("cerca del borde");',
    "} else {",
    "  digitalWrite(LED, LOW);",
    "}",
  ],
  inputs: [
    {
      id: "lectura",
      label: "Lectura del sensor",
      unit: "",
      min: 0,
      max: 1023,
      step: 1,
      value: 300,
    },
    {
      id: "umbral",
      label: "UMBRAL",
      kids: "UMBRAL: el número que separa",
      unit: "",
      min: 100,
      max: 900,
      step: 10,
      value: 500,
    },
  ],
  *run({ lectura, umbral }) {
    yield { l: 0, v: { lectura, UMBRAL: umbral } };
    const enLinea = lectura > umbral;
    yield { l: 1, v: { lectura, UMBRAL: umbral, enLinea } };
    yield { l: 2, v: { lectura, UMBRAL: umbral, enLinea } };
    if (enLinea) {
      yield { l: 3, v: { lectura, enLinea, LED: "HIGH" } };
      return;
    }
    yield {
      l: 4,
      v: { lectura, enLinea, "lectura > UMBRAL-100": lectura > umbral - 100 },
    };
    if (lectura > umbral - 100) {
      yield { l: 5, v: { lectura, enLinea }, o: "cerca del borde" };
      return;
    }
    yield { l: 6, v: { lectura, enLinea } };
    yield { l: 7, v: { lectura, enLinea, LED: "LOW" } };
  },
  results: (s, all) => [
    out("branch", "Rama ejecutada (línea)", "", s.l + 1, 0),
    out("printed", "Mensajes impresos", "", all.filter((t) => t.o).length, 0),
    flag("led", "LED", s.v.LED === "HIGH", "Encendido", "Apagado", "neutral"),
  ],
  formula: ["a > b produce un booleano (true o false)", "if / else if / else: se ejecuta SOLO la primera rama cuya condición es verdadera"],
  assumptions: "analogRead devuelve 0–1023 en un UNO (ADC de 10 bits). Con un TCRT5000 en el montaje del curso la línea negra da lecturas altas.",
});

export const progLogic = traceModel({
  id: "prog-logic",
  title: "Operadores lógicos AND, OR y NOT",
  lang: "cpp",
  code: [
    "bool izq = digitalRead(S_IZQ);",
    "bool der = digitalRead(S_DER);",
    "if (izq && der) {",
    '  accion = "intersección";',
    "} else if (izq || der) {",
    '  accion = izq ? "girar izquierda" : "girar derecha";',
    "} else if (!perdida) {",
    '  accion = "recto";',
    "} else {",
    '  accion = "buscar línea";',
    "}",
  ],
  inputs: [
    {
      id: "izq",
      label: "S_IZQ ve negro",
      kids: "¿El sensor izquierdo ve la línea?",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "No (0)", kids: "No" },
        { value: 1, label: "Sí (1)", kids: "Sí" },
      ],
    },
    {
      id: "der",
      label: "S_DER ve negro",
      kids: "¿El sensor derecho ve la línea?",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "No (0)", kids: "No" },
        { value: 1, label: "Sí (1)", kids: "Sí" },
      ],
    },
    {
      id: "perdida",
      label: "perdida",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "false" },
        { value: 1, label: "true" },
      ],
    },
  ],
  *run({ izq, der, perdida }) {
    const I = izq === 1;
    const D = der === 1;
    const P = perdida === 1;
    yield { l: 0, v: { izq: I } };
    yield { l: 1, v: { izq: I, der: D } };
    yield { l: 2, v: { izq: I, der: D, "izq && der": I && D } };
    if (I && D) return yield { l: 3, v: { accion: "intersección" } };
    yield { l: 4, v: { izq: I, der: D, "izq || der": I || D } };
    if (I || D)
      return yield {
        l: 5,
        v: { accion: I ? "girar izquierda" : "girar derecha" },
      };
    yield { l: 6, v: { perdida: P, "!perdida": !P } };
    if (!P) return yield { l: 7, v: { accion: "recto" } };
    yield { l: 8, v: { perdida: P } };
    yield { l: 9, v: { accion: "buscar línea" } };
  },
  results: (s) => [
    {
      id: "accion",
      label: "Acción elegida",
      unit: "",
      value: ["intersección", "girar izquierda", "girar derecha", "recto", "buscar línea"].indexOf(s.v.accion as string),
      text: String(s.v.accion),
    },
  ],
  formula: ["A && B: verdadero solo si ambos lo son", "A || B: verdadero si al menos uno lo es", "!A: invierte el valor"],
  assumptions: "Montaje de dos sensores digitales a los lados de la línea: cada uno vale 1 si ve negro.",
});

export const progLoops = traceModel({
  id: "prog-loops",
  title: "Bucles: for y while",
  lang: "cpp",
  code: ["for (int i = 0; i < N; i++) {", "  parpadear();", "}", "int distancia = DIST_INICIAL;", "while (distancia > 10) {", "  avanzar();", "  distancia = distancia - 5;", "}", "detener();"],
  inputs: [
    {
      id: "N",
      label: "N (parpadeos)",
      kids: "Cuántas veces parpadea (N)",
      unit: "",
      min: 0,
      max: 5,
      step: 1,
      value: 3,
    },
    {
      id: "d0",
      label: "DIST_INICIAL",
      kids: "Distancia al empezar (DIST_INICIAL)",
      unit: "cm",
      min: 5,
      max: 40,
      step: 5,
      value: 25,
    },
  ],
  *run({ N, d0 }) {
    let parpadeos = 0;
    let i = 0;
    for (i = 0; i < N; i++) {
      yield { l: 0, v: { i, "i < N": true, parpadeos } };
      parpadeos++;
      yield { l: 1, v: { i, parpadeos } };
    }
    yield { l: 0, v: { i, "i < N": false, parpadeos } };
    let distancia = d0;
    let avances = 0;
    yield { l: 3, v: { parpadeos, distancia } };
    while (distancia > 10) {
      yield { l: 4, v: { distancia, "distancia > 10": true, avances } };
      avances++;
      yield { l: 5, v: { distancia, avances } };
      distancia -= 5;
      yield { l: 6, v: { distancia, avances } };
    }
    yield { l: 4, v: { distancia, "distancia > 10": false, avances } };
    yield { l: 8, v: { parpadeos, distancia, avances } };
  },
  results: (s) => [
    out("parpadeos", "Parpadeos", "", s.v.parpadeos as number, 0),
    out("avances", "Veces que avanzó", "", s.v.avances as number, 0),
    out("distancia", "Distancia final", "cm", s.v.distancia as number, 0),
  ],
  formula: ["for: repite un número conocido de veces", "while: repite mientras la condición sea verdadera (puede no ejecutarse nunca)"],
  assumptions: "avanzar() acerca el robot 5 cm al obstáculo en cada vuelta (simplificación: un robot real mide la distancia con un sensor en cada vuelta).",
});

export const progFunctions = traceModel({
  id: "prog-functions",
  title: "Funciones, parámetros y ámbito de variables",
  lang: "cpp",
  code: [
    "int base = 150;            // global",
    "int corregir(int error, int kp) {",
    "  int ajuste = kp * error;  // local",
    "  return base - ajuste;",
    "}",
    "void loop() {",
    "  int izq = corregir(ERROR, KP);",
    "  int der = corregir(-ERROR, KP);",
    "}",
  ],
  inputs: [
    {
      id: "err",
      label: "ERROR",
      kids: "ERROR: qué tan lejos está de la línea",
      unit: "",
      min: -10,
      max: 10,
      step: 1,
      value: 4,
    },
    { id: "kp", label: "KP", unit: "", min: 0, max: 10, step: 1, value: 5 },
  ],
  *run({ err, kp }) {
    const base = 150;
    yield { l: 0, v: { base } };
    yield { l: 5, v: { base }, stack: ["loop()"] };
    const call = function* (e: number) {
      yield {
        l: 1,
        v: { base, error: e, kp },
        stack: ["loop()", `corregir(${e}, ${kp})`],
      } as TraceStep;
      const ajuste = kp * e;
      yield {
        l: 2,
        v: { base, error: e, kp, ajuste },
        stack: ["loop()", `corregir(${e}, ${kp})`],
      } as TraceStep;
      yield {
        l: 3,
        v: { base, error: e, kp, ajuste, devuelve: base - ajuste },
        stack: ["loop()", `corregir(${e}, ${kp})`],
      } as TraceStep;
      return base - ajuste;
    };
    const izq = yield* call(err);
    yield { l: 6, v: { base, izq }, stack: ["loop()"] };
    const der = yield* call(-err);
    yield { l: 7, v: { base, izq, der }, stack: ["loop()"] };
  },
  results: (s) => [out("izq", "Velocidad izquierda", "", s.v.izq as number, 0), out("der", "Velocidad derecha", "", s.v.der as number, 0)],
  formula: ["una función recibe parámetros, calcula y devuelve un valor", "las variables locales (ajuste, error) solo existen mientras la función se ejecuta; base es global"],
  assumptions: "Ejemplo de corrección proporcional; los valores no se limitan a 0–255 para que el cálculo se vea completo.",
});

export const progArrays = traceModel({
  id: "prog-arrays",
  title: "Arreglos: recorrer las lecturas de los sensores",
  lang: "cpp",
  code: ["int s[5] = {S0, S1, S2, S3, S4};", "int maximo = 0, indice = 0;", "for (int i = 0; i < 5; i++) {", "  if (s[i] > maximo) {", "    maximo = s[i]; indice = i;", "  }", "}"],
  inputs: [
    { id: "s0", label: "S0", unit: "", min: 0, max: 1023, step: 1, value: 120 },
    { id: "s1", label: "S1", unit: "", min: 0, max: 1023, step: 1, value: 300 },
    { id: "s2", label: "S2", unit: "", min: 0, max: 1023, step: 1, value: 900 },
    { id: "s3", label: "S3", unit: "", min: 0, max: 1023, step: 1, value: 450 },
    { id: "s4", label: "S4", unit: "", min: 0, max: 1023, step: 1, value: 100 },
  ],
  *run({ s0, s1, s2, s3, s4 }) {
    const s = [s0, s1, s2, s3, s4];
    yield { l: 0, v: { s: `[${s.join(", ")}]` } };
    let maximo = 0;
    let indice = 0;
    yield { l: 1, v: { maximo, indice } };
    for (let i = 0; i < 5; i++) {
      yield { l: 2, v: { i, maximo, indice } };
      yield { l: 3, v: { i, "s[i]": s[i]!, maximo } };
      if (s[i]! > maximo) {
        maximo = s[i]!;
        indice = i;
        yield { l: 4, v: { i, maximo, indice } };
      }
    }
    yield { l: 6, v: { maximo, indice } };
  },
  results: (s) => [out("indice", "Sensor con lectura máxima", "", s.v.indice as number, 0), out("maximo", "Lectura máxima", "", s.v.maximo as number, 0)],
  formula: ["s[i] accede al elemento i; los índices van de 0 a tamaño − 1", "un for recorre todos los elementos"],
  assumptions: "Lecturas de 5 sensores de línea; la mayor indica dónde está la línea (montaje donde negro = lectura alta).",
});

export const progMatrix = traceModel({
  id: "prog-matrix",
  title: "Matrices: el mapa del laberinto",
  lang: "cpp",
  code: [
    "// 1 = pared, 0 = libre",
    "int mapa[3][4] = {{0,1,0,0},",
    "                  {0,1,0,1},",
    "                  {0,0,0,0}};",
    "int libres = 0;",
    "for (int f = 0; f < 3; f++)",
    "  for (int c = 0; c < 4; c++)",
    "    if (mapa[f][c] == 0) libres++;",
    "int celda = mapa[FILA][COL];",
  ],
  inputs: [
    { id: "fila", label: "FILA", unit: "", min: 0, max: 2, step: 1, value: 1 },
    { id: "col", label: "COL", unit: "", min: 0, max: 3, step: 1, value: 3 },
  ],
  *run({ fila, col }) {
    const m = [
      [0, 1, 0, 0],
      [0, 1, 0, 1],
      [0, 0, 0, 0],
    ];
    yield { l: 1, v: { mapa: "3 filas × 4 columnas" } };
    let libres = 0;
    yield { l: 4, v: { libres } };
    for (let f = 0; f < 3; f++)
      for (let c = 0; c < 4; c++) {
        yield { l: 6, v: { f, c, "mapa[f][c]": m[f]![c]!, libres } };
        if (m[f]![c] === 0) libres++;
      }
    yield { l: 7, v: { libres } };
    yield { l: 8, v: { libres, celda: m[fila]![col]! } };
  },
  results: (s) => [out("libres", "Celdas libres", "", s.v.libres as number, 0), flag("celda", "mapa[FILA][COL]", s.v.celda === 1, "pared (1)", "libre (0)", "neutral")],
  formula: ["mapa[fila][columna]", "dos for anidados recorren todas las celdas: 3 · 4 = 12 visitas"],
  assumptions: "Mapa pequeño de ejemplo; un robot de laberinto suele guardar además, por celda, las paredes de cada lado.",
});

export const progRecursion = traceModel({
  id: "prog-recursion",
  title: "Recursividad: una función que se llama a sí misma",
  lang: "cpp",
  code: ["int caminos(int f, int c) {", "  if (f == 0 || c == 0) return 1;  // caso base", "  return caminos(f - 1, c) + caminos(f, c - 1);", "}", "int total = caminos(FILAS, COLS);"],
  inputs: [
    { id: "f", label: "FILAS", unit: "", min: 0, max: 3, step: 1, value: 2 },
    { id: "c", label: "COLS", unit: "", min: 0, max: 3, step: 1, value: 2 },
  ],
  *run({ f, c }) {
    let calls = 0;
    const stack: string[] = ["main"];
    function* rec(a: number, b: number): Generator<TraceStep, number, void> {
      calls++;
      stack.push(`caminos(${a},${b})`);
      yield { l: 0, v: { f: a, c: b, llamadas: calls }, stack: [...stack] };
      if (a === 0 || b === 0) {
        yield { l: 1, v: { f: a, c: b, devuelve: 1 }, stack: [...stack] };
        stack.pop();
        return 1;
      }
      const x = yield* rec(a - 1, b);
      const y = yield* rec(a, b - 1);
      yield { l: 2, v: { f: a, c: b, devuelve: x + y }, stack: [...stack] };
      stack.pop();
      return x + y;
    }
    const total = yield* rec(f, c);
    yield { l: 4, v: { total, llamadas: calls }, stack: ["main"] };
  },
  results: (s) => [out("total", "Caminos (solo bajar o ir a la derecha)", "", s.v.total as number, 0), out("llamadas", "Llamadas a la función", "", s.v.llamadas as number, 0)],
  formula: ["caso base: detiene la recursión", "caso recursivo: resuelve problemas más pequeños", "cada llamada ocupa memoria en la pila hasta que regresa"],
  assumptions: "En un microcontrolador la pila es pequeña (el UNO tiene 2 KB de RAM): la recursión profunda puede desbordarla.",
});

export const progFsm = traceModel({
  id: "prog-fsm",
  title: "Máquina de estados finitos",
  lang: "cpp",
  code: [
    "enum Estado { SEGUIR, EVADIR, BUSCAR };",
    "Estado e = SEGUIR;",
    "for (Evento ev : eventos) {",
    "  switch (e) {",
    "    case SEGUIR: if (ev == OBSTACULO) e = EVADIR;",
    "                 else if (ev == SIN_LINEA) e = BUSCAR; break;",
    "    case EVADIR: if (ev == LINEA) e = SEGUIR; break;",
    "    case BUSCAR: if (ev == LINEA) e = SEGUIR; break;",
    "  }",
    "}",
  ],
  inputs: [
    {
      id: "seq",
      label: "Secuencia de eventos",
      unit: "",
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "obstáculo, línea, sin línea, línea" },
        { value: 1, label: "sin línea, obstáculo, línea" },
        { value: 2, label: "línea, línea, obstáculo" },
      ],
    },
  ],
  *run({ seq }) {
    const events = [
      ["OBSTACULO", "LINEA", "SIN_LINEA", "LINEA"],
      ["SIN_LINEA", "OBSTACULO", "LINEA"],
      ["LINEA", "LINEA", "OBSTACULO"],
    ][seq]!;
    let e = "SEGUIR";
    let cambios = 0;
    yield { l: 1, v: { e } };
    for (const ev of events) {
      yield { l: 2, v: { ev, e } };
      const before = e;
      if (e === "SEGUIR") {
        if (ev === "OBSTACULO") e = "EVADIR";
        else if (ev === "SIN_LINEA") e = "BUSCAR";
        yield { l: ev === "SIN_LINEA" ? 5 : 4, v: { ev, e } };
      } else if (e === "EVADIR") {
        if (ev === "LINEA") e = "SEGUIR";
        yield { l: 6, v: { ev, e } };
      } else {
        if (ev === "LINEA") e = "SEGUIR";
        yield { l: 7, v: { ev, e } };
      }
      if (before !== e) cambios++;
    }
    yield { l: 9, v: { e, cambios } };
  },
  results: (s) => [
    {
      id: "final",
      label: "Estado final",
      unit: "",
      value: ["SEGUIR", "EVADIR", "BUSCAR"].indexOf(s.v.e as string),
      text: String(s.v.e),
    },
    out("cambios", "Transiciones", "", s.v.cambios as number, 0),
  ],
  formula: ["estado actual + evento → siguiente estado", "un evento no previsto en un estado se ignora (no hay transición)"],
  assumptions: "Los eventos llegan ya interpretados (los produce la lectura de sensores en otra parte del programa).",
});

export const progMillis = traceModel({
  id: "prog-millis",
  title: "Programación no bloqueante: delay() contra millis()",
  lang: "cpp",
  code: [
    "// Versión con delay():",
    "void loop() { leerSensor(); parpadear(); delay(500); }",
    "// Versión con millis():",
    "void loop() {",
    "  if (millis() - tSensor >= 20)  { tSensor += 20;  leerSensor(); }",
    "  if (millis() - tLed >= 500)    { tLed += 500;   parpadear(); }",
    "}",
  ],
  inputs: [
    {
      id: "mode",
      label: "Versión",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "con delay()" },
        { value: 1, label: "con millis()" },
      ],
    },
  ],
  *run({ mode }) {
    let lecturas = 0;
    let parpadeos = 0;
    if (mode === 0) {
      for (let t = 0; t < 2000; t += 500) {
        lecturas++;
        parpadeos++;
        yield { l: 1, v: { "millis()": t, lecturas, parpadeos } };
      }
    } else {
      let tS = 0;
      let tL = 0;
      for (let t = 0; t < 2000; t += 20) {
        if (t - tS >= 20 || t === 0) {
          if (t !== 0) tS += 20;
          lecturas++;
        }
        if (t - tL >= 500) {
          tL += 500;
          parpadeos++;
          yield { l: 5, v: { "millis()": t, lecturas, parpadeos } };
        } else if (t % 200 === 0) yield { l: 4, v: { "millis()": t, lecturas, parpadeos } };
      }
    }
    yield { l: 6, v: { "millis()": 2000, lecturas, parpadeos } };
  },
  results: (s) => [out("lecturas", "Lecturas del sensor en 2 s", "", s.v.lecturas as number, 0), out("parpadeos", "Parpadeos en 2 s", "", s.v.parpadeos as number, 0)],
  formula: ["delay(ms) detiene TODO el programa", "millis() devuelve el tiempo desde el arranque; comparar intervalos permite atender varias tareas"],
  assumptions: "Se simulan 2 s; las tareas tardan un tiempo despreciable. millis() es un unsigned long que se desborda a los ~49.7 días: la resta millis() − t sigue funcionando.",
});

export const progInterrupt = traceModel({
  id: "prog-interrupt",
  title: "Interrupciones: contar pulsos del encoder",
  lang: "cpp",
  code: [
    "volatile long pulsos = 0;",
    "void contar() { pulsos++; }        // ISR",
    "attachInterrupt(digitalPinToInterrupt(2), contar, RISING);",
    "void loop() {",
    "  calcularRuta();                    // tarda 30 ms",
    "  long p; noInterrupts(); p = pulsos; interrupts();",
    "}",
  ],
  inputs: [
    {
      id: "isr",
      label: "Cómo se cuentan los pulsos",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Leyendo el pin dentro de loop()" },
        { value: 1, label: "Con interrupción" },
      ],
    },
    {
      id: "rate",
      label: "Pulsos por segundo del encoder",
      unit: "Hz",
      min: 50,
      max: 1000,
      step: 50,
      value: 400,
    },
  ],
  *run({ isr, rate }) {
    let pulsos = 0;
    let reales = 0;
    yield { l: 0, v: { pulsos } };
    for (let vuelta = 1; vuelta <= 6; vuelta++) {
      const durante = Math.round((rate * 30) / 1000);
      reales += durante;
      if (isr) {
        pulsos += durante;
        yield {
          l: 1,
          v: { pulsos, reales },
          o: `ISR atendió ${durante} pulsos mientras loop() calculaba`,
        };
      } else {
        pulsos += Math.min(1, durante);
        yield {
          l: 4,
          v: { pulsos, reales },
          o: `loop() solo vio el pin una vez: se perdieron ${Math.max(0, durante - 1)}`,
        };
      }
      yield { l: 5, v: { pulsos, reales } };
    }
  },
  results: (s) => [
    out("pulsos", "Pulsos contados", "", s.v.pulsos as number, 0),
    out("reales", "Pulsos reales", "", s.v.reales as number, 0),
    out("perdidos", "Pulsos perdidos", "%", (100 * ((s.v.reales as number) - (s.v.pulsos as number))) / (s.v.reales as number), 0),
  ],
  formula: [
    "una ISR se ejecuta en cuanto llega el flanco, interrumpiendo loop()",
    "volatile: la variable puede cambiar fuera del flujo normal",
    "copiar con interrupciones desactivadas evita leer un valor a medias",
  ],
  assumptions: "loop() tarda 30 ms por vuelta y sin interrupción revisa el pin una vez por vuelta. En el UNO los pines 2 y 3 admiten attachInterrupt.",
});

export const progDebug = traceModel({
  id: "prog-debug",
  title: "Depuración: encontrar el error con breakpoints",
  lang: "cpp",
  code: ["int lecturas[4] = {500, 520, 480, 510};", "int suma = 0;", "for (int i = 1; i <= 4; i++) {   // ← revisa los límites", "  suma = suma + lecturas[i];", "}", "int promedio = suma / 4;"],
  inputs: [
    {
      id: "fix",
      label: "Versión del bucle",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "for (i = 1; i <= 4; i++)" },
        { value: 1, label: "for (i = 0; i < 4; i++)" },
      ],
    },
  ],
  *run({ fix }) {
    const lecturas = [500, 520, 480, 510];
    // Fuera del arreglo C++ lee memoria ajena: aquí se representa con un valor arbitrario fijo.
    // Se elige de modo que la suma (31 510) quepa en un int de 16 bits del UNO (máx. 32 767);
    // con 32 767 la suma real se desbordaría y el promedio mostrado no sería el del UNO.
    const read = (i: number) => (i < 4 ? lecturas[i]! : 30_000);
    let suma = 0;
    yield { l: 1, v: { suma } };
    const [a, b] = fix ? [0, 3] : [1, 4];
    for (let i = a; i <= b; i++) {
      yield { l: 2, v: { i, suma } };
      suma += read(i);
      yield {
        l: 3,
        v: { i, "lecturas[i]": i < 4 ? read(i) : "¡fuera del arreglo!", suma },
      };
    }
    const promedio = Math.trunc(suma / 4);
    yield { l: 5, v: { suma, promedio } };
  },
  results: (s) => [out("promedio", "Promedio calculado", "", s.v.promedio as number, 0), flag("ok", "¿Es 502 (el promedio real)?", s.v.promedio === 502, "Sí", "No")],
  formula: ["índices válidos de un arreglo de 4: 0, 1, 2 y 3", "breakpoint: detener la ejecución en una línea e inspeccionar variables"],
  assumptions: "En C++ leer lecturas[4] no da error: lee memoria que no pertenece al arreglo (comportamiento indefinido). Aquí se representa con el valor 30 000 para que el efecto se vea.",
});

export const progUnitTest = traceModel({
  id: "prog-unit-test",
  title: "Pruebas unitarias de una función",
  lang: "cpp",
  code: [
    "int limitar(int v) {",
    "  if (v > 255) return 255;",
    "  if (v < LIMITE_INF) return LIMITE_INF;",
    "  return v;",
    "}",
    "assert(limitar(300) == 255);",
    "assert(limitar(-20) == 0);",
    "assert(limitar(128) == 128);",
  ],
  inputs: [
    {
      id: "low",
      label: "LIMITE_INF en la función",
      unit: "",
      min: -255,
      max: 10,
      step: 1,
      value: -255,
    },
  ],
  *run({ low }) {
    const f = (v: number) => (v > 255 ? 255 : v < low ? low : v);
    let pasaron = 0;
    let fallaron = 0;
    for (const [i, [arg, exp]] of [
      [300, 255],
      [-20, 0],
      [128, 128],
    ].entries()) {
      const got = f(arg!);
      if (got === exp) pasaron++;
      else fallaron++;
      yield {
        l: 5 + i,
        v: { entrada: arg!, esperado: exp!, obtenido: got, pasaron, fallaron },
        o: got === exp ? `✔ limitar(${arg}) == ${exp}` : `✘ limitar(${arg}) devolvió ${got}, se esperaba ${exp}`,
      };
    }
  },
  results: (s) => [out("pasaron", "Pruebas que pasan", "", s.v.pasaron as number, 0), out("fallaron", "Pruebas que fallan", "", s.v.fallaron as number, 0)],
  formula: ["prueba unitaria: entrada conocida → salida esperada", "si una prueba falla, el error está en la función o en lo que se esperaba"],
  assumptions: "assert se usa como en una prueba de escritorio; en Arduino se suelen probar las funciones puras en la computadora antes de cargarlas al robot.",
});

export const progSerial = traceModel({
  id: "prog-serial",
  title: "Comunicación serial: armar y leer un mensaje",
  lang: "cpp",
  code: ['// Mensaje recibido: "L:120,R:80\\n"', "while (Serial.available()) {", "  char ch = Serial.read();", "  if (ch == '\\n') { procesar(buffer); buffer = \"\"; }", "  else buffer += ch;", "}"],
  inputs: [
    {
      id: "drop",
      label: "Byte perdido en la transmisión",
      unit: "",
      min: -1,
      max: 9,
      step: 1,
      value: -1,
    },
  ],
  *run({ drop }) {
    const msg = "L:120,R:80\n".split("").filter((_, i) => i !== drop);
    let buffer = "";
    let L: number | string = "—";
    let R: number | string = "—";
    for (const ch of msg) {
      yield { l: 2, v: { ch: ch === "\n" ? "\\n" : ch, buffer } };
      if (ch === "\n") {
        const m = /^L:(-?\d+),R:(-?\d+)$/.exec(buffer);
        L = m ? Number(m[1]) : "inválido";
        R = m ? Number(m[2]) : "inválido";
        yield {
          l: 3,
          v: { buffer, L, R },
          o: m ? `motores: L=${L} R=${R}` : `mensaje inválido: "${buffer}"`,
        };
        buffer = "";
      } else {
        buffer += ch;
        yield { l: 4, v: { buffer } };
      }
    }
    yield { l: 5, v: { L, R } };
  },
  results: (s) => [flag("valid", "Mensaje", typeof s.v.L === "number", "válido", "inválido o incompleto"), out("L", "L", "", typeof s.v.L === "number" ? s.v.L : 0, 0)],
  formula: ["UART envía byte por byte; el receptor junta los bytes en un buffer", "un delimitador (\\n) marca el fin del mensaje; un formato fijo permite validarlo"],
  assumptions: "Mensaje de texto de ejemplo; un protocolo robusto agrega suma de verificación (checksum) y reintentos.",
});

export const progOop = traceModel({
  id: "prog-oop",
  title: "Clases y objetos: un Motor reutilizable",
  lang: "cpp",
  code: [
    "class Motor {",
    "  int pinPwm, pinDir; int vel = 0;",
    " public:",
    "  Motor(int p, int d) : pinPwm(p), pinDir(d) {}",
    "  void mover(int v) { vel = constrain(v, -255, 255); }",
    "};",
    "Motor izq(5, 4), der(6, 7);",
    "izq.mover(VEL); der.mover(-VEL);",
  ],
  inputs: [
    {
      id: "vel",
      label: "VEL",
      unit: "",
      min: -300,
      max: 300,
      step: 10,
      value: 200,
    },
  ],
  *run({ vel }) {
    yield {
      l: 6,
      v: { "izq.pinPwm": 5, "der.pinPwm": 6, "izq.vel": 0, "der.vel": 0 },
    };
    const c = (v: number) => Math.max(-255, Math.min(255, v));
    yield { l: 4, v: { "izq.vel": c(vel), "der.vel": 0 } };
    yield { l: 7, v: { "izq.vel": c(vel), "der.vel": c(-vel) } };
  },
  results: (s) => [out("izq", "izq.vel", "", s.v["izq.vel"] as number, 0), out("der", "der.vel", "", s.v["der.vel"] as number, 0)],
  formula: ["una clase define datos y funciones; cada objeto tiene su propia copia de los datos", "constrain(v, a, b) limita v al intervalo [a, b]"],
  assumptions: "Pines de ejemplo (5 y 6 tienen PWM en un UNO). El objeto encapsula el control para no repetir código.",
});

export const progPython = traceModel({
  id: "prog-python",
  title: "Python: procesar lecturas con listas",
  lang: "python",
  code: ["lecturas = [L0, L1, L2, L3, L4]", "validas = [x for x in lecturas if x >= 0]", "promedio = sum(validas) / len(validas)", 'print(f"promedio = {promedio:.1f}")'],
  inputs: [
    { id: "l0", label: "L0", unit: "", min: -1, max: 100, step: 1, value: 42 },
    { id: "l1", label: "L1", unit: "", min: -1, max: 100, step: 1, value: -1 },
    { id: "l2", label: "L2", unit: "", min: -1, max: 100, step: 1, value: 40 },
    { id: "l3", label: "L3", unit: "", min: -1, max: 100, step: 1, value: 44 },
    { id: "l4", label: "L4", unit: "", min: -1, max: 100, step: 1, value: 41 },
  ],
  *run({ l0, l1, l2, l3, l4 }) {
    const lecturas = [l0, l1, l2, l3, l4];
    yield { l: 0, v: { lecturas: `[${lecturas.join(", ")}]` } };
    const validas = lecturas.filter((x) => x >= 0);
    yield { l: 1, v: { validas: `[${validas.join(", ")}]` } };
    const promedio = validas.length ? validas.reduce((a, b) => a + b, 0) / validas.length : NaN;
    yield {
      l: 2,
      v: {
        promedio: Number.isFinite(promedio) ? promedio : "ZeroDivisionError",
      },
    };
    yield {
      l: 3,
      v: { promedio: Number.isFinite(promedio) ? promedio : "—" },
      o: Number.isFinite(promedio) ? `promedio = ${promedio.toFixed(1)}` : "ZeroDivisionError: division by zero",
    };
  },
  results: (s) => [out("promedio", "Promedio", "", typeof s.v.promedio === "number" ? s.v.promedio : 0, 1)],
  formula: ["en Python / siempre da un número con decimales (float)", "la comprensión de listas filtra en una línea"],
  assumptions: "−1 representa una lectura fallida del sensor (convención de este ejemplo).",
});

export const gitModel = traceModel({
  id: "git-history",
  title: "Git: commits, ramas y fusión",
  lang: "git",
  code: ["git init", 'git commit -m "seguidor básico"', "git branch pid", "git switch pid", 'git commit -m "control PID"', "git switch main", 'git commit -m "arregla pines"', "git merge pid"],
  inputs: [
    {
      id: "conflict",
      label: "¿Ambas ramas cambiaron la misma línea?",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "No" },
        { value: 1, label: "Sí" },
      ],
    },
  ],
  *run({ conflict }) {
    const commits: string[] = [];
    const branches: Record<string, string> = {};
    let head = "main";
    const st = () => ({
      HEAD: head,
      ...Object.fromEntries(Object.entries(branches).map(([b, c]) => [b, c])),
      commits: commits.length,
    });
    yield { l: 0, v: { HEAD: head, commits: 0 } };
    const commit = (m: string, parents: string[]) => {
      const id = `c${commits.length + 1}`;
      commits.push(`${id}(${parents.join("+") || "raíz"}) ${m}`);
      branches[head] = id;
      return id;
    };
    commit("seguidor básico", []);
    yield { l: 1, v: st(), o: commits.at(-1) };
    branches.pid = branches.main!;
    yield { l: 2, v: st() };
    head = "pid";
    yield { l: 3, v: st() };
    commit("control PID", [branches.pid!]);
    yield { l: 4, v: st(), o: commits.at(-1) };
    head = "main";
    yield { l: 5, v: st() };
    commit("arregla pines", [branches.main!]);
    yield { l: 6, v: st(), o: commits.at(-1) };
    if (conflict) {
      yield {
        l: 7,
        v: { ...st(), estado: "CONFLICTO" },
        o: "CONFLICT: hay que elegir qué versión de la línea se queda y hacer commit",
      };
      return;
    }
    commit("merge pid", [branches.main!, branches.pid!]);
    yield { l: 7, v: st(), o: commits.at(-1) };
  },
  results: (s) => [out("commits", "Commits en el historial", "", s.v.commits as number, 0), flag("merged", "Fusión", s.v.estado !== "CONFLICTO", "Completada", "Con conflicto (resolver a mano)")],
  formula: ["commit: foto del proyecto con mensaje y padre(s)", "rama: un nombre que apunta a un commit", "merge: commit con dos padres que une el trabajo"],
  assumptions: "Simulación del modelo de datos de Git (commits, ramas, HEAD); no ejecuta Git real ni usa archivos.",
});

export const complexity = defineModel({
  id: "complexity",
  title: "Complejidad algorítmica: cómo crece el trabajo",
  visual: "plot",
  params: [
    {
      id: "n",
      label: "Tamaño del problema n",
      unit: "",
      min: 1,
      max: 1000,
      step: 1,
      value: 100,
    },
    {
      id: "algo",
      label: "Algoritmo",
      unit: "",
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Búsqueda lineal O(n)" },
        { value: 1, label: "Búsqueda binaria O(log n)" },
        { value: 2, label: "Comparar todos con todos O(n²)" },
        { value: 3, label: "BFS en cuadrícula de n celdas O(n)" },
      ],
    },
  ],
  formula: ["se cuentan operaciones en el peor caso", "O(n) crece igual que n; O(n²) se cuadruplica al duplicar n; O(log n) apenas crece"],
  assumptions: "Conteo de operaciones del peor caso, ejecutando los algoritmos sobre datos sintéticos (no tiempos de un procesador real).",
  compute: ({ n, algo }) => {
    const ops = (m: number) => {
      if (algo === 0) {
        let c = 0;
        for (let i = 0; i < m; i++) c++;
        return c;
      }
      if (algo === 1) {
        let lo = 0;
        let hi = m - 1;
        let c = 0;
        while (lo <= hi) {
          c++;
          const mid = (lo + hi) >> 1;
          if (mid < m) lo = mid + 1;
          else hi = mid - 1;
        }
        return c;
      }
      if (algo === 2) return (m * (m - 1)) / 2;
      return m * 4;
    };
    return {
      outputs: [
        out("ops", "Operaciones", "", ops(n), 0),
        out("ops2", "Operaciones con el doble de datos", "", ops(2 * n), 0),
        out("ratio", "Crecimiento al duplicar", "×", ops(2 * n) / Math.max(1, ops(n)), 2),
      ],
      series: [
        {
          id: "o",
          label: "operaciones",
          xLabel: "n",
          xUnit: "",
          yLabel: "operaciones",
          yUnit: "",
          points: range(1, 1000, 40).map((m) => ({
            x: m,
            y: ops(Math.round(m)),
          })),
        },
      ],
    };
  },
});

export const PROGRAM_MODELS = [
  progSequence,
  progVariables,
  progConditionals,
  progLogic,
  progLoops,
  progFunctions,
  progArrays,
  progMatrix,
  progRecursion,
  progFsm,
  progMillis,
  progInterrupt,
  progDebug,
  progUnitTest,
  progSerial,
  progOop,
  progPython,
  gitModel,
  complexity,
];
