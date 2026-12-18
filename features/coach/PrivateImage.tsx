/**
 * Imagen de un archivo privado servida con una URL firmada y temporal. Va en <img> a propósito: el
 * optimizador de Next la descargaría y guardaría en la caché del servidor, fuera del control de RLS.
 */
export function PrivateImage({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- ver el comentario del componente
  return <img src={src} alt={alt} loading="lazy" />;
}
