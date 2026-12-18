/**
 * Experimentos de predicción diseñados (elemento 7-007). Cada uno declara en `evidence` el cambio
 * que el alumno hace con los controles visibles del simulador y lo que muestra el modelo;
 * tests/unit/experiment-evidence.test.ts lo recalcula.
 */
import type { ExperimentSpec } from "@/lib/curriculum/units";

export const EXPERIMENTS_KIDS: Readonly<Record<string, ExperimentSpec>> = {
  "1.2-006": {
    prompt: "Sin caja, la rueda gira a 6000 vueltas por minuto. Si pones la caja 1:48, gira mucho más lento. ¿Y su fuerza de giro?",
    options: [["mas","Tiene más fuerza"],["menos","Tiene menos fuerza"],["igual","Tiene la misma fuerza"]],
    expected: "mas",
    reveal: "La rueda gira mucho más lento, pero con muchísima más fuerza: más de 30 veces más. La caja cambia rapidez por fuerza: por eso el robot puede mover su peso.",
    evidence: {"to":{"ratio":48},"outputs":{"rpmOut":[6000,125],"tauOut":[0.1,3.36]}},
  },
  "1.3-016": {
    prompt: "Con una resistencia de 10 Ω pasan 300 mA por el LED. Si la cambias por una de 220 Ω, ¿qué pasa con la corriente?",
    options: [["baja","Baja mucho y el LED queda seguro"],["sube","Sube y el LED brilla más"],["igual","No cambia: el LED es el mismo"]],
    expected: "baja",
    reveal: "La corriente baja muchísimo y el LED pasa de «¡Se quema!» a «Seguro». Una resistencia más grande frena más la corriente.",
    evidence: {"to":{"R":220},"outputs":{"I":[300,13.636364],"safe":["¡Se quema!","Seguro"]}},
  },
  "1.4-001": {
    prompt: "La luz de 900 nm es infrarroja: tu ojo no la ve. Si la cambias a 650 nm, una onda más corta, ¿la verás?",
    options: [["si","Sí, se ve roja"],["no","No, sigue siendo invisible"],["azul","Sí, se ve azul"]],
    expected: "si",
    reveal: "A 650 nm la luz ya se ve: es de color rojo. Los sensores de línea usan infrarrojo de unos 950 nm: por eso no ves su luz, aunque la cámara del celular a veces sí.",
    evidence: {"to":{"nm":650},"outputs":{"name":["infrarrojo","rojo"],"visible":["No","Sí"]}},
  },
  "1.4-004": {
    prompt: "Sobre papel blanco vuelve al sensor el 70 % de la luz. Si lo pones sobre cinta negra, ¿cuánta luz vuelve?",
    options: [["poca","Mucho menos"],["mas","Más, porque el negro brilla"],["igual","La misma"]],
    expected: "poca",
    reveal: "Sobre cinta negra solo vuelve el 11 %: el negro se traga casi toda la luz y la vuelve calor. Por eso una playera negra se calienta más al sol.",
    evidence: {"to":{"rho":0.08},"outputs":{"light":[69.943744,11.112352],"reading":[307,909]}},
  },
  "1.4-008": {
    prompt: "El sensor lee 180 en el piso blanco y 820 en la línea negra. El robot decide con un número que separa los dos: el umbral. Con el umbral en 950, nunca distingue la línea. Si lo bajas a 500, ¿qué pasa?",
    options: [["distingue","Ahora sí distingue la línea"],["nunca","Sigue sin distinguirla"],["siempre","Ve línea en todas partes"]],
    expected: "distingue",
    reveal: "Con 500, el umbral queda entre el blanco (180) y el negro (820): el robot ya distingue la línea. Un umbral a la mitad aguanta mejor los cambios de luz.",
    evidence: {"to":{"thr":500},"outputs":{"margin":[0,320],"valid":["No: nunca distinguirá","Sí"]}},
  },
  "1.4-013": {
    prompt: "Con pull-up, el botón sin tocar se lee HIGH. Si el robot choca y el botón se presiona, ¿qué lee la placa?",
    options: [["low","LOW"],["high","HIGH"],["azar","Un valor al azar"]],
    expected: "low",
    reveal: "Al presionar, el botón une el pin con tierra y se lee LOW: el robot entiende «¡Choqué!». Con pull-up, presionado es LOW, al revés de lo que muchos esperan.",
    evidence: {"to":{"pressed":1},"outputs":{"level":["HIGH","LOW"],"hit":["Libre","¡Choqué!"]}},
  },
  "1.5-007": {
    prompt: "Con 3 vueltas de la rueda el robot avanza 56.5 cm. ¿Cuánto avanza con 6 vueltas?",
    options: [["doble","El doble"],["igual","Lo mismo"],["mitad","La mitad"]],
    expected: "doble",
    reveal: "Con 6 vueltas avanza 113 cm: el doble. El robot multiplica vueltas por lo que avanza en una vuelta (el contorno de la rueda).",
    evidence: {"to":{"turns":6},"outputs":{"dist":[56.548668,113.097336]}},
  },
  "1.6-001": {
    prompt: "Las dos ruedas van al 50 % y el robot avanza recto. Si bajas la rueda izquierda al 20 %, ¿hacia dónde va?",
    options: [["izq","Hace curva a la izquierda"],["der","Hace curva a la derecha"],["recto","Sigue recto, más lento"]],
    expected: "izq",
    reveal: "Hace curva a la izquierda con un radio de 14 cm. El robot gira hacia el lado de la rueda más lenta.",
    evidence: {"to":{"vl":20},"outputs":{"kind":["avanza recto","curva a la izquierda"],"R":["infinito (recta)",14]}},
  },
  "1.6-004": {
    prompt: "Lazo abierto quiere decir que el robot avanza sin mirar la línea. Así termina a 60 cm del camino. Lazo cerrado quiere decir que mira la línea con su sensor y corrige. ¿Qué pasa entonces?",
    options: [["cerca","Llega mucho más cerca"],["igual","Llega igual de desviado"],["peor","Se desvía más"]],
    expected: "cerca",
    reveal: "Con lazo cerrado llega a menos de medio centímetro del camino. Mirar el sensor mientras avanza le permite corregir los errores que el tiempo no ve.",
    evidence: {"to":{"mode":1},"outputs":{"dev":[59.766394,0.399124],"ok":["No","Sí"]}},
  },
  "1.6-005": {
    prompt: "El sensor izquierdo ve la línea negra. Si el robot sigue adelante, se sale al 31 % del recorrido. ¿Qué pasa si mejor gira a la izquierda?",
    options: [["completa","Da la vuelta completa"],["sale","Se sale igual"],["gira","Gira en círculos"]],
    expected: "completa",
    reveal: "Da la vuelta completa (100 %). Si el sensor izquierdo ve negro, la línea está a la izquierda: el robot gira hacia ella.",
    evidence: {"to":{"rLeft":1},"outputs":{"progress":[30.51349,100],"outcome":["se salió","vuelta completa"]}},
  },
  "1.6-007": {
    prompt: "En el óvalo, el robot se separa de la línea como máximo 0.5 cm. En la pista de curvas cerradas, ¿se separará más o menos?",
    options: [["mas","Más"],["menos","Menos"],["igual","Lo mismo"]],
    expected: "mas",
    reveal: "Se separa hasta 1 cm. En una curva cerrada la línea se escapa más rápido, y el robot tarda en girar para alcanzarla.",
    evidence: {"from":{"track":0},"to":{"track":2},"outputs":{"maxDev":[0.500386,1.018202]}},
  },
  "1.6-008": {
    prompt: "Hay un hueco de 20 cm en la línea. Si el robot va recto solo medio segundo, empieza a buscar en medio del hueco y se pierde. ¿Y si va recto un segundo antes de buscar?",
    options: [["encuentra","Cruza el hueco y encuentra la línea"],["pierde","Se pierde igual"]],
    expected: "encuentra",
    reveal: "Cruza y encuentra la línea. Para cruzar este hueco necesita unos 800 ms (casi un segundo) recto: si busca antes, gira en medio del hueco.",
    evidence: {"to":{"straight":1000},"outputs":{"ok":["Busca antes de tiempo","Reencuentra la línea"]}},
  },
  "1.6-010": {
    prompt: "En 3 vueltas, la más lenta y la más rápida tardan casi lo mismo: solo 0.06 s de diferencia. Si los sensores se equivocan un poquito más seguido, ¿los tiempos saldrán más parecidos o más distintos?",
    options: [["distinto","Más distintos entre sí"],["igual","Exactamente iguales"],["parecido","Más parecidos"]],
    expected: "distinto",
    reveal: "La diferencia sube de 0.06 s a 0.27 s, aunque el robot termina todas las vueltas. Por eso una sola prueba no basta: repites y comparas.",
    evidence: {"from":{"v":50},"to":{"noise":20},"outputs":{"spread":[0.06,0.27],"rate":[100,100]}},
  },
  "1.7-004": {
    prompt: "En la pista en S, tu robot ya gira a la izquierda cuando su sensor izquierdo ve la línea, y recorre el 43 % antes de salirse. Ahora le enseñas a girar a la derecha cuando su sensor derecho ve la línea. ¿Qué crees que pase?",
    options: [["completa","Completa la pista"],["peor","Se sale antes"],["igual","Llega igual de lejos"]],
    expected: "completa",
    reveal: "Ahora completa la pista (100 %). Cambiar una sola regla a la vez y probar te dice qué arregló cada cambio.",
    evidence: {"from":{"rLeft":1},"to":{"rRight":2},"outputs":{"progress":[42.501023,100],"outcome":["se salió","vuelta completa"]}},
  },
  "1.7-005": {
    prompt: "Tu robot da la vuelta completa a 60 cm/s. Quieres ganarle al reloj y subes la velocidad en recta a 150 cm/s, sin cambiar nada más. ¿Terminará más rápido?",
    options: [["derrapa","No: derrapa en una curva"],["rapido","Sí, mucho más rápido"],["igual","Tarda lo mismo"]],
    expected: "derrapa",
    reveal: "El resultado es «derrapó». Una mejora solo cuenta si el robot sigue terminando: sube la velocidad poco a poco y prueba cada vez.",
    evidence: {"to":{"vmax":150},"outputs":{"outcome":["vuelta completa","derrapó"]}},
  },
};
