/**
 * api/middleware.js
 * Authorization & Permission Middleware untuk Vercel API
 *
 * Fungsi:
 *   - requireAuth: Verifikasi token JWT
 *   - requireAdmin: Verifikasi role admin
 *   - requireRole: Verifikasi role tertentu
 *   - rateLimit: Rate limiting untuk mencegah abuse
 */

import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

/**
 * Rate limiter sederhana (memory-based)
 * Untuk production, gunakan Redis
 */
const rateLimitStore = new Map();

function initRateLimit(key, limit = 100, windowMs = 60000) {
  const now = Date.now();
  if (!rateLimitStore.has(key)) {
    rateLimitStore.set(key, { count: 0, resetAt: now + windowMs });
  }

  const record = rateLimitStore.get(key);
  if (now > record.resetAt) {
    record.count = 0;
    record.resetAt = now + windowMs;
  }

  record.count++;
  return record.count <= limit;
}

/**
 * Middleware: Require valid JWT token
 */
export function requireAuth(handler) {
  return async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.split(' ')[1];

      if (!token) {
        return res.status(401).json({
          status: 'error',
          message: 'Token tidak ditemukan. Silakan login terlebih dahulu.'
        });
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded.type !== 'access') {
        return res.status(401).json({
          status: 'error',
          message: 'Token tipe tidak valid'
        });
      }

      // Attach user info to request
      req.user = decoded;
      return handler(req, res);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          status: 'error',
          message: 'Token telah expired. Silakan refresh token Anda.'
        });
      }
      return res.status(401).json({
        status: 'error',
        message: 'Token tidak valid'
      });
    }
  };
}

/**
 * Middleware: Require admin role
 */
export function requireAdmin(handler) {
  return requireAuth(async (req, res) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Anda tidak memiliki akses ke resource ini. Admin only.'
      });
    }
    return handler(req, res);
  });
}

/**
 * Middleware: Require specific role(s)
 */
export function requireRole(...allowedRoles) {
  return (handler) => {
    return requireAuth(async (req, res) => {
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          status: 'error',
          message: `Anda tidak memiliki akses. Required roles: ${allowedRoles.join(', ')}`
        });
      }
      return handler(req, res);
    });
  };
}

/**
 * Middleware: Rate limiting
 */
export function withRateLimit(limit = 100, windowMs = 60000) {
  return (handler) => {
    return async (req, res) => {
      const clientIp = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
      const key = `${clientIp}:${req.url}`;

      if (!initRateLimit(key, limit, windowMs)) {
        return res.status(429).json({
          status: 'error',
          message: 'Terlalu banyak request. Silakan coba lagi nanti.'
        });
      }

      return handler(req, res);
    };
  };
}

/**
 * Middleware: Error handling wrapper
 */
export function withErrorHandler(handler) {
  return async (req, res) => {
    try {
      return await handler(req, res);
    } catch (err) {
      console.error('Handler error:', err);
      return res.status(500).json({
        status: 'error',
        message: 'Server error',
        ...(process.env.NODE_ENV === 'development' && { error: err.message })
      });
    }
  };
}

/**
 * Middleware: CORS & Security headers
 */
export function withSecurityHeaders(handler) {
  return async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    return handler(req, res);
  };
}

/**
 * Compose multiple middlewares
 */
export function compose(...middlewares) {
  return (handler) => {
    return middlewares.reduceRight((acc, middleware) => middleware(acc), handler);
  };
}
