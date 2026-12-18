# Bitácora de desarrollo

## Entrada inicial — 2026-12-04
Según la captura compartida por el usuario, Claude Code 2.1.337 fue invocado desde Codex. Primera llamada: ECONNREFUSED y salida 1. Reintento con acceso a red autorizado puntualmente: respuesta de Claude y salida 0. La prueba fue en modo plan; no demuestra todavía edición autorizada, pruebas, despliegue ni automatización persistente. No se reportaron modificaciones del proyecto durante la prueba. Este paquete es una especificación inicial y no código de aplicación.

## Plantilla de entrada
Fecha; agente; tarea; alcance; comandos y códigos de salida; archivos afectados; pruebas; hallazgos; decisiones; bloqueos; siguiente paso; aprobación. No incluir credenciales ni datos privados.
2026-12-04 · Codex verificó los 18 documentos previstos, git status, claude --help, Node 24.19.0 y npm 11.17.0. Se trabaja sobre el árbol inicial sin commits, preservando los documentos originales. Se solicitó plan de solo lectura para FR-01 a FR-07.
Claude devolvió plan con salida 0. Codex aprobó shell Next/TS, paleta slate/azul, modelo didáctico Vf 2 V y aviso por encima de 20 mA, dominio por reto y datos sintéticos. Se delegaron archivos de implementación a Claude en acceptEdits restringido sin terminal. Claude reportó ausencia de skill UX específica, aplicará DESIGN_SYSTEM.

## Cierre técnico de Fase 1 · 2026-12-04

Se cotejaron los 4 documentos raíz y los 14 de docs con el inventario. La llamada conjunta de implementación quedó sin respuesta ni archivos durante más de diez minutos. Se cerró únicamente ese proceso y se dividió la implementación en base técnica, vistas y lección/persistencia. Las tres entregas de Claude y las dos solicitudes de corrección finalizaron con código 0. Codex instaló, integró y auditó los resultados. El repositorio inicial carecía de commits y todos los archivos figuraban sin seguimiento, por lo que git diff no ofrecía una línea base. Se inspeccionaron directamente las fuentes, las dependencias y la aplicación compilada.

| Requisito | Evidencia |
|---|---|
| FR-01 | Shell de alumno y coach, navegación real, temas y dos tamaños probados |
| FR-02 | CTA abre la misión; estado por ruta y recapitulación de evidencia |
| FR-03 | Currículos Kids, Line y Maze, unidades, filtros y prerrequisitos orientativos |
| FR-04 | Seis pasos, predicción, práctica, reto, pistas, reintentos y reanudación |
| FR-05 | 5 V / 220 Ω con Vf 2 V produce 13.63636 mA; V ≤ Vf produce 0; 20 mA sin aviso, 30 mA con aviso; R cero y V fuera de rango rechazadas |
| FR-06 | Catálogo por área. LED disponible dentro de la lección y recursos futuros identificados |
| FR-07 | Equipos sintéticos, selector funcional, tareas, evidencias y tabla de competencias |

### Verificación independiente

- npm install --package-lock-only y npm ci, salida 0. Next 16.5.0, React 19.3.1, Node 24.19.0. Dependencias directas MIT o Apache-2.0. npm avisa de fin de soporte de ESLint 9.39.5.
- npm run lint, npm run typecheck, npm test y npm run build, salida 0. Vitest aprobó 61 pruebas de motor, componente, reto y persistencia. Next genera las tres variantes de lección.
- Primeras pruebas unitarias encontraron cinco fallos por DOM compartido. Claude corrigió cleanup y la presentación del índice de paso. Primer recorrido e2e aprobó 10/14: faltaba el icono y el selector de pasos ensanchaba la lección móvil 284 px. Claude reparó la disposición de pasos, el icono y el orden móvil de la misión. Codex ajustó el contraste del estado de éxito que medía 4.44:1.
- Prueba final con Chrome local sobre compilación de producción, PLAYWRIGHT_CHANNEL=chrome, npm run test:e2e -- --workers=2, salida 0. Pasaron 14/14 en 1440×900 y 390×844. Se verificaron corriente, aviso, reset, reto, recarga, independencia entre rutas, datos dañados, 404, selección de equipo, CTA, foco y consola en los flujos instrumentados.
- Axe WCAG 2 A/AA y 2.1 AA en seis vistas, dos temas, doce combinaciones sin infracciones detectadas. Revisión visual de capturas reales en docs/evidencia. Alcance de navegador: Chrome con emulación móvil; sin certificación de accesibilidad ni pruebas en dispositivos físicos.
- Servidor de producción en http://127.0.0.1:3000, accesible solo en la máquina. README.md documenta arranque, pruebas y modelo. Las rutas y el contenido residen en app y content, el shell en components, la lección en features/lesson, el modelo en simulators y el adaptador en lib/progress.ts.
- La sesión reportó ausencia de skill exclusiva de frontend; Claude aplicó el sistema de diseño y reportó una escala ordinal basada en su skill de visualización. La ilustración técnica es original y los estilos y recursos se sirven localmente.
- Decisiones de producto para revisión del coach: Rescue Line como ruta inicial, nivelación LED en Maze, prerrequisitos orientativos y paleta provisional. El avance y los intentos viven en el navegador, los ajustes momentáneos del simulador se restablecen al reabrirlo. Coach usa fixtures independientes. Sin recursos remotos de datos, despliegue ni inicio de Fase 2.

## Fase 1.1 · 2026-12-04 · Claude Code

**Alcance.** Kids visual y basado en misiones, motor de lecciones reutilizable y una lección Engineering rigurosa (ley de Ohm). Fase 1 se conserva: la lección LED sigue en `/academia/[ruta]/led-resistencia` con su progreso v1. Las lecciones nuevas viven en `/lecciones/[id]` y su progreso en `robotics-academy:lesson:v2:<id>`.

**Decisiones.**
- Las lecciones son datos versionados (`content/lessons/*.ts`). Un solo reproductor las interpreta. Añadir una lección no crea páginas.
- Cada bloque evaluable tiene una compuerta (`none`, `attempt`, `correct`). Siguiente se bloquea mostrando el motivo.
- El progreso se guarda por versión mayor del contenido. Si los datos están dañados o son de otra versión, se descartan y se avisa.
- Los eventos se guardan en un buzón local (outbox) para enviarlos en fase 2. No se guarda texto libre: de las respuestas abiertas solo se guarda la longitud.
- El dominio se calcula con reglas visibles: ≥ 80 % de evidencias resueltas = dominio; 3 o más intentos sin acierto = refuerzo.
- Kids: el mapa es una pista de seguidor de línea. Chispa muestra en línea punteada las piezas que aún no gana. Kids no tiene páginas largas de texto: el validador avisa si un párrafo pasa de 220 caracteres.
- Los simuladores dicen lo que modelan. El circuito Kids es conectividad con un LED ideal. El explorador de Ohm usa un resistor ideal de 1/4 W. Cada interactivo muestra sus hipótesis y límites.

**Hallazgos y correcciones verificadas.**
1. El validador detectó que el error frecuente `9/4.7` coincidía numéricamente con la respuesta correcta en mA. Se eliminó y quedó un comentario explicativo.
2. La e2e detectó que la meta "apaga con el interruptor" no se podía cumplir, porque el historial del circuito no incluía el estado inicial encendido. Se corrigió.
3. La e2e móvil detectó que la página medía 1 526 px de ancho. Dos causas: el elemento de rejilla sin `min-width: 0`, y textos `.srOnly` absolutos que escapaban del recorte de la lista de pasos. Se corrigió; en móvil, la pista Kids muestra solo números.
4. La e2e de datos dañados competía con el primer autosave. Ahora siembra los datos con `addInitScript`.
5. En la revisión visual, las estaciones bloqueadas eran translúcidas y el interruptor era ilegible. Ahora las estaciones son opacas, el interruptor y el LED se redibujaron y el circuito lleva los nombres de las piezas.

**Comandos (salida 0).**
- `npx tsc --noEmit`
- `npx eslint .`
- `npx vitest run`: 103/103 pruebas en 6 archivos.
- `npm run build`: genera las 3 lecciones de forma estática.
- `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test`: 22/22 en 1440×900 y 390×844.

Capturas en `docs/evidencia/{desktop,mobile}-chromium-{kids-mapa,kids-circuito,kids-comprueba,kids-recompensa,kids-robot-interactivo,eng-ohm-inicio,eng-ohm-conceptos}.png`.

**Pendiente.**
- Revisión técnica del contenido por el coach: las tres lecciones están en `revision-tecnica`.
- La lección LED de fase 1 aún no está migrada al motor; se conserva tal cual para no romper su progreso.
- Las fases 2–8 no se han empezado. La fase 2 necesita autorización para crear recursos externos (ver TASKS.md).
- No hay commits: el repositorio sigue sin línea base y hace falta autorización del usuario.


## 2026-12-04 — Fase 2 (commit 6d960ba)
Esquema Supabase con RLS de denegación por defecto, verificado en PGlite (20 pruebas de autorización). Capa de sincronización con redacción de respuestas abiertas. Panel de cuenta y panel del coach con datos reales; ambos se ocultan si Supabase no está configurado. La verificación contra un proyecto Supabase real sigue BLOQUEADA: hace falta autorización para crearlo.

## 2026-12-04 — Modelos de simulación y arenas (commits f49247d y siguiente)
**Modelos.** Divisor, PWM, ultrasonido, engranajes, cinemática diferencial, seguidor de línea, laberinto e intérprete de bloques (ver SIMULATORS.md).

**Arenas.** Kids (bloques), Line (PID con telemetría) y Maze (algoritmos con mapa del robot), con retos, historial local y comparación de algoritmos.

**Decisiones**
- **El simulador se avanza fuera de los *updaters* de React.** En modo estricto un *updater* puede ejecutarse dos veces, lo que avanzaría la física dos veces. La vista se guarda en una ref espejo y se publica con `commit`.
- **Historial con `useSyncExternalStore`.** El servidor siempre ve un historial vacío, así que no hay desajuste de hidratación.
- **Retos con solución de referencia probada.** Además, los retos difíciles se comprueban como NO cumplibles con los valores por defecto.
- **Votación por mayoría en el laberinto.** Con un error de sensor del 5 % todos los algoritmos chocaban, porque una sola lectura falsa basta. Se añadió la opción de releer cada sensor (3 o 5 lecturas), con su fórmula binomial. El reto «Sensores dudosos» enseña esa técnica.

**Hallazgos y correcciones**
1. El nivel 5 de Kids no se podía resolver con su pista. Se rediseñó el tablero.
2. La isla de prueba estaba cerrada: la meta era inalcanzable. Se abrió el anillo.
3. CSS Modules rechaza selectores sin clase local (`[data-op]`). Se acotaron a `.blockBtn` e `.item`.
4. En modo oscuro, los bloques Kids con texto blanco sobre `--maze` o `--success` claros no tenían contraste. Se usan colores fijos con contraste ≥ 4.5:1.
5. En modo oscuro, el tablero Kids mostraba los muros más claros que el piso. Ahora es un tapete fijo: muro oscuro, piso claro.
6. En móvil, el resultado tapaba la pista. Ahora va debajo del lienzo.
7. Al terminar, el botón de arranque quedaba deshabilitado sin explicación. Ahora dice «Nueva vuelta» o «Nueva carrera».
8. La e2e del laberinto fallaba de forma intermitente porque la selección ocurría antes de la hidratación. Ahora reintenta hasta que la interfaz la refleja.


## 2026-12-04 — Laboratorios interactivos
Cinco páginas nuevas en `/labs/[id]`: divisor, PWM, ultrasonido, engranajes y robot diferencial. Se generan de forma estática con `dynamicParams = false`, así que un id desconocido da 404.

Cada página muestra la fórmula, de dónde sale, las variables con sus unidades, los supuestos y límites, y una sección «Prueba esto» con experimentos guiados. Los cálculos vienen de los modelos ya probados; la interfaz no recalcula nada por su cuenta. El catálogo enlaza los laboratorios disponibles.

Hallazgo: en el laboratorio de engranajes, las etiquetas de los engranes chocaban con el engrane mayor. Se alternaron arriba y abajo, y el viewBox crece con el radio.

e2e `labs.spec.ts`: 2/2 (escritorio y móvil).


## 2026-12-04 — Lecciones con simuladores
Dos lecciones nuevas que usan los modelos dentro del reproductor:
- **Kids 2 · «Dale órdenes a Chispa».** Ordenar una secuencia, programar con bloques (niveles de la Arena Kids incrustados) y descubrir la repetición. Sustituye a la estación «próximamente» de la unidad 2 en el mapa de misiones.
- **Line 1 · «Divisor de voltaje».** Deducción, diseño con valores E12 y efecto de carga. La aplicación es medir una batería 2S con el ADC.

Interactivos nuevos: `kids-blocks` y `divider-designer`. Las metas son funciones puras en `lib/lessons/interactive-goals.ts`, compartidas por la interfaz, el validador y las pruebas. El validador rechaza un nivel Kids inexistente y una meta de divisor imposible con E12.

**Decisiones**
- **La recompensa «Ruedas» pasa de la unidad 4 a la 2.** Programar el movimiento es lo que da sentido a las ruedas. La estación futura de la unidad 4 queda sin recompensa, así que ninguna pieza se promete dos veces.
- **`KidsBlocksArena` acepta `levels` y `onSolved`.** Así la lección reutiliza la arena sin duplicar la lógica de bloques.

**Hallazgo (antes):** con `dynamicParams = false`, el servidor de desarrollo guardaba los parámetros estáticos de antes y daba 404 a las lecciones nuevas. Se resolvió reiniciándolo; el build de producción no tiene el problema.


## 2026-12-04 — Lecciones de diseño: PWM, ultrasonido, engranajes y robot diferencial
Cuatro lecciones de Engineering, cada una con un interactivo de diseño evaluado por el modelo:

| Lección | Unidad | Interactivo | Meta |
|---|---|---|---|
| PWM | Line 3, Maze 1 | `pwm-designer` | analogWrite que da 6 V medios con 7.4 V |
| Ultrasonido | Line 6, Maze 2 | `ultrasonic-calibrator` | K que mide con error ≤ 0.5 % a 30 °C |
| Engranajes | Line 5, Maze 6 | `gear-designer` | Tren de 1–2 etapas con 0.3–0.5 m/s y ≥ 0.15 N·m |
| Robot diferencial | Maze 6, Line 5 | `diff-drive-designer` (×2) | Cuarto de vuelta de 30 cm de radio; giro de 90° en su lugar |

Las metas viven en `lib/lessons/interactive-goals.ts`. El validador exige que cada meta tenga solución con los valores que ofrece la interfaz (pasos del deslizador, engranes del «cajón»).

**Decisiones**
- **El giro del diferencial se evalúa por giro neto con signo, no por orientación final.** Con solo la orientación, 450° o −270° pasaban como «90°». Lo detectó la exploración del espacio de soluciones.
- **Unidad «disponible» = la marca el mapa o tiene lecciones del motor** (`unitStatus`). Así las unidades que ganan lecciones dejan de verse como «Próximamente» sin editar `routes.ts` a mano. También corrige Kids 2.
- **El motor del ejercicio de engranajes se declara hipotético.** No se atribuyen sus valores a un modelo comercial.

**Hallazgos y correcciones**
1. En móvil, la fórmula del diferencial ensanchaba la página y un párrafo tapaba el botón «Comprobar». Las expresiones en bloque ahora se parten.
2. La tabla de calibración desbordaba en móvil.
3. «−0.0 %» en lecturas casi nulas.
4. En la e2e móvil, la insignia de Next.js (solo en desarrollo) tapa la esquina inferior izquierda. Los clics de prueba centran el botón antes de pulsar.

## 2026-12-04 — Kids 4 (ruedas) y Kids 5 (sensores)
Dos misiones Kids con interactivos manipulables nuevos (`features/lesson-engine/interactives-kids.tsx`):

| Lección | Unidad | Interactivo | Meta |
|---|---|---|---|
| Ruedas que deciden | Kids 4 | `kids-wheels` (×3) | Ir derecho, curvar a la derecha, girar en su lugar a la izquierda |
| Ojos para la línea | Kids 5 | `kids-line-sensor`, `kids-blocks` (nivel k5) | Umbral que separa la cinta negra del piso y de una mancha gris; salir del laberinto con «si hay camino» |

- **`kids-wheels`:** cada rueda tiene 5 velocidades en botones grandes. El tipo de movimiento lo decide `classifyMotion`, que usa la cinemática diferencial de `simulators/diff-drive.ts`; la trayectoria se anima 1.5 s, o se muestra al instante con movimiento reducido.
- **`kids-line-sensor`:** lectura por cobertura de la mancha del sensor sobre la cinta, como en `simulators/line-follower.ts`, así que la orilla da valores intermedios. La regla «más oscuro que el umbral es línea» se comprueba en las tres superficies.
- Las lecturas 15/45/85 se declaran de ejemplo en la nota del modelo: no se atribuyen a un sensor comercial.
- El mapa de misiones pasa a 6 misiones; los sensores son la recompensa de la unidad 5.
- Glosario: motor, fricción, umbral.

**Hallazgos y correcciones**
1. El mensaje de error de las ruedas decía «La misión pide que va derecho» (indicativo en lugar de subjuntivo). Como la meta ya se muestra arriba, ahora dice «Esa no es la misión: prueba otra combinación».
2. El umbral 45 también es válido: el gris lee 45, que no es «más oscuro que 45». La prueba lo fija explícitamente.
3. El aviso del validador «eng-divisor-de-voltaje competencia sin evidencia vinculada: eng-ohm» se corrigió: el ejercicio de carga en paralelo evidencia también `eng-ohm`.

## 2026-12-04 — Line 7 (control PD) y Maze 7 (navegación) con los modelos de las arenas
Dos lecciones de Engineering cuyos interactivos ejecutan los mismos simuladores que las arenas (`features/lesson-engine/interactives-arena.tsx`):

| Lección | Unidad | Interactivo | Meta |
|---|---|---|---|
| Seguir la línea: del todo o nada al control PD | Line 7 | `line-tuner` (×2) | Completar la curva en S a 0.9 m/s (binario o P); curvas cerradas a 0.9 m/s con desviación media < 0.3 cm (P o PD) |
| Navegar un laberinto | Maze 7 | `maze-explorer` (×2) | Llegar a la meta de «Isla»; terminar con una segunda pasada igual a la ruta más corta en «Pasillos con atajo» |

- Metas en `lib/lessons/interactive-goals-arena.ts`. Cada meta del sintonizador declara una configuración de referencia; el validador la ejecuta en el modelo y exige que esté en la rejilla de los deslizadores. Así una meta imposible rompe las pruebas.
- Las pistas de las lecciones se comprobaron contra el modelo: ningún Kp de 0.01 a 0.6 cumple la meta de PD solo con P; con Kp = 0.3, todo Kd de 0.015 a 0.03 la cumple.
- `MazeView` se extrajo de la Arena Maze a `features/arena/MazeView.tsx` para reutilizarlo; la arena no cambia de comportamiento.
- Glosario: ganancia, saturación, máquina de estados, búsqueda en profundidad y en anchura.

**Decisiones**
- **Reproducción en lugar de simulación en vivo en el laberinto.** La ejecución se calcula completa y se reproduce en ≤ 4 s, con «Ver el resultado» y sin animación con movimiento reducido. El veredicto llega al terminar.
- **El reglamento no se cita.** La lección indica revisar el reglamento oficial vigente sobre la segunda pasada, sin afirmar puntuaciones.

**Hallazgos y correcciones**
1. La pista del sintonizador dejaba mucho espacio vacío en pistas anchas: el alto del dibujo ahora sigue la proporción de cada pista.
2. En la e2e, las preguntas de opción múltiple son `fieldset` con nombre accesible, no formularios: la ayuda de pruebas las busca por su enunciado.

## 2026-12-04 — Inicio Line/Maze: contador y siguiente misión con todo el recorrido
El inicio decía «0 de 1 publicada» y siempre proponía la lección LED: solo contaba la lección de fase 1.

- `content/lessons/route-path.ts` arma el recorrido publicado de cada ruta en orden curricular: unidades en el orden del mapa; dentro de cada una, la lección de fase 1 y después las del motor (por `unit` o `alsoIn`) en el orden del registro. Una prueba comprueba que cada prerrequisito aparece antes que la lección que lo pide.
- El contador cuenta lecciones completadas de ambos almacenes de progreso (fase 1 y motor): hoy 8 en Line y 8 en Maze.
- Siguiente misión: la primera lección a medias, para retomar lo que se dejó; si no hay, la primera sin empezar. Con todo completado, la tarjeta lo dice y lleva al mapa de la ruta.

**Decisiones**
- **La lección LED sigue primero en su unidad**, como hasta ahora, aunque la lección de Ohm del motor esté en la misma unidad. Cambiar ese orden es una decisión de currículo, no de este arreglo.
- **Las competencias del inicio siguen siendo las de la lección LED.** El encabezado ahora lo dice («De la lección LED y resistencia») en lugar de «Ligadas a la lección actual».

## 2026-12-04 — Kids 3: tu primer Arduino (semáforo con botón)
La estación «Tu primer Arduino» del mapa Kids era «próximamente». Ahora es la lección `kids-arduino-semaforo`.

- `simulators/traffic-light.ts`: el programa es el `loop()` de un Arduino: bloques encender/apagar (pines de salida 2, 3 y 4), esperar 1 o 3 s y esperar el botón (pin de entrada 7). El tiempo solo avanza al esperar; la salida es una línea de tiempo de tramos con las luces encendidas. `toArduino()` traduce los bloques a C++ de Arduino (`pinMode`, `digitalWrite`, `delay`, `INPUT_PULLUP`).
- `lib/lessons/interactive-goals-traffic.ts`: la meta la evalúa la línea de tiempo, con 12 motivos de fallo (vacío, sin esperas, atorado, dos luces, apagado, faltan colores, orden, verde/rojo cortos, amarillo fuera de 1–2 s, sin botón, botón fuera del verde). El ciclo se simula 3 vueltas y se juzgan los tramos interiores; el modo peatón, una vuelta con el botón a los 5 s.
- Interactivo `kids-traffic-light`: paleta de bloques grandes con color, icono y nombre; programa con quitar y punto de inserción (al quitar un bloque, el hueco queda marcado); semáforo SVG con pines rotulados, botón del peatón, reloj y línea de tiempo; resumen en texto; «Para curiosos» con el código generado.
- Lección: misión, piezas, pines (unir pieza con entrada/salida), predicción de dos luces, semáforo en ciclo, botón del peatón (empieza con el programa del ciclo), 3 preguntas y aplicación real con aviso de supervisión adulta.
- Glosario: pin, salida digital, entrada digital. Competencias: kids-pines, kids-programa-arduino, kids-entrada.

**Decisiones**
- **Reglas de la maqueta, no de tránsito:** verde y rojo ≥ 2 s, amarillo de 1 a 2 s. Se dice en la nota del modelo.
- **El código generado no se compila** y la interfaz lo dice: no hay compilador Arduino aislado (bloqueo vigente).
- **Sin recompensa de pieza:** ninguna pieza libre de Chispa encaja con un semáforo; se dejó sin recompensa en lugar de forzar una.

## 2026-12-04 — Laboratorios de reflectancia y osciloscopio
- `simulators/reflectance.ts`: barra de 5 sensores IR. Luz en el detector = s·(k·ρ + ambiente), saturada; s es la sensibilidad propia de cada sensor (variación con semilla). ADC de 10 bits con ruido. Dos cableados: con la resistencia a Vcc el negro lee alto; a GND, el blanco. Calibración por sensor (promedio de 20 lecturas en piso y cinta), lectura normalizada, decisión y posición estimada de la línea.
- `/labs/reflectancia`: umbral único (con el sentido de la comparación) contra calibración por sensor; barras por sensor con su decisión y la verdad del modelo; tabla de lecturas; aviso cuando la calibración deja de valer (cambió el cableado, la luz, el ruido o los sensores).
- `simulators/scope.ts`: PWM, PWM filtrado por RC (solución exacta en régimen permanente), senoidal y eco del HC-SR04 (modelo de tiempo de vuelo del laboratorio de ultrasonido). Disparo por nivel y flanco (búsqueda gruesa y bisección); sin cruce, la imagen depende del instante de adquisición. Mediciones sobre las muestras en pantalla con histéresis del 10 % de Vpp.
- `/labs/osciloscopio`: escalas 1-2-5, posición de 0 V, nivel y flanco de disparo, «Correr» (oculto con movimiento reducido) y «Adquirir otra vez»; mediciones automáticas, teoría del RC y distancia a partir del eco medido.

**Decisiones**
- **Reflectancias de ejemplo, no de un sensor comercial:** piso 0.85, cinta 0.08 y acoplamiento k = 0.9 están declarados en la ficha; el TCRT5000 se menciona como tipo de sensor, sin atribuirle curvas.
- **El juego de sensores inicial (semilla 3) es uno donde, con luz 0.5 y 50 % de variación, ningún umbral único funciona;** una prueba unitaria lo comprueba para que la sugerencia «Prueba esto» siga siendo cierta.
- **El disparo busca en la señal sin ruido:** no se muestra el temblor del disparo real; está en los límites del modelo.

## 2026-12-04 — Biblioteca de componentes
- `content/components.ts`: seis fichas (Arduino UNO R3, ESP32-WROOM-32, HC-SR04, TCRT5000, TCS34725, TB6612FNG). Cada especificación cita documento y sección; cada fuente da fabricante, revisión o fecha y URL. Señales por nombre, qué dice la fuente del orden de pines, precauciones y la lista de datos que la ficha no afirma.
- Tabla de verdad del TB6612FNG tal como está en la hoja, con `tb6612Row()` para el futuro laboratorio de puente H.
- `/biblioteca`: búsqueda sin acentos (nombre, fabricante, etiquetas y nombres de señal) y filtro por tipo, con estado vacío. `/biblioteca/[id]`: especificaciones con su sección, señales, tabla de verdad, precauciones con supervisión adulta, orden de pines, fuentes, «Consulta en la hoja de datos» y enlaces a lecciones y laboratorios.
- «Biblioteca» pasa de «Próximamente» a la navegación principal.

**Decisiones**
- **Solo datos leídos en la fuente:** los PDF se extrajeron con `pdftotext`; los valores ilegibles (rangos de operación del TB6612FNG, cuya copia pierde los dígitos) no se publican y quedan en «Consulta en la hoja de datos». El MPU-6050 se excluyó porque no se pudo leer su hoja.
- **Sin pinouts dibujados:** los módulos cambian según el fabricante. Se dan nombres de señal y, cuando la hoja lo muestra (HC-SR04, TCRT5000), el orden impreso.
- **Errores de la fuente a la vista:** la tabla del HC-SR04 dice «40Hz» y el texto 40 kHz; la ficha lo señala. La tabla del TB6612FNG no lista IN1 = IN2 = L con PWM = L, y la ficha lo dice.
- **5 V contra ESP32:** la ficha deduce el riesgo del VIH máximo (VDD + 0,3 V) en lugar de citar una frase que la hoja no contiene.

## 2026-12-04 — Laboratorio de puente H
- `simulators/hbridge.ts`: medio puente (H, L, libre o corto), análisis del puente (giro en cada sentido, freno por abajo o por arriba, libre, corto en uno o dos lados) y un canal del TB6612FNG escrito desde su hoja. PWM: marcha y freno corto alternados, promedio ±D·VM y forma de onda.
- `/labs/puente-h`: modo de cuatro interruptores (puente armado a mano, sin protección) y modo TB6612FNG (AIN1, AIN2, STBY, ciclo de trabajo en PWMA e instante dibujado). Diagrama con el camino de la corriente, tabla de la hoja con la fila activa resaltada, voltaje en el motor y promedio con PWM.
- La ficha del TB6612FNG en la biblioteca enlaza al laboratorio; el catálogo lo marca disponible.

**Decisiones**
- **La lógica del chip no se copia de la tabla: se escribe desde la hoja y una prueba la contrasta fila por fila con la tabla publicada en la biblioteca.** Así el criterio «contrastada con datasheet» se comprueba en cada ejecución.
- **IN1 = IN2 = L con PWM = L no está en la hoja:** el laboratorio lo dice y no dibuja salida.
- **Interruptores ideales:** la resistencia de encendido de 0,5 Ω se cita en los límites pero no se resta; no se modela la inductancia ni la fuerza contraelectromotriz, así que el laboratorio no da corrientes.

## 2026-12-04 — Lección Line 4: motores
- `content/lessons/eng-motores.ts` (Line 4 y Maze 1, después de PWM): seis pasos. Puente a mano (predicción del corto, girar al revés, frenar), TB6612FNG (tabla de la hoja, fórmula del promedio, meta con −3.7 V), corriente de arranque (fórmula, ejemplo resuelto, ejercicio con error de dividir al revés), prueba de motor y fallas (orden seguro, código de prueba, STBY y reinicio) y comprobación.
- Interactivo `hbridge-designer`: el alumno cierra interruptores o fija AIN1, AIN2, STBY y PWMA. `hbridgeCheck` (lib/lessons/interactive-goals-hbridge.ts) da el veredicto con `simulators/hbridge.ts`; el validador exige que cada meta tenga una solución de referencia.
- Glosario: puente H, corriente de arranque, tierra común.

**Decisiones**
- **Con PWM se juzga el instante en alto y además se exige que la combinación en bajo esté en la hoja:** AIN1 = AIN2 = L con PWM no se acepta como «libre» porque la hoja no dice qué hace con PWM = L.
- **Los mensajes de error explican la causa física** (corto, standby, sentido contrario, promedio) en lugar de «incorrecto».
- **La resistencia del motor es de ejemplo** y la lección lo dice; las corrientes límite del driver salen de la hoja («Features»).
- **Los datos de los ejemplos resueltos ahora pueden partirse en móvil** (`.given .math`): un dato largo ensanchaba la página a 648 px.

## 2026-12-04 — Constructor de robots
- `/robots` («Mis robots» pasa a la navegación): placa (UNO R3 o ESP32), driver (TB6612FNG o ninguno), Vcc del driver, batería de motores, alimentación de la placa, resistencia del motor, sensores de línea, de color y ultrasónico.
- `lib/builder/design.ts`: comprobaciones con severidad (error, aviso, por revisar), cada una con la cita del dato (ficha y etiqueta) y un enlace a la lección o laboratorio que lo explica. VM máximo, corriente de arranque contra pico y promedio, VIH ≥ 0.7·Vcc del driver, rango de entrada del UNO, entradas analógicas (A4/A5 se van al I²C), TCS34725 a 3.3 V y dirección 0x29 repetida, Echo de 5 V contra VDD + 0.3 V del ESP32.
- Plan de pines del UNO (PWMA/PWMB en pines con PWM, D0/D1 libres, 9 y 10 antes que 5 y 6), cableado por etapas, lista de materiales con enlace a la ficha y descarga CSV, y seis etapas de prueba con resultado esperado; marcar etapas se bloquea mientras el diseño tenga errores.
- Varios robots guardados en este navegador, con nombre, eliminación confirmada y aviso si los datos guardados estaban dañados.
- Biblioteca: la ficha del UNO suma pines PWM (D3, D5, D6, D9, D10, D11), I²C (A4/A5), puerto serie (D0/D1) y el máximo absoluto de VIN, leídos del manual A000066 (rev. 5) y su pinout oficial.

**Decisiones**
- **Cada límite numérico se lee de la biblioteca, no se escribe dos veces:** una prueba exige que cada cita exista y contenga el número usado.
- **Baterías por química, no por producto:** 1.5 V por pila alcalina; 3.7 V nominal y 4.2 V llena por celda LiPo. La interfaz lo dice y pide revisar la etiqueta.
- **Peor caso en la corriente de arranque:** batería llena y sin los 0.5 Ω del driver.
- **ESP32 sin numeración de pines:** las placas de desarrollo cambian y la biblioteca no verificó los pines de arranque; se informa como «por revisar».
- **Sin precios ni marcas en los materiales:** no hay fuente verificable; se eligen con el coach.
- **No revisa reglamentos de competencia:** solo compatibilidad eléctrica, y la página lo dice.

## 2026-12-04 — Corrección: pines y frecuencias PWM en la lección `eng-pwm`
- El aviso «PWM en un Arduino Uno» afirmaba ~490 Hz y ~980 Hz sin fuente leída. La referencia actual de analogWrite() (revisión 05/09/2025) ya no da frecuencias y la guía «Basics of PWM» solo dice «about 500Hz».
- Fuente usada: `cores/arduino/wiring.c` del núcleo AVR. En `init()`, el temporizador 0 va en PWM rápido con divisor 64 y 256 cuentas por periodo: 16 MHz / (64 · 256) ≈ 977 Hz. Los temporizadores 1 y 2 van en fase correcta de 8 bits con divisor 64: el contador sube y baja y el periodo casi se duplica (≈ 490 Hz). Que D5 y D6 son los del temporizador 0 lo dice la nota de analogWrite (comparten temporizador con millis()).
- La lección corrige 980 → 977 Hz, explica de dónde sale cada número y enlaza sus cuatro fuentes. La ficha del UNO suma «Frecuencia del PWM», marcada como calculada, y sale de «no verificado».
- Una prueba mantiene iguales los pines y las frecuencias de la lección y la biblioteca.

**Decisiones**
- **Las 510 cuentas exactas del modo de fase correcta no se citan:** la hoja del ATmega328P supera los 10 MB y no se descargó sin permiso. La lección dice «casi se duplica» y «≈ 490 Hz», que vale con cualquier conteo cercano. Queda para la revisión de Codex con la hoja a la mano.

## 2026-12-04 — Reingeniería curricular con la matriz de The Big Science
Encargo: cubrir la matriz curricular (`content/curriculum/matriz.json`, 399 conceptos, 28 recursos, 12 filas de diferenciación y 14 elementos de estructura; el PDF prevalece en conflictos) sobre la plataforma existente, sin reconstruirla. Commits `d09b932` a `07290d2`.

- **Catálogo y compilador de unidades** (`lib/curriculum/catalog.ts`, `units.ts`, `content/curriculum/author.ts`): cada concepto se escribe como una unidad con los 14 elementos (pregunta inicial, explicación, visual, fundamento, ejemplo, simulación, experimento, ejercicios, reto, errores, implementación física, código, conexiones, registro). Un elemento que no aplica se declara «no pertinente» con una razón concreta; nunca se deja vacío.
- **Motor de laboratorios de modelo** (`simulators/models/*`, `lib/lessons/model-registry.ts`): parámetros con unidades, salidas calculadas, fórmula y supuestos visibles; variantes de clasificación (sorter), diagrama explorable y traza de programa paso a paso.
- **105 lecciones nuevas** en 22 archivos (`content/curriculum/kids-1…4`, `line-1…7`, `maze-1…7`, `spec-1`), siguiendo OBSERVAR → COMPRENDER → EXPERIMENTAR → APLICAR → COMPROBAR → MEJORAR. Las 15 lecciones anteriores se conservan sin cambios de comportamiento.
- **Navegación por experiencia**: Kids con Inicio, Misiones y Mi robot (Chispa gana piezas y bitácora ilustrada); Engineering con Inicio, Aprender, Laboratorio y Mis proyectos. Los recursos ya no son botones del menú: se abren desde la lección, el Laboratorio o Mis proyectos. Las especializaciones (sección 4.1) se muestran tras 10 lecciones completadas, con acceso opcional.
- **Atlas**: las fichas de componentes suman una capa de enseñanza (cómo funciona, partes, conexión, programa de prueba, calibración y errores, dónde se aprende).
- **Cobertura y grafo** (`lib/curriculum/coverage.ts`, `scripts/curriculum-coverage.mjs`): `docs/CURRICULUM_COVERAGE.md` y `.json` se generan del contenido publicado; una prueba falla si no coinciden.
- **Experimentos derivados del modelo** (`lib/curriculum/experiments.ts`): donde no había experimento escrito, se arma una predicción «si cambias X de a a b, ¿qué pasa con Y?» evaluando el mismo modelo del simulador. 310 conceptos con experimento; 89 con razón específica de «no pertinente».
- **Recorridos por persona** (`tests/e2e/personas.spec.ts`): siete personas en escritorio, tableta y móvil.

**Errores encontrados por los recorridos y corregidos**
- El shell ignoraba `?ruta=` cuando había una ruta guardada y la sobrescribía (persona Maze). Ahora la URL manda (`useLocationSearch`, segura en hidratación).
- En teléfonos, el robot del inicio Kids empujaba el botón principal y el avance fuera de la pantalla: el dibujo se reduce por debajo de 560 px.
- «Volver al inicio» en la Arena Kids reiniciaba el robot, pero en el resto de la app lleva a la página de inicio: ahora dice «Regresar a la salida».
- El laboratorio PID mostraba «−0 rad/s»: las salidas se redondean antes de formatear.
- Una constante de un módulo cliente usada en el layout del servidor producía errores de consola: se movió a `lib/preferences-init.ts`.

**Decisiones**
- **Raspberry Pi, OpenCV, ROS 2 y el tutor IA no se simulan como si existieran.** Los conceptos se enseñan con modelos declarados; los recursos 5-016, 5-023 y 5-027 quedan «no implementado» y la ayuda dice que no hay tutor.
- **Ninguna cifra de cobertura se escribe a mano.** Todo sale de `publishedCoverageReport()`.
- **El grafo solo tiene aristas de secuencia dentro de cada lección (294) y prerrequisitos entre lecciones (98 lecciones).** Faltan aristas explícitas entre conceptos de lecciones distintas; queda como pendiente.
- **Superar los recorridos automáticos no demuestra eficacia pedagógica.** Ver `docs/PEDAGOGICAL_AUDIT.md`.

## 2026-12-05 · Rediseño Engel y Axel

- **Personajes del propietario integrados.** `scripts/mascot-assets.mjs` publica 100 recursos del kit `Engel_Kit_Plataforma` (solo primaria y secundaria; nunca la alternativa rosa ni las láminas), con limpieza de halo, fragmentos de lámina quitados, recorte común por grupo, duplicados exactos resueltos y 5 recursos excluidos con su motivo. Registro semántico en `lib/mascot/registry.ts`; componente `LearningMascot`. Detalle en `docs/MASCOT_INTEGRATION.md`.
- **Dos identidades con tokens propios.** `[data-experience="kids"]` (Engel, «Taller de descubrimiento») y `[data-experience="engineering"]` (Axel, «Banco de ingeniería»), con tema oscuro y contrastes calculados. El coach conserva los tokens neutros.
- **Pantallas.** Inicio Kids con Engel como anfitriona; mapa con piso lavanda y estaciones renombradas (Mundo de los robots, Estación de energía, Centro de programación, Laboratorio electrónico, Taller de motores, Estación de sensores, Pista de entrenamiento, Taller de construcción, Gran final); Engel por escena en la lección; Laboratorio como banco de instrumentos; Axel en pistas, Inicio, Laboratorio y Mis proyectos.
- **Se retiró la mascota provisional** (`features/mascot/Mascot.tsx`, `content/mascot.ts`). «Chispa» queda solo como el robot del alumno.

**Errores encontrados y corregidos**
- Dos Engel a la vez en la pantalla de misión; Engel empujaba el botón principal fuera de la vista en teléfono; halo del recorte visible en tema oscuro; colina de la escena demasiado brillante en oscuro.
- El cambio de paleta dejó las palabras clave del código en 3,83 : 1 en 14 lecciones (el barrido axe lo detectó): usaban un color de ruta como texto.
- `usePrefersReducedMotion` fallaba sin `matchMedia` (jsdom, vistas incrustadas antiguas): ahora asume que no se pidió reducir.

**Decisiones**
- Personajes a 192 px como máximo: el kit es de 384 px y agrandarlo no recupera detalle.
- Animaciones del kit recodificadas a 256 px; se detienen solas y nunca se descargan con movimiento reducido. No hay animación esquelética.
- Colores científicos (cables, sintaxis, bloques, pistas) no cambian con la identidad.

## 2026-12-05 · Seguridad de credenciales y cuentas administradas por el coach (requisito 32)

- **Clave secreta expuesta.** Una clave `sb_secret_…` estaba en la copia de trabajo de `.env.example` y en el caché `.next/dev` (incluido un fragmento servido al navegador). No llegó a ningún commit. Se vació `.env.example`, se borró el caché, se reconstruyó y se añadió detección de secretos (`scripts/check-secrets.mjs`: gancho `pre-commit`, `postbuild` y `npm run check:secrets`, sin imprimir valores). `lib/supabase/keys.ts` rechaza claves secretas en variables públicas. **La rotación la hace el propietario.**
- **Sin registro público.** Coach con correo autorizado (`coach_allowlist`) y verificado; estudiante creado por su coach, con usuario y contraseña, sin correo (identificador técnico en un dominio `.invalid`). Se retiraron el registro de alumnos y el código de equipo.
- **Acceso por ruta en tres barreras:** `proxy.ts` (URL, con decodificación y `..` resueltos), `/api/coach` (coach y propiedad del estudiante o equipo) y RLS (`can_access_lesson`, cuentas activas, aislamiento entre coaches).
- **Panel del coach:** «Mis estudiantes» (alta individual y por CSV con revisión, fichas con QR sin credenciales, estado, contraseña, rutas, contenido adicional, progreso, eliminación definitiva) y «Equipos».
- **Ingreso:** `/ingresar` con «Soy estudiante» (usuario, contraseña, Entrar) y «Soy coach» (entrar, recuperar, activar). Límite de intentos y mensaje único que no revela si el usuario existe. `/elegir-ruta` para quien tiene varias rutas.
- **Modo demostración explícito:** `ROBOTICS_ACCESS=demo` (pruebas e2e y demostraciones). Con `.env.local` y sin esa variable, la aplicación exige sesión.

**Errores encontrados y corregidos**
- El disparador que concede el rol de coach corría antes que el que crea el perfil: no concedía nada. Lo detectó la prueba RLS.
- Escapes de expresiones regulares dañados al editar con scripts (`policy.ts`, `redirect.ts`): se reescribieron con el editor.
- La ficha de acceso partía la contraseña en un guion y luego la encimaba con el QR.

**Decisiones**
- Los límites de intentos viven en memoria; para varias instancias hará falta un almacén compartido.
- El registro de Auth puede quedar activado: el disparador rechaza cualquier alta que no sea de un correo autorizado o creada por el servidor, y la activación del coach lo necesita.
- Estado en la matriz: TESTED, nunca VERIFIED, hasta probar con el proyecto real.

**Bloqueos (requieren al propietario):** rotar la clave expuesta; autorizar las migraciones `20261206000100` y `20261206000200`; configurar `SUPABASE_SECRET_KEY` solo en el servidor; autorizar el primer correo de coach.

## 2026-12-05 · Validación científica por pruebas de referencia y evidencia de experimentos

- **Pruebas de referencia por archivo de modelos** en `tests/unit/science/`. El esperado se escribe como número calculado a mano desde la ecuación o la fuente, con el cálculo en un comentario. Así una prueba detecta que el modelo se aparta de la física, no solo que cambió. Los modelos con ruido con semilla se prueban por propiedades estadísticas.
- **Trazado de programas:** cada salida se contrastó ejecutando a mano el código que ve el alumno (int de 16 bits, división entera, Python, Git). Todos los trazados terminan dentro del deslizador de 120 pasos.
- **Actividades:** los datos de hojas de datos y propiedades de materiales se contrastan con la fuente citada. Las actividades puramente conceptuales quedan pendientes de un especialista, y la matriz lo explica.
- **Evidencia de experimentos:** 130 de los 134 experimentos escritos en su unidad declaran qué control cambia el alumno y qué muestra el simulador. Los 4 que no se pueden mostrar con un cambio de control tienen su razón y quedan en «parcial».
- Resultado: científica 375/399 (antes 115). No se modificó ningún criterio del validador. Lo único que cambió en la matriz es que un experimento sin comprobación en el simulador ya no cuenta como «cumple».

**Errores encontrados y corregidos**
- `gyro-drift`: un paso de integración de más.
- `simulateLoop` (`pid-lab` y lazos de control): error de régimen leído un paso tarde; se confirmó con una simulación continua independiente.
- `img-perspective`: el cruce de la razón 1 estaba en 42 % y no en 35 %. Se corrigió con sobremuestreo, desdoblado bilineal y centroide ponderado.
- `prog-debug`: valor basura que desbordaba un `int` de 16 bits.
- `1.2-004` y `1.1-005`: la evidencia se escribió partiendo de un motor que gira, no bloqueado, para que muestre lo que dice la pregunta.

**Decisiones**
- Las actividades con datos técnicos cuentan como contrastadas porque cada dato coincide con la fuente transcrita en la prueba. Esto no sustituye que un especialista revise la fuente.

## 2026-12-05 · Ejemplos con dibujos de los 98 conceptos Kids

- **Bloque `visual-example`** (`lib/lessons/types.ts`, `lib/lessons/visual-example.ts`, `features/lesson-engine/VisualExample.tsx`): 2 o 3 cuadros numerados. El reproductor, el validador de lecciones y las pruebas lo resuelven con la misma función: valida controles y rangos, calcula el modelo y sustituye `{salida}` por el valor formateado.
- **Contenido** (`content/curriculum/kids-examples.ts`): 98 ejemplos, enlazados en `CURRICULUM_SPECS`. Falla la compilación si uno no tiene unidad, si está en una unidad que no es Kids o si está duplicado.
- **Posición:** después de la predicción y la explicación, antes de las comprobaciones calificadas, en los siete tipos de experiencia (`lib/curriculum/kids-compose.ts`).
- **Matriz:** el criterio «ejemplo» acepta para Kids un ejemplo con dibujos que se resuelve; Engineering sigue exigiendo las 13 partes. Pedagógica: 300 → 395.
- **Escenas nuevas:** `short`, `logic-level`, `line-scale`, `calibration` y `bumper`. Antes esos cinco modelos usaban `bars` y no dibujaban nada; ahora sus modelos entregan `draw` con valores que ya calculaban.

**Errores encontrados y corregidos**
- 23 ejemplos cuyo texto contradecía el modelo o que no coincidían con su dibujo (detalle en `PEDAGOGICAL_AUDIT.md`).
- El dibujo de rueda encimaba la etiqueta sobre la rueda.
- La vista de código, enfocable, quedaba dentro de un contenedor `aria-hidden`.

**Decisiones**
- Para Kids, el ejemplo es visual de 2 o 3 cuadros y no de 13 partes; se documenta como criterio distinto en la matriz.
- El dibujo del ejemplo es `inert`: el texto del cuadro cuenta lo mismo para el lector de pantalla.

## 2026-12-05 · Engineering en móvil y orden de los laboratorios

- **Índice de secciones en pantallas angostas** (`ConceptRenderer.tsx`). Antes eran seis fichas siempre abiertas y ocupaban tres renglones. Ahora es un `<details>` plegado y fijo bajo la barra superior: muestra la sección en lectura («2 Cálculo · Sección 2 de 6»), se abre para saltar y se cierra al elegir. La detección de la sección en lectura (`useActiveSection`) se movió a su módulo y la comparten este índice y el del margen.
- **Fórmulas en móvil.** `.eng .formulaMain` (2,125 rem) ganaba a la regla móvil de 1,5 rem, y cada ecuación se partía en cada término. Ahora, en pantallas angostas, la fórmula mide 1,375 rem y cada ecuación va en su propio renglón (`formulaLines`: separa por «;» o por tres o más espacios; «F = τ / r  ≤  μ · N» sigue siendo una sola).
- **Anclas de sección:** `scroll-margin-top` cuenta la barra y el índice fijo, para que el título no quede tapado al saltar.
- **Páginas de laboratorio** (`app/labs/[id]/page.tsx`): primero el laboratorio y después el modelo (ecuación, origen y variables), como referencia. En móvil el alumno ya no recorre la teoría antes de llegar a la simulación.

**Pendiente**
- Protoboard en móvil: el tablero mide 520 px dentro de un contenedor con desplazamiento de 310 px, y los agujeros miden unos 8 px. Para usarlo con el dedo hace falta rediseñar el laboratorio para pantalla táctil.
- Falta la revisión visual en móvil de las otras siete disciplinas de Engineering.

## 2026-12-05 · Alta de alumnos en el proyecto Supabase real

- Primer uso real del panel del coach: «Mis estudiantes» devolvía «No se pudo crear la cuenta». Los registros de Postgres del proyecto mostraban `42501 registro no permitido` en cada `POST /auth/v1/admin/users`.
- Causa: `adminUserCreate` de Supabase Auth inserta el usuario solo con `{provider, providers}` y aplica `app_metadata` con un UPDATE posterior en la misma transacción. El disparador `handle_new_user` de `20261206000100` buscaba `account = 'student'` en el INSERT. La prueba en PGlite insertaba el usuario con `app_metadata` ya puesto, por eso no lo detectó.
- Corrección: migración `20261206000300_student_signup_tickets.sql`. El servidor deja antes un boleto en `public.student_signups` (sin privilegios para anon ni authenticated, sin contraseña); el disparador lo consume al ver el correo técnico y crea el perfil. Sin boleto vigente (15 min) no hay alta, así que un registro público con correo técnico sigue rechazado y nadie puede apartar un usuario.
- `lib/coach/service.ts`: crea el boleto antes de `createUser`, lo retira si Auth rechaza la cuenta y traduce el motivo (usuario existente, política de contraseñas, base de datos) con `createUserError`.
- Pruebas: `tests/integration/db/rls.test.ts` ahora reproduce el orden real de Auth (INSERT con provider, UPDATE de app_metadata, confirmación) y agrega 3 casos (sin boleto, boleto vencido y consumido, el navegador no lee ni escribe boletos); `tests/unit/coach-service.test.ts` agrega 3. Vitest 1556 + 1 omitida.
- Pendiente: aplicar la migración en el proyecto (la aplica el propietario) y desplegar el cambio del servidor; probar el alta real.

## 2026-12-18 · Pendientes del reporte: coach, unidades nuevas, revisión docente, compilación, móvil, marca y nada que requiera hardware

- **Página pública** (`/conoce`): explica el producto a quien no tiene cuenta; `/` lleva ahí sin sesión en modo controlado. Las cifras salen del catálogo (`lib/meta/catalog-stats.ts`), no están escritas a mano.
- **Coach.** Evidencias de los alumnos (fotos, video y archivos en Storage privado, URL firmada de 10 min), revisión con rúbrica de cuatro criterios y niveles 0–4 (`lib/coach/rubric.ts`), analítica por grupo y periodo con descarga CSV, historial de intentos por alumno. La pestaña «Progreso» contaba 0 intentos siempre: ahora se calcula desde los eventos `exercise_attempted`. Migración `20261218000100`.
- **Unidades nuevas:** Line 0 (diagnóstico), Line 10 (competición) y Maze 4 (Raspberry Pi). Cada número se recalcula en `tests/unit/lesson-content-units.test.ts`. Los datos de Raspberry Pi (3.3 V, sin tolerancia a 5 V, 16 mA por pin, UART en GPIO14/15, `enable_uart=1` en Pi 5) se tomaron de la documentación oficial. De RoboCup Junior solo se citan las páginas públicas: los PDF de reglas 2027 no se pudieron leer, así que la lección no cita reglas. El catálogo de la base se actualiza con una migración nueva (`20261218000200`); la ya aplicada no se editó.
- **Revisión docente** (`/coach/revision`, migración `20261218000300`): un coach o especialista revisa cada lección con una lista de cinco puntos y deja su veredicto. La matriz de calidad cuenta un concepto como revisado solo con una revisión registrada por una persona. Hoy: 0 de 399. Proceso en `docs/REVISION_DOCENTE.md`.
- **Compilación para una placa real:** Vercel no puede ejecutar Docker, así que la compilación vive en un servicio aparte (`infra/compile-service/`) que la plataforma llama con un token. Devuelve el `.hex` para cargarlo con avrdude o el IDE. **No se ha construido la imagen ni compilado nada de verdad**: falta un servidor con Docker del propietario.
- **Protoboard táctil:** en pantalla táctil el tablero se dibuja a 900 px con desplazamiento lateral, cada agujero tiene un área de toque de un paso completo, el primer toque marca el agujero y dice cuál es, y el segundo lo elige. Hay un selector de fila y columna y un botón para hacer el tablero más grande o más pequeño. Prueba e2e en el proyecto móvil.
- **Revisión móvil** a 375 px del primer paso de una lección por cada una de las 8 disciplinas, de las 3 lecciones nuevas, de la página pública y de las páginas nuevas del coach: sin desbordes horizontales ni controles de menos de 24 px (los radios de 20 px están dentro de etiquetas de 51 px).
- **Engel y Axel:** el kit llega a 384 px. Se limpió lo que se podía sin redibujar: el color del borde se toma del interior opaco (quita el halo claro), y se quitan motas sueltas de menos de 12 px. Las mascotas nunca se muestran a más de 172 px (nítidas a 2x), con prueba. Hoja de aprobación y hojas de contacto en `docs/marca/`. La aprobación es del propietario y no se marca como hecha.
- **Nada requiere componentes físicos** (pedido del propietario): ninguna actividad evaluada pide objetos reales; lo que la matriz describe para hacer con un kit aparece como «Si tienes un kit (opcional)»; las notas de código dicen que la lección no necesita placa; la descarga del `.hex` y las fotos de un robot real son opcionales. Prueba: `tests/unit/no-physical-required.test.ts`.

## 2026-12-18 · Entrada: portada → tipo de cuenta → iniciar sesión → panel según la cuenta

- Sin sesión: `/` lleva a la portada `/conoce`; «Entrar» lleva a `/ingresar`, donde se elige «Soy estudiante» o «Soy coach»; cada una tiene su pantalla de inicio de sesión.
- Al entrar, el coach (o admin) va a `/coach`; el alumno, a la ruta en la que está inscrito (`/?ruta=kids|line|maze`), o a `/elegir-ruta` si tiene varias. La regla está en un solo lugar (`homePathFor` en `lib/access/policy.ts`) y la usan el proxy y las dos API de inicio de sesión.
- Nuevo: con sesión activa, `/conoce`, `/ingresar`, `/ingresar/coach` e `/ingresar/estudiante` llevan directo al panel de la cuenta. Solo se consulta la sesión si hay cookie de Supabase, y nunca con `?estado=…`, para no ocultar el aviso de cuenta suspendida o sin ruta. Una cookie caducada muestra la página normal, sin ciclos.
- Nuevo: si alguien abre una página sin sesión, la conserva (`?siguiente=`) a través de la elección de cuenta y el inicio de sesión. El servidor vuelve a ella solo si es interna y la cuenta puede verla (`landingAfterLogin`); si no, va a su panel. Un alumno nunca vuelve al panel del coach ni a otra ruta, ni a otro sitio.
- Verificado en el navegador en modo controlado sin iniciar sesión con ninguna cuenta real: portada, elección de cuenta, enlace con `siguiente`, cookie caducada y el cuerpo que envía el formulario (interceptado en la página). La redirección con una sesión real no se probó en el navegador: no hay cuentas de prueba en el proyecto.
- Las dos pruebas que validan las 123 lecciones (`lesson-content-sim`, `lesson-engine`) tienen 20 s de límite: tardan más de 5 s con toda la suite en paralelo. La aserción no cambió.

## 2026-12-18 · Portada más atractiva: la pista de competencia como hilo visual

- Portada nueva en `/conoce`. A la derecha, una pista de Rescue Line vista desde arriba (seis baldosas de 30 cm, cinta de 1,9 cm, un hueco de 9 cm): un robot sigue la línea y debajo se ven sus cinco sensores de reflectancia con el tono que leen y su porcentaje. El pie dice que es un modelo simplificado.
- El modelo es puro y tiene pruebas (`lib/landing/line-field.ts`, `tests/unit/line-field.test.ts`): el lazo cierra, la cinta lee ≈ 8 % y el piso ≈ 92 %, en el hueco los cinco sensores ven blanco y fuera del hueco siempre hay uno sobre la cinta. Los sensores están separados menos que el ancho de la cinta para que la línea nunca caiga entera entre dos; el dibujo del robot usa las mismas medidas que el modelo.
- Movimiento: botón Pausar/Reproducir; con `prefers-reduced-motion` no arranca solo; se detiene fuera de la pantalla y con la pestaña oculta.
- Título nuevo: «Del primer LED al robot que rescata». Las rutas son tres baldosas unidas por la misma cinta (recta, curva con marca verde, laberinto), con Engel y Axel más grandes; las unidades quedan en un desplegable. «Cómo se aprende» es una secuencia numerada; el cierre ofrece dos puertas, «Soy estudiante» y «Soy coach».
- Las cifras siguen saliendo del contenido (`routeStats`, `availableLabs`, `TOTAL_LESSONS`).

## 2026-12-18 · Kids: una idea por pantalla, contenido revisado misión por misión

- **Auditoría.** Se recorrieron las 34 misiones Kids en un teléfono de 390 px (445 pasos, una captura y métricas por paso). Antes: pasos de hasta 3514 px de alto con varias actividades seguidas, la perilla del deslizador (unos 16 px) era el objetivo más pequeño de casi todas las pantallas, y un bloque de código se desbordaba. Cuatro revisiones de contenido (8–9 misiones cada una) recalcularon los números de los simuladores y señalaron respuestas adelantadas, palabras no enseñadas, contradicciones y títulos de plantilla.
- **Reproductor Kids** (`features/lesson-engine/kids/`):
  - Cada paso se muestra en partes, con una actividad principal por parte. La predicción va en la misma parte que el experimento que la comprueba (`pages.ts`). Los pasos, sus ids y sus requisitos no cambian, así que el progreso guardado sigue siendo válido.
  - Un ejemplo dibujado aparece cuando se resuelve la actividad que lo sigue: muchos dibujaban la respuesta. Lo que va después de una actividad («En tu robot», otra pregunta) pasa a la parte siguiente.
  - Las lecturas plegadas y la nota del simulador se juntan en un solo «Para saber más» al final del paso.
  - Barra de avance continua (pantalla X de Y) en lugar de puntos. El botón bloqueado dice «Termina la actividad para seguir.».
- **Componentes:**
  - Clasificar es una tarjeta a la vez con botones grandes por grupo (`KidsSorter.tsx`).
  - Los diagramas dibujan flechas de borde a borde, con la etiqueta encima de las cajas, y admiten óvalo y rombo; el diagrama de flujo ya los usa. En Kids, la tabla «Parte / Qué hace / ¿Es esa?» se cambió por una tarjeta con la parte tocada.
  - Deslizadores con perilla de 28 px y área táctil de 44 px; el código largo se parte en el teléfono.
  - Los estados sí/no pueden ser neutros o invertidos: «Bloqueado» ya no sale en verde ni «Libre» en rojo.
  - Etiquetas para Kids en opciones y gráficas (`kids` en `choices` y en `SeriesSpec`); el texto técnico se queda para las otras rutas.
- **Contenido:**
  - Títulos naturales por pantalla (`titles` en `kids-experiences.ts`) y la predicción antes del simulador en todos los tipos de pantalla.
  - «Ejemplo con dibujos» → «Mira un ejemplo».
  - La actividad fuera de la pantalla dice «Fuera de la pantalla (opcional)» y va en su propio párrafo; antes decía «Si tienes un kit» aunque no hiciera falta kit.
  - Se quitó «Así se escribe en código…» de «Si algo sale mal».
  - Dos pantallas tenían dos clasificaciones de los mismos ejemplos; quedó la del simulador.
  - Se corrigió el contenido de las 34 misiones: errores de física (la corriente en serie no «se reparte»; un LED al revés no es un «camino cerrado»), preguntas ambiguas, palabras usadas antes de enseñarlas (umbral, torque, GND, pull-up, µs) y metas que se cumplían de forma incorrecta. Cada número citado se recalculó con el modelo del simulador; donde cambió una predicción, se recalculó su evidencia.
- **Verificación:**
  - vitest: 1635 pasan.
  - e2e: 250 pasan; un contraste intermitente en Line, que pasó 3 de 3 al repetirlo.
  - Recorrido de las 577 partes en un teléfono: sin errores ni desbordes. El paso más alto mide 2310 px (antes 3514).
  - Las pruebas e2e de Kids ahora avanzan parte por parte.
- **Pendiente (requiere dibujo o rediseño):**
  - Protoboard con agujeros reales en el diagrama.
  - Robot y hueco dibujados en el cruce de huecos.
  - Flechas de regreso en el diagrama de flujo.
  - Un simulador de funciones para Kids (`girarDerecha()`).
  - Juntar pasos que solo tienen una pregunta. Cambiaría el número de pasos y el progreso guardado.
