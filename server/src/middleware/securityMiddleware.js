const IS_PROD = process.env.NODE_ENV === 'production';

/**
 * Applies defensive HTTP security headers on every API response.
 */
const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (IS_PROD) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
};

/**
 * Configures CORS origin checking using CORS_ORIGIN / CLIENT_URL / RENDER_EXTERNAL_URL
 * plus automatic same-origin support in production (for single-URL hosting).
 */
const getCorsOptions = () => {
  const configuredOrigins = [
    process.env.CORS_ORIGIN,
    process.env.CLIENT_URL,
    process.env.RENDER_EXTERNAL_URL
  ]
    .filter(Boolean)
    .flatMap((entry) => entry.split(',').map((item) => item.trim()).filter(Boolean));

  const allowedSet = new Set(configuredOrigins);

  return (req, callback) => {
    const originHeader = req.get('origin');

    // Allow server-to-server / no-Origin requests
    if (!originHeader) {
      return callback(null, { origin: true, credentials: true });
    }

    // In local dev without explicit origins configured, allow dev origin
    if (!IS_PROD && allowedSet.size === 0) {
      return callback(null, { origin: true, credentials: true });
    }

    if (allowedSet.has(originHeader)) {
      return callback(null, { origin: true, credentials: true });
    }

    // Allow same-origin requests on single-URL deployments (e.g. Render Web Service serving client/dist)
    try {
      const parsedOrigin = new URL(originHeader);
      const reqHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
      if (reqHost && parsedOrigin.host === reqHost && (!IS_PROD || parsedOrigin.protocol === 'https:')) {
        return callback(null, { origin: true, credentials: true });
      }
    } catch (_err) {
      // Fall through to reject malformed Origin
    }

    return callback(null, { origin: false });
  };
};

/**
 * Lightweight in-memory fixed-window IP rate limiter for authentication endpoints.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = IS_PROD ? 25 : 500,
  message = 'Too many attempts. Please wait a few minutes and try again.'
} = {}) => {
  const hits = new Map();

  // Periodically prune expired windows so memory remains bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) hits.delete(key);
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (cleanupTimer.unref) cleanupTimer.unref();

  return (req, res, next) => {
    const now = Date.now();
    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    let entry = hits.get(clientIp);

    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(clientIp, entry);
    }

    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: message });
    }

    next();
  };
};

module.exports = {
  securityHeaders,
  getCorsOptions,
  createRateLimiter
};
