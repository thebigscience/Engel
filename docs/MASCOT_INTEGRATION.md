# Integración de Engel y Axel

**Actualizado:** 2026-12-05 · **Autor:** Claude Code

## Piezas

| Pieza | Archivo | Qué hace |
|---|---|---|
| Preparación de recursos | `scripts/mascot-assets.mjs` | Lee el `manifest.json` del kit, publica solo `primaria/` (Engel) y `secundaria/` (Axel) en `public/mascotas/`, limpia y recorta, descarta duplicados y genera el registro. No modifica el kit. |
| Registro generado | `lib/mascot/assets.generated.ts` | 100 recursos con tamaño, bytes, origen y SHA-256 del original; notas de los 12 duplicados y los 5 excluidos. No se edita a mano. |
| Tipos | `lib/mascot/types.ts` | `MascotCharacter`, `MascotAsset`, `MascotAssetKind`, `MascotAssetNote`. |
| Registro semántico | `lib/mascot/registry.ts` | Elige el recurso de cada estado pedagógico (15) y de cada contexto de robótica (9); resuelve duplicados; textos alternativos. |
| Componente | `features/mascot/LearningMascot.tsx` (+ `learning-mascot.module.css`) | Muestra al personaje con imagen fija, animación opcional, globo y respaldo. |
| Pruebas | `tests/unit/mascot-registry.test.ts` | Archivos existen y pesan lo registrado; rutas solo de primaria y secundaria; cada referencia resuelve; 15 estados por personaje; animaciones < 350 KB y con duración; sin agrandar; duplicados resueltos. |

Para regenerar: `node scripts/mascot-assets.mjs "<ruta>/Engel_Kit_Plataforma"`.

## Reglas del kit respetadas

- **Axel nunca sale de `referencias/alternativa_rosa_secundaria/`.** El script solo publica las variantes `primaria` y `secundaria` del manifest, y una prueba falla si aparece una ruta con «referencia», «alternativa» o «lamina».
- **Las láminas no se usan en la interfaz.** Solo se publican recortes individuales.
- **Recursos excluidos** (defectos que no se corrigen sin redibujar): `primaria/robotica/trabajo_equipo.png` (recorte cortado con texto de la lámina), `primaria/animaciones/celebracion_original.webp` (fondo integrado, sin alfa), `primaria/animaciones/caminar_ciclo.webp` (el movimiento salta), y los dos `avatar/retrato_referencia.jpg` (retrato con fondo).
- **Duplicados exactos:** 12. Por ejemplo, `secundaria/acciones/saludar` es el mismo archivo que `poses/saludando`. Los avatares del kit son copias de expresiones, así que no hay carpeta `avatar/` publicada: el registro resuelve `avatar/alegre` a `expresiones/alegre`.

## API del componente

```tsx
<LearningMascot
  character="engel"            // "engel" | "axel"
  state="hint"                 // uno de los 15 estados
  context="electronica"        // opcional: ilustración temática en lugar del estado
  size="medium"                // small 48 · medium 96 · large 160 · hero 192 · número (máx. 192)
  animated                     // opcional: reproduce la animación del estado, si existe
  cycles={1}                   // ciclos antes de volver a la imagen fija (por omisión 2)
  message="Revisa la polaridad del LED."   // opcional: globo con el nombre del personaje
  label="Engel señala una pista"           // opcional: sin él, la imagen es decorativa (alt="")
  priority                     // carga inmediata si está en la primera pantalla
  layout="row"                 // row (globo a la derecha) · column · stack (globo encima)
/>
```

Quien lo usa puede reducir el tamaño en pantallas pequeñas con `--mascot-size` en su propia clase.

### Estados y recursos

| Estado | Engel (fija / animación) | Axel (fija / animación) |
|---|---|---|
| idle | expresiones/alegre / reposo | expresiones/confiado / reposo |
| greeting | poses/saludando / saludo_ui | poses/saludando / saludo_ui |
| thinking | poses/pensando / pensando | expresiones/pensando / pensando |
| curious | expresiones/curioso | expresiones/curioso |
| explaining | poses/explicando / explicando | poses/explicando / explicando |
| hint | acciones/senalar / idea | acciones/resolver_problema / idea |
| success | acciones/aplaudir / exito | acciones/afirmar / exito |
| celebration | poses/celebrando / celebracion_ui | acciones/celebrar / celebracion_ui |
| retry | expresiones/concentrado | expresiones/decidido |
| error | expresiones/dudoso / error_suave | expresiones/preocupado / error_suave |
| idea | acciones/idea / idea | expresiones/motivado / idea |
| building | robotica/construir | poses/construyendo |
| coding | robotica/programar | poses/programando |
| experimenting | robotica/probar_robot | robotica/simular |
| analyzing | expresiones/concentrado | acciones/analizar_datos |

### Contextos de robótica

| Contexto | Engel | Axel |
|---|---|---|
| electronica | robotica/conectar_electronica | robotica/integrar_electronica |
| mecanica | robotica/montar_mecanica | robotica/construir (= poses/construyendo) |
| programacion | robotica/programar | poses/programando |
| construccion | robotica/construir | poses/construyendo |
| pruebas | robotica/probar_robot | robotica/probar_depurar |
| retos | robotica/resolver_reto | acciones/resolver_problema |
| cad | — (no hay recurso; se usa el estado) | poses/disenando |
| simulacion | — | robotica/simular |
| competencia | — | robotica/competir |

## Dónde aparece cada personaje

| Pantalla | Personaje y estado | Por qué |
|---|---|---|
| Inicio Kids | Engel `greeting` / `explaining` / `success` / `celebration` (hero, saluda una vez) | Anfitriona: dice qué toca |
| Mapa de misiones | Engel `curious` con la pregunta de la estación | Plantea la pregunta |
| Lección Kids: cabecera de paso | Engel según la escena (misión, explorar, predecir, descubrir, explicar…); ausente en probar, construir, programar y resolver | No compite con la actividad |
| Lección Kids: misión | Engel `greeting` con su frase (una sola figura) | Presenta la misión |
| Lección Kids: pista y ayuda | Engel `hint` | Pista |
| Lección Kids: retroalimentación | Engel `success` (animación de 1 ciclo) o `retry` | Acompaña el texto del resultado, que es la señal principal |
| Lección Kids: cierre | Engel `celebration` (2 ciclos) junto al robot del alumno | Logro |
| Mi robot | Engel con contexto mecánica, electrónica y pruebas por etapa; `celebration` al terminar | Presenta cada etapa |
| Inicio Engineering | Axel `greeting`, 56 px, una nota | Explica su papel |
| Laboratorio | Axel `analyzing`, 64 px | Nota de método |
| Mis proyectos | Axel contexto construcción y pruebas | Ilustración temática |
| Lecciones Engineering: pistas | Axel `hint`, 44 px | Diagnóstico |
| Coach | Ninguno | Identidad institucional |

## Lo que no hace

- No es un tutor de inteligencia artificial: los textos de Engel y Axel están escritos en el contenido o en la interfaz.
- No usa animación esquelética: las animaciones son las secuencias WebP del kit recodificadas, más un fundido de entrada en CSS.
- No recupera detalle: los recursos se muestran a 192 px como máximo porque el kit es de 384 px.
- La expresión del personaje nunca es la única señal de acierto o error: siempre va con texto.
