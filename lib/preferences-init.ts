/**
 * Clave y script previo a la hidratación de las preferencias. Vive fuera de lib/preferences
 * («use client») para que el layout del servidor reciba el texto del script y no una
 * referencia de cliente.
 */
export const PREFS_KEY = "robotics-academy:prefs:v1";

/** Aplica el movimiento reducido antes de pintar, sin parpadeo. */
export const PREFS_INIT_SCRIPT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}");if(p.motion==="reducido")document.documentElement.dataset.motion="reduce"}catch(e){}`;
