/**
 * api/logger.js
 * Structured logging dengan request correlation IDs
 *
 * Fungsi:
 *   - Trace requests across logs
 *   - Non-revealing error messages
 *   - Audit trail untuk security events
 *   - Performance monitoring
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Generate unique request ID untuk correlation
 */
export function generateRequestId() {
  return `req_${uuidv4().replace(/-/g, '').substring(0, 16)}`;
}

/**
 * Log levels
 */
const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  SECURITY: 4
};

const LOG_LEVEL = process.env.LOG_LEVEL || 'INFO';
const CURRENT_LOG_LEVEL = LOG_LEVELS[LOG_LEVEL] || LOG_LEVELS.INFO;

/**
 * Format log message sebagai JSON
 * Production: Structured JSON untuk aggregation
 * Development: Human-readable format
 */
function formatLogMessage(level, message, context = {}) {
  const isDev = process.env.NODE_ENV !== 'production';
  const timestamp = new Date().toISOString();

  const logEntry = {
    timestamp,
    level,
    message,
    ...context
  };

  if (isDev) {
    // Development: pretty-print
    return JSON.stringify(logEntry, null, 2);
  } else {
    // Production: compact JSON (1 line for aggregation tools)
    return JSON.stringify(logEntry);
  }
}

/**
 * Logger class
 */
export class Logger {
  constructor(requestId, endpoint) {
    this.requestId = requestId;
    this.endpoint = endpoint;
    this.startTime = Date.now();
  }

  debug(message, data = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.DEBUG) {
      console.log(formatLogMessage('DEBUG', message, {
        requestId: this.requestId,
        endpoint: this.endpoint,
        ...data
      }));
    }
  }

  info(message, data = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.INFO) {
      console.log(formatLogMessage('INFO', message, {
        requestId: this.requestId,
        endpoint: this.endpoint,
        ...data
      }));
    }
  }

  warn(message, data = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.WARN) {
      console.warn(formatLogMessage('WARN', message, {
        requestId: this.requestId,
        endpoint: this.endpoint,
        ...data
      }));
    }
  }

  error(message, error = null, data = {}) {
    if (CURRENT_LOG_LEVEL <= LOG_LEVELS.ERROR) {
      const errorContext = error ? {
        errorMessage: error.message,
        errorStack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        errorName: error.name
      } : {};

      console.error(formatLogMessage('ERROR', message, {
        requestId: this.requestId,
        endpoint: this.endpoint,
        ...errorContext,
        ...data
      }));
    }
  }

  /**
   * Security event logging (always logged)
   * For: auth failures, rate limit exceeded, validation errors, suspicious activity
   */
  security(event, data = {}) {
    console.error(formatLogMessage('SECURITY', event, {
      requestId: this.requestId,
      endpoint: this.endpoint,
      timestamp: new Date().toISOString(),
      ...data
    }));
  }

  /**
   * Performance logging
   */
  performance(operation, durationMs, data = {}) {
    this.info(`${operation} took ${durationMs}ms`, {
      operation,
      durationMs,
      ...data
    });
  }

  /**
   * Log request completion
   */
  complete(statusCode, durationMs) {
    const duration = durationMs || (Date.now() - this.startTime);
    const isError = statusCode >= 400;
    const level = isError ? 'WARN' : 'INFO';

    if (CURRENT_LOG_LEVEL <= LOG_LEVELS[level]) {
      console.log(formatLogMessage(level, 'Request completed', {
        requestId: this.requestId,
        endpoint: this.endpoint,
        statusCode,
        durationMs: duration
      }));
    }
  }
}

/**
 * Middleware: Inject logger dan request correlation ID
 */
export function withLogging(handler) {
  return async (req, res) => {
    const requestId = generateRequestId();
    const endpoint = req.url.split('?')[0];
    const logger = new Logger(requestId, endpoint);

    // Add correlation ID to response header
    res.setHeader('X-Request-ID', requestId);

    // Attach logger to request
    req.logger = logger;

    // Log request start
    logger.info('Request started', {
      method: req.method,
      path: req.url,
      ip: req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress
    });

    // Track response
    const originalSend = res.send || res.end;
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      logger.complete(res.statusCode, duration);
    });

    try {
      return await handler(req, res);
    } catch (err) {
      logger.error('Unhandled error', err, {
        statusCode: 500
      });
      return res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        requestId
      });
    }
  };
}

/**
 * Security event types
 */
export const SECURITY_EVENTS = {
  AUTH_FAILED: 'auth_failed',
  AUTH_SUCCESS: 'auth_success',
  TOKEN_EXPIRED: 'token_expired',
  TOKEN_INVALID: 'token_invalid',
  TOKEN_REUSE: 'token_reuse_detected',
  BRUTE_FORCE: 'brute_force_attempt',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
  VALIDATION_FAILED: 'validation_failed',
  UNAUTHORIZED_ACCESS: 'unauthorized_access',
  SUSPICIOUS_ACTIVITY: 'suspicious_activity'
};

/**
 * Log authentication event
 */
export function logAuthEvent(logger, event, data = {}) {
  const eventData = {
    event,
    timestamp: new Date().toISOString(),
    ...data
  };

  if (event === SECURITY_EVENTS.AUTH_SUCCESS) {
    logger.info('Authentication successful', eventData);
  } else {
    logger.security(`Authentication failed: ${event}`, eventData);
  }
}

/**
 * Log rate limit event
 */
export function logRateLimitEvent(logger, clientIp, endpoint, limit, current) {
  if (current > limit) {
    logger.security(SECURITY_EVENTS.RATE_LIMIT_EXCEEDED, {
      clientIp,
      endpoint,
      limit,
      current,
      exceeded: current - limit
    });
  }
}

/**
 * Log validation error
 */
export function logValidationError(logger, field, error, value = undefined) {
  logger.warn(SECURITY_EVENTS.VALIDATION_FAILED, {
    field,
    error,
    ...(value !== undefined && { value: String(value).substring(0, 100) })
  });
}

/**
 * Log unauthorized access attempt
 */
export function logUnauthorizedAccess(logger, reason, userId = null, resource = null) {
  logger.security(SECURITY_EVENTS.UNAUTHORIZED_ACCESS, {
    reason,
    userId,
    resource,
    timestamp: new Date().toISOString()
  });
}

/**
 * Performance tracer
 */
export class PerformanceTracer {
  constructor(logger, operationName) {
    this.logger = logger;
    this.operationName = operationName;
    this.startTime = Date.now();
  }

  end(data = {}) {
    const duration = Date.now() - this.startTime;
    this.logger.performance(this.operationName, duration, {
      ...data,
      slow: duration > 1000  // Flag slow operations (>1s)
    });
    return duration;
  }

  checkpoint(label, data = {}) {
    const elapsed = Date.now() - this.startTime;
    this.logger.debug(`${this.operationName} checkpoint: ${label}`, {
      elapsed,
      ...data
    });
  }
}

/**
 * Request context helper
 * Attach to req.context for easy access in handlers
 */
export class RequestContext {
  constructor(requestId, endpoint, method, ip) {
    this.requestId = requestId;
    this.endpoint = endpoint;
    this.method = method;
    this.ip = ip;
    this.userId = null;
    this.role = null;
    this.startTime = Date.now();
  }

  setUser(userId, role) {
    this.userId = userId;
    this.role = role;
  }

  getDuration() {
    return Date.now() - this.startTime;
  }

  toJSON() {
    return {
      requestId: this.requestId,
      endpoint: this.endpoint,
      method: this.method,
      ip: this.ip,
      userId: this.userId,
      role: this.role,
      durationMs: this.getDuration()
    };
  }
}

/**
 * Export singleton instance
 */
export default {
  generateRequestId,
  Logger,
  withLogging,
  SECURITY_EVENTS,
  logAuthEvent,
  logRateLimitEvent,
  logValidationError,
  logUnauthorizedAccess,
  PerformanceTracer,
  RequestContext
};
