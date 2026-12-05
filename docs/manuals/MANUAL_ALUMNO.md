# Manual del alumno

| Campo | Valor |
|---|---|
| Fecha | 2026-12-05 |
| Versión de la aplicación | 0.1.0 (rama `main`, después del commit `a9696aa`) |
| Alcance | Lo que un alumno puede hacer hoy en la aplicación, con y sin cuenta en línea |
| Evidencia | Cada procedimiento indica la prueba automática que lo recorre (`tests/e2e/…`) |
| Limitaciones | Las cuentas en línea dependen de que la administración active Supabase (ver el manual de administración). Sin ellas, todo se guarda en el navegador. No hay tutor automático. |

## 1. Entrar y elegir tu ruta

1. Abre la dirección que te dio tu coach (en un equipo de la academia suele ser `http://127.0.0.1:3000`).
2. La academia tiene tres rutas:
   - **Kids**: primaria.
   - **Rescue Line**: robot seguidor de línea.
   - **Rescue Maze**: robot de laberinto.
3. Sin cuenta, el menú muestra **Modo demostración** con los enlaces Kids, Line, Maze y Coach. Elige tu ruta ahí. La aplicación la recuerda la próxima vez.
4. Con cuenta, ese selector no aparece. La ruta la acuerda tu coach con el equipo.

Prueba: `tests/e2e/navigation.spec.ts`, `tests/e2e/personas.spec.ts`.

## 2. Si compartes la computadora: tu perfil

Cada alumno usa su propio perfil. Así nadie ve ni cambia el avance de otro.

1. Ve a **Mi cuenta** (`/cuenta`), sección **¿Quién está aprendiendo?**
2. Pulsa **Agregar perfil** y escribe un alias. No uses tu nombre completo.
3. Para cambiar de alumno, elige su perfil en la lista. El que está activo dice **En uso**.

Prueba: `tests/e2e/learner-profiles.spec.ts`.

## 3. Estudiar una lección

**Line y Maze**

1. En **Inicio**, pulsa **Continuar lección**. Para elegir otra, ve a **Aprender** y abre la unidad.
2. Cada lección avanza por pantallas: explicación, ejemplo resuelto, simulador, ejercicio, reto y errores frecuentes.
3. Si te atoras, pide una **pista**. Las pistas son graduales: la primera orienta y la última casi resuelve.
4. El avance se guarda solo. Al volver, la lección sigue donde la dejaste. Una lección cuenta como completada cuando terminas su reto.

**Kids**

1. En **Inicio**, pulsa el botón de tu siguiente misión.
2. El mapa de **Misiones** muestra los capítulos. El actual aparece abierto.
3. En **Mi robot** ves las piezas que ganaste, la arena de bloques y tu bitácora.
4. En la **Arena Kids** (`/arena/kids`) puedes guardar tu programa:
   - **Guardar mi programa** descarga los bloques del nivel en un archivo `.json`. El nombre lleva el nivel y la fecha, no tu nombre.
   - **Abrir un programa guardado** lo vuelve a cargar en su nivel, en esta u otra computadora.
   - Un archivo que no guardó la Arena Kids, o que usa bloques que el nivel no tiene, se rechaza con un aviso y no cambia tu programa.

Prueba: `tests/e2e/lesson-engine.spec.ts`, `tests/e2e/led-lesson.spec.ts`, `tests/e2e/kids-lessons.spec.ts`, `tests/e2e/home-progress.spec.ts`, `tests/e2e/arenas.spec.ts`.

## 4. Laboratorio y simuladores

En **Laboratorio** hay tres secciones:

- **Laboratorios virtuales**: electrónica, código y mecánica. Cada uno declara sus unidades, supuestos y límites. Lo que ves es un modelo, no una medición de tu robot.
- **Simuladores de pista**: seguidor de línea y laberinto. El resultado depende de tu controlador.
- **Atlas de componentes**: datos citados de la hoja de cada pieza. Consúltalo antes de conectar una pieza real.

Prueba: `tests/e2e/labs.spec.ts`, `tests/e2e/arenas.spec.ts`, `tests/e2e/library.spec.ts`.

## 5. Programar en bloques, Arduino y Python

1. En el laboratorio de código, arma el programa con bloques. Al lado ves el código Arduino o Python equivalente.
2. **Monitor serie del robot virtual**:
   1. Elige las lecturas de los sensores y la duración.
   2. Pulsa **Ejecutar en el robot virtual**.
   3. El monitor muestra lo que el programa imprimiría, con su hora.
   - Es una ejecución simulada de tus bloques: no se conecta a una placa.
   - Tiene un límite de líneas y de pasos. Si se alcanza, el monitor lo dice.
3. **Guardar tu trabajo**:
   - **Descargar bloques (.json)** guarda el programa para volver a abrirlo con **Abrir bloques**.
   - **Descargar .ino** y **Descargar .py** guardan el código para el IDE de Arduino o para Python.
   - El IDE de Arduino necesita que el archivo `.ino` esté en una carpeta con el mismo nombre.
4. Antes de cargar el código a una placa real, revisa el cableado con tu coach.

Prueba: `tests/e2e/code-lab.spec.ts`.

## 6. Proyectos y bitácora

En **Mis proyectos**:

- **Constructor de robots**: eliges piezas compatibles. Te da la lista de materiales, el cableado y las pruebas por etapa.
- **Pruebas en la arena**: corres tu controlador y comparas la telemetría entre intentos.
- **Bitácora de ingeniería**: anota cada prueba con objetivo, hipótesis, prueba realizada, resultado (con unidades) y mejora siguiente. Luego pulsa **Guardar entrada**.

Prueba: `tests/e2e/robot-builder.spec.ts`, `tests/e2e/arena-lessons.spec.ts`.

## 7. Tus datos

### Sin cuenta

Todo queda en este navegador, separado por perfil. En **Mi cuenta → Tus datos en este navegador** puedes:

- **Descargar mis datos**: guarda un archivo `.json` con el avance del perfil activo. Sirve para llevarlo a otra computadora.
- **Importar desde un archivo**: reemplaza el avance del perfil activo por el del archivo. Primero pide confirmación con **Reemplazar con el archivo**.
  - Solo se aceptan archivos exportados por la academia.
  - Un archivo con datos de otro perfil o con claves desconocidas se rechaza sin tocar nada.
- **Borrar mis datos**: borra el avance del perfil activo después de confirmar. Los demás perfiles y los ajustes del dispositivo no cambian.

Si borras los datos del navegador (historial, cookies y datos de sitios), se pierde el avance. Descárgalo antes.

Prueba: `tests/e2e/local-data.spec.ts`.

### Con cuenta

Solo si la administración la activó. Tu coach crea tu cuenta y te da una ficha con tu usuario y tu contraseña. No necesitas correo.

1. Abre **Ingresar → Soy estudiante** (o escanea el QR de tu ficha).
2. Escribe tu **usuario** y tu **contraseña** y pulsa **Entrar**. Llegas directo a tu ruta; si tienes varias, eliges una.
3. El avance se sincroniza solo. Para forzarlo, usa **Sincronizar ahora** en **Mi cuenta**.
4. Si olvidas tu contraseña, pídele a tu coach que la restablezca.
5. Para salir, pulsa **Salir**.

Tu coach decide tus rutas y tu equipo. Si hay que borrar tu cuenta, lo hace tu coach desde su panel.

Las respuestas abiertas que escribes no salen del dispositivo.

## 8. Ajustes

En **Mi cuenta → Ajustes de la experiencia**:

- **Movimiento**: elige si se reduce. Con movimiento reducido, las simulaciones muestran el resultado sin animar.
- **Sonido**: un tono breve al revisar una respuesta. Está apagado por defecto.

Prueba: `tests/e2e/a11y.spec.ts`.

## 9. Si algo no funciona

| Qué pasa | Qué hacer |
|---|---|
| No aparece mi avance | Revisa que estés en tu perfil, en **Mi cuenta → ¿Quién está aprendiendo?** |
| «Usuario o contraseña incorrectos» | Revisa tu ficha. Si sigue sin entrar, pide a tu coach que restablezca tu contraseña. |
| «Esta cuenta no está activa en este momento» | Habla con tu coach. Tu avance no se perdió. |
| El monitor serie dice que se detuvo | Tu programa llegó al límite de líneas o de pasos, o tiene un ciclo sin espera. Agrega una espera dentro del ciclo. |
| La importación se rechaza | El archivo no fue exportado por la academia o se modificó. Usa el archivo original. |
| «No se abrió…» en la Arena Kids | El archivo no es un programa guardado por la Arena Kids o se modificó. El aviso dice qué falló; usa el archivo original. |
| Dudas de contenido | Pregúntale a tu coach. La aplicación no tiene tutor automático. |
