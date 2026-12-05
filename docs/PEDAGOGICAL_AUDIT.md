# Auditoría pedagógica

Criterios: PEDAGOGY.md, QUALITY_STANDARDS.md y las reglas de las secciones 6–7 del protocolo de finalización (Kids visual y manipulativo; Engineering sin saltos de fundamentos).

| Lección | Ruta | Criterios cumplidos | Hallazgos | Estado |
|---|---|---|---|---|
| kids-que-es-un-robot v1 | Kids 0 | Misión, manipulación (sentir-pensar-actuar), ordenar, asociar, aplicación real | Revisión del coach pendiente | revision-tecnica |
| kids-circuito-cerrado v1 | Kids 1 | 8 elementos Kids; seguridad (atajo solo en simulador) | Revisión del coach pendiente | revision-tecnica |
| eng-ley-de-ohm v1 | Line 1 / Maze n | Definiciones, fórmulas con origen/variables/validez, ejemplos, errores, código explicado | Revisión del coach pendiente | revision-tecnica |
| kids-programa-al-robot v1 | Kids 2 | Misión; ordenar una secuencia cotidiana; programar con bloques (3 niveles de la Arena Kids); predicción antes de girar; descubrir la repetición; comprobación; aplicación real (ruedas) | Revisión del coach pendiente; condicionales quedan para otra lección | revision-tecnica |
| eng-divisor-de-voltaje v1 | Line 1 / Maze n | Deducción desde la serie y la ley de Ohm; variables y validez; ejemplo resuelto; diseño con E12 evaluado por el modelo; efecto de carga con predicción; seguridad LiPo; código Arduino explicado por línea con nota de que no se compila en línea; 5 ejercicios | Las referencias son nombres de documento (IEC 60063, hoja de datos ATmega328P, documentación de analogRead), sin URL no verificada; revisión del coach pendiente | revision-tecnica |
| eng-pwm v1 | Line 3 / Maze 1 | Valor medio deducido de la integral; por qué el motor promedia (L/R e inercia) y el LED no; predicción; diseño del límite de analogWrite; seguridad (pin ≤ 40 mA, driver, LiPo); código TB6612FNG explicado; 4 ejercicios | Referencias por nombre (documentación de analogWrite, hojas de datos ATmega328P y TB6612FNG); revisión del coach pendiente | revision-tecnica |
| eng-ultrasonido v1 | Line 6 / Maze 2 | d = c·t/2 deducida; c(T) como recta tangente de √(γRT/M); predicción del efecto del calor; calibración de K; mediana contra lecturas falsas; aviso de 5 V en ESP32; código con tiempo límite; 5 ejercicios | Rango y tiempos del HC-SR04 citados de su hoja de datos por nombre; revisión del coach pendiente | revision-tecnica |
| eng-engranajes v1 | Line 5 / Maze 6 | Relación deducida de la velocidad tangencial; par por conservación de potencia; trenes compuestos y loco; diseño de tren con dos requisitos; tracción F = τ/r ≤ μN; seguridad (atrapamiento); 4 ejercicios | Motor del diseño declarado hipotético; sin curva par-velocidad; revisión del coach pendiente | revision-tecnica |
| eng-robot-diferencial v1 | Maze 6 / Line 5 | v y ω deducidas del cuerpo rígido; cinemática inversa; curva y giro en el lugar con metas de pose y giro neto; límites (deslizamiento, encoders, IMU); código de cinemática inversa; 4 ejercicios | Revisión del coach pendiente | revision-tecnica |
| led-resistencia (fase 1) | Kids/Line/Maze | Predicción, simulador, reto | Modelo Vf fija declarado | aprobado técnicamente (Codex) |

Reglas automáticas activas (`lib/lessons/validate.ts`): Kids empieza con misión, termina con aplicación real, tiene interactivo y párrafos ≤ 220 caracteres; toda lección tiene comprobación con acierto; fórmulas con variables y validez; código con nota de ejecución.
