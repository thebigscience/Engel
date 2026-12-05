# Validación de simuladores y laboratorios

**Fecha:** 2026-12-05 · **Autor:** Claude Code · **Complementa:** `docs/SIMULATORS.md` (especificación) y `docs/SCIENTIFIC_REFERENCES.md` (fuentes).

Cada simulador se clasifica en una de cuatro categorías:

- **Modelo cuantitativo:** calcula con una ecuación o algoritmo documentado en la cabecera del archivo, con supuestos y límites. Sus pruebas contrastan valores de referencia: caso analítico, tabla de una hoja de datos o comportamiento conocido de la biblioteca de referencia.
- **Modelo conceptual:** representa una idea con reglas simplificadas, no magnitudes físicas. Por ejemplo, el circuito Kids decide si el LED enciende por conectividad, no por corriente. Se valida que las reglas den el resultado didáctico correcto. **No es un simulador completo** y la interfaz no lo presenta como tal.
- **Ejecución real:** el código del alumno corre en un motor real dentro del navegador, como Pyodide (CPython en WebAssembly) u OpenCV.js.
- **Bloqueado:** necesita un recurso externo que no está disponible.

Todas las pruebas son deterministas: el ruido usa `simulators/random.ts` (mulberry32 con semilla).

## Laboratorios y bancos de trabajo

| Simulador | Archivo | Categoría | Validación (qué se contrasta) | Pruebas | Límites declarados |
|---|---|---|---|---|---|
| LED + resistencia | `simulators/led.ts` | Cuantitativo | I = (V − Vf)/R; 5 V, Vf = 2 V, 220 Ω → 13,636 mA; por debajo de Vf, 0 | `led.test.ts` (9), `led-simulator.test.tsx`, e2e `led-lesson` | Vf fija por color; sin curva exponencial del diodo |
| Explorador de Ohm | `simulators/ohm.ts` | Cuantitativo | I = V/R, P = V·I, aviso con P > 0,25 W | `simulators-phase11.test.ts` | Resistor ideal de 1/4 W |
| Divisor de voltaje | `simulators/divider.ts` | Cuantitativo | Vout = Vin·R2/(R1+R2) con carga en paralelo | `simulators-phase4.test.ts`, `lesson-content-sim.test.ts`, e2e `labs` | Fuente ideal |
| PWM | `simulators/pwm.ts` | Cuantitativo | Promedio D·V, RMS √D·V, `analogWrite` de 8 bits | `simulators-phase4.test.ts`, `lesson-content-design.test.ts` | Señal ideal, sin flancos |
| Puente H y TB6612FNG | `simulators/hbridge.ts` | Cuantitativo | Tabla de verdad de la hoja de datos de Toshiba fila por fila; 7 cortos de 16 combinaciones; el driver nunca produce corto | `hbridge.test.ts` (13), `eng-motores.test.ts` (12), e2e `hbridge-lab`, `motors-lesson` | Interruptores ideales, sin tiempo muerto |
| Protoboard con multímetro | `simulators/breadboard.ts` | Cuantitativo | Análisis nodal (KCL) en continua; estado de cada LED iterado hasta que es coherente; corto, sobrecorriente y potencia | `breadboard.test.ts` (17), e2e `protoboard` | Solo régimen estable; Vf típica supuesta; fuente sin límite de corriente |
| Ultrasonido HC-SR04 | `simulators/ultrasonic.ts` | Cuantitativo | c = 331,3 + 0,606·T; d = c·t/2; rango de 2 a 400 cm de la hoja de datos | `simulators-phase4.test.ts`, `sensor-labs.test.ts` | Ruido gaussiano, sin ecos múltiples |
| Reflectancia (barra de 5) | `simulators/reflectance.ts` | Cuantitativo | Un umbral único falla y la calibración por sensor acierta; cableado invertido; estimación de posición | `sensor-labs.test.ts` (22) | Modelo lineal saturado, no la curva del TCRT5000 |
| Osciloscopio | `simulators/scope.ts` | Cuantitativo | El RC en régimen permanente tiene promedio D·Valto; disparo estable; eco → distancia | `sensor-labs.test.ts` | Señales sintéticas |
| Engranajes | `simulators/gears.ts` | Cuantitativo | 12:36 → 3:1; 200 → 66,67 rpm; par con eficiencia | `simulators-phase4.test.ts`, `lesson-content-design.test.ts` | Eficiencia constante |
| Cinemática diferencial | `simulators/diff-drive.ts` | Cuantitativo | v = (vR+vL)/2; ω = (vR−vL)/b; recta, giro en sitio y círculo | `simulators-phase4.test.ts` | Sin deslizamiento |
| Seguidor de línea | `simulators/line-follower.ts`, `track.ts` | Cuantitativo | Binario, P, PD y PID se diferencian en curvas cerradas; con Kp = 0 se sale; reproducible | `simulators-phase4.test.ts`, `arena-challenges.test.ts`, `lesson-content-arena.test.ts` | Motor de primer orden; adherencia μg |
| Laberinto | `simulators/maze.ts` | Cuantitativo (algoritmos) | La isla derrota al seguidor de pared; DFS seguido de BFS da la ruta óptima; votación binomial | `simulators-arena.test.ts`, `lesson-content-arena.test.ts` | Cuadrícula, sin física |
| Banco de convolución | `simulators/workbench/convolution.ts` | Cuantitativo | Rellenos de borde según OpenCV (replicar, ceros, reflejar 101); Sobel con signo; correlación igual a convolución con kernel simétrico; desbordamiento uint8 | `workbenches.test.ts` | Imagen en escala de grises pequeña |
| Banco PID | `simulators/workbench/pid.ts` | Cuantitativo | Error estacionario r/(1+Kp) con solo P; la integral lo elimina; golpe derivativo y su eliminación; anti-windup; filtro de la derivada | `workbenches.test.ts` | Planta de primer orden con retardo |
| Banco de Kalman | `simulators/workbench/kalman.ts` | Cuantitativo | La ganancia estacionaria resuelve la ecuación de Riccati escalar; convergencia; cobertura ±2σ cerca del 95 % bien especificado y pérdida de cobertura si subestima R | `workbenches.test.ts` | Caso escalar de paseo aleatorio (lo dice la lección) |
| SLAM en cuadrícula | `simulators/workbench/grid-slam.ts` | Cuantitativo (algoritmo) | Filtro de partículas Rao-Blackwellizado; sin ruido reconstruye exacto; con deslizamiento 100 partículas superan a la odometría; reproducible | `workbenches.test.ts` | Introductorio: cuadrícula, paredes binarias |
| Circuito Kids | `simulators/kids-circuit.ts` | Conceptual | Lazo cerrado enciende; LED invertido bloquea; atajo = corto sin corriente por el LED | `simulators-phase11.test.ts` | Conectividad, no corriente |
| Sentir-pensar-actuar | `simulators/sense-think-act.ts` | Conceptual | Sin sensor siempre choca; «detenerse» se detiene antes del umbral | `simulators-phase11.test.ts` | Robot 1D |
| Bloques Kids | `simulators/blocks.ts` | Ejecución de un intérprete propio | Meta, choque, repetir, condición; bucle infinito cortado a 300 pasos | `simulators-arena.test.ts`, `lesson-content-kids.test.ts` | Lenguaje de bloques propio |
| Semáforo Arduino (Kids) | `simulators/traffic-light.ts` | Conceptual con traducción | Línea de tiempo, botón, 12 motivos de fallo; la traducción a C++ **no se compila** y la interfaz lo dice | `traffic-light.test.ts` (18) | No es un emulador de AVR |
| Python | `public/workers/python-worker.mjs` | Ejecución real | Pyodide en un Worker de módulo sin APIs de red, con CSP y límite de 5 s; los ejercicios se califican con `assert` reales y sus soluciones de referencia se verifican en Node | `python-exercises.test.ts`, e2e `code-lab` | Sin `pip` ni archivos del alumno |
| Vision Studio | `lib/vision/*`, `features/labs/VisionStudio.tsx` | Ejecución real (OpenCV.js) | Escenas sintéticas deterministas con resultado conocido: el umbral adaptativo resuelve la sombra, la máscara HSV detecta el verde | `vision.test.ts` (8), e2e `vision` | Es OpenCV.js en el navegador, **no** Python cv2: el código Python equivalente se muestra y no se ejecuta |
| Bloques Arduino → C++ | `features/code/ArduinoLab.tsx`, `lib/codegen/arduino.ts` | Generación de código | El C++ generado usa el plan de pines del constructor y la tabla del TB6612 | `arduino-codegen.test.ts`, e2e `code-lab` | — |
| Compilación Arduino | `app/api/compilar`, `lib/codegen/compile-server.ts`, `sketch-guard.ts` | **Bloqueado** | Solo compila con `ARDUINO_CLI_ENABLE=1` y arduino-cli instalado, detrás de un filtro de sketch. Hoy arduino-cli no está instalado, la ruta responde que no compiló y la interfaz muestra «no compilado» | `arduino-codegen.test.ts` (filtro de sketch y disponibilidad), e2e `code-lab` (aviso) | Los 69 conceptos con código C++ quedan como «bloqueado» en la matriz de calidad |
| Taller 3D «Mi robot» | `lib/robot3d/kids-assembly.ts`, `features/kids/robot3d/*` | Lógica de montaje (no física) | 12 piezas con dependencias, orden guiado, etapas de cableado y pruebas de banco; ESP32 nombra GPIO sin inventar pines | `kids-assembly.test.ts` (7), e2e `kids-robot3d` | Geometría simplificada original; no simula dinámica |

## Laboratorios de modelo (`simulators/models`)

Hay 178 modelos registrados (parámetros, salidas, fórmulas, clasificaciones, diagramas y trazas) que las lecciones usan en sus laboratorios. Que un modelo exista no lo valida. La matriz de calidad cuenta un concepto como científicamente verificado solo si su modelo aparece en una prueba de referencia de `SCIENCE_TEST_FILES` (`lib/curriculum/quality-evidence.ts`). La prueba tiene que nombrar el modelo o importar su motor; `tests/unit/quality-matrix.test.ts` comprueba que la cita es real.

- **Pruebas de referencia por archivo de modelos** (`tests/unit/science/`, 2026-12-05): electricidad, mecánica, sensores, Rescue Line, control, cuadrícula/comunicación, visión, especialización, trazado de programas y datos técnicos de las actividades. Regla (documentada en `tests/unit/science/ref.ts`): el esperado es un número calculado a mano desde la ecuación o la fuente, con el cálculo en un comentario; nunca se obtiene llamando al propio modelo. Los modelos con ruido con semilla se prueban por propiedades estadísticas (media, σ, cotas), no por la serie exacta.
- Con esas pruebas, **375 de 399 conceptos (94 %)** tienen todos sus modelos contrastados (antes 115, 28.8 %). La cifra la calcula `scripts/quality-matrix.mjs`; no se cambió ningún criterio del validador.
- **Siguen pendientes 24 conceptos:** 12 sin modelo calculable y 12 actividades puramente conceptuales (qué es un robot, requisitos, símbolos, partes de una PCB, criterios de soldadura). No tienen cantidades que contrastar: necesitan revisión de un especialista y la matriz lo dice así.
- Las actividades con datos técnicos (pines del UNO, TB6612FNG, L298, ATmega328P, Raspberry Pi, TCRT5000, resistividades) se contrastan en `tests/unit/science/activities.test.ts` con el valor de la hoja de datos o del CRC Handbook, transcrito en la prueba con su origen. Esto comprueba coherencia con la fuente citada; no sustituye que un especialista revise la fuente.
- `tests/unit/curriculum-coverage.test.ts` sigue comprobando además que cada meta de laboratorio es alcanzable y no viene resuelta.

### Defectos de modelo encontrados por las pruebas de referencia

| Modelo | Defecto | Corrección | Efecto visible |
|---|---|---|---|
| `gyro-drift` (`sensors.ts`) | Integraba un paso de más: N + 1 pasos de Δt para T segundos | `N = round(T/Δt)` pasos exactos | El ángulo final con el robot quieto coincide con sesgo·T |
| `pid-lab` y lazos de `control.ts` (`simulateLoop`) | El error de régimen «antes de la carga» se leía en el paso que ya incluía la carga: 20.5 en vez de 20 con P, 0.46 en vez de ≈ 0 con PI | Se lee el último estado antes de aplicar la carga | Error de régimen P = sp/(1 + Kp) exacto; PI ≈ 0, contrastado también con una simulación continua de paso fino independiente |
| `img-perspective` (`vision.ts`) | La razón ancho arriba/abajo cruzaba 1 cerca de 42 % del ajuste, no en el 35 % real de la cámara; el muestreo por punto y el centroide sin ponderar sesgaban el ancho | Sobremuestreo 4×4 por píxel, desdoblado bilineal y centroide ponderado por oscuridad que excluye píxeles fuera de la imagen | Razón 1.018 en 35 %. Los experimentos 2.6-030 y 2.6-031 citan los nuevos valores |
| `prog-debug` (`programs.ts`) | El valor basura fijo (32 767) hacía que la suma (34 277) no cupiera en un `int` de 16 bits del UNO: el promedio mostrado (8569) no podía darse en la placa | Valor basura 30 000: la suma 31 510 cabe; promedio 7877 | La pregunta de 2.3-019 cita 7877 |

### Experimentos con evidencia recalculada

Los 310 experimentos diseñados por un autor declaran qué control visible cambia el alumno y qué muestran las salidas antes y después; `tests/unit/experiment-evidence.test.ts` lo recalcula con el modelo y la configuración de la unidad. 176 viven en los registros de `content/curriculum/experiments/` y 130 de los escritos dentro de su unidad tienen la evidencia en `content/curriculum/experiments/evidence.ts`. Los 4 restantes (1.3-009, 1.4-002, 1.5-002, 3.7-003) no se pueden mostrar con un solo cambio de control; su razón está registrada y la matriz los deja en «parcial».

## Corrección de esta sesión

`conv-bench` y `kalman-bench` aparecían como «Ninguna prueba contrasta…». Sí tenían pruebas de referencia: la ecuación de Riccati y los rellenos de OpenCV. Esas pruebas importan el motor en lugar de nombrar el id del modelo. Se añadieron al mapa `ENGINE_MODULES` y los conceptos 2.6-020 y 3.5-026 pasan a «cumple» (SCA-35). La métrica científica pasa de 25,8 % a 26,3 %.

## Pendiente

- Revisión de cada modelo por un especialista: física, control y visión. Hoy la verificación es automática, no humana.
- Revisión de especialista de los 24 conceptos sin cantidades que contrastar.
- Contraste de ultrasonido, reflectancia y motores con mediciones de hardware real del equipo.
- Instalar arduino-cli (o un servicio aislado autorizado) para verificar el C++ de los 69 conceptos bloqueados.
