/**
 * api/router.js
 * Clean router pattern untuk Vercel API
 *
 * Replaces:
 *   - Multiple if/match conditions
 *   - Fragile regex patterns
 *   - Hard-to-maintain route logic
 *
 * Usage:
 *   router.get('/api/news', handleGetNews);
 *   router.post('/api/news', requireAdmin(handleCreateNews));
 *   router.put('/api/news/:id', requireAdmin(handleUpdateNews));
 */

/**
 * Route matcher dengan parameter extraction
 */
class RouteMatcher {
  constructor(pattern) {
    this.pattern = pattern;
    this.paramNames = [];

    // Extract parameter names dari pattern
    // /api/news/:id/status → ['id']
    const paramMatches = pattern.match(/:([a-zA-Z_][a-zA-Z0-9_]*)/g) || [];
    this.paramNames = paramMatches.map(p => p.substring(1));

    // Escape special regex characters
    let regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\//g, '\\/')
      .replace(/\?/g, '\\?');

    // Replace :param dengan regex capture group
    regexPattern = regexPattern.replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, '([^/]+)');

    this.regex = new RegExp(`^${regexPattern}$`);
  }

  /**
   * Match path dan extract parameters
   */
  match(path) {
    const pathWithoutQuery = path.split('?')[0];
    const matches = pathWithoutQuery.match(this.regex);

    if (!matches) return null;

    const params = {};
    this.paramNames.forEach((name, index) => {
      params[name] = decodeURIComponent(matches[index + 1]);
    });

    return params;
  }

  /**
   * Check if pattern matches path
   */
  test(path) {
    return this.match(path) !== null;
  }
}

/**
 * Router class untuk manage routes
 */
export class Router {
  constructor() {
    this.routes = [];
    this.middlewares = [];
  }

  /**
   * Register global middleware
   */
  use(middleware) {
    this.middlewares.push(middleware);
    return this;
  }

  /**
   * Register GET route
   */
  get(path, ...handlers) {
    this._registerRoute('GET', path, handlers);
    return this;
  }

  /**
   * Register POST route
   */
  post(path, ...handlers) {
    this._registerRoute('POST', path, handlers);
    return this;
  }

  /**
   * Register PUT route
   */
  put(path, ...handlers) {
    this._registerRoute('PUT', path, handlers);
    return this;
  }

  /**
   * Register PATCH route
   */
  patch(path, ...handlers) {
    this._registerRoute('PATCH', path, handlers);
    return this;
  }

  /**
   * Register DELETE route
   */
  delete(path, ...handlers) {
    this._registerRoute('DELETE', path, handlers);
    return this;
  }

  /**
   * Internal: Register route
   */
  _registerRoute(method, path, handlers) {
    if (handlers.length === 0) {
      throw new Error(`No handler provided for ${method} ${path}`);
    }

    const route = {
      method,
      path,
      matcher: new RouteMatcher(path),
      handlers: handlers.flat() // Support handler arrays
    };

    this.routes.push(route);
  }

  /**
   * Match request to route
   * Returns: { route, params } or null
   */
  _findRoute(method, path) {
    for (const route of this.routes) {
      if (route.method !== method) continue;

      const params = route.matcher.match(path);
      if (params !== null) {
        return { route, params };
      }
    }
    return null;
  }

  /**
   * Compose handlers dengan middleware
   */
  async _executeHandlers(req, res, handlers) {
    let index = 0;

    const next = async () => {
      if (index >= handlers.length) {
        return;
      }
      const handler = handlers[index++];
      await handler(req, res, next);
    };

    await next();
  }

  /**
   * Handle request
   */
  async handle(req, res) {
    const method = req.method;
    const path = req.url.split('?')[0];

    // Apply global middlewares
    for (const middleware of this.middlewares) {
      await middleware(req, res);
    }

    // Find matching route
    const match = this._findRoute(method, path);

    if (!match) {
      return res.status(404).json({
        status: 'error',
        message: `Endpoint ${method} ${path} tidak ditemukan`
      });
    }

    // Attach params to request
    req.params = match.params;

    // Execute route handlers
    try {
      await this._executeHandlers(req, res, match.route.handlers);
    } catch (err) {
      console.error('Handler error:', err);
      if (!res.headersSent) {
        return res.status(500).json({
          status: 'error',
          message: 'Server error'
        });
      }
    }
  }

  /**
   * Get route statistics
   */
  stats() {
    const byMethod = {};
    const byPath = {};

    for (const route of this.routes) {
      byMethod[route.method] = (byMethod[route.method] || 0) + 1;
      if (!byPath[route.path]) {
        byPath[route.path] = [];
      }
      byPath[route.path].push(route.method);
    }

    return {
      totalRoutes: this.routes.length,
      byMethod,
      byPath
    };
  }

  /**
   * List all registered routes
   */
  list() {
    return this.routes.map(r => ({
      method: r.method,
      path: r.path,
      handlers: r.handlers.length
    }));
  }
}

/**
 * Convenience factory
 */
export function createRouter() {
  return new Router();
}

/**
 * Export Vercel handler wrapper
 */
export function createHandler(router) {
  return async (req, res) => {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    // Handle preflight
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    return router.handle(req, res);
  };
}

export default {
  Router,
  RouteMatcher,
  createRouter,
  createHandler
};
