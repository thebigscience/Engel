/**
 * Ejercicios de Python del laboratorio de código. Cada uno trae código inicial y una comprobación
 * que se ejecuta con Pyodide después del programa, en el mismo espacio de nombres: el resultado
 * («aprobado» o el mensaje del assert) sale de ejecutar Python de verdad, no de comparar texto.
 */
export interface PythonExercise {
  id: string;
  title: string;
  prompt: string;
  starter: string;
  /** Asserts con mensajes en español; vacío = práctica libre sin comprobación. */
  check: string;
}

export const PYTHON_EXERCISES: PythonExercise[] = [
  {
    id: "adc",
    title: "Lectura del ADC a voltaje",
    prompt:
      "analogRead() del Arduino UNO devuelve un entero de 0 a 1023 (10 bits). El ejemplo ReadAnalogVoltage de Arduino lo convierte con lectura · (Vref / 1023). Escribe esa conversión con vref como parámetro.",
    starter: [
      "def adc_a_voltaje(lectura, vref=5.0):",
      "    # Convierte una lectura de 0 a 1023 en voltios.",
      "    return 0",
      "",
      "",
      "print(adc_a_voltaje(512))",
      "print(adc_a_voltaje(512, vref=3.3))",
    ].join("\n"),
    check: [
      'assert abs(adc_a_voltaje(0)) < 1e-9, "adc_a_voltaje(0) debe dar 0 V."',
      'assert abs(adc_a_voltaje(1023) - 5.0) < 1e-9, "adc_a_voltaje(1023) debe dar 5 V."',
      'assert abs(adc_a_voltaje(512, 3.3) - 512 * 3.3 / 1023) < 1e-9, "Usa el parámetro vref en lugar de 5 fijo."',
    ].join("\n"),
  },
  {
    id: "mediana",
    title: "Mediana de lecturas del ultrasónico",
    prompt:
      "Un HC-SR04 a veces devuelve un eco perdido (un valor enorme). La mediana lo ignora mejor que el promedio. Escribe mediana(lecturas) sin modificar la lista original. Con una cantidad par de datos, promedia los dos del centro.",
    starter: [
      "def mediana(lecturas):",
      "    # Ordena una copia y toma el valor del centro.",
      "    return 0",
      "",
      "",
      "distancias = [31.2, 30.8, 400.0, 31.0, 30.9]",
      "print('promedio:', sum(distancias) / len(distancias))",
      "print('mediana:', mediana(distancias))",
    ].join("\n"),
    check: [
      'datos = [5, 1, 4, 2, 3]',
      'assert mediana(datos) == 3, "La mediana de [5, 1, 4, 2, 3] es 3."',
      'assert datos == [5, 1, 4, 2, 3], "No modifiques la lista original: ordena una copia (sorted)."',
      'assert mediana([1, 2, 3, 4]) == 2.5, "Con una cantidad par, promedia los dos valores del centro."',
      'assert mediana([31.2, 30.8, 400.0, 31.0, 30.9]) == 31.0, "El eco perdido de 400 no debe mover la mediana."',
    ].join("\n"),
  },
  {
    id: "control-p",
    title: "Corrección proporcional con saturación",
    prompt:
      "En un seguidor de línea, la corrección P es kp · error, pero el PWM solo llega a ±255. Escribe correccion(error, kp, limite=255) que devuelva kp · error recortado entre −limite y +limite.",
    starter: [
      "def correccion(error, kp, limite=255):",
      "    return kp * error",
      "",
      "",
      "for e in [-300, -40, 0, 25, 500]:",
      "    print(e, '->', correccion(e, kp=1.5))",
    ].join("\n"),
    check: [
      'assert correccion(10, 2) == 20, "Sin saturar, la corrección es kp · error."',
      'assert correccion(500, 1.5) == 255, "Por arriba debe recortarse a +limite."',
      'assert correccion(-500, 1.5) == -255, "Por abajo debe recortarse a −limite."',
      'assert correccion(100, 2, limite=150) == 150, "Usa el parámetro limite."',
    ].join("\n"),
  },
  {
    id: "media-movil",
    title: "Filtro de media móvil",
    prompt:
      "Suaviza las lecturas de un sensor promediando ventanas de n datos seguidos. media_movil(datos, n) devuelve una lista con len(datos) − n + 1 promedios.",
    starter: [
      "def media_movil(datos, n):",
      "    salida = []",
      "    # Recorre cada ventana de n datos y guarda su promedio.",
      "    return salida",
      "",
      "",
      "lecturas = [500, 520, 480, 900, 510, 505]",
      "print(media_movil(lecturas, 3))",
    ].join("\n"),
    check: [
      'r = media_movil([1, 2, 3, 4, 5], 2)',
      'assert len(r) == 4, "Con 5 datos y n = 2 deben salir 4 promedios."',
      'assert r == [1.5, 2.5, 3.5, 4.5], "Revisa los promedios de cada ventana."',
      'assert media_movil([7, 7, 7], 3) == [7], "Una sola ventana completa da un solo promedio."',
    ].join("\n"),
  },
  {
    id: "libre",
    title: "Consola libre",
    prompt: "Escribe cualquier programa de Python. Se ejecuta en tu navegador, sin red ni acceso a tus archivos, y se detiene a los 5 segundos.",
    starter: ["import math", "", "for grados in range(0, 361, 45):", "    print(grados, round(math.sin(math.radians(grados)), 3))"].join("\n"),
    check: "",
  },
];

/** Soluciones de referencia, solo para las pruebas automáticas (no se muestran en la interfaz). */
export const PYTHON_REFERENCE_SOLUTIONS: Record<string, string> = {
  adc: "def adc_a_voltaje(lectura, vref=5.0):\n    return lectura * vref / 1023\n",
  mediana: "def mediana(l):\n    s = sorted(l)\n    n = len(s)\n    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2\n",
  "control-p": "def correccion(error, kp, limite=255):\n    return max(-limite, min(limite, kp * error))\n",
  "media-movil": "def media_movil(d, n):\n    return [sum(d[i:i + n]) / n for i in range(len(d) - n + 1)]\n",
};
