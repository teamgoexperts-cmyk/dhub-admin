const PRODUCTION_IMAGE_BASE_URL = 'https://api.doorstephub.com/';

export function getEncodedImageUrl(imagePath) {
  if (!imagePath) return '';

  const rawPath = String(imagePath).trim();
  if (!rawPath) return '';

  if (/^(https?:)?\/\//i.test(rawPath) || /^data:/i.test(rawPath) || /^blob:/i.test(rawPath)) {
    return rawPath;
  }

  const normalizedPath = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const encodedPath = normalizedPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  return `${PRODUCTION_IMAGE_BASE_URL}${encodedPath}`;
}





