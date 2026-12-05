# Auditoría visual

Se revisan capturas reales (`docs/evidencia/`) en 1440×900 y 390×844. Cada hallazgo indica pantalla, problema, corrección y verificación.

| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Lección Engineering, móvil | Página de 1 526 px de ancho por lista de pasos | `min-width: 0` y `position: relative` en la lista | e2e sin scroll horizontal |
| 2026-12-04 | Misión Kids | Estaciones bloqueadas translúcidas | Estaciones opacas con color propio | Captura de cerca |
| 2026-12-04 | Circuito Kids | Interruptor ilegible, LED ambiguo | Interruptor grande, LED redibujado, nombres de piezas | Captura de cerca |

Pendiente: auditoría automática de accesibilidad (axe), revisión del modo oscuro en pantallas de fase 1.1, tableta 768 px.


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
