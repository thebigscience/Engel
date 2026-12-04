# Auditoría visual

Se revisan capturas reales (`docs/evidencia/`) en 1440×900 y 390×844. Cada hallazgo indica pantalla, problema, corrección y verificación.

| Fecha | Pantalla | Hallazgo | Corrección | Verificado |
|---|---|---|---|---|
| 2026-12-04 | Lección Engineering, móvil | Página de 1 526 px de ancho por lista de pasos | `min-width: 0` y `position: relative` en la lista | e2e sin scroll horizontal |
| 2026-12-04 | Misión Kids | Estaciones bloqueadas translúcidas | Estaciones opacas con color propio | Captura de cerca |
| 2026-12-04 | Circuito Kids | Interruptor ilegible, LED ambiguo | Interruptor grande, LED redibujado, nombres de piezas | Captura de cerca |

Pendiente: auditoría automática de accesibilidad (axe), revisión del modo oscuro en pantallas de fase 1.1, tableta 768 px.
