# Vercel API Implementation & Deployment Guide

## Overview

Dokumen ini menjelaskan implementasi Vercel API Layer (Step 5) untuk menggantikan Google Apps Script bridge dan mengintegrasikan Supabase sebagai database utama dengan fallback ke GAS.

**Timeline:** 2-3 minggu untuk full production deployment  
**Risk Level:** Medium (dual-provider architecture minimizes downtime)

---

## 1. Architecture & Components

### New Files Created

```
api/
├── auth.js              # JWT authentication (login, logout, verify, refresh)
├── middleware.js        # Authorization & permission layers
├── public.js            # Public endpoints (news, banner, PPDB status)
└── admin.js             # Admin endpoints (news/banner management)
```

### Technology Stack

- **Runtime:** Node.js 18+ (Vercel default)
- **Database:** Supabase PostgreSQL + REST API
- **Authentication:** JWT (jsonwebtoken)
- **HTTP Client:** Node.js fetch API (built-in)

### API Endpoints Structure

#### Public Endpoints (No Auth)
```
GET    /api/news                    # List published news
GET    /api/banner                  # List active banners
GET    /api/ppdb/status?nisn=       # Check PPDB status
POST   /api/ppdb                    # Submit PPDB registration
```

#### Auth Endpoints
```
POST   /api/auth/login              # Authenticate user
POST   /api/auth/logout             # Revoke token
GET    /api/auth/verify             # Check token validity
POST   /api/auth/refresh            # Get new access token
```

#### Admin Endpoints (Require auth + admin role)
```
GET    /api/admin/news              # List all news (draft + published)
POST   /api/admin/news              # Create news
PUT    /api/admin/news/:id          # Update news
DELETE /api/admin/news/:id          # Delete news

GET    /api/admin/banner            # List all banners
POST   /api/admin/banner            # Create banner
PUT    /api/admin/banner/:id        # Update banner
DELETE /api/admin/banner/:id        # Delete banner
PATCH  /api/admin/banner/:id/status # Toggle status
```

---

## 2. Local Development Setup

### Prerequisites

```bash
# Install Node.js 18+
node --version  # v18.0.0+

# Install Vercel CLI
npm install -g vercel

# Install dependencies
npm install jsonwebtoken @supabase/supabase-js
```

### Environment Configuration

```bash
# Copy example to local
cp .env.example .env.local

# Edit .env.local with your values
# IMPORTANT: Get SUPABASE_SERVICE_ROLE_KEY from Supabase dashboard
#   - Go to: Project Settings > API > Service role (secret)
```

### Run Locally

```bash
# Option 1: Use Vercel local dev environment
vercel dev

# Option 2: Use simple Node server (for testing)
node --experimental-fetch --input-type=module -e "
  import('./api/public.js').then(m => {
    const server = require('http').createServer(m.default);
    server.listen(3000, () => console.log('Server on http://localhost:3000'));
  });
"
```

### Test Endpoints Locally

```bash
# Test public endpoint (no auth required)
curl http://localhost:3000/api/news

curl http://localhost:3000/api/banner

curl http://localhost:3000/api/ppdb/status?nisn=1234567890

# Test auth endpoint
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@asnawiyyah.or.id","password":"secret123","role":"admin"}'

# Test admin endpoint (requires token from login)
curl http://localhost:3000/api/admin/news \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

---

## 3. Deployment to Vercel

### Step 1: Connect Repository

```bash
# From project root
vercel link

# Select: Create new project
# Project name: asnawiyyah
# Framework: Other (Vanilla HTML)
```

### Step 2: Configure Environment Variables

```bash
# Via CLI
vercel env add SUPABASE_URL
vercel env add SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add GAS_WEB_APP_URL
vercel env add JWT_SECRET
vercel env add ALLOWED_ORIGINS

# Or via Vercel Dashboard
# Settings > Environment Variables > Add new
```

### Step 3: Deploy

```bash
# Deploy to staging
vercel --prod

# View logs
vercel logs

# Check deployment status
vercel --list
```

---

## 4. Frontend Migration (Update js/api.js)

Update `js/api.js` to use new Vercel endpoints instead of GAS bridge:

```javascript
// OLD (Google Apps Script)
window.ASNAWIYYAH_CONFIG.apiUrl = "https://script.google.com/macros/s/...";

// NEW (Vercel API)
window.ASNAWIYYAH_CONFIG.apiUrl = "https://asnawiyyah.or.id/api";
window.ASNAWIYYAH_CONFIG.apiProvider = "vercel";  // or "hybrid"
```

### Update API Adapter

```javascript
// js/api.js - Update to use Vercel endpoints
async function fetchNews() {
  // OLD: await fetch(getApiUrl() + '?action=getKabar')
  // NEW:
  const res = await fetch('/api/news');
  return await res.json();
}

async function fetchBanner() {
  // NEW:
  const res = await fetch('/api/banner');
  return await res.json();
}

async function checkPPDBStatus(nisn) {
  // NEW:
  const res = await fetch(`/api/ppdb/status?nisn=${nisn}`);
  return await res.json();
}

async function submitPPDB(formData) {
  // NEW:
  const res = await fetch('/api/ppdb', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData)
  });
  return await res.json();
}
```

### Admin Authentication

```javascript
// js/auth.js - Update login to use Vercel auth endpoint
async function loginAdmin(email, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role: 'admin' })
  });

  const result = await res.json();
  if (result.status === 'success') {
    // Store tokens
    localStorage.setItem('accessToken', result.data.accessToken);
    localStorage.setItem('refreshToken', result.data.refreshToken);
    return result.data.user;
  }
  throw new Error(result.message);
}

// Add token to subsequent requests
function getAuthHeaders() {
  const token = localStorage.getItem('accessToken');
  return {
    'Authorization': `Bearer ${token}`
  };
}

// Admin API calls
async function getNewsList() {
  const res = await fetch('/api/admin/news', {
    headers: getAuthHeaders()
  });
  return await res.json();
}

async function createNews(newsData) {
  const res = await fetch('/api/admin/news', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(newsData)
  });
  return await res.json();
}
```

---

## 5. Migration Strategy: Dual-Provider Architecture

### Phase 1: Setup & Testing (Week 1)
- [ ] Deploy Vercel API with GAS fallback enabled
- [ ] Run integration tests (Supabase → GAS fallback)
- [ ] Monitor error logs for 2-3 days
- [ ] 10% traffic to Vercel API (canary deployment)

### Phase 2: Gradual Migration (Week 2)
- [ ] Increase Vercel traffic: 25% → 50% → 75%
- [ ] Monitor latency & error rates
- [ ] Load test Supabase under peak load
- [ ] Keep GAS bridge active as failover

### Phase 3: Full Cutover (Week 3)
- [ ] 100% traffic to Vercel API
- [ ] Decommission GAS bridge (optional, keep as backup)
- [ ] Update documentation
- [ ] Monitor for 1 week post-launch

### Rollback Plan

If critical issues occur:

```bash
# Revert to GAS-only
# Option 1: Instant via vercel.json
# Set GAS_PROVIDER=100, VERCEL_PROVIDER=0

# Option 2: Git rollback
git revert HEAD
vercel --prod

# Option 3: Use Vercel deployments
vercel rollback
```

---

## 6. Database Migration (Sheets → Supabase)

### Prerequisites

Create these tables in Supabase (via SQL editor):

```sql
-- Users table for auth
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin' CHECK (role IN ('admin', 'santri', 'wali')),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Refresh tokens (for logout/revocation)
CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  revoked_at TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- News/Berita
CREATE TABLE berita (
  news_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(255) UNIQUE NOT NULL,
  judul VARCHAR(255) NOT NULL,
  ringkasan TEXT,
  isi TEXT NOT NULL,
  kategori VARCHAR(100),
  status VARCHAR(50) DEFAULT 'Draft' CHECK (status IN ('Draft', 'Publish')),
  gambar_url VARCHAR(500),
  penulis VARCHAR(255),
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Banners
CREATE TABLE banner (
  id_banner UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_banner VARCHAR(255) NOT NULL,
  gambar_url VARCHAR(500) NOT NULL,
  tipe_aksi VARCHAR(50),
  target_aksi VARCHAR(500),
  urutan INTEGER DEFAULT 999,
  status VARCHAR(50) DEFAULT 'Aktif' CHECK (status IN ('Aktif', 'Nonaktif')),
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- PPDB Registrations
CREATE TABLE ppdb_pendaftar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nisn VARCHAR(20) UNIQUE NOT NULL,
  nama VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  no_hp VARCHAR(20),
  alamat TEXT,
  asal_sekolah VARCHAR(255),
  nama_ortu_wali VARCHAR(255),
  status VARCHAR(50) DEFAULT 'Menunggu' CHECK (status IN ('Menunggu', 'Lolos', 'Tidak Lolos')),
  no_urut INTEGER,
  hasil TEXT,
  tanggal_daftar TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- Enable RLS (Row Level Security)
ALTER TABLE berita ENABLE ROW LEVEL SECURITY;
ALTER TABLE banner ENABLE ROW LEVEL SECURITY;

-- Public read policies
CREATE POLICY "berita_public_read" ON berita
  FOR SELECT USING (status = 'Publish');

CREATE POLICY "banner_public_read" ON banner
  FOR SELECT USING (status = 'Aktif');
```

### Data Migration Script

```bash
# Create migration script: scripts/migrate-to-supabase.js
# Run after tables are created in Supabase

node scripts/migrate-to-supabase.js
```

---

## 7. Security Checklist

Before production deployment:

- [ ] **Change JWT_SECRET** to strong random value (use `openssl rand -base64 32`)
- [ ] **Enable HTTPS only** in Vercel project settings
- [ ] **Set ALLOWED_ORIGINS** to whitelist only your domain
- [ ] **Use bcrypt/argon2** for password hashing (not SHA256)
- [ ] **Enable Supabase RLS** (Row Level Security) policies
- [ ] **Rate limit** admin endpoints (10 req/min per IP)
- [ ] **Add request logging** for audit trail
- [ ] **Setup monitoring** for failed auth attempts
- [ ] **Test CORS** headers for all endpoints
- [ ] **Rotate JWT_SECRET** every 6 months
- [ ] **Store service role key** in Vercel secrets (not in code)

---

## 8. Monitoring & Troubleshooting

### View Real-Time Logs

```bash
vercel logs --follow
```

### Common Issues

**Issue: 401 Unauthorized on admin endpoints**
- Verify token is included in `Authorization: Bearer <token>`
- Check token expiry: `jwt decode <token>`
- Refresh token using `/api/auth/refresh`

**Issue: Supabase query returns null**
- Check table names match exactly (case-sensitive)
- Verify RLS policies allow the query
- Try fallback to GAS: set `SUPABASE_FALLBACK=true`

**Issue: CORS error from frontend**
- Verify `ALLOWED_ORIGINS` includes your domain
- Check `vercel.json` headers configuration
- Test endpoint directly: `curl -v https://asnawiyyah.or.id/api/news`

**Issue: High latency on Supabase queries**
- Add indexes on frequently queried columns
- Optimize query filters (limit, offset)
- Consider caching layer (Redis/Upstash)

---

## 9. Performance Optimization

### Caching Strategy

```javascript
// Cache news for 5 minutes
const CACHE_NEWS = 5 * 60 * 1000;

async function handleGetNews(req, res) {
  const cached = await redis.get('news:all');
  if (cached) return res.json(cached);

  const data = await supabase.from('berita').select('*');
  await redis.setex('news:all', CACHE_NEWS, JSON.stringify(data));
  return res.json(data);
}
```

### Database Indexes

```sql
CREATE INDEX idx_berita_status ON berita(status);
CREATE INDEX idx_berita_tanggal ON berita(tanggal DESC);
CREATE INDEX idx_banner_status ON banner(status);
CREATE INDEX idx_ppdb_nisn ON ppdb_pendaftar(nisn);
```

---

## 10. Deployment Checklist

Before production go-live:

- [ ] All endpoints tested locally
- [ ] Environment variables set in Vercel
- [ ] Database tables created & indexed
- [ ] RLS policies enabled
- [ ] Frontend js/api.js updated
- [ ] Rate limiting configured
- [ ] CORS headers verified
- [ ] Error logging setup
- [ ] Monitoring alerts configured
- [ ] Team trained on new system
- [ ] Rollback plan documented
- [ ] Backup of GAS code (legacy/)

---

## 11. Post-Launch Monitoring (First Week)

### Daily Checklist

- [ ] Check error rates in Vercel logs
- [ ] Monitor response times (<500ms target)
- [ ] Verify Supabase query performance
- [ ] Check JWT token expiry issues
- [ ] Monitor rate limit triggers
- [ ] Review failed login attempts

### Weekly Review

- [ ] Analyze traffic patterns
- [ ] Optimize slow queries
- [ ] Update documentation
- [ ] Security audit
- [ ] Backup Supabase data

---

## 12. Contacts & Resources

- **Vercel Docs:** https://vercel.com/docs
- **Supabase Docs:** https://supabase.com/docs
- **JWT Best Practices:** https://tools.ietf.org/html/rfc8949
- **OWASP API Security:** https://owasp.org/www-project-api-security/

---

**Document Version:** 1.0  
**Last Updated:** 2024-12-13  
**Next Review:** After production deployment
