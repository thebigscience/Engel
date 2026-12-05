# Sistema de diseño de Axel (Engineering: secundaria y preparatoria)

**Actualizado:** 2026-12-05 · **Fuente de verdad:** bloque `[data-experience="engineering"]` de `app/globals.css`.

## Dirección: «Banco de ingeniería»

Blanco frío y azul profundo para leer y concentrarse; azul eléctrico para la acción; violeta para teoría y conceptos; turquesa para lo que está vivo (instrumentos y señales). El cian #00EEFB solo aparece como señal sobre superficies oscuras de instrumentación. Radios contenidos (6/10/16 px), bordes finos y sin sombras decorativas.

## Tokens de color (claro)

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--bg` | #f5f7fc | Fondo | — |
| `--surface` / `-2` / `-3` | #ffffff / #eaf0fc / #dde6f7 | Superficies | — |
| `--text` | #12213d | Texto | 16,02 : 1 sobre blanco |
| `--text-2`, `--text-3` | #536480 | Secundario | 5,59 : 1 sobre #f5f7fc |
| `--heading` | #07245a | Títulos h1–h3 | 13,91 : 1 sobre #f5f7fc |
| `--action` / `--action-hover` | #3c57e7 / #2845bf | Acción, foco | 5,66 : 1 / 7,80 : 1 sobre blanco |
| `--link` | #2845bf | Enlaces | 7,80 : 1 |
| `--brand-secondary` / `-ink` | #8845f6 / #6e2fe0 | Violeta de teoría | `-ink` 6,68 : 1 |
| `--brand-accent-ink` | #00777c | Turquesa para texto | 5,34 : 1 |
| `--brand-highlight` | #01b1b7 | Turquesa de marca (marcas, no texto) | — |
| `--instrument-bg` / `-surface` / `-border` | #080f22 / #101d36 / #2b3c5c | Pantallas de instrumento, oscuras en los dos temas | — |
| `--instrument-text` / `-muted` | #f1f5ff / #a8b8d5 | Texto sobre instrumento | `-muted` 8,38 : 1 sobre #101d36 |
| `--instrument-signal` / `-2` | #00eefb / #a57bff | Trazas de señal | — |
| `--mascot-ink`, `--mascot-bubble` | #2845bf, #f3f6ff | Nota de Axel | 7,80 : 1 |
| `--chart-1..4` | #3c57e7, #8845f6, #01868b, #b45309 | Series ordenadas | |

**Oscuro:** fondo #080f22, superficie #101d36, texto #f1f5ff, acción #8294ff con texto #080f22 (6,92 : 1 sobre #080f22).

## Colores científicos que no cambian

La identidad no tiñe los modelos: colores de cables y componentes, resaltado de sintaxis (`--cm-*`), categorías de bloques, dibujo de pistas y laberintos, y estados semánticos se mantienen.

## Pantallas

- **Shell** (`components/shell/AppShell.tsx`): barra lateral con Inicio, Aprender, Laboratorio y Mis proyectos.
- **Inicio** (`app/page.tsx`): ruta, progreso, siguiente lección y plano del robot. Axel aparece una vez, pequeño (56 px), con una nota que explica su papel. No es un tutor automático.
- **Laboratorio** (`app/laboratorio/page.tsx`): banco de tres instrumentos. Cada uno lleva una «pantalla» oscura con un esquema genérico (trazas senoidal y PWM; pista vista desde arriba; símbolos normalizados de resistencia y LED) y una lectura en Plex Mono. Axel da una nota de método experimental.
- **Mis proyectos** (`app/proyectos/page.tsx`): ilustraciones temáticas de Axel (construir, probar y depurar) en los dos espacios.
- **Lecciones:** Axel aparece en el recuadro de pistas («Pistas de Axel»). No acompaña la lectura.

## Pendiente

- Aprobación del propietario.
- Atlas, CAD, visión, editor de código y simuladores conservan su composición. Heredan los tokens nuevos, pero no se rediseñaron uno por uno.
