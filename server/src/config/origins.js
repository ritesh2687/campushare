const DEFAULT_PRODUCTION_CLIENT = 'https://client-nine-nu-73.vercel.app';
const DEFAULT_DEV_CLIENT = 'http://localhost:5173';

export function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '');
}

export function getAllowedOrigins() {
  const configured = String(process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  const origins = new Set([
    ...configured,
    DEFAULT_PRODUCTION_CLIENT,
    DEFAULT_DEV_CLIENT,
  ]);

  return origins;
}

export function isOriginAllowed(origin) {
  if (!origin) return true;
  return getAllowedOrigins().has(normalizeOrigin(origin));
}
