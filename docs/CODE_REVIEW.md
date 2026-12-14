# Code Review: Vercel API Implementation (Step 5)

**Review Date:** December 13, 2024  
**Reviewers:** Code Quality Analysis  
**Overall Status:** 🟡 GOOD WITH CRITICAL FIXES REQUIRED

---

## 📋 Executive Summary

**Verdict:** Implementasi secara keseluruhan solid dengan arsitektur yang baik, namun ada **3 isu kritis** dan **5 isu medium** yang harus diperbaiki sebelum production deployment.

| Category | Count | Severity |
|----------|-------|----------|
| Critical | 3 | 🔴 MUST FIX |
| Medium | 5 | 🟡 SHOULD FIX |
| Low | 4 | 🟢 NICE TO HAVE |

---

## 🔴 CRITICAL ISSUES

### 1. **Password Hashing NOT Secure** (api/auth.js:28-31)

**Issue:** SHA256 digunakan untuk password hashing, yang TIDAK aman untuk production.

```javascript
// ❌ INSECURE - Current implementation
function hashPassword(password) {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(password).digest('hex');
}
```

**Problems:**
- SHA256 tidak salted → vulnerable to rainbow table attacks
- Fast hashing → easy brute force
- No iterations/work factor
- Reversible untuk weak passwords

**Fix Required:**
```javascript
// ✅ SECURE - Use bcrypt
import bcrypt from 'bcrypt';

async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

// Update login handler:
async function handleLogin(req, res) {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, password_hash, role, status')
    .eq('email', email)
    .single();

  // ✅ Use secure comparison
  const isValidPassword = await verifyPassword(password, user.password_hash);
  if (!isValidPassword) {
    return res.status(401).json({ status: 'error', message: 'Invalid credentials' });
  }
}
```

**Action:** 
- [ ] Add `bcrypt` to package.json: `npm install bcrypt`
- [ ] Update api/auth.js with async hashing
- [ ] Re-hash all existing passwords in users table
- [ ] Update login handler to use bcrypt.compare()

**Priority:** 🔴 CRITICAL - Deploy will FAIL security audit without this

---

### 2. **Memory-Based Rate Limiter Won't Work on Vercel** (api/middleware.js:20-36)

**Issue:** Rate limiter menggunakan in-memory Map, yang tidak persisten across serverless instances.

```javascript
// ❌ BROKEN - Only works within single instance
const rateLimitStore = new Map();
```

**Problems:**
- Vercel spawns new instances per request
- Each instance has its own Map → rate limit resets
- Each user can make unlimited requests across instances
- No distributed state = security vulnerability

**Example Failure:**
```
Request 1 → Instance A (count=1)
Request 2 → Instance B (count=1) ← Should be count=2!
Request 3 → Instance C (count=1) ← Should be count=3!
```

**Fix Required:**
```javascript
// ✅ Use Redis for distributed rate limiting
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_URL,
  token: process.env.UPSTASH_REDIS_TOKEN
});

export function withRateLimit(limit = 100, windowMs = 60000) {
  return (handler) => {
    return async (req, res) => {
      const clientIp = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
      const key = `ratelimit:${clientIp}:${req.url}`;
      
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, Math.ceil(windowMs / 1000));
      }
      
      if (count > limit) {
        return res.status(429).json({
          status: 'error',
          message: 'Too many requests'
        });
      }
      
      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', limit - count);
      
      return handler(req, res);
    };
  };
}
```

**Action:**
- [ ] Setup Upstash Redis (free tier available)
- [ ] Add to .env.example:
  ```
  UPSTASH_REDIS_URL=...
  UPSTASH_REDIS_TOKEN=...
  ```
- [ ] Update middleware.js with Redis implementation
- [ ] Test rate limiting across multiple requests

**Priority:** 🔴 CRITICAL - Rate limiting won't work at all without this

---

### 3. **Missing Input Validation & SQL Injection Risk** (api/admin.js, api/public.js)

**Issue:** Query parameters tidak divalidasi/sanitized sebelum digunakan dalam queries.

```javascript
// ❌ VULNERABLE - Direct usage of query params
async function handleGetNews(req, res) {
  const { limit = 10, offset = 0, category = null } = req.query;
  
  let query = supabase
    .from('berita')
    .select(...)
    .range(offset, offset + limit - 1);  // ← No validation!
    
  if (category) {
    query = query.eq('kategori', category);  // ← No validation!
  }
}

// ❌ Similar issue in PPDB status check
async function handleCheckPPDBStatus(req, res) {
  const { nisn } = req.query;
  
  const { data, error } = await supabase
    .from('ppdb_pendaftar')
    .eq('nisn', nisn);  // ← What if nisn contains '; DROP TABLE...?
}
```

**Problems:**
- limit/offset could be negative or huge
- category/nisn could contain special characters
- No type checking or range validation
- Potential for DoS via extremely large limit values

**Fix Required:**
```javascript
// ✅ SAFE - Validate all inputs
function validatePaginationParams(limit, offset) {
  const parsedLimit = Math.max(1, Math.min(parseInt(limit) || 10, 100));
  const parsedOffset = Math.max(0, parseInt(offset) || 0);
  return { limit: parsedLimit, offset: parsedOffset };
}

function validateNISN(nisn) {
  // NISN is exactly 10 digits
  if (!/^\d{10}$/.test(nisn)) {
    throw new Error('Invalid NISN format');
  }
  return nisn;
}

function validateCategory(category) {
  const allowedCategories = ['Umum', 'Acara', 'Pengumuman', 'Berita'];
  if (!allowedCategories.includes(category)) {
    throw new Error('Invalid category');
  }
  return category;
}

// Usage:
async function handleGetNews(req, res) {
  try {
    const { limit, offset } = validatePaginationParams(req.query.limit, req.query.offset);
    
    let query = supabase
      .from('berita')
      .select(...)
      .range(offset, offset + limit - 1);
    
    if (req.query.category) {
      const category = validateCategory(req.query.category);
      query = query.eq('kategori', category);
    }
    
    const { data, error } = await query;
    // ...
  } catch (err) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid input: ' + err.message
    });
  }
}
```

**Action:**
- [ ] Create `api/validators.js` with validation functions
- [ ] Import and use validators in all handlers
- [ ] Add unit tests for validators
- [ ] Document validation rules in API docs

**Priority:** 🔴 CRITICAL - SQL injection risk, though Supabase provides some protection

---

## 🟡 MEDIUM ISSUES

### 4. **Race Condition in Token Refresh** (api/auth.js:handleRefresh)

**Issue:** No lock mechanism untuk prevent concurrent token refresh requests.

```javascript
// ⚠️ POTENTIAL RACE CONDITION
async function handleRefresh(req, res) {
  const { refreshToken } = req.body;
  
  // What if same token is refreshed twice simultaneously?
  // Both requests pass validation, generate new tokens
  // Could leak multiple valid tokens
  
  const { accessToken, refreshToken: newRefreshToken } = generateTokens(...);
  
  // ✗ No invalidation of old token before issuing new one
}
```

**Fix:**
```javascript
// ✅ Atomic token rotation
async function handleRefresh(req, res) {
  const { refreshToken } = req.body;
  
  const decoded = verifyToken(refreshToken);
  if (!decoded) {
    return res.status(401).json({ status: 'error', message: 'Invalid token' });
  }
  
  // Check if token already used (revoked)
  const { data: tokenRecord, error: checkError } = await supabase
    .from('refresh_tokens')
    .select('revoked_at, used_at')
    .eq('token', refreshToken)
    .single();
  
  // Check if token used or revoked
  if (tokenRecord?.used_at || tokenRecord?.revoked_at) {
    // Potential token reuse attack - revoke all tokens for this user
    await supabase
      .from('refresh_tokens')
      .update({ revoked_at: new Date().toISOString() })
      .eq('user_id', decoded.userId);
    
    return res.status(401).json({
      status: 'error',
      message: 'Token reuse detected - please login again'
    });
  }
  
  // Mark old token as used
  await supabase
    .from('refresh_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('token', refreshToken);
  
  // Generate new tokens
  const { accessToken, refreshToken: newRefreshToken } = generateTokens(
    decoded.userId, decoded.role, decoded.email
  );
  
  // Store new refresh token
  await supabase.from('refresh_tokens').insert({
    user_id: decoded.userId,
    token: newRefreshToken,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  });
  
  return res.status(200).json({
    status: 'success',
    data: { accessToken, refreshToken: newRefreshToken }
  });
}
```

**Action:**
- [ ] Add `used_at` column to refresh_tokens table
- [ ] Implement token reuse detection
- [ ] Add security logging for suspicious activity

**Priority:** 🟡 MEDIUM - Potential security issue but low probability

---

### 5. **Error Messages Too Verbose (All handlers)**

**Issue:** Stack traces & detailed errors exposed in production responses.

```javascript
// ❌ BAD - Leaks implementation details
if (error) {
  console.error('Get news error:', err);
  return res.status(500).json({
    status: 'error',
    message: 'Gagal mengambil data berita'
    // ✗ Missing detailed error logging for debugging
  });
}
```

**Problem:** 
- Dev can't debug issues
- In development mode, full error visible
- No request correlation IDs for tracing

**Fix:**
```javascript
// ✅ GOOD - Detailed logging without leaking details
import { v4 as uuidv4 } from 'uuid';

function generateRequestId() {
  return uuidv4();
}

async function handleGetNews(req, res) {
  const requestId = generateRequestId();
  const startTime = Date.now();
  
  try {
    // ... handler logic
  } catch (err) {
    const duration = Date.now() - startTime;
    
    // Log with context (not visible to user)
    console.error({
      requestId,
      endpoint: '/api/news',
      duration,
      error: err.message,
      stack: err.stack,
      query: req.query
    });
    
    // User sees generic message
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error',
      requestId  // User can report this for debugging
    });
  }
}
```

**Action:**
- [ ] Add uuid library: `npm install uuid`
- [ ] Add request correlation ID to all handlers
- [ ] Setup structured logging (console JSON format)
- [ ] Add X-Request-ID header to responses

**Priority:** 🟡 MEDIUM - Good practice for production debugging

---

### 6. **Missing Endpoint Route Handlers** (api/admin.js, api/public.js)

**Issue:** Route matching logic menggunakan regex yang error-prone.

```javascript
// ⚠️ FRAGILE - Multiple string operations, easy to break
async function handler(req, res) {
  const path = req.url.split('?')[0];
  const method = req.method;
  
  if (path === '/api/admin/news' && method === 'GET') {
    return handleGetNewsList(req, res);
  }
  if (path.match(/^\/api\/admin\/news\/[^/]+$/) && method === 'PUT') {
    return handleUpdateNews(req, res);
  }
  // ... many more conditions
}
```

**Problems:**
- Hard to maintain as more routes added
- Regex matching is inconsistent
- Easy to miss a route or add duplicate
- No clear route registration

**Fix - Use Router Pattern:**
```javascript
// ✅ CLEAN - Centralized routing
class Router {
  constructor() {
    this.routes = [];
  }
  
  get(path, handler) {
    this.routes.push({ method: 'GET', path, handler });
  }
  
  post(path, handler) {
    this.routes.push({ method: 'POST', path, handler });
  }
  
  put(path, handler) {
    this.routes.push({ method: 'PUT', path, handler });
  }
  
  delete(path, handler) {
    this.routes.push({ method: 'DELETE', path, handler });
  }
  
  patch(path, handler) {
    this.routes.push({ method: 'PATCH', path, handler });
  }
  
  match(method, path) {
    for (const route of this.routes) {
      if (route.method !== method) continue;
      
      const pattern = route.path
        .replace(/:[^/]+/g, '[^/]+')  // :id → [^/]+
        .replace(/\//g, '\\/')
        .replace(/\./g, '\\.');
      
      const regex = new RegExp(`^${pattern}$`);
      const match = path.match(regex);
      
      if (match) {
        const params = {};
        const paramNames = (route.path.match(/:[^/]+/g) || [])
          .map(p => p.slice(1));
        
        paramNames.forEach((name, i) => {
          params[name] = match[i + 1];
        });
        
        return { handler: route.handler, params };
      }
    }
    return null;
  }
}

// Usage:
const router = new Router();

router.get('/api/news', handleGetNews);
router.get('/api/banner', handleGetBanner);
router.get('/api/ppdb/status', handleCheckPPDBStatus);
router.post('/api/ppdb', handleSubmitPPDB);

router.get('/api/admin/news', handleGetNewsList);
router.post('/api/admin/news', handleCreateNews);
router.put('/api/admin/news/:id', handleUpdateNews);
router.delete('/api/admin/news/:id', handleDeleteNews);

export default async function handler(req, res) {
  const path = req.url.split('?')[0];
  const result = router.match(req.method, path);
  
  if (!result) {
    return res.status(404).json({
      status: 'error',
      message: 'Endpoint tidak ditemukan'
    });
  }
  
  req.params = result.params;
  return result.handler(req, res);
}
```

**Action:**
- [ ] Create `api/router.js` with Router class
- [ ] Refactor all handlers to use router
- [ ] Add route documentation

**Priority:** 🟡 MEDIUM - Improves maintainability

---

### 7. **No Request ID/Correlation Tracking**

**Issue:** Cannot trace requests across logs.

**Fix:** Already covered in Issue #5. Add request correlation IDs.

**Priority:** 🟡 MEDIUM

---

## 🟢 LOW PRIORITY ISSUES

### 8. **Missing API Documentation Endpoint**

Consider adding:
```javascript
// GET /api/docs - Returns API schema
router.get('/api/docs', (req, res) => {
  res.json({
    version: '2.0.0',
    endpoints: [
      { method: 'GET', path: '/api/news', auth: false },
      { method: 'POST', path: '/api/auth/login', auth: false },
      // ...
    ]
  });
});
```

---

### 9. **Missing Health Check Endpoint**

```javascript
// GET /api/health - For uptime monitoring
router.get('/api/health', async (req, res) => {
  try {
    const { data } = await supabase.from('users').select('count()', { count: 'exact' });
    return res.json({ status: 'ok', database: 'connected' });
  } catch {
    return res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});
```

---

### 10. **No Request Timeout**

Add timeout handling:
```javascript
function withTimeout(timeoutMs = 30000) {
  return (handler) => async (req, res) => {
    let timeoutId;
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Request timeout')), timeoutMs);
    });
    
    try {
      await Promise.race([handler(req, res), timeout]);
    } finally {
      clearTimeout(timeoutId);
    }
  };
}
```

---

### 11. **Missing HTTPS Enforcement**

```javascript
export function requireHttps(handler) {
  return (req, res) => {
    if (process.env.NODE_ENV === 'production' && req.headers['x-forwarded-proto'] !== 'https') {
      return res.status(403).json({ status: 'error', message: 'HTTPS required' });
    }
    return handler(req, res);
  };
}
```

---

## ✅ WHAT'S GOOD

### Positive Aspects

1. **Clean Code Structure** ✅
   - Well-organized handlers per concern
   - Clear separation of public/admin/auth
   - Good documentation comments

2. **Fallback Mechanism** ✅
   - Automatic GAS fallback on Supabase error
   - Hybrid provider approach is smart
   - Minimizes downtime during migration

3. **Security Headers** ✅
   - CORS properly configured
   - XSS protection headers
   - Clickjacking protection

4. **Role-Based Access** ✅
   - Admin role enforcement working
   - Token validation comprehensive
   - Logout revocation implemented

5. **Comprehensive Documentation** ✅
   - Deployment guide detailed
   - Test suite included
   - Examples provided

---

## 📋 Fix Priority Checklist

**BEFORE STAGING DEPLOYMENT:**

```
🔴 CRITICAL (Must fix)
[ ] Upgrade password hashing to bcrypt
[ ] Implement Redis-based rate limiting
[ ] Add input validation & sanitization

🟡 MEDIUM (Should fix)
[ ] Implement token reuse detection
[ ] Add structured error logging with request IDs
[ ] Implement Router class for route management

🟢 LOW (Nice to have)
[ ] Add health check endpoint
[ ] Add API documentation endpoint
[ ] Add request timeout handling
[ ] Add HTTPS enforcement
```

---

## 🚀 Recommended Deployment Timeline

**Phase 1: Critical Fixes (3-4 days)**
- Implement bcrypt hashing
- Setup Upstash Redis + rate limiter
- Add input validators
- Test all changes locally

**Phase 2: Medium Improvements (2-3 days)**
- Add token reuse detection
- Implement structured logging
- Refactor to Router pattern
- Run integration tests

**Phase 3: Staging Deployment (3-5 days)**
- Deploy to Vercel staging
- Monitor for 48 hours
- Load testing
- Security audit

**Phase 4: Production Migration (1 week)**
- Gradual traffic migration
- Monitor closely
- Keep GAS fallback active

---

## 📞 Questions for Implementation Team

1. **Upstash Redis:** Should we use free tier or paid? (Free: 10K commands/day)
2. **Password Migration:** Do we migrate existing GAS user passwords? (Recommend re-registration)
3. **Logging Service:** Should we integrate Sentry/LogRocket for production monitoring?
4. **API Versioning:** Plan for /api/v2 or keep /api?

---

**Review Status:** Ready for fixes  
**Next Step:** Prioritize & implement critical fixes before staging deployment
