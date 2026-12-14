# Vercel Production Deployment Checklist

## ✅ Code Changes Completed

### Router Refactoring
- [x] Migrated `api/admin.js` to use clean Router pattern
- [x] Migrated `api/public.js` to use clean Router pattern
- [x] Replaced 40+ lines of regex routing with declarative route registration
- [x] Improved parameter extraction with `req.params.id` instead of URL parsing
- [x] Verified router pattern matching with test suite (4/4 tests passing)

### Routes Registered

**Admin Routes (10 total):**
```
GET    /api/admin/news
POST   /api/admin/news
PUT    /api/admin/news/:id
DELETE /api/admin/news/:id
GET    /api/admin/banner
POST   /api/admin/banner
PUT    /api/admin/banner/:id
DELETE /api/admin/banner/:id
PATCH  /api/admin/banner/:id/status
GET    /api/admin/ppdb
PATCH  /api/admin/ppdb/:id/status
```

**Public Routes (4 total):**
```
GET  /api/news
GET  /api/banner
GET  /api/ppdb/status
POST /api/ppdb
```

## 🔄 Deployment Steps

### Step 1: Authenticate with Vercel
```bash
vercel login
# Follow the prompts to authenticate
# This will create ~/.vercel/auth.json
```

### Step 2: Deploy to Production
```bash
npm run deploy
# Or: vercel --prod
```

### Step 3: Verify Deployment
```bash
# Check deployment status
npm run logs
# Or: vercel logs --follow
```

### Step 4: Test Production Endpoints
Run the test suite against production:
```bash
# Update API_URL in scripts/test_api.js to production URL
API_URL=https://asnawiyyah.vercel.app npm run test:api
```

## 🧪 Testing

### Local Router Tests
- ✅ Pattern matching for simple routes
- ✅ Parameter extraction from dynamic routes  
- ✅ 404 handling for undefined routes
- ✅ Support for nested parameters (e.g., `/banner/:id/status`)

### Pre-Deployment Verification
Before production deployment:
1. Run syntax check: `node --check api/admin.js api/public.js`
2. Test router patterns locally
3. Verify environment variables in Vercel project settings:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_ANON_KEY`
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `GAS_WEB_APP_URL` (optional, for backup)

## 📋 Environment Variables Required

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_ANON_KEY=eyJ...
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
GAS_WEB_APP_URL=https://script.google.com/macros/d/...
```

## 🚀 Next Steps

1. **User authenticates with Vercel**
   - User runs: `vercel login`
   - Creates auth token at ~/.vercel/auth.json

2. **Deploy to production**
   - Run: `npm run deploy`
   - Vercel builds and deploys the application

3. **Verify deployment**
   - Check logs: `npm run logs`
   - Test production endpoints

4. **Go live**
   - Monitor error rates
   - Verify all endpoints are responding
   - Announce to users

## 📊 Deployment Benefits

- **Cleaner routing logic**: Router class replaces fragile regex patterns
- **Better maintainability**: Declarative route registration
- **Improved reliability**: Proper parameter extraction
- **Easier debugging**: Clear route-to-handler mapping
- **Future-proof**: Easy to add new routes

## 🔧 Rollback Plan

If deployment fails:
1. `vercel --prod` will not update production until verified
2. Previous deployment remains live
3. Can fix issues locally and re-deploy
4. Or manually revert to previous commit if needed
