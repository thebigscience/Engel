# Manual del coach

| Campo | Valor |
|---|---|
| Fecha | 2026-12-05 |
| Versión de la aplicación | 0.1.0 (rama `main`, después del commit `a9696aa`) |
| Alcance | Preparar equipos, dar seguimiento al avance y usar la plataforma en clase. |
| Evidencia | Las políticas de cuentas, equipos, rutas y roles se prueban con `tests/integration/db/rls.test.ts` sobre Postgres embebido. «Mis estudiantes» y «Equipos» se prueban con `tests/unit/coach-service.test.ts` y `tests/e2e/access.spec.ts` (API simulada). El panel de demostración se prueba con `tests/e2e/personas.spec.ts`. |
| Limitaciones | Las cuentas y los equipos reales no se han verificado contra un proyecto Supabase real: faltan aplicar dos migraciones y configurar la clave secreta del servidor (F2-AUTH no está en VERIFIED). Comentar evidencias de alumnos no está disponible. El nivel de dominio del panel de demostración es una propuesta. |

## 1. Dos modos de trabajo

**Sin cuenta en línea (modo local)**

- Cada alumno avanza en su navegador, separado por perfil.
- No hay panel con equipos reales: la página **Panel del coach** lo indica.
- **Ver el panel con datos de demostración** muestra cómo se ve un equipo. Los alumnos de ese panel (K-01, L-02, …) son seudónimos inventados.

**Con cuenta en línea**

- La administración autoriza tu correo (ver el manual de administración). Nadie más puede volverse coach, y el rol no se elige desde la aplicación.
- Activa tu cuenta en `/ingresar/coach` → **Activar una cuenta autorizada**: escribe tu correo y una contraseña, y abre el enlace de verificación que llega a tu correo.
- Después entras en **Ingresar → Soy coach** con correo y contraseña. Si la olvidas, usa **Olvidé mi contraseña**.

## 2. Preparar el aula en modo local

1. **Un perfil por alumno** en cada computadora compartida.
   - En **Mi cuenta → ¿Quién está aprendiendo?**, cada alumno usa **Agregar perfil** con un alias, no con su nombre completo.
   - El avance de un perfil no se ve desde otro.
2. **Elegir la ruta.** Indica a cada grupo qué ruta usar desde **Modo demostración**: Kids (primaria), Line o Maze.
3. **Cambiar de computadora.** Si un alumno cambia de equipo:
   1. En la computadora anterior, pulsa **Descargar mis datos** (en **Mi cuenta**).
   2. En la nueva, usa **Importar desde un archivo** en su perfil.
4. **Al final del ciclo**, cada alumno puede usar **Borrar mis datos** en su perfil. Así no quedan datos en computadoras compartidas.

## 3. Estudiantes y equipos con cuenta en línea

Los estudiantes no se registran solos ni necesitan correo. Tú creas sus cuentas.

### Crear estudiantes

En **Mis estudiantes** (`/coach/estudiantes`):

- **Uno por uno:** **Agregar estudiante**. Escribe nombre y apellidos, el nivel educativo, el equipo (opcional) y las rutas: RoboLine Kids, Rescue Line o Rescue Maze. El usuario se sugiere solo (`nombre.apellido`); la contraseña la escribes tú o se genera (`palabra-palabra-palabra-NN`).
- **Varios a la vez:** **Importar lista**. Pega una tabla o sube un CSV con las columnas `nombre`, `apellidos`, `usuario`, `nivel` y `rutas` (solo `nombre` es obligatoria; **Descargar plantilla** te da el formato). Elige rutas y equipo comunes, revisa la tabla y confirma. La revisión marca usuarios repetidos y posibles duplicados antes de crear nada; al terminar ves qué cuentas se crearon y cuáles no.
- Al crear, aparecen las **fichas de acceso** con nombre, ruta, usuario, contraseña inicial, la dirección de ingreso y un QR que abre la página de ingreso (el QR no contiene la contraseña). **Imprímelas o guárdalas como PDF en ese momento**: las contraseñas no se guardan y no se pueden volver a ver.

### Administrar una cuenta

Abre a un estudiante en la tabla:

- **Datos:** nombre, apellidos, nivel y equipo.
- **Acceso:** rutas, **Restablecer contraseña** (muestra una ficha nueva), **Suspender**, **Reactivar** y **Archivar**. Suspender bloquea el ingreso sin borrar nada.
- **Contenido:** habilita unidades, especializaciones o lecciones fuera de sus rutas.
- **Progreso:** lecciones, aciertos e intentos.
- **Eliminar definitivamente** borra la cuenta con su avance, intentos, proyectos y evidencias. Pide escribir el usuario para confirmar y no se puede deshacer.

Si cambias las rutas, el avance anterior se conserva: vuelve a estar disponible si devuelves la ruta.

### Equipos

En **Equipos** (`/coach/equipos`): crea un equipo con nombre, categoría y temporada; agrega estudiantes en bloque y habilita contenido adicional para todo el equipo. Solo ves y editas tus equipos y tus estudiantes.

### Cómo entra el estudiante

En **Ingresar → Soy estudiante** escribe su usuario y su contraseña y pulsa **Entrar**. Llega directo a su ruta (Kids con Engel; Line y Maze con Axel). Si tiene varias rutas, elige entre ellas. Si olvida la contraseña, restablécela tú.

### Asignar lecciones

En **Asignaciones**:

1. Elige una **Lección** de la ruta del equipo.
2. Pulsa **Asignar al equipo**.
3. Para retirar una asignación, pulsa **Quitar**.

### Revisar el avance

- La tabla de progreso muestra el estado de cada lección por alumno y sus aciertos.
- **Descargar CSV** guarda la tabla para tu registro.
  - Contiene los nombres visibles de los alumnos: guárdalo según la política de datos de la academia.

## 4. Cómo leer el avance

- El dominio se basa en evidencias: retos resueltos y ejercicios revisados. No cuenta los clics ni el tiempo.
- La escala del panel de demostración es una propuesta para ajustar contigo:
  - sin evidencia;
  - en práctica;
  - resuelto;
  - dominio.

  El umbral de 80 % es configurable.
- Cada concepto tiene un ejemplo resuelto, un simulador o una justificación de por qué no aplica, y errores frecuentes. Las lecciones Kids usan un ejemplo breve en el robot en lugar del ejemplo de 13 partes.
- Ningún contenido ha pasado todavía por la revisión de un docente o especialista: la validación humana está en 0 de 399. Si encuentras un error, regístralo (sección 6).

## 5. Seguridad en las prácticas físicas

- Los laboratorios son modelos con supuestos declarados. Antes de conectar una pieza real, consulten juntos el **Atlas de componentes** y la hoja de datos de esa pieza.
- Revisa el cableado antes de cargar a una placa un programa descargado (`.ino` o `.py`).
- El monitor serie de la plataforma simula el programa: no prueba el circuito.
- Las baterías LiPo se cargan y guardan con supervisión de un adulto.
- Las reglas oficiales vigentes fijan las medidas de pista, las baldosas y las letras de las víctimas. Los ejemplos de la plataforma los marcan como hipotéticos.

## 6. Reportar un problema de contenido

Anota:

- la lección y la pantalla;
- qué dice la plataforma;
- qué esperabas;
- la fuente que lo respalda (hoja de datos, libro, reglas).

Envíalo a la administración. Una revisión hecha por ti se registra en `content/curriculum/reviews.ts` solo si de verdad ocurrió, con tu nombre y la fecha.
