# Auditoría pedagógica

Criterios: PEDAGOGY.md, QUALITY_STANDARDS.md y las reglas de las secciones 6–7 del protocolo de finalización (Kids visual y manipulativo; Engineering sin saltos de fundamentos).

| Lección | Ruta | Criterios cumplidos | Hallazgos | Estado |
|---|---|---|---|---|
| kids-que-es-un-robot v1 | Kids 0 | Misión, manipulación (sentir-pensar-actuar), ordenar, asociar, aplicación real | Revisión del coach pendiente | revision-tecnica |
| kids-circuito-cerrado v1 | Kids 1 | 8 elementos Kids; seguridad (atajo solo en simulador) | Revisión del coach pendiente | revision-tecnica |
| eng-ley-de-ohm v1 | Line 1 / Maze n | Definiciones, fórmulas con origen/variables/validez, ejemplos, errores, código explicado | Revisión del coach pendiente | revision-tecnica |
| kids-programa-al-robot v1 | Kids 2 | Misión; ordenar una secuencia cotidiana; programar con bloques (3 niveles de la Arena Kids); predicción antes de girar; descubrir la repetición; comprobación; aplicación real (ruedas) | Revisión del coach pendiente; condicionales quedan para otra lección | revision-tecnica |
| eng-divisor-de-voltaje v1 | Line 1 / Maze n | Deducción desde la serie y la ley de Ohm; variables y validez; ejemplo resuelto; diseño con E12 evaluado por el modelo; efecto de carga con predicción; seguridad LiPo; código Arduino explicado por línea con nota de que no se compila en línea; 5 ejercicios | Las referencias son nombres de documento (IEC 60063, hoja de datos ATmega328P, documentación de analogRead), sin URL no verificada; revisión del coach pendiente | revision-tecnica |
| led-resistencia (fase 1) | Kids/Line/Maze | Predicción, simulador, reto | Modelo Vf fija declarado | aprobado técnicamente (Codex) |

Reglas automáticas activas (`lib/lessons/validate.ts`): Kids empieza con misión, termina con aplicación real, tiene interactivo y párrafos ≤ 220 caracteres; toda lección tiene comprobación con acierto; fórmulas con variables y validez; código con nota de ejecución.
