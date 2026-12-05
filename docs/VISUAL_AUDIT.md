# Auditoría visual

| Campo | Valor |
|---|---|
| Fecha de la última actualización | 2026-12-05 |
| Commit | `4b8390f` y posteriores de esta sesión (ver `SESSION_HANDOFF.md`) |
| Versión | 0.1.0; contenido Kids 2.0.0, Engineering 1.0.0 |
| Evidencia | Capturas del build de producción en `docs/evidencia/` (escritorio 1440×900, móvil Pixel 7) |
| Alcance | Pantallas y lecciones listadas en cada tabla; no es un barrido de todas las pantallas |
| Limitaciones | Revisión del equipo de desarrollo sobre capturas; no hubo pruebas con alumnos ni revisión de un diseñador externo |

Se revisan capturas reales (`docs/evidencia/`) en 1440×900 y 390×844. Cada hallazgo indica pantalla, problema, corrección y verificación.

| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Lección Engineering, móvil | Página de 1 526 px de ancho por lista de pasos | `min-width: 0` y `position: relative` en la lista | e2e sin scroll horizontal |
| 2026-12-04 | Misión Kids | Estaciones bloqueadas translúcidas | Estaciones opacas con color propio | Captura de cerca |
| 2026-12-04 | Circuito Kids | Interruptor ilegible, LED ambiguo | Interruptor grande, LED redibujado, nombres de piezas | Captura de cerca |

Actualización del 2026-12-05: la auditoría automática con axe ya existe (`tests/e2e/a11y.spec.ts`, ver `ACCESSIBILITY_REPORT.md`) y la tableta se cubre en los recorridos por persona. Sigue pendiente revisar el modo oscuro de las pantallas de la fase 1.1.


| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Arena Kids, oscuro | Texto blanco sobre colores claros del tema oscuro | Colores fijos de bloque con contraste ≥ 4.5:1 | Captura en navegador |
| 2026-12-04 | Arena Kids, oscuro | Tablero invertido (muros claros) | Tapete fijo: muro #334155, piso #f8fafc | Captura en navegador |
| 2026-12-04 | Arena Line, móvil | El resultado tapaba la pista | Resultado bajo el lienzo en ≤ 640 px | `mobile-chromium-arena-linea.png` |
| 2026-12-04 | Gráficas de telemetría | Marcas del eje ilegibles y unidad encimada | Marcas de 13 px; unidad en el título | Captura en navegador |
| 2026-12-04 | Lección divisor, móvil | Las tres lecturas en fila partían los valores en dos renglones («3.235 / V») | En ≤ 640 px, una lectura por renglón con etiqueta y valor | `mobile-chromium-divisor-diseno.png` |
| 2026-12-04 | Mapa de misiones Kids | La unidad 2 seguía como «próximamente» aunque la lección existía | Estación del motor para `kids-programa-al-robot`; ruedas como recompensa de la unidad 2 | `*-kids-mapa.png` (4 misiones) |
| 2026-12-04 | Fórmulas largas, móvil | `.math` no partía la línea: la expresión de 2rem del robot diferencial ensanchaba la página a 591 px y un párrafo tapaba el botón «Comprobar» | Expresiones en bloque con `pre-wrap` y 1.5rem en ≤ 640 px; la e2e comprueba que no haya desplazamiento horizontal | `mobile-chromium-diferencial-arco.png` |
| 2026-12-04 | Calibración ultrasónica, móvil | La tabla de 4 columnas desbordaba | Encabezados que se parten, celdas más compactas y contenedor con desplazamiento propio | `mobile-chromium-ultrasonido-calibracion.png` |
| 2026-12-04 | Lecturas con signo | Aparecía «−0.0 %» y «−0.0 cm» | Formateador `signed` que no muestra el signo cuando el valor redondea a cero | Prueba unitaria |
| 2026-12-04 | Mapa de rutas | Unidades con lecciones del motor seguían como «Próximamente» | Estado efectivo `unitStatus`: disponible si hay lecciones | Captura en navegador (Line 3) |
| 2026-12-04 | Ruedas Kids | El mensaje de error repetía la meta con un verbo mal conjugado | Mensaje corto que remite a la meta ya visible | Navegador y e2e |
| 2026-12-04 | Ruedas y sensor Kids, móvil | Revisión de botones de rueda, tapete y barra del sensor a 390 px | Sin cambios: objetivos táctiles grandes y sin desplazamiento horizontal | `mobile-chromium-kids-ruedas-curva.png`, `mobile-chromium-kids-sensor-umbral.png` |
| 2026-12-04 | Sintonizador de línea | La curva en S ocupaba un tercio del alto del dibujo | Alto del SVG según la proporción de la pista (130–260 px) | Navegador |
| 2026-12-04 | Lecciones Line 7 y Maze 7, móvil | Revisión de laberinto, pista, gráfica de error y medidores a 390 px | Sin cambios: sin desplazamiento horizontal | `mobile-chromium-control-linea-pd.png`, `mobile-chromium-laberinto-isla.png` |
| 2026-12-04 | Inicio Line/Maze | «0 de 1 publicada» y misión fija en la lección LED aunque hubiera 8 lecciones | Contador del recorrido completo; la misión retoma la lección a medias | Navegador en escritorio y 375 px; e2e |
| 2026-12-04 | Semáforo Kids, escritorio | El botón del peatón tapaba la etiqueta «Rojo · pin 4» | Botón movido abajo del rótulo | `desktop-chromium-kids-semaforo-peaton.png` |
| 2026-12-04 | Semáforo Kids | Marcas de la línea de tiempo de ~7 px | viewBox de 300 unidades: marcas legibles | `*-kids-semaforo-*.png` |
| 2026-12-04 | Semáforo Kids, móvil | Paleta de un bloque por renglón alargaba la página | Cuadrícula de dos columnas en ≤ 560 px | `mobile-chromium-kids-semaforo-peaton.png` |
| 2026-12-04 | Laboratorio de reflectancia, móvil | La tabla de 7 columnas ensanchaba la página a 596 px | Contenedor con `max-width: 100%` y desplazamiento propio | `mobile-chromium-lab-reflectancia.png` |
| 2026-12-04 | Laboratorio de reflectancia | El texto del cableado se cortaba en la columna de parámetros | Opciones cortas: «Negro lee alto (R a Vcc)» | Navegador 1440 px |
| 2026-12-04 | Osciloscopio | La leyenda bajo la pantalla quedaba recortada | viewBox más alto | `desktop-chromium-lab-osciloscopio.png` |
| 2026-12-04 | Ficha de componente | El título completo del documento se repetía en cada fila de especificaciones | Con una fuente, solo la sección; con varias, un nombre corto | `desktop-chromium-biblioteca-tb6612.png` |
| 2026-12-04 | Listado de la biblioteca | Los datos en monoespaciada se partían mal; el placeholder se cortaba en móvil | Tipografía normal y placeholder corto | `mobile-chromium-biblioteca.png` |
| 2026-12-04 | Puente H, diagrama | La punta de flecha escalaba con el trazo; la etiqueta de OUT1 tocaba el motor | Flecha de tamaño fijo en cada tramo; etiquetas fuera de los brazos | `desktop-chromium-lab-puente-h-corto.png` |
| 2026-12-04 | Puente H, móvil | Los resultados tomaban el ancho mínimo de la tabla (442 px) | `min-width: 0` en la columna de resultados | `mobile-chromium-lab-puente-h-tb6612.png` |
| 2026-12-04 | Puente H, controles | Los selectores H/L se cortaban en tres columnas; la etiqueta del promedio tapaba un pulso | Opciones cortas con nota; margen derecho para la etiqueta | Navegador 1440 px |
| 2026-12-04 | Lección de motores, móvil | Un dato del ejemplo resuelto (sin cortes de línea) ensanchaba la página a 648 px y desviaba los clics | Dato largo pasado al contexto y `.given .math` con ajuste de línea | `mobile-chromium-motores-*.png`; e2e |
| 2026-12-04 | Lección de motores, driver | La meta aparecía dos veces (etiqueta «Objetivo» y línea «Meta») | Se quitó la línea «Meta», igual que en los otros interactivos | `desktop-chromium-motores-driver.png` |
| 2026-12-04 | Constructor, revisión | El panel de revisión era fijo (sticky): con muchos resultados, el final quedaba fuera de alcance | Panel en el flujo normal | `desktop-chromium-robots-pruebas.png` |
| 2026-12-04 | Constructor, cableado | «GND del placa ESP32», un destino en minúscula y columnas distintas en cada tabla | Texto «de la placa ESP32», mayúscula inicial y columnas fijas | Navegador 1440 px |
| 2026-12-04 | Constructor, móvil | Revisión de formulario, esquema, materiales y etapas a 390 px | Sin cambios: sin desplazamiento horizontal; las tablas anchas se desplazan dentro de su contenedor | `mobile-chromium-robots-esp32.png` |

## Recorridos por persona (2026-12-04)
69 capturas en `docs/evidencia/personas` (7 personas × escritorio, tableta y móvil), tomadas del build de producción para que no aparezca el indicador de compilación del servidor de desarrollo. Revisadas en hojas de contacto por dispositivo.

| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Inicio Kids, móvil | El robot de 210 px dejaba el botón «Empezar misión» abajo y el avance fuera de pantalla | Robot de 132 px por debajo de 560 px | `mobile-chromium-p1-inicio.png` |
| 2026-12-04 | Arena Kids | «Volver al inicio» reiniciaba el robot pero se lee como ir a la página de inicio | «Regresar a la salida» | `mobile-chromium-p2-arena.png` |
| 2026-12-04 | Laboratorio PID | «−0 rad/s» en el error final | Redondeo antes de formatear | `mobile-chromium-p4-pid.png` |
| 2026-12-04 | Capturas en móvil y tableta | El menú lateral salía a medio cerrar en la captura | La prueba espera a que termine la transición (no era un fallo de la app) | `mobile-chromium-p1-misiones.png` |
| 2026-12-04 | Fichas del atlas | Las listas numeradas no mostraban números por el reinicio global | `list-style` explícito | `*-p4-atlas.png` |
| 2026-12-04 | Ilustraciones de concepto | Faltaba visual en 12 conceptos; etiquetas encimadas y «#include» cortado en los primeros dibujos | 12 SVG nuevos revisados uno por uno | Elemento 7-003 en 399/399 |
| 2026-12-04 | Tabla del coach y comparación de algoritmos, móvil | Tablas de 4–5 columnas | Sin cambios: se desplazan dentro de su contenedor y la página no se ensancha; el coach tiene vista de mapa | `mobile-chromium-p7-coach-tabla.png`, `mobile-chromium-p5-arena.png` |
| 2026-12-04 | Migas de pan largas, móvil | El título de la lección pasa a un segundo renglón | Aceptado: legible y sin desplazamiento | `mobile-chromium-p6-sistemas.png` |

Pendiente: auditoría automática de accesibilidad (axe) y revisión de modo oscuro en las pantallas nuevas.

## Segunda reingeniería (2026-12-05)

| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-05 | Lecciones Kids | Las 98 lecciones repetían la misma plantilla de pantallas | Diez tipos de experiencia con su propia secuencia (`lib/curriculum/kids-compose.ts`); anatomía de piezas y clasificación como interactivos nuevos | `tests/unit/kids-experiences.test.ts`; `*-kids-anatomia-motor.png` |
| 2026-12-05 | Kids, diagnóstico | La pantalla «Algo falla» mostraba el síntoma y debajo la pregunta genérica, con el mismo sentido | El síntoma reemplaza a la pregunta | Prueba de componente (texto no duplicado) |
| 2026-12-05 | Kids, misión | «La misión» repetía el encabezado «Misión» | Pantalla renombrada «Tu meta» | Captura en navegador |
| 2026-12-05 | Lecciones Engineering | Todas las disciplinas usaban el mismo orden de bloques | Composición por disciplina (`features/lesson-engine/engineering/layouts.ts`): secciones numeradas, cabeza de página con disciplina y sección, índice del margen con la sección en lectura resaltada | `tests/unit/engineering-layouts.test.ts`; `*-eng-ohm-conceptos.png` |
| 2026-12-05 | Engineering, concepto | El término del concepto repetía el título del paso | El término se conserva para lectores de pantalla y se oculta a la vista cuando coincide | Navegador; axe sin violaciones |
| 2026-12-05 | Engineering, fórmulas | Subíndices escritos con guion bajo («v_R») | `MathText` dibuja subíndices y superíndices | `tests/unit/math-text.test.ts` |
| 2026-12-05 | Mapa de misiones Kids | Las estaciones eran insignias iguales con distinto texto | Un edificio por estación (fábrica, taller de motores, laboratorio, estación de sensores, taller de programación, pista, centro de construcción); las no alcanzadas, desaturadas | `*-kids-mapa.png` |
| 2026-12-05 | Mi robot | Primaria veía la elección de placa y la lista de pines desde el inicio | Modo «Paso a paso» con etapas Piezas, Cables, Pruebas y Pista, una tarea a la vez; el taller completo queda como segundo modo | `tests/e2e/kids-robot3d.spec.ts`; `*-kids-mi-robot-3d.png` |

## Rediseño Engel y Axel (2026-12-05)

Capturas del build de producción con `scripts/capture-screens.mjs`: antes en `docs/evidencia/engel-axel/antes/` (14 pantallas × escritorio 1440×900, tableta 820×1180 y teléfono 390×844) y después en `docs/evidencia/engel-axel/despues/` (las mismas 42), más `despues/oscuro/` (escritorio y teléfono) y `despues/movimiento-reducido/` (escritorio).

| Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|
| Misión de la lección Kids | Dos Engel a la vez: la ilustración de la misión y el compañero del globo | Si la ilustración ya es Engel, la frase sale de esa figura | Captura de lección en dev |
| Inicio Kids, teléfono | Engel apilada sobre su globo empujaba el botón «Empezar misión» fuera de la vista | Disposición `auto`: globo al lado hasta 1100 px, encima desde ahí; Engel a 88 px en teléfono | `despues/mobile-kids-inicio.png` |
| Inicio Kids, oscuro | Halo claro del recorte del kit visible alrededor de Engel | Placa clara `--mascot-plate` solo en tema oscuro | `despues/oscuro/desktop-kids-inicio.png` |
| Escena de estación, oscuro | Colina verde clara (#b9e3a0) demasiado brillante sobre cielo oscuro | `--k-grass` oscuro #3f6b4a | Misma captura |
| Mapa de misiones | Fondo verde ajeno a la paleta de Engel | Piso lavanda punteado (`--k-sky`) | `despues/desktop-kids-misiones.png` |
| Lecciones Engineering | Palabras clave del código en 3,83 : 1 tras el cambio de paleta | Tinta violeta de texto | Barrido axe sin violaciones |

**Pendiente de revisión:** atlas, CAD, visión, editor y simuladores heredan los tokens pero no se rediseñaron uno por uno; las capturas cubren 14 pantallas, no todas; no hubo revisión de un diseñador externo ni pruebas con alumnos.
