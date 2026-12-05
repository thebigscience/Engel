/**
 * Script previo a la hidratación de la experiencia. Vive fuera de lib/experience («use client»)
 * para que el layout del servidor reciba el texto del script y no una referencia de cliente.
 *
 * Caso que cubre: «/» sin `?ruta=`. El servidor no puede saber la ruta guardada en este
 * navegador y dibuja la ruta por omisión (Line). Si la guardada es otra, se reemplaza la URL
 * antes de pintar, sin mostrar un shell que luego cambia (SCA-34).
 */
export const EXPERIENCE_KEY = "robotics-academy:experience:v1";

export const EXPERIENCE_INIT_SCRIPT = `try{if(location.pathname==="/"&&!new URLSearchParams(location.search).get("ruta")){var r=localStorage.getItem(${JSON.stringify(EXPERIENCE_KEY)});if(r==="kids"||r==="maze")location.replace("/?ruta="+r)}}catch(e){}`;
