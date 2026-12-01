/**
 * Devuelve la URL de miniatura optimizada (/uploads/thumb_...) para tarjetas,
 * listados y buscador. Conserva URLs externas y parámetros (?v=...) sin alterar.
 */
export function getThumbUrl(url) {
  if (!url || typeof url !== "string") return url;

  const [pathPart, queryPart] = url.split("?");
  if (!pathPart.startsWith("/uploads/")) return url;

  const filename = pathPart.slice("/uploads/".length);
  if (!filename || filename.includes("/") || filename.startsWith("thumb_")) {
    return url;
  }

  const baseName = filename.replace(/\.[^/.]+$/, "");
  const thumbPath = `/uploads/thumb_${baseName}.webp`;
  return queryPart ? `${thumbPath}?${queryPart}` : thumbPath;
}

/**
 * Fallback seguro: si una miniatura fallara (ej. imagen antigua sin caché previa),
 * cambia automáticamente a la imagen HD original sin mostrar imagen rota.
 */
export function handleThumbError(originalUrl) {
  return (e) => {
    const img = e.currentTarget;
    if (!originalUrl || img.dataset.fallbackApplied === "1") return;
    img.dataset.fallbackApplied = "1";
    img.src = originalUrl;
  };
}
