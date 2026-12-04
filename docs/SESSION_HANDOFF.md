# Traspaso de sesión

**Actualizado:** 2026-12-04 · **Agente:** Claude Code

## Estado actual
- Avance verificado: ver `node scripts/completion.mjs` (fuente: COMPLETION_MATRIX.md).
- Commit base `68aa678` (fases 1 y 1.1).

## En curso
Protocolo de finalización: matriz creada; siguiente: fase 2 (esquema + RLS probados en Postgres embebido), modelos de simulación y Arena Line.

## Decisiones vigentes
- Lecciones como datos (`content/lessons`), un solo reproductor.
- Progreso local como adaptador; el remoto (Supabase) se activa solo con variables de entorno configuradas.
- Sin Docker ni CLI de Supabase en esta máquina: las migraciones se prueban con PGlite (Postgres en WASM) y un *shim* del esquema `auth`. Esto NO sustituye la verificación en un proyecto Supabase real.

## Bloqueos
- Proyecto Supabase y claves: requiere autorización del usuario.
- Compilación Arduino/ESP32 real: servicio aislado externo.
- Tutor IA: credenciales de API.

## Próxima acción concreta
Ver la sección «En curso».
