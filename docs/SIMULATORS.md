# Laboratorios y simuladores — especificación

## Contrato común
Cada recurso posee ID, versión, objetivos, prerrequisitos, parámetros con unidades y límites, estado inicial, modelo matemático documentado, controles, reset, feedback, casos de prueba, limitaciones y alternativa accesible. Separar motor de simulación de UI. Enviar eventos relevantes (inicio, cambio parámetro, ejecución, resultado, intento, reset) sin transmitir texto personal innecesario. Simulación determinista cuando aplique; semilla reproducible para ruido y escenarios. Guardar configuraciones y resultados; no usar animación falsa como cálculo.

## Catálogo inicial priorizado
| Recurso | Modelo / controles | Validación |
|---|---|---|
| LED + resistencia | Fuente 0–9 V, R positiva, caída LED fija configurable/documentada; I=max(0,(V−Vf)/R) | 5 V, Vf=2 V, R=220 Ω → 13.636 mA; bajo Vf → 0; advertir sobrecorriente según supuesto |
| Circuito Kids (implementado, `simulators/kids-circuit.ts`) | Grafo de conectividad: pila, interruptor, huecos, LED ideal con polaridad, resistencia, atajo | Lazo cerrado = enciende; LED invertido = bloquea; atajo = cortocircuito sin corriente por el LED. Metas lit/toggle/short |
| Sentir-pensar-actuar (implementado, `simulators/sense-think-act.ts`) | Robot 1D, con o sin sensor, regla seguir/detenerse/girar, umbral en cm | Sin sensor siempre choca; detenerse se detiene antes del umbral. Determinista |
| Explorador de Ohm (implementado, `simulators/ohm.ts`) | V de 0 a 12 V, R de 10 Ω a 100 kΩ (E12), resistor ideal de 1/4 W | I=V/R, P=V·I; aviso si P > 0.25 W; recta I–V; objetivo: I/V constante en 3 mediciones |
| Ohm y divisor | V, R, carga opcional, corriente y potencia | Casos analíticos con tolerancia numérica |
| PWM | Duty 0–100%, frecuencia; promedio ideal y gráfica | 0%, 50%, 100% |
| Driver H | Estados lógicos, enable/PWM, dirección/frenado según driver real | Tabla de verdad contrastada con datasheet |
| Ultrasonido | Tiempo de vuelo, velocidad del sonido, distancia y ruido | d=c*t/2; unidades correctas |
| Reflectancia | Superficie, sensor, umbral y ruido | Negro/blanco calibrables; no asumir polaridad universal |
| Engranajes | Dientes, RPM entrada, relación, torque ideal y eficiencia | 12:36 → 3:1, 200→66.67 RPM |
| Tracción/chasis | Masa, fricción, ruedas, geometría y centro de masa | Casos límite, modelo y supuestos explícitos |
| Robot diferencial | vL/vR, paso temporal, radio ruedas y separación; trayectoria | v=(vR+vL)/2, omega=(vR−vL)/b; recta y giro |
| Seguimiento de línea | Sensor virtual, error, control binario/P/PD/PID, saturación y telemetría | Pruebas recta/curva/pérdida/ruido; definir signo y dt |
| Laberinto | Cuadrícula/colisiones, sensores, estados, mapa, algoritmos | Escenarios conocidos, colisión y recuperación |
| Visión | Imágenes de prueba, espacios de color, umbral, segmentación, detección | Imágenes etiquetadas y casos de iluminación |

## Electronics Lab avanzado
Editor de circuitos con componentes, cables, polaridad, validación eléctrica y mediciones. No prometer emulación de cualquier circuito: separar modelos didácticos propios de integraciones externas. Evaluar Wokwi u otro proveedor mediante licencia, integración y costos antes de uso. No confundir Raspberry Pi Pico con Raspberry Pi 4B/Linux. Fichas para Arduino Uno/Mega/Nano, ESP32, Raspberry Pi, resistencias, LEDs, transistores, TB6612FNG, L298N, HC-SR04, TCRT5000, TCS34725, MPU6050, servos, motores y reguladores.

## Coding Lab
Blockly para Kids; Monaco u otro editor para C++/Python. Python en entorno aislado compatible con navegador donde sea posible. C++ real requiere arquitectura de compilación aislada, sin ejecución de código arbitrario en el servidor web. Nunca simular compilación con respuestas prefabricadas. Incluir consola, diagnósticos y tests. Sin acceso a archivos, red o secretos del servidor desde código del alumno.

## Arena
Kids: rutas cortas y obstáculos. Line: trayectorias, intersecciones, obstáculos, rampas y rescate según reglas. Maze: laberintos, sensores, exploración, elementos de rescate. Estado ejecutar/pausa/reset, velocidad de simulación, seed, telemetría, métricas de tiempo simulado, colisiones, objetivos y repetición. Empezar con 2D; evaluar Webots/3D posterior. Reglamentos versionados y revisados por coach, no inventar reglas oficiales.

## Implementado (fase 4 y fase 6, 2026-12-04)
Todos los modelos son deterministas: cuando incluyen ruido, usan un generador con semilla (`simulators/random.ts`, mulberry32 y Box–Muller). Cada archivo declara en su cabecera las hipótesis y los límites del modelo.

| Modelo | Archivo | Qué calcula | Pruebas |
|---|---|---|---|
| Divisor de voltaje | `simulators/divider.ts` | Vout = Vin·R2/(R1+R2), con carga en paralelo; corriente y potencias | Casos analíticos y efecto de la carga |
| PWM | `simulators/pwm.ts` | Promedio D·V, RMS √D·V, `analogWrite` de 8 bits, forma de onda | 0/50/100 % |
| Ultrasonido HC-SR04 | `simulators/ultrasonic.ts` | c = 331.3 + 0.606·T; d = c·t/2; rango 2–400 cm; ruido y mediana | Ida y vuelta, temperatura, rango |
| Engranajes | `simulators/gears.ts` | Relación por etapa y tren, rpm, par ideal con eficiencia, sentido | 12:36 → 3:1; 200 → 66.67 rpm |
| Robot diferencial | `simulators/diff-drive.ts` | v = (vR+vL)/2; ω = (vR−vL)/b; integración exacta del arco | Recta, giro en sitio, círculo |
| Seguidor de línea | `simulators/line-follower.ts`, `track.ts` | Reflectancia por cobertura de la mancha de lectura, error ponderado, control binario/P/PD/PID con anti-windup, motor de primer orden, adherencia μg | Diferencia entre controladores en curvas cerradas; Kp = 0 se sale; reproducible |
| Laberinto | `simulators/maze.ts` | Paredes por bits, sensores con error y votación por mayoría, seguidor de pared, DFS y DFS seguido de BFS | Laberinto perfecto; la isla derrota al seguidor de pared; la segunda pasada es óptima; binomial |
| Semáforo Arduino (Kids) | `simulators/traffic-light.ts` | loop() de bloques: LEDs en pines de salida, botón en pin de entrada; el tiempo solo avanza al esperar; traducción a C++ de Arduino (no se compila) | Línea de tiempo, botón, atorado, 12 motivos de fallo |
| Reflectancia | `simulators/reflectance.ts` | Barra de 5 sensores IR: s·(k·ρ + ambiente) saturada, ADC de 10 bits, dos cableados, calibración por sensor, posición estimada | Umbral único imposible frente a calibración; cableado invertido; estimación de posición |
| Puente H | `simulators/hbridge.ts` | Cuatro interruptores ideales (giro, freno, libre, corto) y un canal del TB6612FNG según su tabla; PWM marcha/freno con promedio ±D·VM | Tabla de la hoja fila por fila; combinación no listada sin salida; el driver nunca produce corto |
| Osciloscopio | `simulators/scope.ts` | PWM, RC exacto en régimen permanente, senoidal, eco del HC-SR04; disparo por nivel y flanco; mediciones en pantalla | Promedio del RC = D·Valto; disparo estable y sin disparo; frecuencia, ancho y distancia |
| Bloques Kids | `simulators/blocks.ts` | Intérprete de bloques con traza; límite de 300 pasos | Meta, choque, repetir, condición, bucle infinito |

**Arenas (UI):** `/arena/kids`, `/arena/linea` y `/arena/laberinto`. Cada arena tiene ejecutar, pausar, paso, reiniciar y velocidad de reproducción; la Line añade telemetría. El historial de intentos se guarda en localStorage. Los retos de `content/arena-challenges.ts` se evalúan sobre el resultado real del modelo, y cada reto tiene en los tests una configuración de referencia que lo cumple. Las pistas y los laberintos son escenarios de aprendizaje, no reglamentos oficiales.

**Pendiente:** páginas de laboratorio para el divisor, PWM, ultrasonido, engranajes y la cinemática; obstáculos, intersecciones y rampas en la Line; sincronizar el historial con Supabase.
