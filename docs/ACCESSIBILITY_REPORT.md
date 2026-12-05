# Informe de accesibilidad

**Fecha:** 2026-12-05 · **Commit:** `6aef680` · **Autor:** Claude Code

## Qué se comprobó y con qué

| Revisión | Herramienta | Alcance | Resultado |
|---|---|---|---|
| Reglas WCAG 2.0 y 2.1, niveles A y AA | axe-core 4.14.1 (`@axe-core/playwright`, MPL-2.0) con las etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` | 20 pantallas clave × tema claro y oscuro × escritorio 1440×900 y móvil Pixel 7 = 80 auditorías | 0 violaciones |
| Primera pantalla de cada lección del currículo | axe-core, mismas etiquetas | 105 lecciones, escritorio, tema claro | 0 violaciones en 105 (`docs/evidencia/a11y-lecciones.json`) |
| Movimiento reducido | Prueba propia: lee `animation-name` y `animation-duration` de cada elemento | 6 pantallas con animación (inicio Kids, misiones, Mi robot, lección Kids, inicio Line, protoboard) | Con `prefers-reduced-motion: reduce` ninguna animación dura más de 10 ms. Sin la preferencia sí hay animaciones, así que la prueba no es vacía |
| Desplazamiento horizontal y un solo `h1` | Recorridos por persona (`tests/e2e/personas.spec.ts`) | 7 personas en escritorio, tableta y móvil | Sin desplazamiento horizontal |

Pantallas clave auditadas: `/?ruta=kids`, `/?ruta=line`, `/?ruta=maze`, `/misiones`, `/mi-robot`, `/academia/line`, `/academia/maze`, `/laboratorio`, `/labs`, `/labs/protoboard`, `/labs/vision`, `/labs/editor`, `/labs/reflectancia`, `/proyectos`, `/robots`, `/coach`, `/cuenta`, `/ayuda`, `/lecciones/kids-que-es-un-robot` y `/lecciones/eng-ley-de-ohm`.

Comando: `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test tests/e2e/a11y.spec.ts` (build de producción).

## Problemas encontrados y corregidos

| ID | Pantalla | Regla de axe | Problema | Corrección |
|---|---|---|---|---|
| A11Y-01 | Shell Kids | `label-content-name-mismatch` | La marca tenía un `aria-label` que no contenía el texto visible | Se quitó el `aria-label`; el nombre sale del texto visible más «, inicio» oculto visualmente |
| A11Y-02 | Shell Kids y reproductor Kids, móvil | `button-name` | Los botones «Más», «Salir» y «Ayuda» ocultaban su texto con `display: none` y quedaban sin nombre | Texto oculto visualmente (`.visually-hidden`), no eliminado del árbol de accesibilidad |
| A11Y-03 | Shell Kids, tema oscuro | `color-contrast` | Texto e iconos sobre el amarillo Kids usaban el color de texto del tema: en oscuro, claro sobre amarillo | Tinta fija `--k-on-sun: #1c2a48`, igual en ambos temas |
| A11Y-04 | Editor de código, tema oscuro | `color-contrast` | El resaltado por defecto de CodeMirror no llega a AA sobre el fondo oscuro | Paleta propia `--cm-*` por tema con `HighlightStyle` |
| A11Y-05 | Editor de código de solo lectura | `scrollable-region-focusable` | El contenido no recibía foco con teclado | `tabindex="0"` en el contenido |
| A11Y-06 | Tablas de laboratorios, arenas y gráficas; bloques de código de los modelos | `scrollable-region-focusable` | Regiones con desplazamiento horizontal inalcanzables con teclado | `role="region"`, `tabIndex={0}` y nombre accesible (p. ej. «Tabla de verdad del TB6612FNG») |

Antes de esta revisión, la reingeniería ya había resuelto otros puntos: desplazamiento suave que respeta el movimiento reducido (SCA-10), opciones visuales solo cuando todas están ilustradas (SCA-02/03), y la escena 3D, que nunca es el único camino porque cada acción es un botón.

## Lo que axe no cubre y sigue pendiente

axe detecta una parte de los problemas: contraste, nombres, ARIA y estructura. Que pase sin violaciones no significa que la aplicación sea accesible. Pendiente:

1. **Revisión manual con teclado** de cada laboratorio interactivo: protoboard, puente H, arenas, bancos de convolución, PID, Kalman y SLAM, y el taller 3D. Hay que comprobar el orden de foco, las trampas de foco y los atajos.
2. **Lector de pantalla** (NVDA en Windows y VoiceOver en iOS): anuncios de resultados de los simuladores (`aria-live`), lectura de fórmulas y gráficas (las gráficas tienen tabla de datos alternativa).
3. **Pantallas interiores de las lecciones:** el barrido cubre la primera pantalla de cada lección. Los pasos siguientes, con su retroalimentación y sus recompensas, solo se auditan en las dos lecciones clave.
4. **Tema oscuro en el barrido de lecciones:** el barrido es solo en claro. Las 20 pantallas clave sí se auditan en ambos temas.
5. **Ampliación al 200 % y texto agrandado**, y modo de alto contraste de Windows.
6. **Prueba con alumnos reales**, incluidos alumnos con discapacidad, con consentimiento de sus tutores (fuera del alcance de este repositorio).

En la matriz de calidad (`docs/CURRICULUM_QUALITY_MATRIX.json`) el estado de accesibilidad de los 399 conceptos es **parcial**: la evidencia automática existe y la revisión manual no.

## Rediseño Engel y Axel (2026-12-05)

| Revisión | Resultado |
|---|---|
| Contraste de los tokens nuevos | Calculado con la fórmula WCAG para cada par texto/fondo usado: todos ≥ 4,5 : 1. Las tablas están en `docs/ENGEL_DESIGN_SYSTEM.md` y `docs/AXEL_DESIGN_SYSTEM.md`. Rosa, cian y amarillo de marca no se usan como texto sobre blanco |
| Barrido axe de las 105 lecciones | La primera corrida tras el cambio de paleta encontró 14 lecciones de Engineering con `color-contrast`: las palabras clave del código usaban `--maze` (color de ruta, pensado como marca) y quedaban en 3,83 : 1 sobre `--surface-2`. Ahora usan `--brand-secondary-ink` (5,84 : 1). Las series 2 y 3 de las gráficas, que también usaban colores de ruta, pasan a tintas de texto. Segunda corrida: 0 violaciones |
| Personajes | Decorativos (`alt=""`) salvo que se pase `label`; el mensaje del globo es texto real. Ninguna expresión es la única señal de acierto o error: la retroalimentación siempre tiene texto |
| Movimiento | Las animaciones de Engel y Axel no se descargan con movimiento reducido (sistema o Mi cuenta); se detienen solas en 1 o 2 ciclos y tienen botón «Detener la animación de …» mientras corren (WCAG 2.2.2). La prueba e2e de movimiento reducido sigue pasando |
| Teclado | El botón de pausa es un `<button>` con nombre y foco visible; el personaje no agrega paradas de tabulación cuando no se mueve |
| Tema oscuro | Placa clara detrás del personaje (`--mascot-plate`) para que el halo del recorte del kit no reduzca la legibilidad del contorno |

**Sin revisar:** lector de pantalla real (NVDA, VoiceOver) sobre las pantallas nuevas, `forced-colors` y revisión por personas con discapacidad.
