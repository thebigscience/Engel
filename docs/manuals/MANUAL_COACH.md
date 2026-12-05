# Manual del coach

| Campo | Valor |
|---|---|
| Fecha | 2026-12-05 |
| Versión de la aplicación | 0.1.0 (rama `main`, después del commit `a9696aa`) |
| Alcance | Preparar equipos, dar seguimiento al avance y usar la plataforma en clase. |
| Evidencia | Las políticas de equipos y roles se prueban con `tests/integration/db` sobre Postgres embebido. El panel de demostración se prueba con `tests/e2e/personas.spec.ts`. |
| Limitaciones | El panel con equipos reales no se ha verificado contra un proyecto Supabase real (F2-AUTH no está en VERIFIED). Comentar evidencias de alumnos no está disponible. El nivel de dominio del panel de demostración es una propuesta. |

## 1. Dos modos de trabajo

**Sin cuenta en línea (modo local)**

- Cada alumno avanza en su navegador, separado por perfil.
- No hay panel con equipos reales: la página **Panel del coach** lo indica.
- **Ver el panel con datos de demostración** muestra cómo se ve un equipo. Los alumnos de ese panel (K-01, L-02, …) son seudónimos inventados.

**Con cuenta en línea**

- La administración activa Supabase y te asigna el rol de coach (ver el manual de administración).
- Hasta que tengas ese rol, el panel dice «Esta cuenta es de alumno».

## 2. Preparar el aula en modo local

1. **Un perfil por alumno** en cada computadora compartida.
   - En **Mi cuenta → ¿Quién está aprendiendo?**, cada alumno usa **Agregar perfil** con un alias, no con su nombre completo.
   - El avance de un perfil no se ve desde otro.
2. **Elegir la ruta.** Indica a cada grupo qué ruta usar desde **Modo demostración**: Kids (primaria), Line o Maze.
3. **Cambiar de computadora.** Si un alumno cambia de equipo:
   1. En la computadora anterior, pulsa **Descargar mis datos** (en **Mi cuenta**).
   2. En la nueva, usa **Importar desde un archivo** en su perfil.
4. **Al final del ciclo**, cada alumno puede usar **Borrar mis datos** en su perfil. Así no quedan datos en computadoras compartidas.

## 3. Equipos con cuenta en línea

### Crear un equipo y sumar alumnos

1. Inicia sesión en **Mi cuenta** y abre **Panel del coach**.
2. Escribe el **Nombre del nuevo equipo**, elige la **Ruta** y pulsa **Crear equipo**.
3. El panel muestra el **Código para unirse**. Compártelo con los alumnos.
4. Cada alumno lo escribe en **Mi cuenta → Código de equipo** y pulsa **Unirme**.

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
