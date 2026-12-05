# Guía de animación

**Actualizado:** 2026-12-05 · **Autor:** Claude Code

## Tokens

Definidos en `:root` de `app/globals.css`, compartidos por las dos experiencias:

| Token | Valor | Uso |
|---|---|---|
| `--motion-fast` | 140 ms | Hover, presión, cambios de borde |
| `--motion-medium` | 240 ms | Aparición de un personaje o panel |
| `--motion-slow` | 420 ms | Transiciones de escena (pocas) |
| `--ease-out` | curva de salida | Entradas |
| `--ease-emphasis` | curva con énfasis | Confirmaciones |

## Reglas

1. **Corta y con fin.** Las animaciones de Engel y Axel se reproducen `cycles` veces (1 o 2) y vuelven a la imagen fija. Las secuencias publicadas duran entre 0,78 y 2 s por ciclo; ninguna queda en bucle.
2. **Detenible.** Mientras un personaje se mueve hay un botón «Detener la animación de Engel/Axel» (WCAG 2.2.2).
3. **Una a la vez.** Nunca hay dos personajes animados en la misma pantalla. En la misión con Engel como ilustración, la frase sale de esa misma figura.
4. **Movimiento reducido.** Con `prefers-reduced-motion: reduce` o «Reducir movimiento» en Mi cuenta (`data-motion="reduce"`), la animación no se descarga y el fundido de entrada se desactiva. El hook `usePrefersReducedMotion` combina las dos fuentes; si el navegador no tiene `matchMedia`, asume que no se pidió reducir.
5. **Sin parpadeos ni sonido.** No se añadieron destellos. Las secuencias del kit mueven al personaje sin cambios bruscos de luminosidad (revisión visual de Claude Code, no medida con una herramienta de destellos). Nada reproduce sonido de forma automática.
6. **Después de hidratar.** La imagen fija se pinta en el servidor; la animación solo se pide en el cliente. Así no hay diferencias de hidratación ni saltos de diseño (el recuadro tiene tamaño fijo).
7. **Respuesta a acciones.** El movimiento que acompaña una acción del alumno (acertar, terminar) es el que más se justifica. El de bienvenida ocurre una sola vez por visita a la pantalla.

## Qué no es

No hay rig esquelético ni interpolación de poses: las animaciones son las secuencias de cuadros del kit (recodificadas a 256 px, 106–316 KB) y un fundido CSS. Las transformaciones de interfaz (aparecer, presionar) son CSS.
