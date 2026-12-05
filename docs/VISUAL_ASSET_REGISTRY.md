# Registro de recursos visuales

**Fecha:** 2026-12-05 · **Autor:** Claude Code

Todos los recursos visuales del repositorio son **originales y están dibujados en código**: SVG en componentes React y geometría de three.js. No hay imágenes rasterizadas de terceros, bancos de imágenes, capturas de productos ni logotipos de marcas. Las capturas de `docs/evidencia/` son evidencia de pruebas, no recursos del producto.

| Recurso | Archivo | Tipo | Cantidad | Autoría y licencia | Accesibilidad | Estado |
|---|---|---|---|---|---|---|
| Iconografía de la interfaz | `components/icons.tsx` | SVG, trazo de 1,75 px en retícula de 24 px | 21 iconos | Original del proyecto | Decorativos (`aria-hidden`); el texto adyacente da el significado | En uso |
| Ilustraciones de contenido | `features/lesson-engine/illustrations.tsx`, `illustrations-concepts.tsx`; ids en `content/illustrations.ts` | SVG con tokens `--ill-*` (tema claro y oscuro) | 32 ids | Original | Texto alternativo en el bloque de contenido. TypeScript falla si falta un dibujo y el validador falla si el contenido usa un id inexistente | En uso |
| Estaciones del mundo Kids | `features/kids/places.tsx` | SVG: glifo para el mapa y escena para el Inicio | 9 estaciones (robots, energía, programación, electrónica, mecánica, sensores, pista, construcción, final) | Original, tokens `--k-*` | Decorativas; el nombre de la estación siempre va en texto | En uso |
| Mascota «Chispa» | `features/mascot/Mascot.tsx`, `features/kids/Chispa.tsx`, `content/mascot.ts` | SVG con 12 estados de ánimo | 1 personaje × 12 estados | Original. **Provisional** | Decorativa; sus mensajes van en texto | Provisional: el propietario definió a «Engel» (inspirado en un ajolote) como posible identidad, pero sus recursos aprobados no están en el repositorio. Se cambia en `ACTIVE_MASCOT` sin tocar componentes |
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

- Recursos aprobados de «Engel» (propietario) para sustituir a la mascota provisional.
- Revisión del estilo por el propietario: hoy todo es criterio de diseño de Claude Code, sin aprobación formal.
- Ilustraciones específicas para más conceptos Engineering: hoy la mayoría usa diagramas generados por el modelo o laboratorios, no dibujos propios.
