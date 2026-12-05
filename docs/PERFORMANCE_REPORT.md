# Informe de rendimiento

**Fecha:** 2026-12-05 · **Commit medido:** `6aef680` · **Autor:** Claude Code

## Método

- Build de producción (`npm run build` y `next start` en el puerto 3002), Chrome de escritorio local, contexto nuevo por ruta (sin caché).
- Se suma `encodedBodySize` (lo transferido, comprimido) y `decodedBodySize` (sin comprimir) de los recursos `.js` de `performance.getEntriesByType("resource")` después de `networkidle`.
- No se cuentan los motores de `public/vendor` (Pyodide, OpenCV.js): solo se descargan al usarlos en su laboratorio.
- **Carga de la ruta:** se bloquean las peticiones con la cabecera `next-router-prefetch`. **Con precarga:** sin bloquear nada. La precarga es el comportamiento normal de `<Link>` en producción. Descarga el JS de las rutas enlazadas visibles después de hidratar y no retrasa la primera pintura.
- Es una máquina de desarrollo con red local. No representa un teléfono de gama baja con 3G: ver «Pendiente».

## Resultados

| Ruta | Archivos JS | JS comprimido (KB) | JS sin comprimir (KB) | Con precarga de enlaces (KB comprimidos) |
|---|---|---|---|---|
| `/` | 12 | 242 | 903 | 276 |
| `/?ruta=kids` | 12 | 242 | 903 | 462 |
| `/misiones` | 11 | 235 | 873 | 452 |
| `/mi-robot` | 17 | 445 | 1 691 | 456 |
| `/academia/line` | 11 | 231 | 861 | 444 |
| `/coach` | 11 | 230 | 862 | 249 |
| `/laboratorio` | 9 | 211 | 730 | 244 |
| `/labs/protoboard` | 12 | 223 | 767 | 256 |
| `/labs/editor` | 13 | 413 | 1 336 | 446 |
| `/labs/vision` | 11 | 222 | 763 | 255 |
| `/lecciones/kids-que-es-un-robot` | 14 | 404 | 1 320 | 428 |
| `/lecciones/eng-ley-de-ohm` | 14 | 404 | 1 320 | 437 |
| `/arena/linea` | 10 | 222 | 761 | 255 |
| `/biblioteca/tcrt5000` | 9 | 211 | 730 | 437 |

La primera pintura con contenido medida en la misma sesión está entre 52 y 228 ms en todas las rutas. Es una cifra de escritorio local: sirve para comparar rutas, no como promesa para un dispositivo real.

## Antes y después (SCA-13)

La línea base de `docs/SOURCE_CODE_AUDIT.md` se midió en `55becd6` sin comprimir:

| Ruta | Antes (KB sin comprimir) | Ahora (KB sin comprimir) |
|---|---|---|
| `/` | 1 178 | 903 |
| `/?ruta=kids` | 1 344 | 903 |
| `/misiones` | 1 339 | 873 |
| `/mi-robot` | 1 344 | 1 691 (incluye three.js, que antes no existía) |
| `/coach` | 1 115 | 862 |
| `/laboratorio` | 1 135 | 730 |

En la mitad de la reingeniería, Inicio, Misiones, Academia y Coach transferían unos 690 KB comprimidos. La causa era un chunk de 1,1 MB con el currículo compilado, que importaban para mostrar títulos y calcular el progreso. El cambio de `6aef680`:

- `content/lessons/outlines.json` (113 KB sin comprimir) contiene, por lección, ids, títulos, rutas y solo los bloques que condicionan el avance.
- `lib/lessons/progress.ts` acepta indistintamente la lección completa o el esquema (`ProgressLesson`).
- `tests/unit/lesson-outline.test.ts` comprueba que, para las 120 lecciones, validar y resumir el progreso con el esquema da exactamente lo mismo. También impide que los archivos de las páginas ligeras vuelvan a importar el catálogo completo.
- La sincronización (`lib/sync`) se importa de forma diferida y solo con sesión (SCA-13).

## Decisiones y costos conocidos

- **`/mi-robot` (445 KB):** unos 210 KB más que las demás páginas del alumno, casi todo three.js y el taller 3D. three.js se carga con `import()` al montar la escena, solo en esa ruta. Hay respaldo sin WebGL y todas las acciones existen como botones.
- **Lecciones (404 KB):** la página recibe ya resuelta la lección que muestra y no el catálogo. El peso restante es el motor de lecciones: bloques, laboratorios de modelo y gráficas. Los bancos de trabajo y laboratorios pesados se cargan con `next/dynamic`.
- **`/labs/editor` (413 KB):** CodeMirror y los generadores de bloques. Pyodide (13 MB sin comprimir: `pyodide.asm.wasm` y la biblioteca estándar) se descarga solo al ejecutar Python, en un Worker.
- **`/labs/vision`:** OpenCV.js (13 MB sin comprimir, WASM embebido) se descarga solo al abrir el estudio, desde el propio sitio (`public/vendor`).
- **Precarga de enlaces:** se conserva el comportamiento por defecto de Next. En Kids, la siguiente misión casi siempre es el siguiente clic, y la precarga hace que la lección abra sin espera. El costo es unos 215 KB adicionales después de hidratar. Se puede desactivar por enlace con `prefetch={false}` si la red del aula lo exige.

## Pendiente

- Presupuesto automático en CI que falle si una ruta crece más de un umbral (hoy solo protege la prueba de importaciones).
- Medición en un teléfono Android de gama baja con red limitada (Lighthouse móvil o WebPageTest), y tiempos de interacción (INP) en los laboratorios.

Resuelto y retirado de esta lista (corrección del 2026-12-05: el informe lo seguía mostrando como pendiente): el parpadeo del shell en `/` (SCA-34). Desde `7a10520` el servidor dibuja el shell según `?ruta=` y la prueba `tests/e2e/shell-ssr.spec.ts` lo comprueba leyendo el HTML sin JavaScript.

## Recursos de Engel y Axel (2026-12-05)

Medido sobre el build de producción (puerto 3002), Chrome de escritorio, contexto nuevo por pantalla, 3,5 s después de `networkidle`. Bytes recibidos de `/mascotas/`:

| Pantalla | Sin preferencia de movimiento | Con movimiento reducido |
|---|---|---|
| Inicio Kids | 2 archivos, 282 KB (imagen fija 20 KB + saludo animado 261 KB) | 1 archivo, 20 KB |
| Primera pantalla de lección Kids | 2 archivos, 282 KB | 1 archivo, 20 KB |
| Inicio Line | 1 archivo, 17 KB | 1 archivo, 17 KB |
| Laboratorio | 1 archivo, 23 KB | 1 archivo, 23 KB |

- **Kit original frente a publicado:** 38,51 MB de originales (PNG de 384 px, WebP animados de hasta 2,8 MB) frente a 5,41 MB publicados para 100 recursos. Imágenes fijas: 20,5 KB de media, 26 KB como máximo. Animaciones: 106–316 KB.
- **WebP frente a GIF:** los GIF del kit pesan menos que sus WebP originales en Engel (por ejemplo, celebración: GIF 937 KB frente a WebP 2476 KB), pero tienen fondo claro y no tienen alfa, así que no sirven sobre las superficies de la interfaz. Se publicó el WebP recodificado a 256 px: 302 KB, menos que el GIF.
- **Carga diferida:** las imágenes usan `loading="lazy"` salvo la del primer pliegue (`priority`). La animación solo se pide después de hidratar y nunca con movimiento reducido. El recuadro tiene tamaño fijo, así que no hay desplazamiento de diseño.
- **Sin optimizador de Next:** `unoptimized`, porque los archivos ya están en su tamaño final y el optimizador recodificaría las animaciones.

**Sin medir:** red móvil lenta real y teléfono de gama baja; el coste de decodificar las animaciones en ese hardware.
