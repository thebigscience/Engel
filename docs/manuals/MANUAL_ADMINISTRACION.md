# Manual de administración

| Campo | Valor |
|---|---|
| Fecha | 2026-12-05 |
| Versión de la aplicación | 0.1.0 (rama `main`, después del commit `a9696aa`) |
| Alcance | Instalar, verificar y operar la plataforma en un equipo de la academia; activar las cuentas en línea; manejar datos de alumnos. |
| Evidencia | `README.md` (inicio local), `docs/SUPABASE_SETUP.md` (cuentas), `docs/TEST_REPORT.md` (últimos resultados), `docs/SECURITY_AUDIT.md` (controles) |
| Limitaciones | No hay despliegue público autorizado. La configuración de Supabase está probada en Postgres embebido, no en un proyecto real. No hay copias de seguridad automáticas del avance local. |

## 1. Requisitos

- Windows, macOS o Linux.
- Node.js 24 y npm.
- Acceso al registro npm para la primera instalación.
- Chrome o Chromium, solo para las pruebas de extremo a extremo.

## 2. Instalar y ejecutar en un equipo

Desde la carpeta del proyecto:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run start -- --hostname 127.0.0.1 --port 3000
```

- Abre `http://127.0.0.1:3000` en el mismo equipo.
- Para desarrollo, usa `npm.cmd run dev` en lugar de `build` y `start`.
- Para detener el servidor, pulsa `Ctrl+C`.
- Sin variables de entorno, la aplicación funciona en modo local: el avance se guarda en el navegador.

**Servir la aplicación a otras computadoras de la red** (con `--hostname 0.0.0.0`) es una decisión de la academia:

- La aplicación no tiene autenticación en modo local.
- Antes de hacerlo, revisa `docs/SECURITY_AUDIT.md`.

## 3. Verificar una instalación

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm.cmd run test:e2e
```

- Las pruebas de extremo a extremo usan el puerto que indique `PORT` (3000 si no se indica).
- Los resultados de referencia están en `docs/TEST_REPORT.md`. Una diferencia en el número de pruebas que pasan es motivo para no actualizar.

## 4. Activar las cuentas en línea (Supabase)

Requiere la autorización del responsable de la academia: es un servicio externo y guarda datos de menores. Sigue `docs/SUPABASE_SETUP.md`. En resumen:

1. **Crear el proyecto.**
   - Elige una región cercana.
   - Deja solo el acceso por correo, con confirmación.
   - Agrega la URL del sitio.
2. **Aplicar las migraciones** de `supabase/migrations/` en orden.
3. **Crear `.env.local`** con:
   - `NEXT_PUBLIC_SUPABASE_URL`;
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`, con la clave **publicable** (anon).

   Nunca pongas en la aplicación web la clave secreta ni la *service role key*. Las variables `NEXT_PUBLIC_*` se envían al navegador.
4. **Reconstruir** con `npm.cmd run build`. Las variables públicas se fijan al compilar.
5. **Nombrar coaches.**
   - El registro crea siempre un alumno.
   - Para nombrar un coach, ejecuta como propietario del proyecto: `update public.profiles set role = 'coach' where id = '<uuid>';`
6. **Verificar en el proyecto real**:
   - cada alumno ve solo su equipo;
   - un coach no ve otros equipos;
   - un alumno no puede cambiar su rol.

   Registra el resultado en `docs/TEST_REPORT.md`. Solo entonces F2-AUTH pasa a VERIFIED.

**Si una clave secreta llegó a un archivo del repositorio** (por ejemplo, `.env.example`):

1. Bórrala del archivo.
2. Rótala en el panel de Supabase.
3. Confirma que no se publicó en ningún commit.

## 5. Datos de los alumnos

- **Qué se guarda.**
  - En modo local: avance, intentos, bitácora y ajustes, en el navegador de cada equipo, separados por perfil.
  - Con cuenta: nombre visible, banda de edad opcional y avance.
  - Las respuestas abiertas no salen del dispositivo.
- **Cuentas de menores.** Se crean con el correo de un adulto responsable. La política de consentimiento y retención la define la academia antes de usar cuentas reales.
- **Portabilidad y borrado en modo local.**
  - Cada alumno puede descargar, importar y borrar sus datos en **Mi cuenta**.
  - El archivo exportado tiene formato `robotics-academy/datos-del-alumno`, versión 1.
  - Al importar se rechazan las claves de otros perfiles o desconocidas, y los archivos de más de 4 MB o de más de 2000 registros.
- **Borrado con cuenta.** **Borrar mi cuenta y mis datos** elimina perfil, avance, intentos y evidencias.
- **CSV del coach.** Contiene nombres visibles. Trátalo como dato personal.
- **No ejecutar código de alumnos en el servidor.**
  - Los programas de bloques se simulan en el navegador, con límites de pasos y de líneas.
  - Los `.ino` y `.py` descargados se ejecutan solo en equipos y placas supervisados.

## 6. Actualizar

1. Obtén la nueva versión del repositorio privado de la academia.
2. Ejecuta `npm.cmd ci` y la verificación de la sección 3.
3. Si alguna prueba falla, no actualices el equipo de clase. Reporta la falla con la salida del comando.
4. Los formatos de datos llevan versión (`robotics-academy:…:v1`). Un cambio de versión se anuncia en `docs/SESSION_HANDOFF.md`.

## 7. Documentos de referencia

| Tema | Documento |
|---|---|
| Estado de cada funcionalidad | `docs/COMPLETION_MATRIX.md` |
| Últimos resultados de pruebas | `docs/TEST_REPORT.md` |
| Controles de seguridad y hallazgos | `docs/SECURITY_AUDIT.md` |
| Calidad del currículo por concepto | `docs/CURRICULUM_QUALITY_MATRIX.json`, `docs/PEDAGOGICAL_AUDIT.md` |
| Estado de la sesión de desarrollo | `docs/SESSION_HANDOFF.md` |
