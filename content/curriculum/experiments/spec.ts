/**
 * Experimentos de predicción diseñados (elemento 7-007). Cada uno declara en `evidence` el cambio
 * que el alumno hace con los controles visibles del simulador y lo que muestra el modelo;
 * tests/unit/experiment-evidence.test.ts lo recalcula.
 */
import type { ExperimentSpec } from "@/lib/curriculum/units";

export const EXPERIMENTS_SPEC: Readonly<Record<string, ExperimentSpec>> = {
  "4.1-002": {
    prompt: "Un brazo con 2 articulaciones giratorias y pinza tiene 2 grados de libertad y 3 actuadores. Si le agregas un eje lineal para subir y bajar, ¿qué cambia?",
    options: [["uno","Un grado de libertad y un actuador más"],["dos","Dos grados de libertad más"],["nada","Nada: lineal no cuenta"]],
    expected: "uno",
    reveal: "Tiene 3 grados de libertad y 4 actuadores. Cada articulación independiente, giratoria o lineal, suma un grado de libertad; la pinza agrega un actuador pero no mueve su posición.",
    evidence: {"to":{"pri":1},"outputs":{"dof":[2,3],"act":[3,4]}},
  },
  "4.1-003": {
    prompt: "Con el hombro a 45° y el codo recto, la pinza está en x = 15.6 cm, y = 15.6 cm. Si el codo dobla 90°, ¿dónde queda?",
    options: [["arriba","Casi encima del hombro: x baja mucho"],["igual","En el mismo lugar"],["lejos","Más lejos"]],
    expected: "arriba",
    reveal: "Queda en x = 1.41 cm, y = 15.6 cm. La cinemática directa suma los eslabones con sus ángulos acumulados: el ángulo del codo se mide desde el primer eslabón, no desde el suelo.",
    evidence: {"to":{"q2":90},"outputs":{"x":[15.556349,1.414214],"y":[15.556349,15.556349]}},
  },
  "4.1-006": {
    prompt: "Con poleas de 20 y 60 mm, la salida gira a 200 rpm. Si la polea conducida es de 120 mm, ¿qué pasa?",
    options: [["lenta","Gira a la mitad y la correa debe ser más larga"],["rapida","Gira más rápido"],["igual","Igual: el motor es el mismo"]],
    expected: "lenta",
    reveal: "Gira a 100 rpm (relación 6 :1) y la correa pasa de 369 mm a 481 mm. n₂ = n₁·d₁/d₂: menos velocidad y, sin pérdidas, más par.",
    evidence: {"to":{"d2":120},"outputs":{"n2":[200,100],"ratio":[3,6],"L":[368.997039,480.744819]}},
  },
  "4.1-008": {
    prompt: "Con presión de 1013 hPa, el sensor estima 2 m de altitud. Si llega un frente frío y la presión baja a 1000 hPa sin que el robot se mueva, ¿qué estima?",
    options: [["sube","Que subió unos 100 m"],["igual","La misma altitud"],["baja","Que bajó"]],
    expected: "sube",
    reveal: "Estima 111 m, mientras que el punto de rocío sigue en 14.4 °C. La altitud se calcula desde la presión suponiendo un nivel del mar fijo: el clima la mueve. Para altitudes confiables se calibra con una referencia del día.",
    evidence: {"to":{"P":1000},"outputs":{"Td":[14.39995,14.39995],"alt":[2.081574,110.901045]}},
  },
  "4.1-009": {
    prompt: "La pantalla OLED responde en su dirección con ACK (alguien contestó). Si el cable SDA se suelta, ¿qué responde el bus?",
    options: [["nack","NACK"],["ack","ACK"],["basura","Muestra basura en la pantalla"]],
    expected: "nack",
    reveal: "Responde NACK (nadie en esa dirección). Un NACK significa que nadie contestó en esa dirección: revisa cableado, alimentación y la dirección del dispositivo antes que el programa.",
    evidence: {"to":{"present":0},"outputs":{"ack":["ACK (alguien contestó)","NACK (nadie en esa dirección)"]}},
  },
  "4.1-011": {
    prompt: "A 10 m con una pared, la señal llega a -75 dBm con 15 dB de margen. Con tres paredes, ¿hay enlace?",
    options: [["justo","Sí, pero con poco margen"],["no","No"],["igual","Sí, igual que antes"]],
    expected: "justo",
    reveal: "Llega a -85 dBm con 5 dB de margen: ¿hay enlace? Sí. Cada pared resta potencia; con poco margen, cualquier interferencia corta la conexión.",
    evidence: {"to":{"walls":3},"outputs":{"rssi":[-75,-85],"margin":[15,5],"link":["Sí","Sí"]}},
  },
  "4.1-012": {
    prompt: "Sin paridad, cada byte usa 10 bits y caben 960 B/s. Si agregas un bit de paridad, ¿qué pasa?",
    options: [["menos","Caben menos bytes por segundo"],["mas","Caben más"],["igual","Los mismos"]],
    expected: "menos",
    reveal: "Cada byte usa 11 bits y caben 873 B/s. La paridad detecta un bit cambiado a costa de velocidad; no lo corrige.",
    evidence: {"to":{"parity":1},"outputs":{"bits":[10,11],"rate":[960,872.727273]}},
  },
  "4.1-013": {
    prompt: "Enviando cada 10 s, el sensor manda 8,640 mensajes al día y gasta 39 mAh/día. Si envía cada 60 s, ¿cuánto gasta?",
    options: [["menos","Menos, pero no seis veces menos"],["sexto","Exactamente la sexta parte"],["igual","Lo mismo"]],
    expected: "menos",
    reveal: "Manda 1,440 mensajes y gasta 12 mAh/día. Los envíos bajan seis veces, pero el reposo sigue consumiendo todo el día: por eso la energía no cae en la misma proporción.",
    evidence: {"to":{"period":60},"outputs":{"msgs":[8640,1440],"mAh":[38.918919,11.891892]}},
  },
  "4.1-015": {
    prompt: "Con los dos sensores viendo la línea, la suma ponderada es z = 0 y la neurona decide «girar a la izquierda». Si solo el sensor derecho la ve, ¿qué decide?",
    options: [["der","Girar a la derecha"],["izq","Girar a la izquierda"],["recto","Seguir recto"]],
    expected: "der",
    reveal: "z baja a -2 y decide «girar a la derecha». La neurona multiplica cada entrada por su peso y suma: el peso negativo del sensor derecho empuja la decisión hacia ese lado.",
    evidence: {"from":{"x2":1},"to":{"x1":0},"outputs":{"z":[0,-2],"dec":["girar a la izquierda","girar a la derecha"]}},
  },
  "4.1-016": {
    prompt: "Con clases mezcladas, el clasificador supervisado acierta 76 %. Si las clases están más separadas, ¿qué pasa?",
    options: [["sube","La exactitud sube"],["igual","No cambia"],["baja","Baja"]],
    expected: "sube",
    reveal: "Sube a 93 %. El aprendizaje supervisado aprende de ejemplos con respuesta; lo que puede aprender depende de qué tan separables son las clases con esas características.",
    evidence: {"to":{"sep":0.3},"outputs":{"acc":[76,93]}},
  },
  "4.1-017": {
    prompt: "Sin práctica, la política es «? ? ? ?» y el robot no llega a la meta. Después de 100 episodios, ¿qué pasa?",
    options: [["llega","Aprende a ir a la meta"],["igual","Sigue sin saber"],["azar","Se mueve al azar"]],
    expected: "llega",
    reveal: "La política queda «→ → → →» y el robot llega a la meta. La recompensa de la meta se propaga hacia atrás episodio tras episodio.",
    evidence: {"to":{"episodes":100},"outputs":{"policy":["? ? ? ?","→ → → →"],"goal":["no llega a la meta","llega a la meta"]}},
  },
  "4.1-019": {
    prompt: "Con k = 15 en el modelo del motor, el error contra las mediciones es 29.3 rad/s. Si ajustas k a 10, ¿qué pasa?",
    options: [["mejor","El error baja, pero el modelo todavía no coincide"],["coincide","Ya coincide"],["peor","Empeora"]],
    expected: "mejor",
    reveal: "El error baja a 7.48 rad/s: «El modelo no coincide». Un gemelo digital se ajusta comparándolo con mediciones reales, parámetro por parámetro, hasta que el error es aceptable.",
    evidence: {"to":{"kModel":10},"outputs":{"rms":[29.298128,7.483579],"fit":["El modelo no coincide","El modelo no coincide"]}},
  },
  "4.1-022": {
    prompt: "Con 50 % de reimpresiones por roturas, el robot usa 225 g de plástico al año. Si las piezas no se rompen, ¿cuánto usa?",
    options: [["150","150 g"],["225","Lo mismo"],["75","75 g"]],
    expected: "150",
    reveal: "Usa 150 g. Un diseño más resistente ahorra un tercio del plástico al año; cada pieza rota se vuelve a imprimir y su material se suma.",
    evidence: {"to":{"reprints":0},"outputs":{"plastic":[225,150]}},
  },
};
