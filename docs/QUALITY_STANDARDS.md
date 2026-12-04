# Estándares y puertas de calidad

## Auditoría por tarea
- Requisitos y alcance: verificar cada ID aplicable, cambios explicables, sin regresiones ni trabajo no solicitado.
- UX: navegación real, estados vacíos/carga/error, jerarquía, instrucciones claras por edad, consistencia, contraste y foco visible. Revisar al menos 1440×900 y 390×844; usar Playwright o herramientas disponibles. Sin botones inertes que aparenten estar habilitados. Teclado, labels y alternativas a gráficos.
- Pedagogía: objetivo observable, interacción significativa, reto, feedback, evidencia y corrección técnica; referencias cuando el contenido depende de especificaciones externas. No confundir lectura con dominio.
- Simulación: motor independiente, unidades, límites, modelo explícito y pruebas analíticas. No afirmar precisión no validada. Control de entradas inválidas.
- Ingeniería: lint, typecheck, tests unitarios relevantes, build y e2e de rutas críticas. No ocultar errores ni eliminar tests para aprobar. Registrar comandos, salidas resumidas y pruebas no ejecutadas.
- Seguridad: sin secretos, permisos mínimos, no datos reales de menores en demo, sin ejecución arbitraria en backend, sin despliegue no autorizado. En fases autenticadas, pruebas de acceso cruzado y RLS.

## Criterios de fase 1
1. Instalación reproducible y arranque local documentado.
2. Shell con navegación funcional entre Inicio, Academia, lección, Labs y Coach; tres rutas reconocibles. Módulos futuros correctamente marcados.
3. Una lección real completa de circuito LED adaptada a Kids y nivel técnico, con cálculo correcto, reto y feedback; simulador con reset y advertencia según modelo.
4. Progreso demo derivado de acciones reales y persistencia local documentada; datos de muestra identificados. Sin login de producción.
5. Diseño consistente, responsive, accesible, sin errores de consola en flujos probados.
6. Tests del modelo LED (13.636 mA, 0 mA, entradas inválidas, sobrecorriente), lint, tipos, build y prueba de navegación.
7. Capturas de escritorio/móvil si hay navegador disponible; si no, registrar bloqueo explícito.
8. Informe de Claude revisado independientemente por Codex; pendientes y decisiones para el usuario. No pasar a fase 2 sin aprobación.
