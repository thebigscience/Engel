# Traspaso de sesión

**Actualizado:** 2026-12-04 · **Agente:** Claude Code

## Estado actual
- Avance verificado: ver `node scripts/completion.mjs` (fuente: COMPLETION_MATRIX.md).
- Commits: `68aa678` (fases 1 y 1.1), `6d960ba` (fase 2), `f49247d` (modelos), `487f414` (arenas), `2b6dba6` (laboratorios), `8c2960e` (lecciones Kids 2 y divisor) `888c73b` (lecciones de diseño), `e527e2a` (Kids 4 y 5), `874bb36` (Line 7 y Maze 7), `27eceae` (contador del inicio), `ca90c9d` (Kids 3, semáforo) `56a4b3a` (reflectancia y osciloscopio) `be8fec4` (biblioteca de componentes), `331d8a4` (laboratorio de puente H), `14304bd` (lección Line 4), `6b47751` (constructor de robots) y el commit de la corrección del PWM.
- Pruebas: 364 unitarias y de integración, y 78 e2e. Build verde.

## En curso
Hecho: las tres arenas con retos e historial; cinco laboratorios en `/labs/[id]`; lecciones Kids 2 (bloques) y Line 1 divisor de voltaje con interactivos `kids-blocks` y `divider-designer`.

Hecho también: lecciones Line 7 (control PD, `line-tuner`) y Maze 7 (navegación, `maze-explorer`) sobre los modelos de las arenas; lecciones Kids 4 (ruedas) y Kids 5 (sensores) con `kids-wheels` y `kids-line-sensor`; lecciones de PWM, ultrasonido, engranajes y robot diferencial con interactivos de diseño (`pwm-designer`, `ultrasonic-calibrator`, `gear-designer`, `diff-drive-designer`).

Hecho también: Kids 3 (`kids-arduino-semaforo`, interactivo `kids-traffic-light`): las seis unidades Kids 0–5 tienen lección.

Hecho también: laboratorios `/labs/reflectancia` (calibración por sensor) y `/labs/osciloscopio` (PWM, RC, senoidal, eco del HC-SR04).

Hecho también: biblioteca `/biblioteca` con seis fichas citadas (UNO R3, ESP32-WROOM-32, HC-SR04, TCRT5000, TCS34725, TB6612FNG).

Hecho también: laboratorio `/labs/puente-h` (cuatro interruptores y TB6612FNG contrastado con su hoja).

Hecho también: lección Line 4 `eng-motores` con el interactivo `hbridge-designer`.

Hecho también: constructor de robots `/robots` (compatibilidad citada, plan de pines del UNO, cableado, materiales con CSV, pruebas por etapas, guardado local).

Hecho también: la lección `eng-pwm` cita pines (pinout) y frecuencias (≈ 977 Hz en D5/D6, ≈ 490 Hz en el resto, calculadas desde wiring.c del núcleo).

Siguiente, en este orden:
1. Evaluar Pyodide para Python aislado.
2. Torque y centro de gravedad (F5-TORQUE, F5-COG) o la versión Kids del constructor (K7).
3. Para Codex: confirmar con la hoja del ATmega328P las 510 cuentas del modo de fase correcta (no se descargó: supera 10 MB).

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
