# Aprobación de Engel y Axel

Engel acompaña a Kids y Axel a Line y Maze. Las imágenes vienen del kit
`Engel_Kit_Plataforma` y **nadie las ha aprobado todavía**. Esta hoja es para que el
responsable de la marca las revise y deje su decisión. La plataforma no da la marca por aprobada.

## Qué revisar

- `engel-hoja.jpg`: las 44 imágenes fijas de Engel que publica el sitio, sobre fondo claro y oscuro.
- `axel-hoja.jpg`: las 39 de Axel.
- Las animaciones (17, en `public/mascotas/*/animaciones/`) se ven en la página de una lección.
- Lo que se dejó fuera y por qué está en `lib/mascot/assets.generated.ts` (`MASCOT_ASSET_NOTES`):
  recortes cortados, fondos integrados y retratos de referencia.

Para volver a generar las hojas: `node scripts/mascot-sheet.mjs`.

## Calidad de las imágenes

- El kit llega a **384 px** por imagen. No hay versión más grande, y agrandarla con un programa
  inventaría detalle que no está en el dibujo. Por eso el sitio nunca las muestra a más de 172 px
  (nítidas en pantallas de densidad 2x).
- Se limpió lo que se podía sin redibujar: el halo claro del recorte (el color del borde se toma
  del interior), motas sueltas del fondo y trozos de figuras vecinas de la lámina.
- Siguen visibles bordes algo dentados y textura de compresión, sobre todo en fondo oscuro.
  Solo se corrigen con originales mejores.

**Para mejorar la calidad hace falta que el diseñador entregue:** cada imagen en PNG con
transparencia real (no recortada de una lámina) de al menos 1024 px de lado, o el archivo vectorial
(SVG, AI o similar). Con esos archivos, `scripts/mascot-assets.mjs` los procesa igual y el sitio
puede mostrarlos más grandes.

## Decisión

| Punto | Aprobado | Cambios pedidos |
|---|---|---|
| Diseño de Engel (Kids) | ☐ | |
| Diseño de Axel (Line y Maze) | ☐ | |
| Nombres «Engel» y «Axel» | ☐ | |
| Imágenes que se publican (hojas) | ☐ | |
| Imágenes que se excluyeron | ☐ | |
| Uso en la página pública (`/conoce`) | ☐ | |

Nombre y cargo de quien aprueba: ______________________ Fecha: ____________

Al aprobar, registrar la fecha y el nombre en `docs/DEVELOPMENT_LOG.md`. No se marca como aprobado
antes de que esta hoja esté firmada.
