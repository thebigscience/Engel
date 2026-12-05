# Cobertura curricular

Generado con `node scripts/curriculum-coverage.mjs` a partir del contenido publicado. No edites este archivo a mano: `tests/unit/curriculum-coverage.test.ts` comprueba que coincide con las lecciones.

Fuente: content/curriculum/matriz.json (transcripción de The_Big_Science_Matriz_Curricular_Robotica.pdf; ante discrepancia prevalece el PDF).

## Resumen

| Elemento de la matriz | Total | Cubierto |
| --- | --- | --- |
| Conceptos (secciones 1 a 4) | 399 | 399 en 105 lecciones |
| Recursos generales (sección 5) | 28 | 10 integrados, 15 parciales, 3 no implementados |
| Diferenciación primaria y secundaria (sección 6) | 12 | 9 integradas, 3 parciales |
| Elementos de estructura por concepto (sección 7) | 14 | 14 de 14 presentes o justificados en todos los conceptos |

Un concepto cuenta como cubierto cuando tiene una unidad publicada con los 14 elementos de la sección 7, cada uno presente o justificado como no pertinente con una razón concreta.

## 1. Conceptos por sección

| Sección | Título | Ruta | Cubiertos | Lecciones | Faltan |
| --- | --- | --- | --- | --- | --- |
| 1.1 | Fundamentos de robótica | Kids | 8/8 | 3 | — |
| 1.2 | Mecánica y física | Kids | 15/15 | 4 | — |
| 1.3 | Electricidad y electrónica | Kids | 25/25 | 7 | — |
| 1.4 | Sensores y percepción del entorno | Kids | 14/14 | 4 | — |
| 1.5 | Programación y pensamiento computacional | Kids | 19/19 | 5 | — |
| 1.6 | Control del robot y seguimiento de línea | Kids | 10/10 | 3 | — |
| 1.7 | Metodología de ingeniería | Kids | 7/7 | 2 | — |
| 2.1 | Mecánica y diseño de ingeniería | Line | 22/22 | 7 | — |
| 2.2 | Electrónica y sistemas embebidos | Line | 32/32 | 8 | — |
| 2.3 | Programación de robots | Line | 21/21 | 4 | — |
| 2.4 | Matemáticas y sistemas de control | Line | 19/19 | 4 | — |
| 2.5 | Rescue Line mediante sensores TCRT5000 | Line | 16/16 | 5 | — |
| 2.6 | Rescue Line mediante cámara y visión por computadora | Line | 40/40 | 8 | — |
| 2.7 | Sistemas de rescate y autonomía | Line | 12/12 | 3 | — |
| 3.1 | Mecánica especializada | Maze | 14/14 | 3 | — |
| 3.2 | Electrónica, instrumentación y sensores | Maze | 23/23 | 5 | — |
| 3.3 | Matemáticas y representación espacial | Maze | 13/13 | 3 | — |
| 3.4 | Programación y estructuras de datos | Maze | 15/15 | 5 | — |
| 3.5 | Navegación, localización y mapeo | Maze | 26/26 | 7 | — |
| 3.6 | Visión artificial y reconocimiento de elementos de rescate | Maze | 13/13 | 4 | — |
| 3.7 | Arquitectura autónoma y misiones de rescate | Maze | 13/13 | 5 | — |
| 4.1 | Conocimientos transversales y especializaciones | Especialización | 22/22 | 6 | — |

## 2. Estructura de cada concepto (sección 7)

«No pertinente» significa que la unidad declara por qué el elemento no aplica (por ejemplo, un concepto de definición no tiene experimento de predicción, o un concepto sin programación no lleva código).

| Id | Elemento | Presente | No pertinente (justificado) | Ausente |
| --- | --- | --- | --- | --- |
| 7-001 | Pregunta inicial | 399 | 0 | 0 |
| 7-002 | Explicación conceptual | 399 | 0 | 0 |
| 7-003 | Representación visual | 399 | 0 | 0 |
| 7-004 | Fundamento científico | 399 | 0 | 0 |
| 7-005 | Ejemplo aplicado | 399 | 0 | 0 |
| 7-006 | Simulación interactiva | 387 | 12 | 0 |
| 7-007 | Experimento guiado | 310 | 89 | 0 |
| 7-008 | Ejercicios de comprensión | 399 | 0 | 0 |
| 7-009 | Reto práctico | 358 | 41 | 0 |
| 7-010 | Errores frecuentes | 399 | 0 | 0 |
| 7-011 | Implementación física | 384 | 15 | 0 |
| 7-012 | Implementación mediante código | 84 | 315 | 0 |
| 7-013 | Conexión con otros conceptos | 399 | 0 | 0 |
| 7-014 | Registro de aprendizaje | 399 | 0 | 0 |

## 3. Recursos generales (sección 5)

Los recursos se integran en el contexto de cada lección; los que existen como espacio propio se abren desde Laboratorio o Mis proyectos. «Lecciones» cuenta las lecciones que usan alguno de sus modelos o interactivos.

| Id | Recurso | Prioridad | Estado | Lecciones | Dónde | Qué falta |
| --- | --- | --- | --- | --- | --- | --- |
| 5-001 | Atlas interactivo de componentes | Muy alta | Parcial | — | Atlas de componentes (/biblioteca) | Sin modelos 3D: no se dibujan placas genéricas porque cada placa tiene un pinout concreto; un modelo 3D requiere archivos con licencia de cada fabricante. Solo 6 componentes; faltan los que aparecen en Maze y especializaciones (IMU, VL53L0X, servos, cámaras). |
| 5-002 | Laboratorio de electrónica | Muy alta | Parcial | 12 | Protoboard y multímetro (/labs/protoboard); Divisor de voltaje (/labs/ohm-divisor); Puente H (/labs/puente-h); LED y resistencia (/academia/line/led-resistencia) | La protoboard libre resuelve solo corriente continua con resistores, LED, botón y potenciómetro: no hay transitorios, circuitos integrados ni microcontrolador sobre la protoboard. |
| 5-003 | Constructor 3D de robots | Muy alta | Parcial | — | Constructor de robots (/robots); Mi robot (Kids) (/mi-robot) | La vista 3D de Kids arma un robot de 12 piezas fijas; el constructor de Engineering es de configuración en 2D. No hay un editor 3D de piezas libres ni de mecanismos. |
| 5-004 | Editor de programación por bloques | Muy alta | Parcial | 7 | Arena Kids (/arena/kids); Editor (bloques a C++) (/labs/editor) | Los bloques de la Arena Kids y los del editor son dos editores distintos: los de Kids no generan C++. El C++ generado no se compila en este entorno (falta arduino-cli); la interfaz lo dice. |
| 5-005 | IDE de Arduino C++ | Muy alta | Parcial | 15 | Editor (/labs/editor) | La compilación real está apagada: el servidor solo compila en un contenedor Docker sin red y con imagen fijada (lib/codegen/compile-sandbox.ts), y ni Docker ni arduino-cli están instalados aquí. Nada se sube a una placa ni se ejecuta el binario: solo se compila. |
| 5-006 | IDE de Python | Muy alta | Parcial | 1 | Editor (/labs/editor) | Solo la biblioteca estándar: NumPy y OpenCV para Python no están instalados, así que los programas de visión no se ejecutan en Python. Los fragmentos de Python dentro de las lecciones se leen, no se ejecutan; se ejecutan en el editor. |
| 5-007 | Laboratorio de sensores | Muy alta | Integrado | 17 | Ultrasonido (/labs/ultrasonido); Reflectancia (/labs/reflectancia) | — |
| 5-008 | Simulador seguidor de línea | Muy alta | Parcial | 13 | Arena Line (/arena/linea) | Tres pistas predefinidas, sin editor de pistas. El control se configura con parámetros, no con código del alumno. |
| 5-009 | Simulador Rescue Line | Muy alta | Parcial | 9 | Dentro de las lecciones | No hay una pista completa de Rescue Line con todos los elementos juntos en la arena. |
| 5-010 | Simulador Rescue Maze | Muy alta | Integrado | 10 | Arena Maze (/arena/laberinto) | — |
| 5-011 | Laboratorio de visión artificial | Muy alta | Parcial | 13 | Vision Studio (/labs/vision) | Dentro de las lecciones las operaciones están implementadas en TypeScript sobre imágenes sintéticas. Vision Studio usa OpenCV.js real (JavaScript), no Python cv2, y no se presenta como tal. Vision Studio acepta una imagen subida por el alumno; no procesa video. |
| 5-012 | Laboratorio de sistemas de control | Muy alta | Integrado | 8 | Dentro de las lecciones | — |
| 5-013 | Laboratorio de algoritmos | Muy alta | Integrado | 8 | Dentro de las lecciones | — |
| 5-014 | Laboratorio de física | Alta | Integrado | 11 | Robot diferencial (/labs/diferencial) | — |
| 5-015 | Laboratorio de matemáticas | Alta | Integrado | 11 | Dentro de las lecciones | — |
| 5-016 | Editor de diagramas de flujo | Alta | No implementado | — | Dentro de las lecciones | No existe un editor de diagramas de flujo ejecutable. |
| 5-017 | Editor de máquinas de estados | Alta | Parcial | 4 | Dentro de las lecciones | No hay editor para definir estados y transiciones propias. |
| 5-018 | Generador de pistas y laberintos | Alta | Parcial | — | Arena Maze (/arena/laberinto) | No hay creación manual de laberintos ni generador de pistas de línea. |
| 5-019 | Laboratorio de instrumentación | Alta | Parcial | 8 | Osciloscopio (/labs/osciloscopio); Protoboard y multímetro (/labs/protoboard) | El multímetro mide solo circuitos de corriente continua armados en la protoboard. |
| 5-020 | Laboratorio de mecanismos | Alta | Integrado | 10 | Engranajes (/labs/engranajes) | — |
| 5-021 | Manuales interactivos de ensamble | Alta | Parcial | — | Constructor de robots (/robots) | No hay ilustraciones de ensamble con piezas resaltadas ni verificación por foto o sensor. |
| 5-022 | Bitácora de ingeniería | Alta | Integrado | — | Mi robot (bitácora Kids) (/mi-robot); Mis proyectos (bitácora de ingeniería) (/proyectos) | — |
| 5-023 | Tutor de inteligencia artificial | Alta | No implementado | — | Ayuda (/ayuda) | No hay tutor de IA: requiere credenciales de un proveedor, un backend que las guarde fuera del navegador y una revisión de privacidad para menores. No se simula una IA inexistente. |
| 5-024 | Sistema de retos y ejercicios | Alta | Integrado | — | Aprender (/academia); Simuladores de pista (/arena) | — |
| 5-025 | Dashboard de aprendizaje | Alta | Parcial | — | Panel del coach (/coach) | El dominio se agrega por competencia y lección, no por cada uno de los 399 conceptos. El panel con datos reales requiere configurar Supabase; sin él se muestra un equipo de demostración. |
| 5-026 | Laboratorio de inteligencia artificial | Media | Integrado | 3 | Dentro de las lecciones | — |
| 5-027 | Laboratorio de ROS 2 | Especialización | No implementado | — | Dentro de las lecciones | No hay laboratorio de ROS 2: ejecutarlo requiere ROS 2 instalado en una computadora o un contenedor; no se simula. |
| 5-028 | Gemelo digital del robot físico | Especialización | Parcial | 1 | Dentro de las lecciones | Las mediciones son una serie de referencia; no hay conexión con un robot físico ni importación de datos reales. |

## 4. Diferenciación pedagógica (sección 6)

| Id | Característica | Primaria (Kids) | Secundaria (Engineering) | Estado | Qué falta |
| --- | --- | --- | --- | --- | --- |
| 6-001 | Distribución orientativa del contenido | Cada concepto Kids es una secuencia de pantallas con ilustración, interactivo o simulador y una idea breve por pantalla; el validador avisa si un párrafo Kids es largo. | Cada concepto suma explicación técnica, fundamento científico, fórmula, ejemplo resuelto y código a los interactivos. | Parcial | La proporción 80/20 y 60/40 es orientativa; se mide el porcentaje de conceptos con interactivo y la longitud de las explicaciones, no el tiempo de pantalla. |
| 6-002 | Explicaciones | Explicaciones de 1 a 3 frases con analogías (tu robot, agua en tuberías, murciélago). | Explicación técnica, fundamento científico con unidades y supuestos, y ejemplo aplicado a un robot real. | Integrado | — |
| 6-003 | Programación | Programación por bloques en la Arena Kids y en lecciones; la misión «De bloques a código» hace la transición a Arduino C++. | Arduino C++ y Python explicados línea por línea, trazas de ejecución paso a paso y algoritmos de búsqueda, control y visión. | Parcial | No hay editor de código ejecutable (ver recurso 5-005 y 5-006). |
| 6-004 | Matemáticas | Matemáticas intuitivas: comparar, contar, medir con regla y ver la relación en el simulador, sin fórmulas algebraicas. | Fórmulas con variables, unidades y rango de validez, ejemplos resueltos y gráficas de salida de los modelos. | Integrado | — |
| 6-005 | Electrónica | Circuito cerrado, LED, interruptor y corto en el interactivo de circuito; conectar pines de Arduino. | Análisis con Ohm y Kirchhoff, divisores, reguladores y drivers; selección de componentes con datos citados en el Atlas y el constructor. | Integrado | — |
| 6-006 | Mecánica | Capítulo «Arma tu robot»: construcción guiada pieza por pieza: tu robot gana piezas en cada misión. | Dimensionamiento de torque, trenes de engranes, tracción, estabilidad, tolerancias y tiempo de impresión 3D. | Parcial | No hay fabricación asistida (CAD o exportación de piezas). |
| 6-007 | Simuladores | Interactivos guiados con pocos controles y una meta por pantalla; el botón Siguiente espera a que se logre. | Laboratorios de modelo con varios parámetros, salidas numéricas y exploración libre, además de arenas configurables. | Integrado | — |
| 6-008 | Proyectos | Misiones con instrucciones paso a paso agrupadas en capítulos. | Retos en la arena con criterios medibles y el constructor de robots con restricciones de compatibilidad, corriente y voltaje. | Integrado | — |
| 6-009 | Retroalimentación | Retroalimentación inmediata y visual: «¡Meta lograda!», el LED que enciende o el robot que choca; la mascota celebra cada misión. | Diagnóstico de errores frecuentes: las comprobaciones numéricas reconocen respuestas equivocadas típicas y explican la causa. | Integrado | — |
| 6-010 | Evaluación | Retos en simulador, demostraciones con predicción y construcción del robot digital. | Ejercicios, experimentos con predicción, código explicado y proyectos en la arena y el constructor. | Integrado | — |
| 6-011 | Documentación | Bitácora ilustrada en Mi robot: qué construí, qué probé, qué falló y cómo lo mejoré, con un dibujo elegido. | Bitácora de ingeniería en Mis proyectos con objetivo, hipótesis, prueba, resultado con unidades y mejora. | Integrado | — |
| 6-012 | Autonomía | Progresiva y guiada: una misión siguiente clara y pasos que se desbloquean al lograr la meta. | Laboratorio y arenas de uso libre, especializaciones opcionales tras 10 lecciones y bitácora para diseñar experimentos propios. | Integrado | — |

### Medición por experiencia

| Indicador | Kids | Engineering |
| --- | --- | --- |
| Conceptos | 98 | 301 |
| Con simulador o interactivo | 98 % | 97 % |
| Caracteres promedio de la explicación conceptual | 110 | 156 |
| Con fórmula explícita | 0 % | 40 % |
| Con ejemplo resuelto | 0 % | 100 % |
| Controles promedio por simulador de modelo | 1.9 | 2.2 |
| Comprobaciones numéricas con diagnóstico de errores frecuentes | 3 | 127 |
| Código mostrado por lenguaje | arduino: 14 | cpp: 18, arduino: 24, python: 27, shell: 1 |

## 5. Grafo de conocimiento

El grafo completo está en `docs/CURRICULUM_COVERAGE.json` (`graph.nodes`, `graph.edges`, `graph.lessons`). Cada arista va del concepto base al concepto que lo usa. Las relaciones explícitas se escriben en `content/curriculum/prerequisites.ts`; `lib/curriculum/graph.ts` las valida (referencias, ciclos, orden de la ruta y reglas entre rutas).

| Dato | Valor |
| --- | --- |
| Nodos (conceptos) | 399 |
| Aristas «requiere» (prerrequisito duro) | 438 |
| Aristas «recomienda» (repaso útil) | 18 |
| Aristas «relaciona» (sin orden) | 24 |
| Aristas de secuencia dentro de una lección | 156 |
| Conceptos con al menos un «requiere» | 346 |
| Requisitos de Maze o especialización que viven en Rescue Line | 42 |
| Lecciones con prerrequisitos | 98 |
| Aristas hacia conceptos inexistentes | 0 |
| Ciclos | 0 |
| Lazos y relaciones duplicadas | 0 |
| Requisitos fuera de orden o de ruta | 0 |
| Conceptos aislados | 0 |
| Prerrequisitos de lección inexistentes | 0 |

## 6. Concepto por concepto

| Id | Concepto | Lección | Rutas | Elementos | Interactivos | Código |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1-001 | ¿Qué es un robot? | kids-robots-a-tu-alrededor | kids | 11 + 3 no pertinentes | k-robot-or-not | — |
| 1.1-002 | Partes de un robot | kids-robots-a-tu-alrededor | kids | 12 + 2 no pertinentes | k-robot-parts | — |
| 1.1-003 | Robots autónomos | kids-robot-autonomo | kids | 13 + 1 no pertinentes | open-closed | — |
| 1.1-004 | Sensores | kids-siente-piensa-actua | kids | 11 + 3 no pertinentes | k-sense-think-act | — |
| 1.1-005 | Actuadores | kids-siente-piensa-actua | kids | 13 + 1 no pertinentes | motor-load | — |
| 1.1-006 | Controlador | kids-siente-piensa-actua | kids | 12 + 2 no pertinentes | kids-blocks | — |
| 1.1-007 | Entrada, procesamiento y salida | kids-robot-autonomo | kids | 11 + 3 no pertinentes | sense-think-act | — |
| 1.1-008 | Robótica en la vida cotidiana | kids-robots-a-tu-alrededor | kids | 11 + 3 no pertinentes | k-robot-uses | — |
| 1.2-001 | Chasis | kids-chasis-estable | kids | 13 + 1 no pertinentes | tip-over | — |
| 1.2-002 | Ruedas | kids-ruedas-y-ejes | kids | 13 + 1 no pertinentes | wheel-speed | — |
| 1.2-003 | Ejes | kids-ruedas-y-ejes | kids | 13 + 1 no pertinentes | axle-coupling | — |
| 1.2-004 | Motor DC | kids-motores-y-engranes | kids | 13 + 1 no pertinentes | motor-load | — |
| 1.2-005 | Engranajes | kids-motores-y-engranes | kids | 13 + 1 no pertinentes | gear-pair | — |
| 1.2-006 | Motorreductores TT | kids-motores-y-engranes | kids | 13 + 1 no pertinentes | tt-gearbox | — |
| 1.2-007 | Rueda loca | kids-ruedas-y-ejes | kids | 11 + 3 no pertinentes | kids-wheels | — |
| 1.2-008 | Fricción | kids-fuerza-y-velocidad | kids | 13 + 1 no pertinentes | ramp-grip | — |
| 1.2-009 | Fuerza | kids-fuerza-y-velocidad | kids | 13 + 1 no pertinentes | push-force | — |
| 1.2-010 | Velocidad | kids-fuerza-y-velocidad | kids | 13 + 1 no pertinentes | speed-track | — |
| 1.2-011 | Torque | kids-motores-y-engranes | kids | 13 + 1 no pertinentes | lever-torque | — |
| 1.2-012 | Centro de gravedad | kids-chasis-estable | kids | 13 + 1 no pertinentes | tip-over | — |
| 1.2-013 | Movimiento diferencial | kids-ruedas-y-ejes | kids | 13 + 1 no pertinentes | diff-wheels, kids-wheels | — |
| 1.2-014 | Colocación de sensores | kids-chasis-estable | kids | 13 + 1 no pertinentes | ir-reflect | — |
| 1.2-015 | Ensamble mecánico | kids-chasis-estable | kids | 10 + 4 no pertinentes | — | — |
| 1.3-001 | Electricidad | kids-que-es-la-electricidad | kids | 12 + 2 no pertinentes | water-voltage | — |
| 1.3-002 | Circuito eléctrico | kids-que-es-la-electricidad | kids | 11 + 3 no pertinentes | kids-circuit | — |
| 1.3-003 | Voltaje | kids-voltaje-y-corriente | kids | 13 + 1 no pertinentes | water-voltage | — |
| 1.3-004 | Corriente | kids-voltaje-y-corriente | kids | 12 + 2 no pertinentes | series-parallel | — |
| 1.3-005 | Resistencia eléctrica | kids-voltaje-y-corriente | kids | 13 + 1 no pertinentes | water-voltage | — |
| 1.3-006 | Conductores y aislantes | kids-que-es-la-electricidad | kids | 11 + 3 no pertinentes | k-conductors | — |
| 1.3-007 | Polaridad | kids-led-sin-quemar | kids | 11 + 3 no pertinentes | kids-circuit | — |
| 1.3-008 | GND | kids-led-sin-quemar | kids | 11 + 3 no pertinentes | k-arduino-pins | — |
| 1.3-009 | Circuitos en serie y paralelo | kids-circuitos-seguros | kids | 13 + 1 no pertinentes | series-parallel | — |
| 1.3-010 | Baterías | kids-voltaje-y-corriente | kids | 13 + 1 no pertinentes | battery-pack | — |
| 1.3-011 | Cortocircuitos | kids-circuitos-seguros | kids | 12 + 2 no pertinentes | short-circuit | — |
| 1.3-012 | Interruptores | kids-que-es-la-electricidad | kids | 11 + 3 no pertinentes | kids-circuit | — |
| 1.3-013 | Protoboard | kids-protoboard | kids | 12 + 2 no pertinentes | k-breadboard | — |
| 1.3-014 | Cables jumper | kids-protoboard | kids | 11 + 3 no pertinentes | kids-circuit | — |
| 1.3-015 | LED | kids-led-sin-quemar | kids | 13 + 1 no pertinentes | led-brightness | — |
| 1.3-016 | Resistencias | kids-led-sin-quemar | kids | 13 + 1 no pertinentes | led-brightness | — |
| 1.3-017 | Arduino y ESP32 | kids-arduino-pines | kids | 12 + 2 no pertinentes | k-arduino-pins | — |
| 1.3-018 | GPIO | kids-arduino-pines | kids | 12 + 2 no pertinentes | k-arduino-pins | arduino |
| 1.3-019 | Señales digitales | kids-arduino-pines | kids | 14/14 | digital-threshold | arduino |
| 1.3-020 | Señales analógicas | kids-arduino-pines | kids | 14/14 | analog-light | arduino |
| 1.3-021 | PWM | kids-motor-con-arduino | kids | 14/14 | pwm-signal | arduino |
| 1.3-022 | Puente H | kids-motor-con-arduino | kids | 11 + 3 no pertinentes | hbridge-designer | — |
| 1.3-023 | TB6612FNG | kids-motor-con-arduino | kids | 13 + 1 no pertinentes | k-tb6612 | arduino |
| 1.3-024 | Diagramas electrónicos | kids-protoboard | kids | 12 + 2 no pertinentes | k-schematic | — |
| 1.3-025 | Uso básico del multímetro | kids-circuitos-seguros | kids | 12 + 2 no pertinentes | k-multimeter | — |
| 1.4-001 | Luz visible | kids-luz-que-no-ves | kids | 13 + 1 no pertinentes | spectrum | — |
| 1.4-002 | Luz infrarroja | kids-luz-que-no-ves | kids | 13 + 1 no pertinentes | spectrum | — |
| 1.4-003 | Reflexión de la luz | kids-luz-que-no-ves | kids | 13 + 1 no pertinentes | ir-reflect | — |
| 1.4-004 | Absorción de luz | kids-luz-que-no-ves | kids | 13 + 1 no pertinentes | ir-reflect | — |
| 1.4-005 | Sensor TCRT5000 | kids-ojos-invisibles | kids | 12 + 2 no pertinentes | k-tcrt | — |
| 1.4-006 | Fototransistor | kids-ojos-invisibles | kids | 13 + 1 no pertinentes | analog-light | — |
| 1.4-007 | Detección de blanco y negro | kids-ojos-invisibles | kids | 11 + 3 no pertinentes | kids-line-sensor | — |
| 1.4-008 | Umbral de detección | kids-umbral-y-calibracion | kids | 14/14 | line-threshold | arduino |
| 1.4-009 | Calibración | kids-umbral-y-calibracion | kids | 13 + 1 no pertinentes | auto-calibration | — |
| 1.4-010 | Altura del sensor | kids-ojos-invisibles | kids | 13 + 1 no pertinentes | tcrt-curve | — |
| 1.4-011 | Arreglo de sensores | kids-umbral-y-calibracion | kids | 13 + 1 no pertinentes | weighted-position | — |
| 1.4-012 | Sensor ultrasónico | kids-otros-sentidos | kids | 13 + 1 no pertinentes | ultrasonic-echo | — |
| 1.4-013 | Sensor de contacto | kids-otros-sentidos | kids | 13 + 1 no pertinentes | contact-switch | — |
| 1.4-014 | Sensor de luminosidad | kids-otros-sentidos | kids | 13 + 1 no pertinentes | light-sensor | — |
| 1.5-001 | Algoritmos | kids-algoritmos | kids | 11 + 3 no pertinentes | kids-blocks | — |
| 1.5-002 | Secuencias | kids-algoritmos | kids | 13 + 1 no pertinentes | kids-blocks, prog-sequence | — |
| 1.5-003 | Pseudocódigo | kids-algoritmos | kids | 11 + 3 no pertinentes | prog-sequence | — |
| 1.5-004 | Diagramas de flujo | kids-algoritmos | kids | 12 + 2 no pertinentes | k-flowchart | — |
| 1.5-005 | Variables | kids-variables-y-datos | kids | 13 + 1 no pertinentes | prog-variables | arduino |
| 1.5-006 | Tipos de datos | kids-variables-y-datos | kids | 10 + 4 no pertinentes | k-data-types | — |
| 1.5-007 | Operadores aritméticos | kids-variables-y-datos | kids | 13 + 1 no pertinentes | axle-coupling | — |
| 1.5-008 | Operadores de comparación | kids-variables-y-datos | kids | 12 + 2 no pertinentes | prog-conditionals | — |
| 1.5-009 | Booleanos | kids-variables-y-datos | kids | 11 + 3 no pertinentes | prog-logic | — |
| 1.5-010 | Condicionales | kids-decisiones-y-repeticiones | kids | 12 + 2 no pertinentes | kids-blocks, prog-conditionals | arduino |
| 1.5-011 | Operadores lógicos | kids-decisiones-y-repeticiones | kids | 12 + 2 no pertinentes | prog-logic | — |
| 1.5-012 | Bucles | kids-decisiones-y-repeticiones | kids | 13 + 1 no pertinentes | kids-blocks, prog-loops | arduino |
| 1.5-013 | Funciones | kids-decisiones-y-repeticiones | kids | 12 + 2 no pertinentes | prog-functions | arduino |
| 1.5-014 | Lectura de sensores | kids-programa-tu-robot | kids | 13 + 1 no pertinentes | prog-arrays | arduino |
| 1.5-015 | Control de motores | kids-programa-tu-robot | kids | 13 + 1 no pertinentes | kids-wheels, diff-wheels | arduino |
| 1.5-016 | Temporización | kids-programa-tu-robot | kids | 11 + 3 no pertinentes | kids-traffic-light | — |
| 1.5-017 | Programación por bloques | kids-de-bloques-a-codigo | kids | 10 + 4 no pertinentes | kids-blocks | — |
| 1.5-018 | Introducción a Arduino C++ | kids-de-bloques-a-codigo | kids | 13 + 1 no pertinentes | prog-loops | arduino |
| 1.5-019 | Depuración | kids-de-bloques-a-codigo | kids | 13 + 1 no pertinentes | prog-debug | — |
| 1.6-001 | Control de movimiento | kids-lazo-abierto-y-cerrado | kids | 13 + 1 no pertinentes | diff-wheels | — |
| 1.6-002 | Retroalimentación | kids-lazo-abierto-y-cerrado | kids | 13 + 1 no pertinentes | lateral-error | — |
| 1.6-003 | Control de lazo abierto | kids-lazo-abierto-y-cerrado | kids | 13 + 1 no pertinentes | open-closed | — |
| 1.6-004 | Control de lazo cerrado | kids-lazo-abierto-y-cerrado | kids | 13 + 1 no pertinentes | open-closed | — |
| 1.6-005 | Seguimiento con dos sensores | kids-sigue-la-linea | kids | 14/14 | rule-follower | arduino |
| 1.6-006 | Seguimiento con tres sensores | kids-sigue-la-linea | kids | 13 + 1 no pertinentes | rule-follower | — |
| 1.6-007 | Detección de curvas | kids-sigue-la-linea | kids | 13 + 1 no pertinentes | rule-follower | — |
| 1.6-008 | Recuperación de línea | kids-sigue-la-linea | kids | 13 + 1 no pertinentes | gap-crossing | — |
| 1.6-009 | Ajuste de velocidad | kids-pruebas-y-velocidad | kids | 13 + 1 no pertinentes | adaptive-speed | — |
| 1.6-010 | Pruebas experimentales | kids-pruebas-y-velocidad | kids | 13 + 1 no pertinentes | trials | — |
| 1.7-001 | Identificación de problemas | kids-ingenieria-paso-a-paso | kids | 11 + 3 no pertinentes | k-problem-solution | — |
| 1.7-002 | Diseño conceptual | kids-ingenieria-paso-a-paso | kids | 11 + 3 no pertinentes | k-requirements | — |
| 1.7-003 | Prototipado | kids-ingenieria-paso-a-paso | kids | 11 + 3 no pertinentes | sense-think-act | — |
| 1.7-004 | Prueba y error | kids-ingenieria-paso-a-paso | kids | 13 + 1 no pertinentes | rule-follower | — |
| 1.7-005 | Optimización | kids-mejora-segura | kids | 13 + 1 no pertinentes | adaptive-speed | — |
| 1.7-006 | Seguridad | kids-mejora-segura | kids | 11 + 3 no pertinentes | k-safety | — |
| 1.7-007 | Documentación | kids-mejora-segura | kids | 10 + 4 no pertinentes | — | — |
| 2.1-001 | Diseño CAD | line-cad-planos-coordenadas | line | 10 + 4 no pertinentes | — | — |
| 2.1-002 | Dibujo técnico | line-cad-planos-coordenadas | line | 12 + 2 no pertinentes | e-drawing | — |
| 2.1-003 | Sistemas de coordenadas | line-cad-planos-coordenadas | line | 14/14 | pose-frames | cpp |
| 2.1-004 | Cinemática | line-movimiento-y-fuerzas | line | 13 + 1 no pertinentes | kinematics-1d | — |
| 2.1-005 | Dinámica | line-movimiento-y-fuerzas | line | 13 + 1 no pertinentes | newton-robot | — |
| 2.1-006 | Leyes de Newton | line-movimiento-y-fuerzas | line | 13 + 1 no pertinentes | push-force | — |
| 2.1-007 | Masa e inercia | line-movimiento-y-fuerzas | line | 13 + 1 no pertinentes | inertia-mass | — |
| 2.1-008 | Torque de motores | line-transmision-y-traccion | line | 13 + 1 no pertinentes | torque-sizing | — |
| 2.1-009 | Relación de transmisión | line-transmision-y-traccion | line | 13 + 1 no pertinentes | gear-train | — |
| 2.1-010 | RPM | line-transmision-y-traccion | line | 13 + 1 no pertinentes | rpm-linear | — |
| 2.1-011 | Tracción | line-transmision-y-traccion | line | 13 + 1 no pertinentes | traction | — |
| 2.1-012 | Cinemática diferencial | line-cinematica-diferencial | line | 14/14 | diff-wheels | cpp |
| 2.1-013 | Radio de giro | line-cinematica-diferencial | line | 13 + 1 no pertinentes | turn-radius | — |
| 2.1-014 | Distribución de masas | line-estabilidad | line | 13 + 1 no pertinentes | mass-distribution | — |
| 2.1-015 | Estabilidad en pendientes | line-estabilidad | line | 13 + 1 no pertinentes | slope-stability | — |
| 2.1-016 | Tolerancias mecánicas | line-fabricacion | line | 13 + 1 no pertinentes | fit-tolerance | — |
| 2.1-017 | Materiales de fabricación | line-fabricacion | line | 13 + 1 no pertinentes | materials | — |
| 2.1-018 | Impresión 3D | line-fabricacion | line | 13 + 1 no pertinentes | print-time | — |
| 2.1-019 | Mecanismos de recolección | line-mecanismos-y-camara | line | 13 + 1 no pertinentes | four-bar | — |
| 2.1-020 | Servomotores | line-mecanismos-y-camara | line | 14/14 | servo-pulse | arduino |
| 2.1-021 | Campo de visión mecánico | line-mecanismos-y-camara | line | 13 + 1 no pertinentes | camera-mount | — |
| 2.1-022 | Diseño modular | line-fabricacion | line | 11 + 3 no pertinentes | e-modules | — |
| 2.2-001 | Ley de Ohm | line-circuitos-y-energia | line | 13 + 1 no pertinentes | ohm-law | — |
| 2.2-002 | Leyes de Kirchhoff | line-circuitos-y-energia | line | 13 + 1 no pertinentes | kirchhoff | — |
| 2.2-003 | Potencia eléctrica | line-circuitos-y-energia | line | 13 + 1 no pertinentes | ohm-law | — |
| 2.2-004 | Energía eléctrica | line-circuitos-y-energia | line | 13 + 1 no pertinentes | energy-autonomy | — |
| 2.2-005 | Capacidad de baterías | line-baterias-y-reguladores | line | 13 + 1 no pertinentes | energy-autonomy | — |
| 2.2-006 | Baterías Li-ion y LiPo | line-baterias-y-reguladores | line | 13 + 1 no pertinentes | battery-pack | — |
| 2.2-007 | Reguladores de voltaje | line-baterias-y-reguladores | line | 13 + 1 no pertinentes | linear-regulator | — |
| 2.2-008 | Convertidores Buck | line-baterias-y-reguladores | line | 13 + 1 no pertinentes | buck | — |
| 2.2-009 | Convertidores Boost | line-baterias-y-reguladores | line | 13 + 1 no pertinentes | boost | — |
| 2.2-010 | Corriente de arranque | line-motores-y-drivers | line | 13 + 1 no pertinentes | motor-current | — |
| 2.2-011 | Corriente de bloqueo | line-motores-y-drivers | line | 13 + 1 no pertinentes | motor-current | — |
| 2.2-012 | Capacitores | line-semiconductores | line | 13 + 1 no pertinentes | capacitor-rc | — |
| 2.2-013 | Diodos | line-semiconductores | line | 13 + 1 no pertinentes | diode-iv | — |
| 2.2-014 | Transistores y MOSFET | line-semiconductores | line | 14/14 | mosfet-switch | arduino |
| 2.2-015 | Puentes H | line-motores-y-drivers | line | 13 + 1 no pertinentes | hbridge-designer | arduino |
| 2.2-016 | TB6612FNG y L298N | line-motores-y-drivers | line | 11 + 3 no pertinentes | e-driver-compare | — |
| 2.2-017 | Microcontroladores | line-microcontroladores | line | 13 + 1 no pertinentes | e-mcu | arduino |
| 2.2-018 | Raspberry Pi | line-microcontroladores | line | 13 + 1 no pertinentes | e-rpi | python |
| 2.2-019 | Microcontrolador vs. computadora | line-microcontroladores | line | 11 + 3 no pertinentes | e-mcu-vs-pc | — |
| 2.2-020 | ADC | line-senales-digitales | line | 14/14 | adc-quantize | arduino |
| 2.2-021 | Resolución digital | line-senales-digitales | line | 13 + 1 no pertinentes | adc-quantize | — |
| 2.2-022 | PWM | line-senales-digitales | line | 13 + 1 no pertinentes | pwm-signal | — |
| 2.2-023 | Frecuencia y ciclo de trabajo | line-senales-digitales | line | 13 + 1 no pertinentes | pwm-signal | — |
| 2.2-024 | UART | line-comunicacion-y-senales | line | 14/14 | uart-frame | arduino |
| 2.2-025 | I²C | line-comunicacion-y-senales | line | 14/14 | i2c-frame | arduino |
| 2.2-026 | SPI | line-comunicacion-y-senales | line | 13 + 1 no pertinentes | spi-frame | — |
| 2.2-027 | Niveles lógicos | line-comunicacion-y-senales | line | 13 + 1 no pertinentes | logic-levels | — |
| 2.2-028 | Ruido eléctrico | line-comunicacion-y-senales | line | 14/14 | noise-signal | arduino |
| 2.2-029 | Diagramas esquemáticos | line-diseno-electronico | line | 12 + 2 no pertinentes | e-schematic | — |
| 2.2-030 | Diseño de PCB | line-diseno-electronico | line | 12 + 2 no pertinentes | e-pcb | — |
| 2.2-031 | Soldadura electrónica | line-diseno-electronico | line | 11 + 3 no pertinentes | e-solder | — |
| 2.2-032 | Instrumentación electrónica | line-diseno-electronico | line | 12 + 2 no pertinentes | e-scope | — |
| 2.3-001 | Arduino C++ | line-lenguajes-y-datos | line | 13 + 1 no pertinentes | prog-variables | arduino |
| 2.3-002 | Python | line-lenguajes-y-datos | line | 13 + 1 no pertinentes | prog-python | python |
| 2.3-003 | Sintaxis y semántica | line-lenguajes-y-datos | line | 12 + 2 no pertinentes | prog-conditionals | — |
| 2.3-004 | Variables y constantes | line-lenguajes-y-datos | line | 12 + 2 no pertinentes | prog-variables | — |
| 2.3-005 | Tipos y conversiones de datos | line-lenguajes-y-datos | line | 13 + 1 no pertinentes | prog-variables | — |
| 2.3-006 | Arreglos y listas | line-estructuras-y-funciones | line | 13 + 1 no pertinentes | prog-arrays | arduino |
| 2.3-007 | Matrices | line-estructuras-y-funciones | line | 12 + 2 no pertinentes | prog-matrix | — |
| 2.3-008 | Funciones y parámetros | line-estructuras-y-funciones | line | 12 + 2 no pertinentes | prog-functions | — |
| 2.3-009 | Ámbito de variables | line-estructuras-y-funciones | line | 13 + 1 no pertinentes | prog-functions | arduino |
| 2.3-010 | Programación modular | line-estructuras-y-funciones | line | 11 + 3 no pertinentes | — | cpp |
| 2.3-011 | Librerías | line-estructuras-y-funciones | line | 11 + 3 no pertinentes | — | arduino |
| 2.3-012 | Programación orientada a objetos | line-estructuras-y-funciones | line | 12 + 2 no pertinentes | prog-oop | — |
| 2.3-013 | Máquinas de estados finitos | line-programas-reactivos | line | 13 + 1 no pertinentes | prog-fsm | arduino |
| 2.3-014 | Programación no bloqueante | line-programas-reactivos | line | 14/14 | prog-millis | arduino |
| 2.3-015 | Interrupciones | line-programas-reactivos | line | 13 + 1 no pertinentes | prog-interrupt | arduino |
| 2.3-016 | Comunicación serial | line-programas-reactivos | line | 12 + 2 no pertinentes | prog-serial | — |
| 2.3-017 | Manejo de errores | line-programas-reactivos | line | 13 + 1 no pertinentes | prog-serial | arduino |
| 2.3-018 | Complejidad algorítmica | line-calidad-de-software | line | 13 + 1 no pertinentes | complexity | — |
| 2.3-019 | Depuración avanzada | line-calidad-de-software | line | 12 + 2 no pertinentes | prog-debug | — |
| 2.3-020 | Git y control de versiones | line-calidad-de-software | line | 13 + 1 no pertinentes | git-history | shell |
| 2.3-021 | Pruebas unitarias | line-calidad-de-software | line | 12 + 2 no pertinentes | prog-unit-test | — |
| 2.4-001 | Proporcionalidad | line-matematicas-aplicadas | line | 13 + 1 no pertinentes | proportional | — |
| 2.4-002 | Funciones matemáticas | line-matematicas-aplicadas | line | 13 + 1 no pertinentes | math-function | — |
| 2.4-003 | Trigonometría | line-matematicas-aplicadas | line | 13 + 1 no pertinentes | trig | — |
| 2.4-004 | Vectores | line-matematicas-aplicadas | line | 13 + 1 no pertinentes | vectors | — |
| 2.4-005 | Estadística descriptiva | line-datos-y-filtros | line | 13 + 1 no pertinentes | statistics | — |
| 2.4-006 | Frecuencia de muestreo | line-datos-y-filtros | line | 13 + 1 no pertinentes | sampling | — |
| 2.4-007 | Filtrado de señales | line-datos-y-filtros | line | 14/14 | low-pass | arduino |
| 2.4-008 | Media móvil | line-datos-y-filtros | line | 13 + 1 no pertinentes | moving-average | — |
| 2.4-009 | Normalización | line-datos-y-filtros | line | 14/14 | normalization | arduino |
| 2.4-010 | Error de control | line-control-basico | line | 13 + 1 no pertinentes | lateral-error | — |
| 2.4-011 | Setpoint | line-control-basico | line | 13 + 1 no pertinentes | setpoint-error | — |
| 2.4-012 | Control ON/OFF | line-control-basico | line | 13 + 1 no pertinentes | on-off | — |
| 2.4-013 | Control proporcional | line-control-basico | line | 14/14 | lateral-error, setpoint-error | arduino |
| 2.4-014 | Acción integral | line-control-pid | line | 13 + 1 no pertinentes | integral-lab | — |
| 2.4-015 | Acción derivativa | line-control-pid | line | 13 + 1 no pertinentes | derivative-lab | — |
| 2.4-016 | Control PID | line-control-pid | line | 14/14 | pid-bench | arduino |
| 2.4-017 | Saturación | line-control-pid | line | 14/14 | saturation-lab | arduino |
| 2.4-018 | Estabilidad | line-control-pid | line | 13 + 1 no pertinentes | stability-lab | — |
| 2.4-019 | Sintonización de controladores | line-control-pid | line | 13 + 1 no pertinentes | pid-lab | — |
| 2.5-001 | Reflectancia infrarroja | line-sensores-reflectivos | line | 13 + 1 no pertinentes | ir-reflect | — |
| 2.5-002 | Caracterización del TCRT5000 | line-sensores-reflectivos | line | 13 + 1 no pertinentes | tcrt-curve | — |
| 2.5-003 | Arreglos de 3, 5 y 8 sensores | line-sensores-reflectivos | line | 13 + 1 no pertinentes | weighted-position | — |
| 2.5-004 | Calibración individual | line-calibracion-y-color | line | 13 + 1 no pertinentes | line-threshold | — |
| 2.5-005 | Calibración automática | line-calibracion-y-color | line | 14/14 | auto-calibration | arduino |
| 2.5-006 | Posición ponderada de la línea | line-posicion-y-pid | line | 14/14 | weighted-position | arduino |
| 2.5-007 | Detección de intersecciones | line-eventos-de-pista | line | 13 + 1 no pertinentes | intersections | — |
| 2.5-008 | Sensor de color TCS34725 | line-calibracion-y-color | line | 13 + 1 no pertinentes | color-sensor | — |
| 2.5-009 | Detección de gaps | line-eventos-de-pista | line | 13 + 1 no pertinentes | gap-crossing | — |
| 2.5-010 | Detección de obstáculos | line-obstaculos-y-zonas | line | 13 + 1 no pertinentes | obstacle-stop | — |
| 2.5-011 | Estrategias de evasión | line-obstaculos-y-zonas | line | 13 + 1 no pertinentes | avoid-maneuver | — |
| 2.5-012 | Detección de rampas | line-obstaculos-y-zonas | line | 13 + 1 no pertinentes | ramp-detect | — |
| 2.5-013 | Detección de pérdida de línea | line-eventos-de-pista | line | 13 + 1 no pertinentes | rule-follower | — |
| 2.5-014 | Velocidad adaptativa | line-posicion-y-pid | line | 13 + 1 no pertinentes | adaptive-speed | — |
| 2.5-015 | Seguimiento mediante PID | line-posicion-y-pid | line | 14/14 | adaptive-speed | arduino |
| 2.5-016 | Navegación en zonas especiales | line-obstaculos-y-zonas | line | 13 + 1 no pertinentes | rule-follower | — |
| 2.6-001 | Visión por computadora | line-camara-digital | line | 12 + 2 no pertinentes | img-pipeline | — |
| 2.6-002 | Cámara digital | line-camara-digital | line | 13 + 1 no pertinentes | pinhole | — |
| 2.6-003 | Píxeles | line-camara-digital | line | 13 + 1 no pertinentes | img-pixels | — |
| 2.6-004 | Resolución | line-camara-digital | line | 13 + 1 no pertinentes | img-pixels | — |
| 2.6-005 | FPS | line-camara-digital | line | 14/14 | latency | python |
| 2.6-006 | Campo de visión | line-optica-de-camara | line | 13 + 1 no pertinentes | camera-mount | — |
| 2.6-007 | Distancia focal | line-optica-de-camara | line | 13 + 1 no pertinentes | pinhole | — |
| 2.6-008 | Exposición | line-optica-de-camara | line | 13 + 1 no pertinentes | img-histogram | — |
| 2.6-009 | Balance de blancos | line-color-e-imagen | line | 13 + 1 no pertinentes | img-white-balance | — |
| 2.6-010 | Matrices de imágenes | line-color-e-imagen | line | 14/14 | img-pixels | python |
| 2.6-011 | Espacio RGB/BGR | line-color-e-imagen | line | 13 + 1 no pertinentes | img-color | — |
| 2.6-012 | Espacio HSV | line-color-e-imagen | line | 14/14 | img-color-classify | python |
| 2.6-013 | Espacio CIELAB | line-color-e-imagen | line | 13 + 1 no pertinentes | img-color | — |
| 2.6-014 | Escala de grises | line-color-e-imagen | line | 13 + 1 no pertinentes | img-pixels | — |
| 2.6-015 | Histograma | line-segmentacion | line | 13 + 1 no pertinentes | img-histogram | — |
| 2.6-016 | Binarización | line-segmentacion | line | 14/14 | img-threshold | python |
| 2.6-017 | Umbral adaptativo | line-segmentacion | line | 13 + 1 no pertinentes | img-threshold | — |
| 2.6-018 | Máscaras de segmentación | line-segmentacion | line | 13 + 1 no pertinentes | img-mask-roi | — |
| 2.6-019 | Región de interés (ROI) | line-segmentacion | line | 13 + 1 no pertinentes | img-mask-roi | — |
| 2.6-020 | Convolución | line-filtros-y-morfologia | line | 13 + 1 no pertinentes | conv-bench | — |
| 2.6-021 | Filtro gaussiano | line-filtros-y-morfologia | line | 13 + 1 no pertinentes | img-gaussian | — |
| 2.6-022 | Erosión | line-filtros-y-morfologia | line | 13 + 1 no pertinentes | img-morphology | — |
| 2.6-023 | Dilatación | line-filtros-y-morfologia | line | 14/14 | img-morphology | python |
| 2.6-024 | Detección de bordes | line-filtros-y-morfologia | line | 13 + 1 no pertinentes | img-edges | — |
| 2.6-025 | Contornos | line-regiones-y-formas | line | 13 + 1 no pertinentes | img-edges | — |
| 2.6-026 | Centroide | line-regiones-y-formas | line | 14/14 | img-blobs | python |
| 2.6-027 | Momentos de imagen | line-regiones-y-formas | line | 13 + 1 no pertinentes | img-blobs | — |
| 2.6-028 | Detección de líneas | line-geometria-visual | line | 13 + 1 no pertinentes | img-hough | — |
| 2.6-029 | Error angular y lateral | line-geometria-visual | line | 13 + 1 no pertinentes | img-line-error | — |
| 2.6-030 | Perspectiva | line-geometria-visual | line | 12 + 2 no pertinentes | img-perspective | — |
| 2.6-031 | Homografía | line-geometria-visual | line | 14/14 | img-perspective | python |
| 2.6-032 | Calibración de cámara | line-optica-de-camara | line | 14/14 | img-distortion | python |
| 2.6-033 | Modelo pinhole | line-optica-de-camara | line | 13 + 1 no pertinentes | pinhole | — |
| 2.6-034 | OpenCV | line-vision-en-tiempo-real | line | 14/14 | img-pipeline | python |
| 2.6-035 | Picamera2 | line-vision-en-tiempo-real | line | 11 + 3 no pertinentes | — | python |
| 2.6-036 | Reconocimiento de formas | line-regiones-y-formas | line | 13 + 1 no pertinentes | img-blobs | — |
| 2.6-037 | Marcadores visuales | line-regiones-y-formas | line | 13 + 1 no pertinentes | img-marker | — |
| 2.6-038 | Latencia | line-vision-en-tiempo-real | line | 13 + 1 no pertinentes | latency | — |
| 2.6-039 | Pipeline de procesamiento | line-vision-en-tiempo-real | line | 13 + 1 no pertinentes | img-pipeline | — |
| 2.6-040 | Visión en tiempo real | line-vision-en-tiempo-real | line | 13 + 1 no pertinentes | camera-follow | — |
| 2.7-001 | Arquitectura de autonomía | line-arquitectura-autonoma | line | 13 + 1 no pertinentes | prog-fsm | cpp |
| 2.7-002 | Fusión de sensores | line-arquitectura-autonoma | line | 14/14 | complementary-filter | cpp |
| 2.7-003 | Detección de zonas de rescate | line-zona-de-evacuacion | line | 13 + 1 no pertinentes | sensor-probability | — |
| 2.7-004 | Búsqueda de objetos | line-zona-de-evacuacion | line | 13 + 1 no pertinentes | exploration | — |
| 2.7-005 | Clasificación de objetos | line-zona-de-evacuacion | line | 13 + 1 no pertinentes | threshold-classifier | — |
| 2.7-006 | Estimación de distancia | line-zona-de-evacuacion | line | 13 + 1 no pertinentes | pinhole | — |
| 2.7-007 | Alineación | line-zona-de-evacuacion | line | 13 + 1 no pertinentes | camera-follow | — |
| 2.7-008 | Recolección autónoma | line-rescate-autonomo | line | 13 + 1 no pertinentes | servo-pulse | — |
| 2.7-009 | Transporte de objetos | line-rescate-autonomo | line | 13 + 1 no pertinentes | tip-over | — |
| 2.7-010 | Liberación de objetos | line-rescate-autonomo | line | 13 + 1 no pertinentes | img-color-classify | — |
| 2.7-011 | Gestión de prioridades | line-arquitectura-autonoma | line | 13 + 1 no pertinentes | obstacle-stop | — |
| 2.7-012 | Recuperación ante fallos | line-arquitectura-autonoma | line | 14/14 | rule-follower | cpp |
| 3.1-001 | Diseño compacto | maze-geometria-compacta | maze | 13 + 1 no pertinentes | turn-radius | — |
| 3.1-002 | Geometría del robot | maze-geometria-compacta | maze | 13 + 1 no pertinentes | turn-radius | — |
| 3.1-003 | Espacio de maniobra | maze-geometria-compacta | maze | 13 + 1 no pertinentes | turn-radius | — |
| 3.1-004 | Locomoción diferencial | maze-ruedas-y-terreno | maze | 13 + 1 no pertinentes | diff-wheels | — |
| 3.1-005 | Configuración de ruedas | maze-ruedas-y-terreno | maze | 13 + 1 no pertinentes | mass-distribution | — |
| 3.1-006 | Despeje del suelo | maze-ruedas-y-terreno | maze | 10 + 4 no pertinentes | — | — |
| 3.1-007 | Suspensión | maze-ruedas-y-terreno | maze | 13 + 1 no pertinentes | traction | — |
| 3.1-008 | Encoders | maze-precision-y-mecanismos | maze | 13 + 1 no pertinentes | encoder-ticks | — |
| 3.1-009 | Holgura mecánica | maze-precision-y-mecanismos | maze | 13 + 1 no pertinentes | fit-tolerance | — |
| 3.1-010 | Deslizamiento | maze-ruedas-y-terreno | maze | 13 + 1 no pertinentes | odometry | — |
| 3.1-011 | Posicionamiento de sensores de distancia | maze-geometria-compacta | maze | 13 + 1 no pertinentes | beam-cone | — |
| 3.1-012 | Protección contra colisiones | maze-precision-y-mecanismos | maze | 13 + 1 no pertinentes | materials | — |
| 3.1-013 | Mecanismos de dispensación | maze-precision-y-mecanismos | maze | 13 + 1 no pertinentes | stepper | — |
| 3.1-014 | Diseño para mantenimiento | maze-precision-y-mecanismos | maze | 10 + 4 no pertinentes | — | — |
| 3.2-001 | Ondas sonoras | maze-distancia-por-eco | maze | 13 + 1 no pertinentes | sound-wave | — |
| 3.2-002 | Tiempo de vuelo | maze-distancia-por-eco | maze | 13 + 1 no pertinentes | ultrasonic-echo | — |
| 3.2-003 | Sensor HC-SR04 | maze-distancia-por-eco | maze | 14/14 | ultrasonic-echo | cpp |
| 3.2-004 | Sensores ToF | maze-distancia-optica | maze | 13 + 1 no pertinentes | optical-tof | — |
| 3.2-005 | LiDAR | maze-distancia-optica | maze | 13 + 1 no pertinentes | optical-tof | — |
| 3.2-006 | Ángulo de detección | maze-distancia-optica | maze | 13 + 1 no pertinentes | beam-cone | — |
| 3.2-007 | Interferencia entre sensores | maze-distancia-por-eco | maze | 13 + 1 no pertinentes | ultrasonic-crosstalk | — |
| 3.2-008 | Precisión y exactitud | maze-distancia-optica | maze | 13 + 1 no pertinentes | precision-accuracy | — |
| 3.2-009 | Rango y resolución | maze-distancia-optica | maze | 13 + 1 no pertinentes | range-resolution | — |
| 3.2-010 | Acelerómetro | maze-sensores-inerciales | maze | 13 + 1 no pertinentes | accel-tilt | — |
| 3.2-011 | Giroscopio | maze-sensores-inerciales | maze | 14/14 | gyro-drift | cpp |
| 3.2-012 | IMU | maze-sensores-inerciales | maze | 13 + 1 no pertinentes | complementary-filter | — |
| 3.2-013 | MPU6050 | maze-sensores-inerciales | maze | 14/14 | i2c-frame | cpp |
| 3.2-014 | Magnetómetro | maze-sensores-inerciales | maze | 13 + 1 no pertinentes | magnetometer | — |
| 3.2-015 | Deriva de sensores | maze-sensores-inerciales | maze | 13 + 1 no pertinentes | gyro-drift | — |
| 3.2-016 | Filtro complementario | maze-sensores-inerciales | maze | 13 + 1 no pertinentes | complementary-filter | — |
| 3.2-017 | Sensor de color | maze-color-temperatura-encoders | maze | 13 + 1 no pertinentes | color-sensor | — |
| 3.2-018 | Sensor de temperatura | maze-color-temperatura-encoders | maze | 13 + 1 no pertinentes | thermometer | — |
| 3.2-019 | Encoder incremental | maze-color-temperatura-encoders | maze | 14/14 | encoder-ticks | cpp |
| 3.2-020 | Encoder en cuadratura | maze-color-temperatura-encoders | maze | 13 + 1 no pertinentes | quadrature | — |
| 3.2-021 | Alimentación distribuida | maze-energia-y-comunicacion | maze | 13 + 1 no pertinentes | buck | — |
| 3.2-022 | Comunicación ESP32–Raspberry Pi | maze-energia-y-comunicacion | maze | 14/14 | uart-frame | python |
| 3.2-023 | Sensores redundantes | maze-color-temperatura-encoders | maze | 13 + 1 no pertinentes | sensor-probability | — |
| 3.3-001 | Plano cartesiano | maze-coordenadas-y-pose | maze | 13 + 1 no pertinentes | distances | — |
| 3.3-002 | Coordenadas locales y globales | maze-coordenadas-y-pose | maze | 13 + 1 no pertinentes | pose-frames | — |
| 3.3-003 | Orientación angular | maze-coordenadas-y-pose | maze | 14/14 | angles | cpp |
| 3.3-004 | Pose | maze-coordenadas-y-pose | maze | 13 + 1 no pertinentes | pose-frames | — |
| 3.3-005 | Distancia euclidiana | maze-distancias-y-transformaciones | maze | 13 + 1 no pertinentes | distances | — |
| 3.3-006 | Distancia Manhattan | maze-distancias-y-transformaciones | maze | 13 + 1 no pertinentes | distances | — |
| 3.3-007 | Vectores de desplazamiento | maze-coordenadas-y-pose | maze | 13 + 1 no pertinentes | vectors | — |
| 3.3-008 | Rotaciones | maze-distancias-y-transformaciones | maze | 13 + 1 no pertinentes | rotation | — |
| 3.3-009 | Transformaciones de coordenadas | maze-distancias-y-transformaciones | maze | 13 + 1 no pertinentes | pose-frames | — |
| 3.3-010 | Geometría de intersecciones | maze-distancias-y-transformaciones | maze | 13 + 1 no pertinentes | trig | — |
| 3.3-011 | Probabilidad | maze-incertidumbre | maze | 13 + 1 no pertinentes | sensor-probability | — |
| 3.3-012 | Distribución normal | maze-incertidumbre | maze | 13 + 1 no pertinentes | normal-dist | — |
| 3.3-013 | Acumulación de errores | maze-incertidumbre | maze | 13 + 1 no pertinentes | error-accumulation | — |
| 3.4-001 | Matrices bidimensionales | maze-matrices-y-estructuras | maze | 13 + 1 no pertinentes | prog-matrix | cpp |
| 3.4-002 | Estructuras de datos | maze-matrices-y-estructuras | maze | 13 + 1 no pertinentes | data-structures | — |
| 3.4-003 | Pilas (Stack) | maze-pilas-y-colas | maze | 13 + 1 no pertinentes | data-structures | — |
| 3.4-004 | Colas (Queue) | maze-pilas-y-colas | maze | 13 + 1 no pertinentes | data-structures | python |
| 3.4-005 | Colas de prioridad | maze-pilas-y-colas | maze | 13 + 1 no pertinentes | data-structures | python |
| 3.4-006 | Diccionarios | maze-matrices-y-estructuras | maze | 11 + 3 no pertinentes | — | python |
| 3.4-007 | Conjuntos | maze-matrices-y-estructuras | maze | 14/14 | data-structures | python |
| 3.4-008 | Grafos | maze-grafos | maze | 13 + 1 no pertinentes | maze-graph | — |
| 3.4-009 | Grafos ponderados | maze-grafos | maze | 13 + 1 no pertinentes | grid-search | — |
| 3.4-010 | Listas de adyacencia | maze-grafos | maze | 14/14 | maze-graph | python |
| 3.4-011 | Recursividad | maze-recursion-y-estados | maze | 12 + 2 no pertinentes | prog-recursion | — |
| 3.4-012 | Backtracking | maze-recursion-y-estados | maze | 14/14 | exploration | python |
| 3.4-013 | Estados del robot | maze-recursion-y-estados | maze | 12 + 2 no pertinentes | prog-fsm | — |
| 3.4-014 | Persistencia de datos | maze-datos-y-telemetria | maze | 11 + 3 no pertinentes | — | python |
| 3.4-015 | Telemetría | maze-datos-y-telemetria | maze | 12 + 2 no pertinentes | prog-serial | — |
| 3.5-001 | Detección de paredes | maze-paredes | maze | 13 + 1 no pertinentes | normal-dist | — |
| 3.5-002 | Seguimiento de paredes | maze-paredes | maze | 14/14 | lateral-error | cpp |
| 3.5-003 | Regla de la mano derecha | maze-reglas-y-celdas | maze | 13 + 1 no pertinentes | wall-follower | — |
| 3.5-004 | Regla de la mano izquierda | maze-reglas-y-celdas | maze | 13 + 1 no pertinentes | wall-follower | — |
| 3.5-005 | Detección de esquinas | maze-paredes | maze | 12 + 2 no pertinentes | maze-graph | — |
| 3.5-006 | Detección de intersecciones | maze-paredes | maze | 13 + 1 no pertinentes | maze-graph | — |
| 3.5-007 | Calles sin salida | maze-paredes | maze | 13 + 1 no pertinentes | maze-graph | — |
| 3.5-008 | Navegación por celdas | maze-reglas-y-celdas | maze | 13 + 1 no pertinentes | encoder-ticks | — |
| 3.5-009 | Odometría | maze-odometria-y-localizacion | maze | 13 + 1 no pertinentes | odometry | — |
| 3.5-010 | Dead reckoning | maze-odometria-y-localizacion | maze | 13 + 1 no pertinentes | error-accumulation | — |
| 3.5-011 | Localización | maze-odometria-y-localizacion | maze | 13 + 1 no pertinentes | histogram-localization | — |
| 3.5-012 | Mapeo | maze-mapas | maze | 13 + 1 no pertinentes | exploration | — |
| 3.5-013 | Mapas topológicos | maze-mapas | maze | 13 + 1 no pertinentes | maze-graph | — |
| 3.5-014 | Mapas de ocupación | maze-mapas | maze | 14/14 | sensor-probability | python |
| 3.5-015 | Celdas visitadas y no visitadas | maze-reglas-y-celdas | maze | 13 + 1 no pertinentes | exploration | — |
| 3.5-016 | Exploración por fronteras | maze-mapas | maze | 13 + 1 no pertinentes | exploration | — |
| 3.5-017 | Planificación de trayectorias | maze-busqueda-en-grafos | maze | 13 + 1 no pertinentes | grid-search | — |
| 3.5-018 | DFS | maze-busqueda-en-grafos | maze | 13 + 1 no pertinentes | grid-search | — |
| 3.5-019 | BFS | maze-busqueda-en-grafos | maze | 14/14 | grid-search | python |
| 3.5-020 | Algoritmo de Dijkstra | maze-caminos-minimos | maze | 13 + 1 no pertinentes | grid-search | — |
| 3.5-021 | Algoritmo A* | maze-caminos-minimos | maze | 13 + 1 no pertinentes | grid-search | — |
| 3.5-022 | Flood Fill | maze-busqueda-en-grafos | maze | 13 + 1 no pertinentes | flood-fill | — |
| 3.5-023 | Replanificación | maze-caminos-minimos | maze | 13 + 1 no pertinentes | replan | — |
| 3.5-024 | Cierre de ciclos | maze-odometria-y-localizacion | maze | 13 + 1 no pertinentes | odometry | — |
| 3.5-025 | SLAM | maze-slam-y-kalman | maze | 13 + 1 no pertinentes | grid-slam | — |
| 3.5-026 | Filtro de Kalman | maze-slam-y-kalman | maze | 14/14 | kalman-bench | python |
| 3.6-001 | Detección de regiones visuales | maze-vision-regiones | maze | 13 + 1 no pertinentes | img-threshold | — |
| 3.6-002 | Clasificación de colores | maze-vision-regiones | maze | 13 + 1 no pertinentes | img-color-classify | — |
| 3.6-003 | Reconocimiento de símbolos | maze-simbolos | maze | 13 + 1 no pertinentes | img-template | — |
| 3.6-004 | Extracción de características | maze-vision-regiones | maze | 13 + 1 no pertinentes | img-blobs | — |
| 3.6-005 | Template matching | maze-simbolos | maze | 14/14 | img-template | python |
| 3.6-006 | Reconocimiento de caracteres | maze-simbolos | maze | 13 + 1 no pertinentes | img-template | — |
| 3.6-007 | Clasificación mediante aprendizaje automático | maze-aprendizaje-automatico | maze | 13 + 1 no pertinentes | knn | — |
| 3.6-008 | Conjuntos de entrenamiento y prueba | maze-aprendizaje-automatico | maze | 14/14 | knn | python |
| 3.6-009 | Falsos positivos y negativos | maze-aprendizaje-automatico | maze | 13 + 1 no pertinentes | threshold-classifier | — |
| 3.6-010 | Matriz de confusión | maze-aprendizaje-automatico | maze | 13 + 1 no pertinentes | threshold-classifier | — |
| 3.6-011 | Detección multivista | maze-vision-en-el-mapa | maze | 13 + 1 no pertinentes | sensor-probability | — |
| 3.6-012 | Posición relativa del objetivo | maze-vision-en-el-mapa | maze | 13 + 1 no pertinentes | trig | — |
| 3.6-013 | Asociación de observaciones con el mapa | maze-vision-en-el-mapa | maze | 13 + 1 no pertinentes | pose-frames | — |
| 3.7-001 | Arquitectura percepción– planificación–acción | maze-arquitectura-de-mision | maze | 14/14 | replan | cpp |
| 3.7-002 | Exploración autónoma | maze-exploracion-y-retorno | maze | 13 + 1 no pertinentes | exploration | — |
| 3.7-003 | Gestión del mapa | maze-exploracion-y-retorno | maze | 13 + 1 no pertinentes | exploration | — |
| 3.7-004 | Gestión de objetivos | maze-exploracion-y-retorno | maze | 12 + 2 no pertinentes | exploration | — |
| 3.7-005 | Entrega de kits | maze-kits-y-terrenos | maze | 13 + 1 no pertinentes | stepper | — |
| 3.7-006 | Detección de terrenos restringidos | maze-kits-y-terrenos | maze | 13 + 1 no pertinentes | line-threshold | — |
| 3.7-007 | Navegación por rampas | maze-rampas-y-orientacion | maze | 13 + 1 no pertinentes | ramp-detect | — |
| 3.7-008 | Control de orientación | maze-rampas-y-orientacion | maze | 14/14 | open-closed | cpp |
| 3.7-009 | Gestión de energía | maze-arquitectura-de-mision | maze | 13 + 1 no pertinentes | energy-autonomy | — |
| 3.7-010 | Gestión del tiempo | maze-mision-completa | maze | 13 + 1 no pertinentes | prog-millis | cpp |
| 3.7-011 | Retorno al punto inicial | maze-exploracion-y-retorno | maze | 13 + 1 no pertinentes | exploration | — |
| 3.7-012 | Tolerancia a fallos | maze-mision-completa | maze | 13 + 1 no pertinentes | complementary-filter | — |
| 3.7-013 | Validación integral | maze-mision-completa | maze | 12 + 2 no pertinentes | prog-unit-test | — |
| 4.1-001 | Brazos robóticos | spec-brazos-roboticos | maze, line | 13 + 1 no pertinentes | arm-fk | — |
| 4.1-002 | Grados de libertad | spec-brazos-roboticos | maze, line | 13 + 1 no pertinentes | dof | — |
| 4.1-003 | Cinemática directa | spec-brazos-roboticos | maze, line | 14/14 | arm-fk | python |
| 4.1-004 | Cinemática inversa | spec-brazos-roboticos | maze, line | 13 + 1 no pertinentes | arm-ik | — |
| 4.1-005 | Motores paso a paso | spec-mecanismos | maze, line | 13 + 1 no pertinentes | stepper | — |
| 4.1-006 | Transmisión por poleas | spec-mecanismos | maze, line | 13 + 1 no pertinentes | pulley | — |
| 4.1-007 | Mecanismos de cuatro barras | spec-mecanismos | maze, line | 13 + 1 no pertinentes | four-bar | — |
| 4.1-008 | Sensores ambientales | spec-perifericos | maze, line | 13 + 1 no pertinentes | env-sensor | — |
| 4.1-009 | Pantallas LCD y OLED | spec-perifericos | maze, line | 14/14 | i2c-frame | cpp |
| 4.1-010 | Buzzers | spec-perifericos | maze, line | 14/14 | buzzer | cpp |
| 4.1-011 | Comunicación Wi-Fi | spec-conectividad | maze, line | 13 + 1 no pertinentes | wireless | — |
| 4.1-012 | Bluetooth | spec-conectividad | maze, line | 13 + 1 no pertinentes | uart-frame | — |
| 4.1-013 | Internet de las cosas (IoT) | spec-conectividad | maze, line | 13 + 1 no pertinentes | iot-budget | — |
| 4.1-014 | Interfaces humano–robot | spec-conectividad | maze, line | 12 + 2 no pertinentes | prog-serial | — |
| 4.1-015 | Redes neuronales | spec-aprendizaje | maze, line | 12 + 2 no pertinentes | neuron | — |
| 4.1-016 | Aprendizaje supervisado | spec-aprendizaje | maze, line | 12 + 2 no pertinentes | knn | — |
| 4.1-017 | Aprendizaje por refuerzo | spec-aprendizaje | maze, line | 12 + 2 no pertinentes | q-learning | — |
| 4.1-018 | Robótica colaborativa | spec-sistemas | maze, line | 13 + 1 no pertinentes | multi-robot | — |
| 4.1-019 | Gemelos digitales | spec-sistemas | maze, line | 13 + 1 no pertinentes | digital-twin | — |
| 4.1-020 | ROS 2 | spec-sistemas | maze, line | 11 + 3 no pertinentes | — | python |
| 4.1-021 | Ética de la robótica | spec-sistemas | maze, line | 10 + 4 no pertinentes | — | — |
| 4.1-022 | Sostenibilidad | spec-sistemas | maze, line | 13 + 1 no pertinentes | sustainability | — |
