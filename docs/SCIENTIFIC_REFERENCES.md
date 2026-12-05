# Referencias científicas y técnicas

**Fecha:** 2026-12-05 · **Autor:** Claude Code

El producto usa dos tipos de referencia, que no deben confundirse:

1. **Datos de componentes con cita verificable** (`content/components.ts`). Cada dato del atlas (pinout, voltaje, corriente o tabla de verdad) indica la fuente y el apartado donde aparece. `tests/unit/component-library.test.ts` exige que cada dato tenga fuente y sección, y que los enlaces existan en el registro. No se inventan pinouts: si un dato no está en la fuente, no se publica.
2. **Referencias bibliográficas de las lecciones** (`references:` en `content/curriculum/*.ts`). Indican de dónde viene el modelo o el método que enseña el concepto. Son etiquetas de obra, sin número de página. **Ningún especialista ha revisado todavía que cada concepto coincida con su fuente**: es parte de la validación humana pendiente (0 % en la matriz de calidad).

## 1. Hojas de datos y documentación oficial (atlas de componentes)

| Id | Documento | Editor | Se usa para |
|---|---|---|---|
| `uno-docs` | UNO R3 — Tech Specs | Arduino | Microcontrolador, pines, voltajes, corriente por pin, memoria |
| `uno-datasheet` | Arduino UNO R3 — Product Reference Manual (SKU A000066) | Arduino | Bus I²C (A4/A5), conectores |
| `uno-pinout` | Arduino UNO R3 — Full Pinout (A000066) | Arduino | Pines PWM (~), serie |
| `core-wiring` | ArduinoCore-avr, `cores/arduino/wiring.c` | Arduino (código abierto) | Configuración de temporizadores en `init()`: frecuencia del PWM por pin (calculada y marcada como «calculado, no publicado») |
| `analogread` | analogRead() — Language Reference | Arduino | Resolución del ADC |
| `analogwrite` | analogWrite() — Language Reference | Arduino | Rango del ciclo de trabajo (0–255) |
| `esp32-wroom` | ESP32-WROOM-32 Datasheet | Espressif | Pines del módulo, GPIO solo de entrada |
| `esp32-series` | ESP32 Series Datasheet | Espressif | ADC, periféricos |
| `hcsr04` | Ultrasonic Ranging Module HC-SR04 | Distribuido por SparkFun | Rango 2–400 cm, pulso de disparo, d = t·c/2 |
| `tcrt5000` | TCRT5000, TCRT5000L — Reflective Optical Sensor with Transistor Output | Vishay | Emisor IR de 950 nm, fototransistor, distancia de trabajo |
| `tcs3472` | TCS3472 Color Light-to-Digital Converter with IR Filter | ams (distribuido por Adafruit) | Interfaz I²C, filtro IR |
| `tb6612` | TB6612FNG — Driver IC for Dual DC motor | Toshiba | Tabla de verdad (IN1, IN2, PWM, STBY), usada por el puente H, el generador Arduino y el taller 3D |

Las URL completas están en `content/components.ts`. Ninguna se descarga ni se incrusta: el atlas enlaza a la fuente.

## 2. Bibliografía de las lecciones

| Referencia | Dónde se cita | Usos | Qué respalda |
|---|---|---|---|
| K. J. Åström y R. M. Murray, *Feedback Systems*, 2.ª ed., Princeton University Press | `line-4.ts` | 3 | Control P, PI y PID; anti-windup; filtro de la derivada (banco PID, 2.4-016) |
| Documentación de OpenCV (docs.opencv.org) | `line-6.ts`, `maze-6.ts` | 11 | `filter2D`, rellenos de borde, umbrales, morfología y HSV. El banco de convolución reproduce la semántica de bordes de OpenCV y su prueba la contrasta |
| R. Szeliski, *Computer Vision: Algorithms and Applications*, 2.ª ed. | `line-6.ts` | 5 | Convolución y correlación, gradientes, Sobel |
| S. Thrun, W. Burgard y D. Fox, *Probabilistic Robotics* | `maze-3.ts`, `maze-5.ts` | 6 | Localización por histograma, filtro de partículas, SLAM en cuadrícula (Rao-Blackwell, 3.5-025) |
| G. Welch y G. Bishop, *An Introduction to the Kalman Filter*, UNC TR 95-041 | `maze-5.ts` (3.5-026) | 1 | Predicción, corrección y ganancia de Kalman. El banco calcula la ganancia estacionaria con la ecuación de Riccati escalar y su prueba la contrasta |
| S. Russell y P. Norvig, *Artificial Intelligence: A Modern Approach* | `maze-5.ts` | 4 | Búsqueda (BFS, DFS, A*), planificación |
| T. Cormen et al., *Introduction to Algorithms* | `maze-4.ts` | 4 | Grafos, BFS y DFS, complejidad |
| Documentación de scikit-learn: evaluación de modelos (scikit-learn.org) | `maze-6.ts` | 2 | Matriz de confusión, precisión y exhaustividad |
| Vishay TCRT5000, hoja de datos | `line-5.ts`, `spec-1.ts` | 3 | Sensor de reflectancia |
| Arduino UNO R3, documentación oficial | `spec-1.ts` | — | Plataforma de referencia |
| Reglas oficiales vigentes de RoboCupJunior Rescue Line y Rescue Maze (junior.robocup.org) | `line-5.ts`, `line-7.ts`, `maze-1.ts`, `maze-6.ts`, `maze-7.ts` | 21 | La lección remite a la edición vigente. **No se reproducen ni se inventan reglas**: las pistas y laberintos de la arena son escenarios de práctica, no reglamentos oficiales |
| Matriz curricular The Big Science (secciones 1.1–4.1) | Todas las lecciones | 105 | Fuente curricular del propietario: qué se enseña y en qué orden. No es una fuente científica |

## 3. Software de terceros que ejecuta código del alumno

| Componente | Versión | Licencia | Uso | Origen |
|---|---|---|---|---|
| Pyodide | en `public/vendor/versions.json` | MPL-2.0 | CPython en WebAssembly dentro de un Worker | Copiado de `node_modules` por `scripts/copy-vendor.mjs`; sin CDN |
| OpenCV.js (`@techstark/opencv-js`) | en `public/vendor/versions.json` | Apache-2.0 | Visión en el navegador (no es Python cv2) | Ídem |
| three.js | `package.json` | MIT | Escena 3D de «Mi robot» | Paquete npm |
| CodeMirror 6 | `package.json` | MIT | Editor de código | Paquete npm |
| axe-core | 4.14.1 | MPL-2.0 | Solo pruebas (dependencia de desarrollo) | Paquete npm |

## Reglas para añadir una referencia

- Cita la obra o el documento oficial que de verdad respalda el modelo, no una fuente genérica.
- Un dato numérico de un componente va en `content/components.ts` con `source` y `where`.
- Si el modelo simplifica la fuente (por ejemplo, Kalman escalar o LED con Vf fija), la cabecera del simulador y la lección lo declaran.
- Una referencia no hace que el concepto cuente como verificado. Eso exige una prueba de referencia (`docs/SIMULATOR_VALIDATION.md`) y, después, la revisión de un especialista registrada en `content/curriculum/reviews.ts`.
