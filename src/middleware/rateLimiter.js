const redis = require('../config/redis');

const WINDOW_SECONDS = parseInt(process.env.RATE_LIMIT_WINDOW_SECONDS || '60', 10);
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '10', 10);

/**
 * Redis-based Token-Bucket / Fixed Window Rate Limiting Middleware.
 * Limits users/IPs to max 10 requests per minute.
 * Sets standard HTTP rate-limiting headers (X-RateLimit-Limit, Remaining, Reset).
 */
async function rateLimiter(req, res, next) {
  // Use authenticated user ID if available, otherwise fall back to client IP
  const identifier = req.user?.id || req.ip || req.headers['x-forwarded-for'] || 'anonymous';
  const key = `ratelimit:${identifier}`;

  try {
    const current = await redis.incr(key);

    // If first request in the window, set the TTL
    if (current === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }

    const ttl = await redis.ttl(key);
    const remaining = Math.max(0, MAX_REQUESTS - current);

    // Set standard rate limit headers
    res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', ttl > 0 ? ttl : WINDOW_SECONDS);

    if (current > MAX_REQUESTS) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Maximum ${MAX_REQUESTS} requests per ${WINDOW_SECONDS} seconds.`,
        retryAfterSeconds: ttl > 0 ? ttl : WINDOW_SECONDS,
      });
    }

    next();
  } catch (err) {
    // Fail-open: If Redis is down, log error and allow request to prevent breaking user flow
    console.error('Rate limiter Redis error (failing open):', err.message);
    next();
  }
}

module.exports = rateLimiter;

