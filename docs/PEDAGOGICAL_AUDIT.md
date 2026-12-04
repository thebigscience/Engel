# Auditoría pedagógica

Criterios: PEDAGOGY.md, QUALITY_STANDARDS.md y las reglas de las secciones 6–7 del protocolo de finalización (Kids visual y manipulativo; Engineering sin saltos de fundamentos).

| Lección | Ruta | Criterios cumplidos | Hallazgos | Estado |
|---|---|---|---|---|
| kids-que-es-un-robot v1 | Kids 0 | Misión, manipulación (sentir-pensar-actuar), ordenar, asociar, aplicación real | Revisión del coach pendiente | revision-tecnica |
| kids-circuito-cerrado v1 | Kids 1 | 8 elementos Kids; seguridad (atajo solo en simulador) | Revisión del coach pendiente | revision-tecnica |
| eng-ley-de-ohm v1 | Line 1 / Maze n | Definiciones, fórmulas con origen/variables/validez, ejemplos, errores, código explicado | Revisión del coach pendiente | revision-tecnica |
| led-resistencia (fase 1) | Kids/Line/Maze | Predicción, simulador, reto | Modelo Vf fija declarado | aprobado técnicamente (Codex) |

Reglas automáticas activas (`lib/lessons/validate.ts`): Kids empieza con misión, termina con aplicación real, tiene interactivo y párrafos ≤ 220 caracteres; toda lección tiene comprobación con acierto; fórmulas con variables y validez; código con nota de ejecución.
