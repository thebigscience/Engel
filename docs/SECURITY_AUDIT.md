# Auditoría de seguridad y privacidad

Plataforma para menores: negar por defecto, minimizar datos, nada de secretos en el cliente.

| Área | Estado | Evidencia / pendiente |
|---|---|---|
| Secretos en el repositorio | OK | `.env*` ignorado salvo `.env.example` sin valores; revisado antes del commit base |
| Datos de menores | OK (fase actual) | Sin cuentas; progreso solo en el navegador; datos del coach sintéticos y marcados como demo |
| Texto libre en eventos | OK | `events.ts` guarda solo la longitud de respuestas abiertas |
| RLS y autorización | Pendiente | F2-RLS |
| Ejecución de código del alumno | No existe todavía | Cualquier ejecución futura debe ir aislada (worker sin red) |
| Tutor IA | No existe | Sin clave configurada; no se simula |
| Enlaces externos | OK | La biblioteca enlaza a hojas de datos con `target="_blank"` y `rel="noopener noreferrer"`; no se carga ningún recurso externo |
| Constructor de robots | OK | Diseños solo en localStorage, validados al leer (datos dañados se descartan con aviso); sin datos personales; el CSV se genera en el navegador con `Blob`, sin servidor ni red |
| Storage de evidencias | Pendiente | F2-EVIDENCE: bucket privado, URLs firmadas |
