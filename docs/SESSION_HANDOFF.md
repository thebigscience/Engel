# Traspaso de sesión

**Actualizado:** 2026-12-04 · **Agente:** Claude Code

## Estado actual
- Avance verificado: ver `node scripts/completion.mjs` (fuente: COMPLETION_MATRIX.md).
- Commits: `68aa678` (fases 1 y 1.1), `6d960ba` (fase 2), `f49247d` (modelos), `487f414` (arenas), `2b6dba6` (laboratorios), `8c2960e` (lecciones Kids 2 y divisor) `888c73b` (lecciones de diseño), `e527e2a` (Kids 4 y 5), `874bb36` (Line 7 y Maze 7), `27eceae` (contador del inicio), `ca90c9d` (Kids 3, semáforo) `56a4b3a` (reflectancia y osciloscopio) `be8fec4` (biblioteca de componentes), `331d8a4` (laboratorio de puente H) y el commit de la lección Line 4.
- Pruebas: 343 unitarias y de integración, y 72 e2e. Build verde.

## En curso
Hecho: las tres arenas con retos e historial; cinco laboratorios en `/labs/[id]`; lecciones Kids 2 (bloques) y Line 1 divisor de voltaje con interactivos `kids-blocks` y `divider-designer`.

Hecho también: lecciones Line 7 (control PD, `line-tuner`) y Maze 7 (navegación, `maze-explorer`) sobre los modelos de las arenas; lecciones Kids 4 (ruedas) y Kids 5 (sensores) con `kids-wheels` y `kids-line-sensor`; lecciones de PWM, ultrasonido, engranajes y robot diferencial con interactivos de diseño (`pwm-designer`, `ultrasonic-calibrator`, `gear-designer`, `diff-drive-designer`).

Hecho también: Kids 3 (`kids-arduino-semaforo`, interactivo `kids-traffic-light`): las seis unidades Kids 0–5 tienen lección.

Hecho también: laboratorios `/labs/reflectancia` (calibración por sensor) y `/labs/osciloscopio` (PWM, RC, senoidal, eco del HC-SR04).

Hecho también: biblioteca `/biblioteca` con seis fichas citadas (UNO R3, ESP32-WROOM-32, HC-SR04, TCRT5000, TCS34725, TB6612FNG).

Hecho también: laboratorio `/labs/puente-h` (cuatro interruptores y TB6612FNG contrastado con su hoja).

Hecho también: lección Line 4 `eng-motores` con el interactivo `hbridge-designer`.

Siguiente, en este orden:
1. Robot Builder con BOM (usa las fichas de la biblioteca).
2. Evaluar Pyodide para Python aislado.
3. Revisar el aviso de pines y frecuencias PWM de la lección `eng-pwm`: la biblioteca los marca como no verificados.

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
