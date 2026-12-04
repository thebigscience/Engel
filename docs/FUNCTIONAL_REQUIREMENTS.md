# Requisitos funcionales y criterios de aceptación

| ID | Requisito | Evidencia de aceptación |
|---|---|---|
| FR-01 | Shell responsive, rutas por perfil | Navegación real, URL válida, teclado y móvil; fase 1 demo |
| FR-02 | Inicio alumno con siguiente misión y progreso | CTA abre lección adecuada; avance cambia a partir de evidencia |
| FR-03 | Academia jerárquica | Rutas Kids/Line/Maze distinguibles, unidades y prerrequisitos; contenido versionado |
| FR-04 | Lección interactiva | Objetivo, pasos, recurso funcional, reto, feedback y reanudación |
| FR-05 | LED didáctico | Controles V/R, cálculo unidades, advertencia y reset; pruebas de modelo |
| FR-06 | Labs | Catálogo de recursos con estados disponibles; simulación funcional donde se indique |
| FR-07 | Coach | Vista por equipo, tareas y evidencia; fase 1 datos demo, fase 2 datos autorizados |
| FR-08 | Auth y roles | Sesión real, acceso cruzado denegado por servidor y RLS; fase 2 |
| FR-09 | Asignaciones | Coach asigna y alumno autorizado ve; fechas y estados persistentes |
| FR-10 | Persistencia | Intentos y progreso sobreviven recarga e inicio de sesión; distinguir demo/local de remoto |
| FR-11 | Coding Lab | Bloques ejecutables en entorno educativo, editor, errores reales y tests |
| FR-12 | Mechanics | Parámetros con unidades, visualización y resultados reproducibles |
| FR-13 | Robot Builder | Montaje modular, BOM y guía de pruebas; progreso por etapas |
| FR-14 | Arena | Escenario, ejecución/pausa/reset, telemetría y resultado reproducible |
| FR-15 | Biblioteca | Fichas buscables, pinouts verificados, referencias y límites |
| FR-16 | Portafolio | Proyectos, artefactos privados, bitácoras y revisión |
| FR-17 | Tutor IA | Pistas graduadas, no dar solución automáticamente, privacidad y límites |
| FR-18 | Seguimiento | Métricas derivadas de evidencias, filtros y accesibilidad |

Fase 1 incluye FR-01 a FR-07 en alcance demo acotado, con una lección completa y simulador LED reales. No exige implementar la plataforma completa. No se confunden fixtures con datos de alumnos ni pantallas conceptuales con funcionalidades listas. Fases siguientes según MASTER_PLAN.

## Historias esenciales
Como alumno Kids, puedo encontrar la siguiente misión sin leer un menú técnico complejo. Como alumno Line, puedo variar resistencia/voltaje, predecir y comprobar resultado. Como alumno Maze, puedo consultar una ruta avanzada aunque todavía no se hayan liberado sus módulos. Como coach, puedo identificar qué representa el progreso y qué es demo. Como usuario de móvil, puedo leer y responder sin scroll horizontal general. Como usuario de teclado, puedo usar controles y recibir feedback sin ratón.
