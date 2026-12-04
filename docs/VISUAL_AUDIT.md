# Auditoría visual

Se revisan capturas reales (`docs/evidencia/`) en 1440×900 y 390×844. Cada hallazgo indica pantalla, problema, corrección y verificación.

| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Lección Engineering, móvil | Página de 1 526 px de ancho por lista de pasos | `min-width: 0` y `position: relative` en la lista | e2e sin scroll horizontal |
| 2026-12-04 | Misión Kids | Estaciones bloqueadas translúcidas | Estaciones opacas con color propio | Captura de cerca |
| 2026-12-04 | Circuito Kids | Interruptor ilegible, LED ambiguo | Interruptor grande, LED redibujado, nombres de piezas | Captura de cerca |

Pendiente: auditoría automática de accesibilidad (axe), revisión del modo oscuro en pantallas de fase 1.1, tableta 768 px.


| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Arena Kids, oscuro | Texto blanco sobre colores claros del tema oscuro | Colores fijos de bloque con contraste ≥ 4.5:1 | Captura en navegador |
| 2026-12-04 | Arena Kids, oscuro | Tablero invertido (muros claros) | Tapete fijo: muro #334155, piso #f8fafc | Captura en navegador |
| 2026-12-04 | Arena Line, móvil | El resultado tapaba la pista | Resultado bajo el lienzo en ≤ 640 px | `mobile-chromium-arena-linea.png` |
| 2026-12-04 | Gráficas de telemetría | Marcas del eje ilegibles y unidad encimada | Marcas de 13 px; unidad en el título | Captura en navegador |
