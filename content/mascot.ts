/**
 * Identidad de la mascota educativa.
 *
 * El propietario definió a Engel (un personaje inspirado en un ajolote) como posible identidad
 * de la plataforma, pero sus recursos aprobados todavía no están en el repositorio. Mientras
 * tanto se usa Chispa como mascota PROVISIONAL a través de esta capa: ningún componente dibuja
 * la mascota directamente, todos usan `<Mascot mood=…>`. Cuando lleguen los recursos de Engel
 * basta con añadir su dibujo en features/mascot y cambiar `ACTIVE_MASCOT`.
 *
 * La mascota acompaña al alumno; NO es el robot que el alumno construye en «Mi robot».
 */
export type MascotMood =
  | "saludo"
  | "curiosidad"
  | "concentracion"
  | "explicacion"
  | "descubrimiento"
  | "pensamiento"
  | "duda"
  | "ayuda"
  | "error"
  | "celebracion"
  | "experimento"
  | "construccion";

export const MASCOT_MOODS: readonly MascotMood[] = [
  "saludo",
  "curiosidad",
  "concentracion",
  "explicacion",
  "descubrimiento",
  "pensamiento",
  "duda",
  "ayuda",
  "error",
  "celebracion",
  "experimento",
  "construccion",
];

export interface MascotIdentity {
  id: "chispa" | "engel";
  name: string;
  status: "provisional" | "aprobada";
  note: string;
}

export const MASCOTS: Record<MascotIdentity["id"], MascotIdentity> = {
  chispa: {
    id: "chispa",
    name: "Chispa",
    status: "provisional",
    note: "Mascota provisional mientras se incorporan los recursos aprobados de Engel.",
  },
  engel: {
    id: "engel",
    name: "Engel",
    status: "provisional",
    note: "Identidad definida por el propietario; sin recursos gráficos aprobados en el repositorio todavía.",
  },
};

export const ACTIVE_MASCOT: MascotIdentity = MASCOTS.chispa;

/** Texto accesible de cada estado, para lectores de pantalla. */
export const MOOD_LABEL: Record<MascotMood, string> = {
  saludo: "saluda",
  curiosidad: "mira con curiosidad",
  concentracion: "se concentra",
  explicacion: "explica",
  descubrimiento: "descubre algo",
  pensamiento: "piensa",
  duda: "tiene una duda",
  ayuda: "te ofrece ayuda",
  error: "encontró un error que se puede arreglar",
  celebracion: "celebra",
  experimento: "experimenta",
  construccion: "construye",
};
