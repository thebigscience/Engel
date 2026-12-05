# Sistema de diseño de Engel (Kids, primaria)

**Actualizado:** 2026-12-05 · **Fuente de verdad:** bloque `[data-experience="kids"]` de `app/globals.css`.

## Dirección: «Taller de descubrimiento»

Papel lavanda como fondo, violeta como hilo conductor (acciones, títulos, recorrido), rosa para Engel y los descubrimientos, cian para lo técnico e interactivo, amarillo para logros. Formas redondeadas (`--k-radius` 22 px), contornos de tinta violeta y una sombra plana inferior: un mundo ilustrado, no una app de tarjetas.

## Tokens de color (claro)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--bg` | #faf7fe | Fondo de página | — |
| `--surface` / `-2` / `-3` | #ffffff / #f0e7fc / #e6dbf7 | Superficies | — |
| `--text` | #291a40 | Texto | 15,96 : 1 sobre blanco |
| `--text-2`, `--text-3` | #635375 | Texto secundario | 6,55 : 1 sobre #faf7fe |
| `--heading` | #391787 | Títulos | 12,03 : 1 sobre #faf7fe |
| `--action` / `--action-hover` | #6d28d9 / #542b7d | Botón principal, foco, enlaces | 7,10 : 1 sobre blanco |
| `--brand-secondary` / `-ink` / `-soft` | #f769c1 / #a3166f / #fce1f3 | Rosa de Engel: marca / texto / fondo | `-ink` 7,24 : 1 |
| `--brand-accent` / `-ink` / `-soft` | #02edf9 / #006b73 / #d9fbfd | Cian técnico | `-ink` 6,27 : 1 |
| `--brand-highlight` / `-soft` | #fcba13 / #fff1c9 | Logros | Tinta #291a40 sobre amarillo: 9,25 : 1 |
| `--success`, `--warning`, `--danger` | #1f7a43, #8a4b00, #b42318 | Estados, siempre con texto | AA |
| `--mascot-ink`, `--mascot-border`, `--mascot-bubble` | #a3166f, #f7b6dd, #fff7fc | Globo de Engel | `--mascot-ink` 7,24 : 1 |
| `--k-*` (estaciones) | robots #6d28d9, mecánica #d9468f, energía #e9a90c, electrónica #0891a6, sensores #a855f7, código #4c1d95, pista #3b2e5a, construcción #e0559f, final #e9a90c | Color de cada estación en el mapa y sus escenas | Marcas gráficas, nunca texto |
| `--chart-1..4` | Serie de gráficas | | |

**Oscuro** (tema del sistema o elegido en Mi cuenta): fondo #1a1030, superficie #241640, texto #f7f2ff, acción #c4a6ff con texto #1a1030 (8,83 : 1), globo de Engel #ff8fd3 sobre #241640 (8,01 : 1).

Nunca hay texto rosa, cian ni amarillo de marca sobre blanco: se usan las variantes `-ink`.

## Tipografía

Fredoka 500–700 para títulos y botones; Lexend 400–600 para texto. Escala: título de Inicio `clamp(2.1rem, 5.2vw, 3.3rem)`, pregunta de misión `clamp(1.6rem, …, 2.25rem)`, texto 1.1–1.2 rem. Sin mayúsculas sostenidas.

## Navegación y pantallas

- **Shell** (`components/shell/KidsShell.tsx`): Inicio, Misiones y Mi robot; «Más» agrupa ayuda y cuenta.
- **Inicio** (`features/kids/KidsHome.tsx`): Engel es la anfitriona. En escritorio ancho, tres columnas: Engel con su globo, la escena de la estación y la misión con un solo botón. En tableta Engel queda arriba; en teléfono todo va en columna y Engel baja a 104 px.
- **Mapa** (`features/kids/MissionsMap.tsx`): recorrido sobre piso lavanda punteado con nueve estaciones: Mundo de los robots, Estación de energía, Centro de programación, Laboratorio electrónico, Taller de motores, Estación de sensores, Pista de entrenamiento, Taller de construcción y Gran final. Engel plantea la pregunta de la estación elegida.
- **Lección** (`features/lesson-engine/kids/KidsLessonPlayer.tsx`): Engel aparece en la cabecera de las pantallas de misión, explorar, predecir, descubrir y explicar, y se aparta en las de probar, construir, programar y resolver para no competir con la actividad. Vuelve en la pista (`hint`), la retroalimentación (`success`/`retry`) y el cierre (`celebration`).
- **Mi robot** (`features/kids/robot3d/RobotWorkshop.tsx`): el taller 3D se mantiene. Engel presenta cada etapa con su ilustración de robótica (mecánica, electrónica, pruebas) y celebra el robot listo.

**Chispa** sigue siendo el robot del alumno (el que gana piezas), no la mascota.

## Pendiente

- Aprobación del propietario.
- Ilustraciones de estación (`features/kids/places.tsx`) recoloreadas con los tokens; su dibujo es el anterior y no se rehízo para la nueva paleta.
