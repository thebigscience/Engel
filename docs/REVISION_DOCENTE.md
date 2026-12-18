# Revisión docente del contenido

Hasta hoy ningún docente ha revisado el contenido: la validación humana es 0 de 399 conceptos
(`docs/CURRICULUM_QUALITY_MATRIX.json`). Ninguna prueba automática sustituye esta revisión, y la
plataforma no registra revisiones por su cuenta.

## Qué necesita el responsable del proyecto

1. Aplicar la migración `supabase/migrations/20261218000300_content_reviews.sql`.
2. Dar a cada revisor una cuenta de coach: agregar su correo a la lista de correos autorizados
   (igual que un coach, ver `docs/SUPABASE_SETUP.md`). No hace falta que tenga estudiantes.
3. Repartir las lecciones. Son 123: 34 en Kids, 55 en Line y 47 en Maze (varias están en las dos
   rutas de Engineering y se revisan una sola vez). Una lección de Line o Maze dura de 30 a 60 minutos; una de Kids, de 10 a 24.

## Qué hace cada revisor

1. Entra con su cuenta y abre **Revisión de contenido** (`/coach/revision`).
2. Elige la ruta y una lección sin revisar, y la abre en otra pestaña: la recorre como estudiante,
   respondiendo los ejercicios (también con respuestas incorrectas, para leer la retroalimentación).
3. Llena la lista de comprobación:
   - **Exactitud técnica:** datos, fórmulas y explicaciones correctos.
   - **Adecuada a la edad:** lenguaje y dificultad de la ruta.
   - **Ejercicios:** respuestas y retroalimentación correctas.
   - **Seguridad:** indicaciones correctas y suficientes.
   - **Claridad:** un estudiante la entiende sin que el coach la explique.
4. Elige el veredicto. **Aprobada** solo si cumple toda la lista. Si algo falla, **Necesita
   cambios**, y en las notas escribe qué cambiar y dónde (paso, ejercicio, dato).
5. Guarda. Puede corregir su revisión después; queda una por lección y persona.

Si la lección cambia de versión mayor, las revisiones anteriores dejan de contar y hay que
revisarla otra vez.

## Cómo pasan las revisiones a la matriz de calidad

1. Alguien con cuenta de coach pulsa **Descargar revisiones**. El archivo no incluye nombres ni
   identificadores: solo la lección, la versión, el rol, la fecha, el veredicto, la lista y las notas.
2. El equipo de contenido pega ese arreglo en `LESSON_REVIEWS` de
   `content/curriculum/reviews.ts`, ejecuta `node scripts/quality-matrix.mjs` y hace commit.
   Cada revisión de una lección cuenta para todos los conceptos de esa lección.
3. Las pruebas que hoy exigen 0 revisiones (`tests/unit/quality-matrix.test.ts`) se actualizan
   en ese mismo commit, con las revisiones reales que se registraron.

Las lecciones con cambios pedidos se corrigen, suben de versión y vuelven a revisarse.
