# Registro de recursos visuales

**Fecha:** 2026-12-05 · **Autor:** Claude Code

Los recursos visuales son **originales**: SVG en componentes React, geometría de three.js y, desde el rediseño Engel y Axel, las imágenes de los personajes entregadas por el propietario en el kit `Engel_Kit_Plataforma`. No hay imágenes de terceros, bancos de imágenes, capturas de productos ni logotipos de marcas. Las capturas de `docs/evidencia/` son evidencia de pruebas, no recursos del producto.

| Recurso | Archivo | Tipo | Cantidad | Autoría y licencia | Accesibilidad | Estado |
|---|---|---|---|---|---|---|
| Iconografía de la interfaz | `components/icons.tsx` | SVG, trazo de 1,75 px en retícula de 24 px | 21 iconos | Original del proyecto | Decorativos (`aria-hidden`); el texto adyacente da el significado | En uso |
| Ilustraciones de contenido | `features/lesson-engine/illustrations.tsx`, `illustrations-concepts.tsx`; ids en `content/illustrations.ts` | SVG con tokens `--ill-*` (tema claro y oscuro) | 32 ids | Original | Texto alternativo en el bloque de contenido. TypeScript falla si falta un dibujo y el validador falla si el contenido usa un id inexistente | En uso |
| Estaciones del mundo Kids | `features/kids/places.tsx` | SVG: glifo para el mapa y escena para el Inicio | 9 estaciones (robots, energía, programación, electrónica, mecánica, sensores, pista, construcción, final) | Original, tokens `--k-*` | Decorativas; el nombre de la estación siempre va en texto | En uso |
| Engel (primaria) | `public/mascotas/primaria/{acciones,animaciones,expresiones,poses,robotica,vistas}/`; registro `lib/mascot/assets.generated.ts` | WebP con alfa: 44 imágenes fijas (346 px) y 8 animaciones (256 px) | 52 recursos, 2,96 MB (originales 24,3 MB) | Kit del propietario; preparado con `scripts/mascot-assets.mjs` (limpieza de halo, fragmentos de lámina quitados en 4, recorte común, sin escalar hacia arriba) | Decorativa por omisión (`alt=""`) o con `label`; nunca única señal | En uso. Sin revisión humana de cada recurso |
| Axel (secundaria y preparatoria) | `public/mascotas/secundaria/…` | WebP con alfa: 39 imágenes fijas y 9 animaciones | 48 recursos, 2,45 MB (originales 14,3 MB) | Kit del propietario; mismo proceso | Igual que Engel | En uso. Sin revisión humana de cada recurso |
| Robot del alumno «Chispa» | `features/kids/Chispa.tsx` | SVG que gana piezas | 1 | Original | Decorativo; las piezas se nombran en texto | En uso (ya no es la mascota: la mascota es Engel) |
| Plano del robot | `components/illustrations/RobotBlueprint.tsx` | SVG técnico | 1 | Original | Decorativo | En uso |
| Robot 3D del taller «Mi robot» | `features/kids/robot3d/RobotScene.tsx` | Geometría three.js generada en código | 12 piezas: chasis, 2 motores TT, 2 ruedas, rueda loca, separadores, placa UNO o ESP32, TB6612FNG, portapilas 6×AA, interruptor, 2 TCRT5000 | Original y simplificada; **no reproduce modelos CAD de fabricantes** | Cada acción existe como botón; respaldo si no hay WebGL; la caída de piezas respeta el movimiento reducido | En uso |
| Gráficas | `features/viz/Chart.tsx` | SVG | Componente compartido | Original | Tabla de datos alternativa con `role="region"` y nombre | En uso |
| Escenas de visión | `lib/vision/scenes.ts` | Imágenes sintéticas generadas en código (píxeles deterministas) | 6 escenas: recta desplazada, curva, sombra, intersección con verde, hueco y ruido; cada una con su resultado esperado | Original | Descritas en texto en el estudio | En uso |
| Icono del sitio | `app/icon.svg` | SVG | 1 | Original | — | En uso |
| Tipografías | `app/layout.tsx` (`next/font/google`) | Fredoka (títulos Kids), Lexend (texto Kids), IBM Plex Sans y IBM Plex Mono (Engineering) | 4 familias | SIL Open Font License 1.1. `next/font` las sirve desde el propio sitio, sin peticiones a Google en el navegador del alumno | — | En uso |

## Reglas

- No se añaden imágenes de terceros sin licencia registrada aquí: autor, licencia, URL de origen y fecha.
- No se dibujan productos reales con su marca. Los componentes se representan de forma genérica. Los datos de la pieza vienen del atlas con su fuente (`docs/SCIENTIFIC_REFERENCES.md`).
- Las ilustraciones son decorativas o tienen texto alternativo, y nunca son el único portador de información. La variante visual de una pregunta solo se usa cuando todas sus opciones están ilustradas (SCA-02).
- Los colores salen de los tokens de `app/globals.css` para que el tema oscuro y el contraste se mantengan (`docs/DESIGN_SYSTEM.md`).

## Pendiente

- Recursos de Engel y Axel a mayor resolución (el kit es de 384 px) y sin halo de recorte; hoy, en tema oscuro, una placa clara (`--mascot-plate`) oculta el halo.
- Revisión humana de los 100 recursos publicados y de los 5 excluidos.
- Revisión del estilo por el propietario: hoy todo es criterio de diseño de Claude Code, sin aprobación formal.
- Ilustraciones específicas para más conceptos Engineering: hoy la mayoría usa diagramas generados por el modelo o laboratorios, no dibujos propios.
