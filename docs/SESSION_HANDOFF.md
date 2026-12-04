# Traspaso de sesión

**Actualizado:** 2026-12-04 · **Agente:** Claude Code

## Estado actual
- Avance verificado: ver `node scripts/completion.mjs` (fuente: COMPLETION_MATRIX.md).
- Commits: `68aa678` (fases 1 y 1.1), `6d960ba` (fase 2), `f49247d` (modelos), `487f414` (arenas), `2b6dba6` (laboratorios) y el commit de lecciones con simuladores.
- Pruebas: 198 unitarias y de integración, y 36 e2e. Build verde.

## En curso
Hecho: las tres arenas con retos e historial; cinco laboratorios en `/labs/[id]`; lecciones Kids 2 (bloques) y Line 1 divisor de voltaje con interactivos `kids-blocks` y `divider-designer`.

Siguiente, en este orden:
1. Más lecciones con los interactivos existentes (PWM, ultrasonido, engranajes, diferencial) para Line 1–3 y Kids 4–5.
2. Calibración de reflectancia (F4-SENSORS) y osciloscopio (F4-SCOPE).
3. Biblioteca de componentes con datasheets citados.
4. Robot Builder con BOM.
5. Evaluar Pyodide para Python aislado.

## Decisiones vigentes
- Lecciones como datos (`content/lessons`), un solo reproductor.
- Progreso local como adaptador; el remoto (Supabase) se activa solo con variables de entorno configuradas.
- Sin Docker ni CLI de Supabase en esta máquina: las migraciones se prueban con PGlite (Postgres en WASM) y un *shim* del esquema `auth`. Esto NO sustituye la verificación en un proyecto Supabase real.

- Si se agrega una lección con el servidor de desarrollo encendido, hay que reiniciarlo: `dynamicParams = false` guarda los parámetros estáticos.
- Arenas: el simulador se avanza fuera de los *updaters* de React, con una ref espejo y `commit`. El historial usa `useSyncExternalStore` y vive solo en localStorage.

## Bloqueos
- Proyecto Supabase y claves: requiere autorización del usuario.
- Compilación Arduino/ESP32 real: servicio aislado externo.
- Tutor IA: credenciales de API.

## Próxima acción concreta
Ver la sección «En curso».
