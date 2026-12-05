# Auditoría pedagógica

Criterios: PEDAGOGY.md, QUALITY_STANDARDS.md y las reglas de las secciones 6–7 del protocolo de finalización (Kids visual y manipulativo; Engineering sin saltos de fundamentos).

| Lección | Ruta | Criterios cumplidos | Hallazgos | Estado |
|---|---|---|---|---|
| kids-que-es-un-robot v1 | Kids 0 | Misión, manipulación (sentir-pensar-actuar), ordenar, asociar, aplicación real | Revisión del coach pendiente | revision-tecnica |
| kids-circuito-cerrado v1 | Kids 1 | 8 elementos Kids; seguridad (atajo solo en simulador) | Revisión del coach pendiente | revision-tecnica |
| eng-ley-de-ohm v1 | Line 1 / Maze n | Definiciones, fórmulas con origen/variables/validez, ejemplos, errores, código explicado | Revisión del coach pendiente | revision-tecnica |
| kids-programa-al-robot v1 | Kids 2 | Misión; ordenar una secuencia cotidiana; programar con bloques (3 niveles de la Arena Kids); predicción antes de girar; descubrir la repetición; comprobación; aplicación real (ruedas) | Revisión del coach pendiente; condicionales quedan para otra lección | revision-tecnica |
| eng-divisor-de-voltaje v1 | Line 1 / Maze n | Deducción desde la serie y la ley de Ohm; variables y validez; ejemplo resuelto; diseño con E12 evaluado por el modelo; efecto de carga con predicción; seguridad LiPo; código Arduino explicado por línea con nota de que no se compila en línea; 5 ejercicios | Las referencias son nombres de documento (IEC 60063, hoja de datos ATmega328P, documentación de analogRead), sin URL no verificada; revisión del coach pendiente | revision-tecnica |
| eng-pwm v1 | Line 3 / Maze 1 | Valor medio deducido de la integral; por qué el motor promedia (L/R e inercia) y el LED no; predicción; diseño del límite de analogWrite; seguridad (pin ≤ 40 mA, driver, LiPo); código TB6612FNG explicado; 4 ejercicios | Pines y frecuencias del PWM ahora citados con enlace (pinout oficial, guía de PWM, referencia de analogWrite y wiring.c del núcleo); 977 Hz y 490 Hz explicados desde la configuración de los temporizadores; revisión del coach pendiente | revision-tecnica |
| eng-ultrasonido v1 | Line 6 / Maze 2 | d = c·t/2 deducida; c(T) como recta tangente de √(γRT/M); predicción del efecto del calor; calibración de K; mediana contra lecturas falsas; aviso de 5 V en ESP32; código con tiempo límite; 5 ejercicios | Rango y tiempos del HC-SR04 citados de su hoja de datos por nombre; revisión del coach pendiente | revision-tecnica |
| eng-engranajes v1 | Line 5 / Maze 6 | Relación deducida de la velocidad tangencial; par por conservación de potencia; trenes compuestos y loco; diseño de tren con dos requisitos; tracción F = τ/r ≤ μN; seguridad (atrapamiento); 4 ejercicios | Motor del diseño declarado hipotético; sin curva par-velocidad; revisión del coach pendiente | revision-tecnica |
| eng-robot-diferencial v1 | Maze 6 / Line 5 | v y ω deducidas del cuerpo rígido; cinemática inversa; curva y giro en el lugar con metas de pose y giro neto; límites (deslizamiento, encoders, IMU); código de cinemática inversa; 4 ejercicios | Revisión del coach pendiente | revision-tecnica |
| kids-arduino-semaforo v1 | Kids 3 | Misión; tarjetas de piezas; unir pieza con pin de entrada o salida; predicción de dos luces encendidas; programar un semáforo en ciclo y luego con el botón del peatón, evaluados por la línea de tiempo con mensajes por tipo de error; código Arduino generado («para curiosos», declarado sin compilar); comprobación; supervisión adulta | Lectura analógica no cubierta; revisión del coach pendiente | revision-tecnica |
| kids-ruedas v1 | Kids 4 | Misión; tarjetas de piezas; tres retos manipulables (derecho, curva, giro en su lugar) evaluados por la cinemática; predicción antes de la curva; engranes y fricción en lenguaje de la edad; comprobación; aplicación real | Engranes y fricción solo explicados, sin manipulativo propio; revisión del coach pendiente | revision-tecnica |
| kids-sensores v1 | Kids 5 | Misión; predicción de qué rebota más luz; medir tres superficies y elegir el umbral (incluye una mancha gris que engaña); obstáculo con «si hay camino» en la Arena Kids; comprobación; aplicación real con recompensa | Lecturas declaradas de ejemplo; revisión del coach pendiente | revision-tecnica |
| eng-control-linea v1 | Line 7 | Error deducido como centroide; P deducido de la cinemática diferencial; predicción del binario; PD discreto con origen de la derivada por diferencias; ejemplo resuelto con saturación; dos ajustes en el modelo de la Arena Line; código con periodo fijo explicado por línea; seguridad en primeras pruebas; 3 ejercicios numéricos y 3 de opción múltiple | Término I solo mencionado; revisión del coach pendiente | revision-tecnica |
| eng-navegacion-laberinto v1 | Maze 7 | Máquina de estados con concepto y código; predicción del fallo del seguidor de pared; DFS y BFS en el modelo de la Arena Maze; máscara de bits; probabilidad de lectura falsa y votación por mayoría deducidas; recuperación; 3 ejercicios numéricos y 3 de opción múltiple | Laberintos diseñados, no oficiales; segunda pasada remite al reglamento vigente; revisión del coach pendiente | revision-tecnica |
| eng-motores v1 | Line 4 / Maze 1 | Puente H a mano con predicción del corto; giro y freno armados con interruptores; tabla del TB6612FNG emparejada; promedio ±D·VM deducido y pedido en el driver; corriente de arranque V/R contra 1.2 A promedio y 3.2 A de pico de la hoja; ejemplo resuelto; secuencia de prueba segura ordenada; código de prueba explicado; fallas frecuentes (STBY, reinicio por alimentar desde 5 V); seguridad con fuentes separadas, GND común y LiPo con adulto; 2 numéricos y 3 de opción múltiple | Resistencia del motor de ejemplo (el alumno mide la suya); sin fuerza contraelectromotriz ni inductancia; revisión del coach pendiente | revision-tecnica |
| led-resistencia (fase 1) | Kids/Line/Maze | Predicción, simulador, reto | Modelo Vf fija declarado | aprobado técnicamente (Codex) |

Reglas automáticas activas (`lib/lessons/validate.ts`): Kids empieza con misión, termina con aplicación real, tiene interactivo y párrafos ≤ 220 caracteres; toda lección tiene comprobación con acierto; fórmulas con variables y validez; código con nota de ejecución.

## Reingeniería con la matriz curricular (2026-12-04)

Fuente de las cifras: `docs/CURRICULUM_COVERAGE.md` (generado del contenido). Ninguna está estimada.

**Cobertura.** 399 de 399 conceptos tienen unidad publicada en 105 lecciones nuevas (98 Kids, 301 Engineering; 22 conceptos se comparten entre Line y Maze). Las 22 secciones de la matriz están completas. Cada concepto tiene los 14 elementos de la sección 7 presentes o declarados «no pertinente» con una razón concreta:

| Elemento | Presente | No pertinente (justificado) |
|---|---|---|
| 7-006 Simulación interactiva | 387 | 12 |
| 7-007 Experimento guiado | 310 | 89 |
| 7-009 Reto práctico | 352 | 47 |
| 7-011 Implementación física | 384 | 15 |
| 7-012 Código | 84 | 315 |
| Los otros 9 elementos | 399 | 0 |

**Secuencia.** Cada unidad sigue observar (pregunta inicial y visual) → comprender (explicación y fundamento) → experimentar (simulación y predicción) → aplicar (ejemplo y reto) → comprobar (ejercicios con diagnóstico de errores frecuentes) → mejorar (registro de aprendizaje).

**Diferenciación medida** (no declarada):
| Indicador | Kids | Engineering |
|---|---|---|
| Caracteres promedio de la explicación | 110 | 156 |
| Con fórmula explícita | 0 % | 40 % |
| Controles promedio por simulador | 1.9 | 2.1 |
| Comprobaciones numéricas con diagnóstico de errores | 3 | 127 |
| Código mostrado | Arduino 14 | Python 27, Arduino 24, C++ 18, shell 1 |

9 de las 12 filas de diferenciación tienen evidencia completa; 6-001 (distribución orientativa), 6-003 (programación) y 6-006 (mecánica) son parciales, con lo que falta anotado en el reporte.

**Debilidades conocidas**
- Solo el 3 % de las unidades Engineering tienen ejemplo resuelto paso a paso; el resto tiene ejemplo aplicado sin desarrollo numérico.
- El experimento derivado del modelo es una predicción de dirección (sube, baja, cambia de estado); no reemplaza un experimento diseñado por un docente.
- El grafo solo enlaza conceptos dentro de una lección y lecciones entre sí; faltan prerrequisitos explícitos entre conceptos de lecciones distintas.
- Python, C++ y Arduino se muestran y se explican, pero no se ejecutan ni se compilan en la plataforma (se dice en cada bloque de código).
- Raspberry Pi, OpenCV y ROS 2 se enseñan con modelos y diagramas; no hay hardware ni bibliotecas reales detrás, y la interfaz lo declara.
- Todo el contenido nuevo está en estado de revisión técnica: falta la revisión del coach concepto por concepto.

## Validación pendiente con estudiantes reales

Los recorridos automáticos (`tests/e2e/personas.spec.ts`) comprueban que cada persona encuentre la acción siguiente, que su avance se guarde y que la interfaz quepa en su dispositivo. **No demuestran que alguien aprenda.** Antes de afirmar eficacia pedagógica hace falta:

1. **Pruebas de usabilidad moderadas** con 5–8 alumnos por perfil (primaria sin experiencia, primaria con bloques, secundaria principiante, equipos Line y Maze, preparatoria avanzada) y al menos 2 coaches, con consentimiento de madres, padres o tutores y sin grabar datos personales.
2. **Pre y post evaluación** de 2–3 unidades por ruta, con preguntas que no estén en la lección.
3. **Comprobar la carga de lectura en Kids** con alumnos de 8–11 años (la medida de 110 caracteres es un indicador, no una prueba de comprensión).
4. **Revisar los errores frecuentes** contra respuestas reales de alumnos; los actuales salen de la experiencia docente y de la física del problema.
5. **Medir con el coach** si la secuencia y el ritmo (20–40 min por lección) caben en una sesión real de club.

Esto requiere participantes, permisos y datos reales: no se hizo en esta sesión.
