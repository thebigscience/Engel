# Configuración de Supabase

Estado: **migraciones y políticas probadas en Postgres embebido (PGlite) con un entorno Supabase simulado. Sin verificar todavía en un proyecto Supabase real.** Crear el proyecto requiere la autorización del responsable (recurso externo, datos de menores).

## 1. Crear el proyecto
1. Crea un proyecto en Supabase. Usa una región cercana a los alumnos.
2. En *Authentication → Providers* deja activo solo *Email*, con confirmación de correo.
3. En *Authentication → URL configuration* agrega la URL del sitio.

## 2. Aplicar migraciones
Con la CLI de Supabase:
```
supabase link --project-ref <ref>
supabase db push
```
Si no usas la CLI, ejecuta en orden en el editor SQL los archivos de `supabase/migrations/`.

## 3. Variables de entorno
Copia `.env.example` a `.env.local` y completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. No uses la *service role key* en la aplicación web.

## 4. Primer administrador y coaches
El registro crea siempre un perfil de alumno; el cliente no puede cambiar su rol. Para nombrar a un coach o administrador, ejecuta en el editor SQL, como propietario del proyecto:
```
update public.profiles set role = 'coach' where id = '<uuid del usuario>';
```

## 5. Verificar
1. Ejecuta `npx vitest run tests/integration`. Comprueba lo mismo que se verificará en el proyecto real.
2. En el proyecto real, crea un coach y dos alumnos en equipos distintos y comprueba:
   - cada alumno ve solo su equipo;
   - el coach no ve alumnos de otros equipos;
   - un alumno no puede cambiar su rol.
3. Registra el resultado en `docs/TEST_REPORT.md` y cambia F2-AUTH a VERIFIED en la matriz.

## Modelo de cuentas para menores
Las cuentas se crean con el correo de un adulto responsable (familia o coach). Solo se guarda un nombre visible, la banda de edad opcional y el avance. El texto de las respuestas abiertas no sale del dispositivo. La política de consentimiento y retención la define el responsable antes de usar la plataforma con alumnos reales.
