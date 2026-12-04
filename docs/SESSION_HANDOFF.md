# Traspaso de sesión

**Actualizado:** 2026-12-04 · **Agente:** Claude Code

## Estado actual
- Avance verificado: ver `node scripts/completion.mjs` (fuente: COMPLETION_MATRIX.md).
- Commits: `68aa678` (fases 1 y 1.1), `6d960ba` (fase 2), `f49247d` (modelos) y el commit de arenas.
- Pruebas: 192 unitarias y de integración, y 30 e2e. Build verde.

## En curso
Hecho: las tres arenas (`/arena/kids`, `/arena/linea`, `/arena/laberinto`) con retos e historial.

Siguiente, en este orden:
1. Páginas de laboratorio interactivas para los modelos ya probados: divisor, PWM, ultrasonido, engranajes y cinemática (`/labs/[id]`).
2. Lecciones nuevas que usen esos interactivos (registrar los `InteractiveId` en el validador).
3. Biblioteca de componentes con datasheets citados.
4. Robot Builder con BOM.
5. Evaluar Pyodide para Python aislado.

## Decisiones vigentes
- Lecciones como datos (`content/lessons`), un solo reproductor.
- Progreso local como adaptador; el remoto (Supabase) se activa solo con variables de entorno configuradas.
- Sin Docker ni CLI de Supabase en esta máquina: las migraciones se prueban con PGlite (Postgres en WASM) y un *shim* del esquema `auth`. Esto NO sustituye la verificación en un proyecto Supabase real.

- Arenas: el simulador se avanza fuera de los *updaters* de React, con una ref espejo y `commit`. El historial usa `useSyncExternalStore` y vive solo en localStorage.

## Bloqueos
- Proyecto Supabase y claves: requiere autorización del usuario.
- Compilación Arduino/ESP32 real: servicio aislado externo.
- Tutor IA: credenciales de API.

## Próxima acción concreta
Ver la sección «En curso».
