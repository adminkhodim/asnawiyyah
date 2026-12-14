/**
 * api/health.js
 * Health check dan API documentation endpoints
 *
 * Endpoints:
 *   GET /api/health        - Health status & dependencies
 *   GET /api/health/ready  - Readiness probe (for load balancers)
 *   GET /api/docs          - API documentation & schema
 *   GET /api/metrics       - Basic metrics (optional)
 */

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const API_VERSION = '2.0.0';
const BUILD_DATE = new Date().toISOString();

/**
 * Health check handler
 * Returns detailed status of all dependencies
 */
async function handleHealth(req, res) {
  const startTime = Date.now();
  const health = {
    status: 'healthy',
    version: API_VERSION,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {}
  };

  try {
    // Check Supabase connection
    const { data: supabaseCheck, error: supabaseError } = await supabase
      .from('users')
      .select('count()', { count: 'exact' });

    if (supabaseError) {
      health.checks.supabase = {
        status: 'unhealthy',
        error: supabaseError.message
      };
      health.status = 'degraded';
    } else {
      health.checks.supabase = {
        status: 'healthy',
        userCount: supabaseCheck?.count || 0
      };
    }

    // Check Redis (if configured)
    if (process.env.UPSTASH_REDIS_URL) {
      try {
        const response = await fetch(`${process.env.UPSTASH_REDIS_URL}/exec`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.UPSTASH_REDIS_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(['PING'])
        });

        if (response.ok) {
          health.checks.redis = { status: 'healthy' };
        } else {
          health.checks.redis = { status: 'unhealthy', statusCode: response.status };
          health.status = 'degraded';
        }
      } catch (err) {
        health.checks.redis = { status: 'unhealthy', error: err.message };
        health.status = 'degraded';
      }
    } else {
      health.checks.redis = { status: 'unconfigured' };
    }

    // Check environment
    health.checks.environment = {
      status: 'healthy',
      nodeEnv: process.env.NODE_ENV,
      hasJwtSecret: !!process.env.JWT_SECRET,
      hasSupabase: !!process.env.SUPABASE_URL
    };

    // Response time
    health.responseTime = Date.now() - startTime;

    const statusCode = health.status === 'healthy' ? 200 : 503;
    return res.status(statusCode).json(health);
  } catch (err) {
    console.error('Health check error:', err);
    return res.status(503).json({
      status: 'unhealthy',
      error: err.message,
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Readiness probe handler
 * Simple check for load balancers / Kubernetes
 * Returns 200 if ready to accept traffic, 503 otherwise
 */
async function handleReady(req, res) {
  try {
    // Quick Supabase check
    const { error } = await supabase.auth.getSession();

    if (error) {
      return res.status(503).json({
        ready: false,
        error: 'Supabase unavailable'
      });
    }

    return res.status(200).json({
      ready: true,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(503).json({
      ready: false,
      error: err.message
    });
  }
}

/**
 * API documentation handler
 * Returns OpenAPI-like schema
 */
async function handleDocs(req, res) {
  const docs = {
    openapi: '3.0.0',
    info: {
      title: 'Asnawiyyah API',
      description: 'Portal Digital PPTQ Asnawiyyah Pilangwetan',
      version: API_VERSION,
      contact: {
        name: 'PPTQ Asnawiyyah',
        url: 'https://asnawiyyah.or.id'
      }
    },
    servers: [
      {
        url: 'https://asnawiyyah.or.id/api',
        description: 'Production'
      },
      {
        url: 'http://localhost:3000/api',
        description: 'Local development'
      }
    ],
    paths: {
      '/news': {
        get: {
          summary: 'Get published news',
          tags: ['Public'],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
            { name: 'category', in: 'query', schema: { type: 'string' } }
          ],
          responses: {
            '200': { description: 'Success' },
            '400': { description: 'Invalid parameters' }
          }
        }
      },
      '/banner': {
        get: {
          summary: 'Get active banners',
          tags: ['Public'],
          responses: { '200': { description: 'Success' } }
        }
      },
      '/ppdb/status': {
        get: {
          summary: 'Check PPDB applicant status',
          tags: ['Public'],
          parameters: [
            { name: 'nisn', in: 'query', schema: { type: 'string' }, required: true }
          ],
          responses: {
            '200': { description: 'Success' },
            '404': { description: 'NISN not found' }
          }
        }
      },
      '/ppdb': {
        post: {
          summary: 'Submit PPDB registration',
          tags: ['Public'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    nisn: { type: 'string' },
                    nama: { type: 'string' },
                    email: { type: 'string' }
                  },
                  required: ['nisn', 'nama', 'email']
                }
              }
            }
          },
          responses: {
            '201': { description: 'Created' },
            '400': { description: 'Validation error' }
          }
        }
      },
      '/auth/login': {
        post: {
          summary: 'User login',
          tags: ['Auth'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    email: { type: 'string' },
                    password: { type: 'string' },
                    role: { type: 'string', enum: ['admin', 'santri', 'wali'] }
                  },
                  required: ['email', 'password']
                }
              }
            }
          },
          responses: {
            '200': { description: 'Success - returns tokens' },
            '401': { description: 'Invalid credentials' }
          }
        }
      },
      '/auth/refresh': {
        post: {
          summary: 'Refresh access token',
          tags: ['Auth'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    refreshToken: { type: 'string' }
                  },
                  required: ['refreshToken']
                }
              }
            }
          },
          responses: {
            '200': { description: 'Success' },
            '401': { description: 'Invalid token' }
          }
        }
      },
      '/auth/logout': {
        post: {
          summary: 'User logout',
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          responses: {
            '200': { description: 'Success' },
            '401': { description: 'Unauthorized' }
          }
        }
      },
      '/admin/news': {
        get: {
          summary: 'List all news (admin)',
          tags: ['Admin'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
            { name: 'status', in: 'query', schema: { type: 'string' } }
          ],
          responses: {
            '200': { description: 'Success' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden - admin only' }
          }
        },
        post: {
          summary: 'Create news (admin)',
          tags: ['Admin'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    judul: { type: 'string' },
                    isi: { type: 'string' },
                    kategori: { type: 'string' },
                    status: { type: 'string', enum: ['Draft', 'Publish'] }
                  },
                  required: ['judul', 'isi']
                }
              }
            }
          },
          responses: {
            '201': { description: 'Created' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Forbidden' }
          }
        }
      },
      '/admin/banner': {
        get: {
          summary: 'List all banners (admin)',
          tags: ['Admin'],
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Success' } }
        },
        post: {
          summary: 'Create banner (admin)',
          tags: ['Admin'],
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } }
        }
      }
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    tags: [
      { name: 'Public', description: 'Public endpoints (no auth required)' },
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Admin', description: 'Admin endpoints (requires admin role)' }
    ]
  };

  return res.status(200).json(docs);
}

/**
 * Metrics handler (basic)
 * Can be expanded with more detailed metrics
 */
async function handleMetrics(req, res) {
  const metrics = {
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    version: API_VERSION,
    buildDate: BUILD_DATE,
    timestamp: new Date().toISOString()
  };

  // Try to get Supabase stats
  try {
    const { count } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });

    metrics.database = {
      users: count || 0
    };
  } catch (err) {
    // Ignore if fails
  }

  return res.status(200).json(metrics);
}

/**
 * Main handler
 */
async function handler(req, res) {
  const path = req.url.split('?')[0];

  if (path === '/api/health' && req.method === 'GET') {
    return handleHealth(req, res);
  }
  if (path === '/api/health/ready' && req.method === 'GET') {
    return handleReady(req, res);
  }
  if (path === '/api/docs' && req.method === 'GET') {
    return handleDocs(req, res);
  }
  if (path === '/api/metrics' && req.method === 'GET') {
    return handleMetrics(req, res);
  }

  return res.status(404).json({
    status: 'error',
    message: 'Endpoint tidak ditemukan'
  });
}

export default handler;
