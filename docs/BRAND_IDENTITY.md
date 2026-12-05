# Identidad de marca: The Big Science Robotics Academy

**Actualizado:** 2026-12-05 · **Autor:** Claude Code (criterio de diseño, sin aprobación formal del propietario) · **Fuente de los personajes:** kit `Engel_Kit_Plataforma` entregado por el propietario.

## Una academia, dos direcciones de arte

La academia tiene dos públicos que aprenden la misma robótica a distinta profundidad. Por eso tiene dos identidades que comparten estructura (tokens, componentes y reglas de accesibilidad) pero no tono:

| | Kids (primaria) | Engineering (secundaria y preparatoria: Line, Maze, especializaciones) |
|---|---|---|
| Personaje | **Engel**, ajolote rosa | **Axel**, personaje azul, violeta y cian |
| Papel del personaje | Compañera de descubrimiento: presenta la misión, pregunta, da pistas y celebra | Mentor técnico discreto: indica qué medir y qué revisar, aparece en pistas, diagnóstico y proyectos |
| Metáfora | «Taller de descubrimiento»: papel lavanda, estaciones de un recorrido | «Banco de ingeniería»: blanco frío, azul profundo, instrumentos de medición |
| Tipografía | Fredoka (títulos) y Lexend (texto) | IBM Plex Sans, Serif y Mono |
| Documento | `docs/ENGEL_DESIGN_SYSTEM.md` | `docs/AXEL_DESIGN_SYSTEM.md` |

El panel del coach es institucional y neutro (pizarra y azul de acción del sistema base), sin mascotas dominantes. Los equipos se distinguen con el color de su ruta: violeta Kids, azul Line y turquesa Maze.

## Paletas de marca

**Engel** (entregada en el brief): #542B7D, #F769C1, #02EDF9, #FCBA13, #FAF9FE, #391787.
**Axel** (entregada en el brief): #07245A, #8845F6, #00EEFB, #FBFBFE, #3C57E7, #01B1B7.

Los valores de marca no se usan tal cual para texto. Rosa, cian y amarillo no llegan a AA sobre blanco, así que cada uno tiene una variante de tinta (`-ink`) para texto y una suave (`-soft`) para fondos. Las tablas de contraste están en los dos documentos de cada identidad y en `docs/ACCESSIBILITY_REPORT.md`.

## Principios

1. **El contenido manda.** El personaje acompaña una pantalla con un propósito (presentar, preguntar, dar una pista, celebrar). Nunca va junto a cada párrafo ni hay dos personajes animados a la vez.
2. **La ciencia conserva sus colores.** Un cable de alimentación sigue rojo, la tierra negra, el código con su resaltado AA y las categorías de bloques con sus colores. La identidad tiñe la interfaz, no los modelos.
3. **Sin brillo, vidrio ni neón.** No hay glow, glassmorphism ni degradados decorativos. El cian de Axel solo aparece sobre superficies oscuras de instrumentación.
4. **La identidad no autoriza nada.** `data-experience` elige tokens y tono. Los permisos dependen del rol y la sesión (`docs/AUTH_ROLES.md`), nunca del personaje ni de la experiencia visible.
5. **Honestidad visual.** Los recursos del kit son de 384 px con recorte aproximado. Se muestran a 192 px como máximo y no se agrandan por interpolación (eso no recupera detalle). Las animaciones son transformaciones de interfaz y secuencias del kit, no un rig esquelético.

## Voz

- **Engel**: frases cortas, amables y correctas. Celebra el esfuerzo concreto («¡Lo lograste!»), invita a intentarlo de nuevo sin culpa y no crea dependencia («¿Lo intentamos juntos?» solo cuando hay una pista que dar). Nunca dice que algo es fácil.
- **Axel**: técnico y preciso. Indica magnitudes, unidades y qué revisar. No se presenta como un tutor de inteligencia artificial: sus textos están escritos en el contenido y no conversan.

## Pendiente

- Aprobación del propietario de la dirección de arte, los tokens y la voz.
- Revisión humana de cada recurso del kit publicado (hoy solo la revisó Claude Code sobre fondo gris).
- Recursos de mayor resolución si el propietario los tiene: con 384 px de origen, Engel y Axel no pueden ocupar una pantalla completa con nitidez.
