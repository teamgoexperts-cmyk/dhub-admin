/**
 * Vite exposes env vars on import.meta.env (must be prefixed with VITE_).
 * Default API points at production; override VITE_API_BASE_URL when needed.
 */
export function getAdminApiBaseUrl() {
  const fallbackBase = 'https://api.doorstephub.com';
  const raw = String(import.meta.env?.VITE_API_BASE_URL || fallbackBase).trim();
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/** Image/upload CDN; override with VITE_MEDIA_BASE_URL if needed */
export function getMediaBaseUrl() {
  const fallbackBase = 'https://api.doorstephub.com';
  const raw = String(import.meta.env?.VITE_MEDIA_BASE_URL || fallbackBase).trim();
  return raw.endsWith('/') ? raw : `${raw}/`;
}




