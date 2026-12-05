# Auditoría pedagógica

| Campo | Valor |
|---|---|
| Fecha de la última actualización | 2026-12-05 |
| Commit | `4b8390f` y posteriores de esta sesión |
| Versión de contenido | Kids 2.0.0, Engineering 1.0.0 |
| Fuente de las cifras | `docs/CURRICULUM_QUALITY_MATRIX.json` y `docs/CURRICULUM_COVERAGE.md`, generados del contenido y vigilados por pruebas |
| Alcance | 399 conceptos de la matriz y las lecciones escritas a mano de la tabla |
| Limitaciones | Revisión automática y del equipo de desarrollo. Ningún docente, especialista ni alumno ha revisado el contenido: la validación humana es 0 % |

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

**Debilidades conocidas** (estado del 2026-12-04; la sección siguiente da las cifras actuales)
- ~~Solo el 3 % de las unidades Engineering tienen ejemplo resuelto paso a paso.~~ Hoy, 174 de 301 (57.8 %).
- El experimento derivado del modelo es una predicción de dirección (sube, baja, cambia de estado); no reemplaza un experimento diseñado. Hoy quedan 176 borradores.
- ~~El grafo solo enlaza conceptos dentro de una lección.~~ Hoy los 399 conceptos tienen al menos una relación tipada.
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

## Segunda reingeniería (2026-12-05)

| Indicador (matriz de calidad) | 2026-12-04 | 2026-12-05 | Qué cambió |
|---|---|---|---|
| Prerrequisitos con relación tipada | 296 | 399 | Relaciones escritas para los 97 conceptos Kids y 6 de Engineering; todas van de un concepto anterior a uno posterior en la ruta |
| Ejemplo resuelto de 13 partes | 124 | 174 | 50 ejemplos nuevos (Line 2.2–2.7, Maze 3.2–3.7, Spec 4.1); cada número se calcula con la fórmula que muestra el texto |
| Experimento diseñado | 99 | 134 | 35 predicciones reescritas desde los borradores, comprobadas contra el modelo de su simulador |
| Verificación científica | 107 | 115 | Prueba de referencia nueva para los modelos de mecánica (`mechanics-models.test.ts`) |
| Calidad pedagógica revisada (automática) | 34 | 87 (21.8 %) | Concepto con ejemplo completo, experimento diseñado o no pertinente con razón, y evaluación significativa |
| Validación humana | 0 | 0 | Nadie ha revisado el contenido |

**Composición.** Las lecciones Kids ya no comparten una plantilla: cada concepto tiene uno de diez tipos de experiencia con su propia secuencia de pantallas (por ejemplo, diagnóstico: «Algo falla → Investiga → Arregla → Comprueba»; mecanismo: «Mira cómo se mueve → Mueve las partes → ¿Qué hace cada parte? → En tu robot»). Engineering se compone por disciplina: matemáticas va de la intuición a la derivación; programación, del problema al código y su ejecución; electrónica pone los errores frecuentes antes del montaje físico.

**Lo que sigue débil**
- ~~127 conceptos de Engineering sin ejemplo resuelto~~ Quedan 97 tras la tanda siguiente (ver abajo), sobre todo de visión (2.6, 3.6), navegación (3.5) y especializaciones (4.1).
- Los 98 conceptos Kids tienen un ejemplo breve en el robot, no un ejemplo resuelto. No se forzó el formato de 13 partes en primaria: la matriz los deja en «parcial» y se reporta así.
- 176 experimentos siguen como borrador del modelo.
- Los ejemplos y experimentos nuevos los escribió el agente de desarrollo. Están comprobados por pruebas, pero no los ha revisado un docente.

### Tanda posterior (2026-12-05, después de `c169a0a`)

| Indicador | Antes | Después | Qué cambió |
|---|---|---|---|
| Ejemplo resuelto de 13 partes | 174 | 204 de 301 (Line 140, Maze 55, Spec 9) | 30 ejemplos nuevos en `content/curriculum/worked/line-base.ts`: diseño (2.1), hardware (2.2), programación (2.3) y estrategias de pista (2.5). En programación el ejemplo es una traza calculada ejecutando el mismo algoritmo (máquina de estados, checksum, contador static, depuración de un índice fuera de rango, búsqueda binaria de git bisect) |
| Calidad pedagógica revisada (automática) | 87 | 113 (28.3 %) | Mismo criterio: ejemplo completo, experimento diseñado o no pertinente con razón, y evaluación significativa |
| Validación humana | 0 | 0 | Sin cambios |

Datos de componentes usados en estos ejemplos: tabla de verdad del TB6612FNG y memorias del ATmega328P (hojas de datos citadas en el Atlas). La fórmula de ancho de pista es la guía IPC-2221 para capas externas y se presenta como guía de diseño, no como medición. Los tiempos de soldadura, de cambio de módulo y los tamaños de programa son ilustrativos y así se marcan.

### Ejemplos restantes de Engineering (2026-12-05, después de `a9696aa`)

| Indicador | Antes | Después | Qué cambió |
|---|---|---|---|
| Ejemplo resuelto de 13 partes | 204 de 301 | 301 de 301 | 97 ejemplos nuevos: visión y autonomía de Line (`line-vision2.ts`, 22), mecánica, sensores, geometría y programación de Maze (`maze-base.ts`, 25), navegación, visión de rescate y autonomía de Maze (`maze-nav.ts`, 37), especializaciones (`spec2.ts`, 13) |
| Calidad pedagógica revisada (automática) | 113 (28.3 %) | 140 (35.1 %) | Mismo criterio. El límite ahora es el experimento: 176 conceptos siguen con borrador del modelo |
| Validación humana | 0 | 0 | Sin cambios |

Cómo se calcularon:

- **Imágenes.** Las operaciones de imagen (umbral, Otsu, umbral adaptativo, morfología, componentes conectados, HSV y CIELAB) se ejecutan sobre imágenes de pocos píxeles con las funciones de `simulators/models/vision.ts`, que tienen sus propias pruebas.
- **Algoritmos de navegación.** La mano derecha e izquierda, BFS, DFS, flood fill, relleno de callejones, fronteras, localización de Markov y log-odds corren sobre laberintos de 3 × 3 a 4 × 4 definidos en el mismo archivo. El texto muestra el recorrido que produjo el código.
- **Resultados que no fueron los esperados.** Se reportan tal como salieron:
  - En un laberinto con la meta en una isla, ninguna de las dos reglas llega.
  - En el pasillo en anillo, dos posiciones empatan durante cuatro lecturas.
  - Sin probar rotaciones, la U girada empata entre S y U.
- **Constantes y supuestos.**
  - Las constantes de materiales y del sonido son las de los laboratorios.
  - Las sensibilidades del MPU-6050 (16384 LSB/g, 131 LSB/(°/s)) son las del mapa de registros del fabricante.
  - La fórmula barométrica es la de atmósfera estándar.
  - El campo de visión de la cámara, la ganancia de los controladores, las corrientes del nodo IoT, los parámetros del enlace Wi-Fi, el número de ciclos de la flash y los tiempos de reparación son ilustrativos y así se marcan.
  - Las letras, colores y medidas oficiales se remiten a las reglas vigentes.
- **Revisión.** Antes de registrar cada archivo se revisó el texto generado. Se corrigieron antes del commit:
  - comprobaciones imprecisas, como porcentajes redondeados que no sumaban 100 % o una desviación que superaba una baldosa entera y no «la mitad»;
  - tonos escritos a mano que ahora se calculan;
  - redacciones que no correspondían al resultado calculado.
- **Kids.** Los 98 conceptos Kids conservan su ejemplo breve en el robot. No se forzó el formato de 13 partes en primaria.

Los ejemplos los escribió el agente de desarrollo. Ningún docente los ha revisado.

### Experimentos diseñados (2026-12-05, después de `784b996`)

| Indicador | Antes | Después | Qué cambió |
|---|---|---|---|
| Experimento diseñado | 134 | 310 | Los 176 borradores del modelo se reescribieron como experimentos de predicción: Kids 15, Line 75, Maze 73, Spec 13 (`content/curriculum/experiments/`) |
| Borrador del modelo | 176 | 0 | `scripts/draft-experiments.mjs` ya no encuentra unidades sin experimento |
| No pertinente con razón | 89 | 89 | Sin cambios |
| Calidad pedagógica revisada (automática) | 140 (35,1 %) | 301 (75,4 %) | Mismo criterio. Los 301 conceptos de Engineering cumplen. Los 98 de Kids siguen fuera porque su ejemplo es breve, por decisión, y no de 13 partes |
| Validación humana | 0 | 0 | Sin cambios |

Cómo se hicieron:

- **Cada número sale del simulador de la unidad.** El enunciado cita lo que el alumno ve con los valores iniciales del laboratorio; la explicación cita lo que ve después del cambio. Los dos textos y la evidencia salieron del mismo cálculo con el modelo de la unidad, sin cifras escritas a mano.
- **Evidencia que se recalcula.** Cada experimento declara en `evidence` los controles de partida (`from`), el cambio (`to`) y el valor antes y después de cada salida que cita. `tests/unit/experiment-evidence.test.ts` comprueba, para los 176:
  - que la unidad existe y publica ese experimento;
  - que solo se mueven controles visibles, dentro de su rango;
  - que solo se citan salidas visibles;
  - que cada valor coincide con el modelo;
  - que algo cambia, salvo cuando la respuesta esperada es «igual». Solo hay uno así: 2.6-012, donde la clasificación por tono no cambia con la lámpara.
- **Ideas previas.** Muchas opciones recogen errores comunes, y la explicación muestra por qué fallan. Ejemplos:
  - el encoder cuenta giros de rueda, no avance real, y el deslizamiento lo engaña;
  - con una creencia previa baja, una sola lectura de «pared» deja la probabilidad en 50 %;
  - Otsu no siempre supera al umbral fijo;
  - DFS no da la ruta más corta;
  - la altitud barométrica cambia con el clima;
  - una S girada 90° no se reconoce como S.
- **Resultados del modelo que no eran los esperados.** Se reportan tal como salieron:
  - Con sombra, Otsu clasifica peor que el umbral fijo (358 frente a 147 píxeles mal clasificados).
  - La H girada 90° se sigue reconociendo, pero por descarte: su similitud baja de 0,99 a 0,52.
  - En el modelo de conjunto, «sacar» quita el menor; el enunciado lo dice.
  - Ajustar solo k en el gemelo digital baja el error, pero el modelo aún no coincide.
  - Con tres paredes el enlace Wi-Fi se mantiene, con 5 dB de margen.
- **Afirmaciones quitadas.** Cuando el modelo no mostraba lo que el texto iba a decir, se cambió el experimento o se quitó la afirmación. Ejemplos:
  - una ganancia alta que «oscila»: el modelo de error lateral no oscila con Kp = 100;
  - cambios de parámetros que no producían una diferencia visible.

Límites:

- Los 134 experimentos diseñados antes no declaran `evidence`; su respuesta no se recalcula automáticamente.
- Los modelos son simplificados. Un experimento demuestra lo que hace el modelo, no lo que hará un robot real.
- Los experimentos los escribió el agente de desarrollo. Ningún docente los ha revisado.

### Validación científica y evidencia de experimentos (2026-12-05, después de `8c297be`)

| Indicador | Antes | Después | Qué cambió |
|---|---|---|---|
| Verificación científica | 115 (28,8 %) | 375 (94 %) | Pruebas de referencia con esperados calculados a mano para todos los archivos de modelos (`tests/unit/science/`); 4 defectos de modelo corregidos |
| Experimento verificado | 310 «cumple» sin evidencia en 134 | 306 con evidencia recalculada, 4 «parcial» con razón | Evidencia para 130 experimentos escritos en su unidad |
| Calidad pedagógica revisada (automática) | 301 | 300 | Un concepto bajó porque su experimento no se puede comprobar en el simulador |
| Validación humana | 0 | 0 | Sin cambios |

Quedan 24 conceptos sin verificación científica: no tienen cantidades que contrastar y necesitan un especialista.

### Ejemplos con dibujos de los conceptos Kids (2026-12-05, después de `76023a2`)

Cada uno de los 98 conceptos Kids tiene un ejemplo con dibujos de 2 o 3 cuadros (`content/curriculum/kids-examples.ts`). Un cuadro lo dibuja el modelo del simulador de la unidad con valores fijos. Los números del texto son los que calcula ese modelo en ese cuadro (`{salida}` se sustituye al resolverlo). Los 19 conceptos sin modelo numérico usan ilustraciones del catálogo y su texto no cita salidas.

| Indicador | Antes | Después | Qué cambió |
|---|---|---|---|
| Ejemplo (Kids) | 98 «parcial»: frase breve | 98 «cumple» | Ejemplo con dibujos resuelto por el modelo |
| Calidad pedagógica revisada (automática) | 300 (75,2 %) | 395 (99 %) | El criterio de ejemplo acepta para Kids un ejemplo con dibujos válido; Engineering sigue exigiendo las 13 partes |
| Validación humana | 0 | 0 | Sin cambios |

**Dónde aparece.** Después de la predicción y de la explicación, y antes de las comprobaciones calificadas, en los siete tipos de experiencia. Primero se ve un caso resuelto y luego se pregunta. El ejemplo nunca aparece antes de la predicción, para no adelantar la respuesta.

**Revisión del texto.** Se leyó cada texto con los números ya resueltos. Se reescribieron 23 ejemplos que el modelo contradecía o que no coincidían con su dibujo:
- La palanca nunca alcanzaba el torque.
- «Buscar» se presentaba como la mejor regla con dos sensores, cuando con dos sensores la línea va entre ellos.
- El circuito cerrado hablaba de un motor, pero el dibujo muestra un LED; y el sensor de 1.1-006 se describía como de línea, pero el dibujo es un ultrasónico.
- La altura del sensor estaba en centímetros y no en milímetros.
- La batería de 6 V se describía como «suficiente para los motores» con 20 mA.
- Había errores de concordancia («luz rojo») y de doble puntuación tras «¡Se quema!».

**Dibujos que faltaban.** Cinco modelos (cortocircuito, nivel lógico, umbral de línea, calibración automática y sensor de contacto) no tenían escena: su simulador solo mostraba números. Ahora tienen dibujo, también en los simuladores de sus lecciones.

**Límites:**
- Los textos los escribió el agente de desarrollo; ningún docente los ha revisado.
- Los modelos son simplificados: el ejemplo muestra lo que calcula el modelo, no una medición.
