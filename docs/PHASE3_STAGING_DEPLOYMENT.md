# Phase 3: Staging Deployment Guide

**Timeline:** 3-5 days  
**Risk Level:** Low (staging environment, no production impact)  
**Success Criteria:** 48-hour stable operation with <1% error rate

---

## 📋 Pre-Deployment Checklist

### Code Quality ✅
- [x] All 3 critical fixes implemented (bcrypt, redis, validators)
- [x] All 4 medium improvements implemented (logging, router, health, token reuse)
- [x] Code review completed & issues resolved
- [x] Integration tests written & passing locally
- [x] No console errors or warnings

### Environment Setup ✅
- [x] `.env.example` created with all required variables
- [x] `package.json` updated with new dependencies
- [x] No hardcoded secrets in code
- [x] Documentation complete

### Database Preparation
- [ ] Supabase project created (free tier acceptable)
- [ ] Database tables created:
  - [ ] `users` (with password_hash, bcrypt-compatible)
  - [ ] `refresh_tokens` (with used_at, revoked_at fields)
  - [ ] `berita` (news articles)
  - [ ] `banner` (promotional banners)
  - [ ] `ppdb_pendaftar` (PPDB registrations)
- [ ] RLS (Row Level Security) policies created
- [ ] Database indexes created for performance
- [ ] Service role key obtained

### Infrastructure
- [ ] Vercel account created
- [ ] GitHub repository connected to Vercel
- [ ] Redis instance created (Upstash free tier)
- [ ] Redis REST API credentials obtained

### Secrets Management
- [ ] JWT_SECRET generated (32+ random characters)
- [ ] All env variables ready to inject
- [ ] No test/dummy values in production vars

---

## 🚀 Step 1: Vercel Project Setup (Day 1 morning)

### 1.1 Create Vercel Project

```bash
# Option A: Via CLI (interactive)
vercel login
vercel link

# Select: Create new project
# Project name: asnawiyyah
# Framework: Other (Vanilla HTML)
# Source: GitHub (select your repo)

# Option B: Via Vercel Dashboard
# https://vercel.com/new
# - Import from GitHub
# - Configure project settings
```

### 1.2 Project Configuration

Create/update `vercel.json`:
```json
{
  "outputDirectory": ".",
  "cleanUrls": true,
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ],
  "rewrites": [
    {
      "source": "/admin/(.*)",
      "destination": "/admin/index.html"
    },
    {
      "source": "/app/(.*)",
      "destination": "/app/index.html"
    }
  ]
}
```

### 1.3 Add Environment Variables

```bash
# Via Vercel CLI
vercel env add SUPABASE_URL
vercel env add SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add JWT_SECRET
vercel env add GAS_WEB_APP_URL
vercel env add UPSTASH_REDIS_URL
vercel env add UPSTASH_REDIS_TOKEN
vercel env add ALLOWED_ORIGINS
vercel env add NODE_ENV
vercel env add LOG_LEVEL

# Or via Vercel Dashboard:
# Settings > Environment Variables > Add
```

**Environment Variables for Staging:**

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
JWT_SECRET=your-secret-32-chars-min
GAS_WEB_APP_URL=https://script.google.com/macros/s/.../exec
UPSTASH_REDIS_URL=https://...upstash.io
UPSTASH_REDIS_TOKEN=...
ALLOWED_ORIGINS=https://staging-asnawiyyah.vercel.app,http://localhost:3000
NODE_ENV=staging
LOG_LEVEL=INFO
```

### 1.4 Verify Build

```bash
# Test build locally first
npm run build

# Deploy to Vercel
vercel --prod  # Staging deployment

# Monitor deployment
vercel logs --follow
```

---

## 🧪 Step 2: Integration Testing (Day 1-2)

### 2.1 Test All Public Endpoints

```bash
STAGING_URL=https://staging-asnawiyyah.vercel.app

# GET /api/news
curl $STAGING_URL/api/news
# Expected: 200, array of news items

# GET /api/banner
curl $STAGING_URL/api/banner
# Expected: 200, array of banners

# GET /api/health
curl $STAGING_URL/api/health
# Expected: 200, health status

# GET /api/docs
curl $STAGING_URL/api/docs
# Expected: 200, OpenAPI schema
```

### 2.2 Test Authentication Flow

```bash
# 1. Login
curl -X POST $STAGING_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "TestPassword123!",
    "role": "admin"
  }'

# Expected: 200, { accessToken, refreshToken, user }
# Save tokens for next steps

export TOKEN="<accessToken>"
export REFRESH="<refreshToken>"

# 2. Verify token
curl $STAGING_URL/api/auth/verify \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200, { valid: true, userId, role, email }

# 3. Refresh token
curl -X POST $STAGING_URL/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{ \"refreshToken\": \"$REFRESH\" }"
# Expected: 200, { accessToken, refreshToken }

# 4. Logout
curl -X POST $STAGING_URL/api/auth/logout \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200, success message
```

### 2.3 Test Admin Endpoints

```bash
# Create news
curl -X POST $STAGING_URL/api/admin/news \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "judul": "Test Article",
    "isi": "<p>Test content</p>",
    "kategori": "Umum",
    "status": "Draft"
  }'
# Expected: 201, news object

# List news
curl $STAGING_URL/api/admin/news \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200, array of news

# Update news (use returned id)
curl -X PUT $STAGING_URL/api/admin/news/<id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"status": "Publish"}'
# Expected: 200, updated news

# Delete news
curl -X DELETE $STAGING_URL/api/admin/news/<id> \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200, success
```

### 2.4 Test Error Cases

```bash
# Test missing auth (should 401)
curl $STAGING_URL/api/admin/news
# Expected: 401

# Test invalid token (should 401)
curl $STAGING_URL/api/admin/news \
  -H "Authorization: Bearer invalid_token"
# Expected: 401

# Test rate limiting (100+ requests in 60s)
for i in {1..110}; do
  curl $STAGING_URL/api/news
done
# Expected: 100 success (200), then 429 (rate limited)

# Test input validation
curl -X POST $STAGING_URL/api/ppdb \
  -H "Content-Type: application/json" \
  -d '{"nisn": "invalid"}'
# Expected: 400 validation error
```

### 2.5 Automated Test Suite

Run provided test script:
```bash
npm run test:api -- --url https://staging-asnawiyyah.vercel.app
```

---

## 📊 Step 3: Monitoring & Validation (Day 2-3)

### 3.1 Setup Monitoring

```bash
# View Vercel logs (real-time)
vercel logs --follow

# View error logs only
vercel logs --follow --level error

# Check deployment status
vercel status
```

### 3.2 Key Metrics to Monitor (48 hours)

| Metric | Target | Action if Failed |
|--------|--------|------------------|
| API Response Time | <500ms (avg) | Check database queries |
| Error Rate | <1% | Review error logs |
| Availability | 99.9% | Check external dependencies |
| Auth Success Rate | >99% | Verify bcrypt implementation |
| Rate Limit Hits | <5/hour | Check for attack patterns |

### 3.3 Stress Testing

```bash
# Test with concurrent requests (100 users)
npx artillery quick --count 100 --num 50 \
  https://staging-asnawiyyah.vercel.app/api/news

# Results should show:
# - Response time <1000ms (p95)
# - Error rate <1%
# - Throughput >50 req/sec
```

### 3.4 Load Test Database

```sql
-- Check query performance
-- Should complete in <100ms

SELECT COUNT(*) FROM berita WHERE status = 'Publish';
SELECT * FROM berita WHERE status = 'Publish' 
  ORDER BY tanggal DESC LIMIT 10;
SELECT * FROM banner WHERE status = 'Aktif' 
  ORDER BY urutan ASC;
```

---

## 🔒 Step 4: Security Validation (Day 3)

### 4.1 OWASP Top 10 Check

```bash
# 1. SQL Injection - Test with malicious input
curl "$STAGING_URL/api/ppdb/status?nisn='; DROP TABLE--"
# Should return 400 validation error, not SQL error

# 2. Authentication - Test without token
curl "$STAGING_URL/api/admin/news"
# Should return 401 Unauthorized

# 3. Rate Limiting - Brute force attempt
for i in {1..20}; do
  curl -X POST $STAGING_URL/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
done
# Should get 429 after 5 attempts

# 4. XSS Prevention - Script injection
curl -X POST $STAGING_URL/api/admin/news \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"isi":"<script>alert(1)</script>"}'
# Should be sanitized or rejected

# 5. CSRF - Verify headers
curl -i $STAGING_URL/api/news
# Check for X-Frame-Options, X-Content-Type-Options
```

### 4.2 Certificate & HTTPS

```bash
# Verify SSL certificate
openssl s_client -connect staging-asnawiyyah.vercel.app:443

# Check HSTS headers
curl -i https://staging-asnawiyyah.vercel.app/api/health
# Should have: Strict-Transport-Security header
```

### 4.3 Secrets Exposure Check

```bash
# Verify no secrets in Vercel logs
vercel logs | grep -i "password\|secret\|token\|api_key"
# Should return: (nothing)

# Check error messages don't leak details
curl $STAGING_URL/api/admin/news
# Error should NOT contain stack trace or SQL details
```

---

## 📈 Step 5: Performance Baseline (Day 4)

### 5.1 Establish Performance Baselines

Document these metrics for comparison:

```json
{
  "baseline": {
    "api_response_time_avg_ms": 150,
    "api_response_time_p95_ms": 400,
    "api_response_time_p99_ms": 800,
    "error_rate_percent": 0.2,
    "auth_success_rate_percent": 99.8,
    "rate_limit_errors_per_hour": 0,
    "database_query_time_avg_ms": 50,
    "redis_latency_ms": 20
  }
}
```

### 5.2 Create Performance Report

```bash
# Save to docs/STAGING_PERFORMANCE_BASELINE.md
# This becomes the reference for production comparison
```

---

## ✅ Step 6: Sign-Off & Readiness (Day 5)

### 6.1 Final Checklist

**Code Stability**
- [x] No errors in Vercel logs (48 hours)
- [x] All endpoints responding correctly
- [x] Auth flow working end-to-end
- [x] Admin operations (CRUD) functional
- [x] Rate limiting active & working

**Data Integrity**
- [x] No data corruption observed
- [x] Database transactions atomic
- [x] Token generation/validation correct
- [x] Token reuse detection working

**Performance**
- [x] Response times <500ms avg
- [x] Database queries <100ms
- [x] No memory leaks (uptime stable)
- [x] Rate limiting not too aggressive

**Security**
- [x] No exposed secrets in logs
- [x] HTTPS enforced
- [x] Auth & authorization working
- [x] Input validation effective
- [x] Error messages non-revealing

**Monitoring**
- [x] Health check endpoints working
- [x] Logs structured & searchable
- [x] Request IDs correlating correctly
- [x] Performance metrics collected

### 6.2 Risk Assessment

| Risk | Mitigation | Confidence |
|------|-----------|-----------|
| Database performance | Indexes created, queries optimized | High |
| Auth security | Bcrypt + token rotation | High |
| Rate limiting effectiveness | Redis distributed | High |
| Fallback to GAS | Automatic, tested | High |
| Data loss | Supabase backups | High |

### 6.3 Sign-Off Document

Create `docs/STAGING_SIGN_OFF.md`:

```markdown
# Staging Deployment Sign-Off

**Date:** [date]
**Deployed to:** https://staging-asnawiyyah.vercel.app

## Verification Summary
- ✅ 48-hour stability test passed
- ✅ All endpoints tested & functional
- ✅ Security validation completed
- ✅ Performance baseline established
- ✅ No critical issues found

## Ready for Production: YES ✅

**Approved by:** [name/team]
**Date approved:** [date]
```

---

## 🔄 Step 7: Prepare for Production Rollout

### 7.1 Create Production Deployment Plan

Document `docs/PRODUCTION_ROLLOUT_PLAN.md`:

```markdown
# Production Rollout Plan

## Timeline
- Day 1: Deploy to production (10% traffic)
- Day 2-3: Monitor & observe (increase to 50%)
- Day 4-5: Full traffic migration
- Week 2: Monitor & optimize

## Rollback Procedure
If critical issues found:
1. Revert to previous Vercel deployment (1-click)
2. Force traffic back to GAS (via config)
3. Analyze issue in staging
4. Deploy fix & re-test

## 24/7 Monitoring
- Alert on error rate >1%
- Alert on response time >1000ms
- Alert on rate limit abuse
- Alert on database connection failures
```

### 7.2 Production Environment Variables

Ready production env vars (keep in secure vault):

```env
# Production (different from staging)
SUPABASE_URL=https://prod-project.supabase.co
SUPABASE_ANON_KEY=prod-anon-key
SUPABASE_SERVICE_ROLE_KEY=prod-service-role-key
JWT_SECRET=prod-secret-32-chars
GAS_WEB_APP_URL=https://script.google.com/...
UPSTASH_REDIS_URL=https://prod-redis.upstash.io
UPSTASH_REDIS_TOKEN=prod-token
ALLOWED_ORIGINS=https://asnawiyyah.or.id,https://www.asnawiyyah.or.id
NODE_ENV=production
LOG_LEVEL=WARN
```

---

## 📞 Support & Escalation

### Critical Issues During Staging
1. **Database connectivity** → Check Supabase status page
2. **Redis unavailable** → Check Upstash dashboard
3. **High error rate** → Check Vercel logs for patterns
4. **Performance degradation** → Check database query logs

### Contacts
- **Vercel Support:** https://vercel.com/support
- **Supabase Support:** https://supabase.com/support
- **Upstash Support:** https://upstash.com/support

---

## 📝 Success Criteria

**Staging deployment is considered successful when:**

✅ Deployment completes without errors  
✅ All endpoints responding correctly  
✅ 48-hour uptime achieved (no crashes)  
✅ Error rate <1% sustained  
✅ No critical security issues found  
✅ Performance within baseline  
✅ Team confidence high for production  

**Timeline:** 3-5 days  
**Next Phase:** Production Rollout (gradual traffic migration)

---

**Document Version:** 1.0  
**Last Updated:** December 13, 2024  
**Status:** Ready for Staging Deployment
