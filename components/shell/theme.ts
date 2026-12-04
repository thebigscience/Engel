export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "ra-theme";
export const THEME_EVENT = "ra-theme-change";

/**
 * Se ejecuta en <head> antes del primer pintado para aplicar la preferencia guardada
 * y evitar el destello de tema incorrecto. Sin preferencia, decide el sistema (CSS).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
