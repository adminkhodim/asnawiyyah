/**
 * api/redis-ratelimit.js
 * Distributed rate limiting menggunakan Upstash Redis
 *
 * Mencegah:
 *   - DoS attacks
 *   - Brute force pada auth endpoints
 *   - API abuse
 *
 * Setup:
 *   1. Create Upstash Redis: https://upstash.com
 *   2. Set UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN di .env
 */

import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN
});

/**
 * Rate limit middleware
 * Usage: withRateLimit(limit, windowSeconds)(handler)
 *
 * Example:
 *   export default withRateLimit(100, 60)(myHandler);
 *   // Max 100 requests per 60 seconds per IP
 */
export function withRateLimit(limit, windowSeconds) {
  return (handler) => {
    return async (req, res) => {
      try {
        // Get client IP
        const ip = req.headers['x-forwarded-for']?.split(',')[0] ||
                   req.socket?.remoteAddress ||
                   'unknown';

        const key = `ratelimit:${ip}:${req.url}`;

        // Get current count from Redis
        const current = await redis.incr(key);

        // If first request in window, set expiry
        if (current === 1) {
          await redis.expire(key, windowSeconds);
        }

        // Add rate limit headers
        res.setHeader('X-RateLimit-Limit', limit);
        res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - current));
        res.setHeader('X-RateLimit-Reset', new Date(Date.now() + windowSeconds * 1000).toISOString());

        // Check if rate limit exceeded
        if (current > limit) {
          return res.status(429).json({
            status: 'error',
            message: 'Terlalu banyak request. Coba lagi nanti.',
            retryAfter: windowSeconds
          });
        }

        return handler(req, res);
      } catch (err) {
        console.error('Rate limit middleware error:', err.message);
        // If Redis fails, let request through (graceful degradation)
        return handler(req, res);
      }
    };
  };
}

/**
 * Rate limit configurations per endpoint
 */
export const RATE_LIMIT_CONFIG = {
  // Public endpoints - more generous
  public: {
    limit: 100,
    windowSeconds: 3600  // 100 requests per hour
  },
  ppdb: {
    limit: 10,
    windowSeconds: 3600  // 10 submissions per hour per IP
  },

  // Auth endpoints - strict
  auth: {
    limit: 10,
    windowSeconds: 60    // 10 attempts per minute
  },
  login: {
    limit: 5,
    windowSeconds: 300   // 5 attempts per 5 minutes
  },

  // Admin endpoints - moderate
  admin: {
    limit: 50,
    windowSeconds: 3600  // 50 requests per hour
  }
};

/**
 * Check rate limit for key (useful for custom logic)
 */
export async function checkRateLimit(key, limit, windowSeconds) {
  try {
    const current = await redis.get(key);
    return {
      allowed: (current || 0) < limit,
      current: current || 0,
      limit
    };
  } catch (err) {
    console.warn('Redis check failed, allowing request:', err.message);
    return { allowed: true };
  }
}

/**
 * Reset rate limit for key (admin only)
 */
export async function resetRateLimit(key) {
  try {
    await redis.del(key);
    return { status: 'success' };
  } catch (err) {
    console.error('Failed to reset rate limit:', err.message);
    return { status: 'error', message: err.message };
  }
}

export default {
  withRateLimit,
  RATE_LIMIT_CONFIG,
  checkRateLimit,
  resetRateLimit
};
