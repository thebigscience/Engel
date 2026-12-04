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
