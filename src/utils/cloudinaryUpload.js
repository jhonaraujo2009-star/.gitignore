import imageCompression from "browser-image-compression";
import { auth } from "../config/firebase";

const UPLOAD_URL = "/api/upload";
const HEALTH_URL = "/api/health";

// Límite máximo de archivo por imagen: 6 MB.
// Si una foto original pesa <= 5.5 MB, se envía directa al servidor para que Sharp (libvips)
// haga UNA sola compresión HD sin doble pérdida. Si supera 5.5 MB, se ajusta suavemente
// antes de subir para nunca superar los 6 MB permitidos.
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
const MAX_DIRECT_UPLOAD_BYTES = 5.5 * 1024 * 1024;

const largeFileFallbackOptions = {
  maxSizeMB: 5.5,
  maxWidthOrHeight: 2200,
  initialQuality: 0.94,
  useWebWorker: true,
};

/**
 * Obtiene el token de sesión de Firebase del Administrador actual.
 */
export const getAdminAuthHeader = async () => {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("🔒 Acceso denegado: Debes iniciar sesión como Administrador.");
  }
  const idToken = await currentUser.getIdToken();
  return { Authorization: `Bearer ${idToken}` };
};

/**
 * Consulta si el servidor local de la PC está encendido y conectado.
 * Retorna true si está online, false si está apagado/desconectado.
 */
export const checkServerHealth = async () => {
  try {
    const res = await fetch(HEALTH_URL, {
      cache: "no-store",
      headers: { pragma: "no-cache" },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data.online === true;
  } catch {
    return false;
  }
};

/**
 * Sube una imagen al servidor local (/api/upload) autenticada con Firebase.
 * Evita la doble compresión en navegador para conservar máxima nitidez HD
 * y deja que Sharp (libvips) en el servidor optimice a WebP HD + miniatura.
 */
export const compressAndUpload = async (file, precheckedAuthHeaders = null) => {
  // 1. Verificar sesión de administrador antes de procesar nada
  const authHeaders = precheckedAuthHeaders || (await getAdminAuthHeader());

  // 2. Pre-verificación solo si no fue validado en lote
  if (!precheckedAuthHeaders) {
    const isOnline = await checkServerHealth();
    if (!isOnline) {
      throw new Error(
        "⚠️ Servidor local apagado: La tienda está en modo Solo Lectura. Enciende tu PC servidor para subir fotos."
      );
    }
  }

  // 3. Enviar el original directo si pesa <= 5.5 MB (cero doble compresión y cero lag).
  //    Si pesa más, ajustarlo suavemente en Web Worker y verificar que no supere 6 MB.
  let fileToSend = file;
  if (file.size > MAX_DIRECT_UPLOAD_BYTES) {
    const resizedBlob = await imageCompression(file, largeFileFallbackOptions);
    fileToSend = new File([resizedBlob], file.name || "imagen.jpg", {
      type: resizedBlob.type || file.type || "image/jpeg",
    });
  }
  if (fileToSend.size > MAX_UPLOAD_BYTES) {
    throw new Error("⚠️ La imagen supera el peso máximo permitido de 6 MB.");
  }

  // 4. Subir al servidor local con token de seguridad Firebase
  const formData = new FormData();
  formData.append("file", fileToSend);

  try {
    const res = await fetch(UPLOAD_URL, {
      method: "POST",
      headers: authHeaders,
      body: formData,
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error("🔒 No autorizado: Tu sesión de administrador expiró. Vuelve a iniciar sesión.");
      }
      if (res.status === 503 || res.status === 502) {
        throw new Error(
          "⚠️ Servidor local apagado: La tienda está en modo Solo Lectura. Enciende tu PC servidor para subir fotos."
        );
      }
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Error al subir imagen al servidor (${res.status})`);
    }

    const data = await res.json();
    return data.url || data.secure_url;
  } catch (err) {
    if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
      throw new Error(
        "⚠️ Servidor local apagado: La tienda está en modo Solo Lectura. Enciende tu PC servidor para subir fotos."
      );
    }
    throw err;
  }
};

/**
 * Sube múltiples imágenes con concurrencia controlada (por defecto 2 a la vez)
 * para evitar congelamientos en el celular/PC y reportar progreso real.
 */
export const compressAndUploadMany = async (
  files,
  { concurrency = 2, onProgress } = {}
) => {
  const list = Array.from(files || []);
  if (!list.length) return [];

  const authHeaders = await getAdminAuthHeader();
  const isOnline = await checkServerHealth();
  if (!isOnline) {
    throw new Error(
      "⚠️ Servidor local apagado: La tienda está en modo Solo Lectura. Enciende tu PC servidor para subir fotos."
    );
  }

  const results = new Array(list.length);
  let nextIndex = 0;
  let completed = 0;

  const worker = async () => {
    while (nextIndex < list.length) {
      const current = nextIndex++;
      const url = await compressAndUpload(list[current], authHeaders);
      results[current] = url;
      completed += 1;
      if (onProgress) onProgress(completed, list.length);
    }
  };

  const workers = Array.from(
    { length: Math.min(concurrency, list.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
};
