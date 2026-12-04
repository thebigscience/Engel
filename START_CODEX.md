# Prompt de inicio — pegar en Codex

Autorizo iniciar la Fase 1 de Robotics Academy en este repositorio local. Lee AGENTS.md, CLAUDE.md, README_CONTEXT.md y los documentos de docs/. La visión compartida es nuestra fuente de verdad. No avances a otras fases ni despliegues.

Actúa como director técnico y delega el diseño e implementación a Claude Code CLI. Verifica git status, herramientas y archivos; preserva cambios existentes. Actualiza docs/TASKS.md y docs/DEVELOPMENT_LOG.md. Primero solicita un plan a Claude en modo plan, con alcance de fase 1, diseño premium, estructura, dependencias y criterios de aceptación. Revisa ese plan y pide ajustes si hay desviaciones. Luego delega implementación por tareas con modo de edición autorizado, sin bypass. Comprueba las opciones mediante `claude --help` y permisos de la sesión. Solicita autorización puntual de red cuando sea necesaria, como en la prueba previa; limita cada ejecución y registra errores sin reintentos ilimitados. No desactives mecanismos de seguridad. No uses secretos ni datos de alumnos.

Claude debe implementar una aplicación navegable con Inicio, Academia, tres rutas, lección LED interactiva real, Labs y Coach demo, siguiendo QUALITY_STANDARDS.md. No construir toda la plataforma ni mostrar funciones futuras como terminadas. No crear recursos de Supabase o servicios externos todavía. Usa datos sintéticos y progreso local claramente demo.

Tras la implementación, audita personalmente git diff, corrección del modelo LED, lint, typecheck, pruebas, build, navegación y accesibilidad. Usa navegador/capturas si disponibles. Solicita correcciones concretas a Claude, máximo dos iteraciones por tarea. No declares éxito sin evidencia. Si una dependencia, permiso o prueba bloquea el avance, registra el bloqueo y solicita solo la intervención necesaria.

Al finalizar, entrega informe de requisitos, pruebas ejecutadas y resultados, limitaciones, archivos, instrucciones para iniciar el sitio localmente, URL local real y capturas si disponibles. Detente al cierre de Fase 1 para que yo revise y apruebe. No hagas push ni despliegue sin mi autorización.
