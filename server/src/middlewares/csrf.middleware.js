import { isOriginAllowed } from '../config/origins.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Custom-header CSRF protection for cookie-authenticated API endpoints.
 * Cross-origin HTML forms or simple requests cannot attach X-Requested-With.
 */
export function requireCsrfHeader(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const requestedWith = req.get('X-Requested-With');
  if (requestedWith !== 'XMLHttpRequest') {
    return res.status(403).json({
      success: false,
      message: 'CSRF validation failed: missing X-Requested-With header.',
    });
  }

  const origin = req.get('Origin');
  if (origin && !isOriginAllowed(origin)) {
    return res.status(403).json({
      success: false,
      message: 'CSRF validation failed: origin mismatch.',
    });
  }

  return next();
}
