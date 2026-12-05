# Sistema de diseño

**Actualizado:** 2026-12-05 · **Autor:** Claude Code · **Fuente de verdad:** `app/globals.css`. Este documento describe lo implementado. La propuesta original de UX/UI se conserva al final como referencia.

## Dos experiencias, un sistema

| | Engineering (Line, Maze, especialización) | Kids |
|---|---|---|
| Carácter | Espacio de trabajo técnico: sobrio, denso en datos, diagramas y editores | Mundo ilustrado por estaciones, menos texto y una acción por pantalla |
| Shell | `components/shell/AppShell.tsx`: barra lateral con Inicio, Aprender, Laboratorio y Mis proyectos | `components/shell/KidsShell.tsx`: Inicio, Misiones y Mi robot, sin opciones administrativas |
| Títulos | IBM Plex Sans 600/700 | Fredoka 500–700 |
| Texto | IBM Plex Sans 400/500 | Lexend (diseñada para legibilidad lectora) |
| Código y datos | IBM Plex Mono | IBM Plex Mono |
| Acento | Azul de acción `--action` | Amarillo `--k-sun` con tinta fija `--k-on-sun` |
| Radio | `--radius-sm/md/lg` (6/10/16 px) | `--k-radius` (22 px) |

La experiencia activa la marca `data-experience="kids"` en el contenedor, y los tokens `--k-*` solo se aplican dentro de él.

## Tokens

**Color, tema claro y oscuro** (`:root` y `prefers-color-scheme: dark`, o `data-theme` si el alumno lo fija en Mi cuenta):

| Token | Uso | Claro | Oscuro |
|---|---|---|---|
| `--bg`, `--surface`, `--surface-2/3` | Fondo y superficies | #f6f7f9, #ffffff, … | #0b0f17, #111722, … |
| `--text`, `--text-2`, `--text-3` | Texto principal, secundario y terciario | #0f172a, #475569, #5b6b80 | #e6eaf1, #a7b1c2, #8b97aa |
| `--action`, `--on-action`, `--link`, `--focus` | Acción primaria, su texto, enlaces y anillo de foco | #2563eb, #fff, #1d4ed8, #2563eb | #2563eb, #fff, #8ab4ff, #8ab4ff |
| `--success`, `--warning`, `--danger` (+ `-soft`) | Estados semánticos; siempre con texto o icono, nunca solo color | #146c35, #a35104, #b91c1c | #4ade80, #fbbf24, #f87171 |
| `--demo` | Marca de datos sintéticos (coach demo) | #6d28d9 | #c4b5fd |
| `--kids`, `--line`, `--maze` | Color de cada ruta | #ea580c, #0d9488, #7c3aed | #fb923c, #2dd4bf, #a78bfa |
| `--ill-*` | Ilustraciones técnicas | 14 tokens | Redefinidos en oscuro |
| `--heat-0…3` | Mapa de calor del coach, con texto en cada celda | Escala azul con texto AA | — |
| `--cm-*` | Resaltado de sintaxis del editor (`features/code/code.module.css`) | Paleta AA | Paleta AA |
| `--k-*` | Mundo Kids: color por estación (`--k-robots`, `--k-energy`, …), `--k-ink`, `--k-paper`, `--k-sun`, `--k-on-sun`, `--k-sky`, … | | `--k-ink`, `--k-paper` y `--k-sky` se invierten; `--k-on-sun` no cambia |

**Espaciado:** `--space-1…8` = 4, 8, 12, 16, 24, 32, 48 y 64 px. **Sombras:** `--shadow-sm`, `--shadow-md`. **Disposición:** `--sidebar-w` 272 px, `--topbar-h` 56 px.

## Componentes compartidos

- `components/ui.tsx`: botones, insignias y paneles.
- `components/icons.tsx`: 21 iconos propios.
- `features/viz/Chart.tsx`: gráfica con tabla de datos alternativa.
- `features/lesson-engine/*`: los 17 tipos de bloque de lección, el renderizador de conceptos (`ConceptRenderer`), los laboratorios de modelo y los bancos de trabajo.
- Estados de carga («Cargando el laboratorio…»), vacío y error (`app/error.tsx`, `app/not-found.tsx`).

## Reglas de accesibilidad incorporadas al sistema

- Contraste WCAG AA en ambos temas, comprobado con axe en 20 pantallas (`docs/ACCESSIBILITY_REPORT.md`).
- Foco visible con `--focus`. Las regiones con desplazamiento son enfocables y tienen nombre.
- En móvil, los botones que solo muestran icono conservan el texto oculto visualmente (`.visually-hidden`), nunca con `display: none`.
- Movimiento: `prefers-reduced-motion` o «Reducir movimiento» en Mi cuenta (`data-motion="reduce"`) dejan animaciones y transiciones en 0,01 ms. La animación nunca es el único medio de comunicar un resultado.
- Una sola acción primaria por pantalla. Las opciones de una pregunta se muestran en un orden estable que no delata la respuesta (`displayOrder`), y en orden natural si son letras o números.

## Decisiones

- **Dos familias tipográficas por experiencia**, no una sola: en Kids, Lexend mejora la lectura de primaria y Fredoka da carácter sin recurrir a emojis. En Engineering, Plex comparte métricas entre sans y mono, así que fórmulas, código y texto se alinean.
- **Sin degradados decorativos ni tarjetas redundantes.** El color comunica la ruta, la estación o el estado.
- **Tinta fija sobre amarillo** (`--k-on-sun`): el amarillo Kids no cambia en modo oscuro, así que su texto tampoco puede cambiar.

## Pendiente

- Aprobación del sistema por el propietario (hoy es criterio de diseño de Claude Code).
- Documentar cada componente con sus estados (catálogo visual o Storybook): no existe.
- Alto contraste de Windows (`forced-colors`) sin revisar.

---

## Propuesta inicial (referencia histórica)

### Dirección artística
Premium, minimalista, científica y tecnológica. Referencias de cualidades (no copiar marcas ni interfaces): claridad Apple, rigor interactivo Brilliant, progresión Duolingo, espacios de trabajo profesionales y laboratorios CAD. Identidad propia. Para Kids, ilustraciones y misiones con menos texto; Line/Maze, workspace técnico con datos, diagramas y editores. Tema claro y oscuro; paleta propuesta: slate neutro, azul como acción principal, verde para éxito y ámbar/rojo semánticos. Contrastes comprobados; no depender solo del color. Tipografía sans legible y monoespaciada para código. Tokens de espaciado y estados. Diseñar responsive desde el comienzo.

### Navegación
Escritorio: barra lateral con Inicio, Academia, Laboratorios (Electrónica, Código, Mecánica), Mis robots, Arena, Biblioteca, Portafolio y configuración. Coach accede a panel propio, no mezclado con navegación de alumno. Móvil: menú compacto, foco en lecciones; simuladores complejos adaptados o indicar escritorio requerido con alternativa didáctica. Breadcrumbs en rutas profundas, continuar actividad, volver sin perder trabajo. Evitar más de una acción primaria por pantalla.

### Pantallas clave
Inicio: encabezado de ruta y progreso verificable, próxima misión con CTA, tareas del coach, competencias y proyectos recientes. Academia: mapa de progresión, filtros y detalle de unidad; prerrequisitos claros. Lección: objetivo y pasos, recurso interactivo central, pistas, feedback y navegación. Labs: paleta o controles, área de simulación, propiedades, consola/medidas, reset y ayuda. Robot Builder: vista modular, BOM y montaje paso a paso; estados de validación. Arena: escenario, controles ejecutar/pausa/reset, telemetría y resultados. Biblioteca: búsqueda por componente, ficha, pinout con fuente y advertencias. Coach: equipos, filtros, heatmap de dominio con alternativa tabular, asignaciones y detalle individual. Portafolio: proyectos, versiones y revisión.

### Fase 1
Construir shell navegable real y vistas representativas Inicio, Academia, lección, panel de Labs y Coach. Datos semilla etiquetados como demo. Un simulador educativo interactivo de LED (modelo simplificado) dentro de una lección. Módulos no implementados se muestran como próximos o no disponibles, no como completos. Entregar capturas escritorio y móvil, y comprobar interacción real. No usar texto placeholder ni animaciones excesivas. Las decisiones visuales de Claude pueden variar esta paleta si justificadas y aprobadas.
