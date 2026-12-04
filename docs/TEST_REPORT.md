# Informe de pruebas

Cada ejecución registra comando, fecha, resultado y entorno. Nunca se anota un resultado que no se haya ejecutado.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-04 | `npx vitest run` | 103/103 | Fase 1.1 |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 22/22 | Chrome local; 1440×900 y 390×844; servidor de desarrollo |
| 2026-12-04 | `npm run build` | salida 0 | Next 16; 3 lecciones SSG |

## Cobertura por tipo
- **Unitarias:** modelos de simulación, calificación, progreso, eventos, dominio, validador de contenido, matriz de finalización.
- **Integración de base de datos:** pendiente (F2-SCHEMA).
- **End-to-end:** navegación, lección LED, motor de lecciones (Kids y Engineering), datos dañados.
- **Autorización:** pendiente (F2-RLS).
