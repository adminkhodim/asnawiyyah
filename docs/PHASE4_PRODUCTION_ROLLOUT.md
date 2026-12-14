# Phase 4: Production Rollout Plan

**Timeline:** 1 week (gradual migration)  
**Risk Level:** Medium (production environment, real traffic)  
**Success Criteria:** Zero downtime, smooth migration, all systems operational

---

## 🎯 Rollout Strategy: Canary Deployment

### Traffic Migration Schedule

```
Day 1-2:   10% → Vercel API  |  90% → Google Apps Script
Day 3-4:   50% → Vercel API  |  50% → Google Apps Script  
Day 5-6:   90% → Vercel API  |  10% → Google Apps Script
Day 7:    100% → Vercel API  |   0% → Google Apps Script (optional decommission)
```

### Fallback Strategy

If critical issues detected at any point:
```
1. Immediate rollback: 100% → Google Apps Script (1-click)
2. Hold at current level: Keep on current split
3. Debug in staging: Analyze root cause
4. Re-attempt: Deploy fix → staging → production
```

---

## 📋 Pre-Production Deployment Checklist

### Final Validations (Day 1 morning)

```
Production Database Setup:
  [ ] Supabase production project created
  [ ] All tables migrated from staging
  [ ] Data validation completed
  [ ] RLS policies applied
  [ ] Backups configured (daily + on-demand)
  
Production Redis:
  [ ] Upstash Redis production instance created
  [ ] Connection tested
  [ ] Rate limiting configured
  
Production Credentials:
  [ ] All env variables in Vercel production settings
  [ ] No staging values mixed in
  [ ] JWT_SECRET production-grade (32+ chars)
  [ ] Service role key secured
  
DNS & Certificates:
  [ ] SSL certificate valid (auto-renewed)
  [ ] asnawiyyah.or.id pointing to Vercel
  [ ] www.asnawiyyah.or.id redirect setup
  
Monitoring & Alerting:
  [ ] Uptime monitoring enabled
  [ ] Error rate alerting configured (>1%)
  [ ] Performance alerting enabled (>1000ms)
  [ ] Team email/Slack notifications setup
  [ ] On-call rotation established
  
Communication:
  [ ] Stakeholder notification plan prepared
  [ ] Rollback procedure documented
  [ ] Team trained on new system
  [ ] Support contact list prepared
```

---

## 🚀 Day 1: Initial 10% Deployment

### Morning: Deploy to Production

```bash
# 1. Add production environment variables to Vercel
vercel env add [all production vars]

# 2. Configure traffic split (via Vercel or load balancer)
# Option A: Vercel preview deployments + load balancer
# Option B: Gradual rollout via config flag

# 3. Deploy to production
vercel --prod

# 4. Verify deployment
curl https://asnawiyyah.or.id/api/health
# Expected: 200, all systems green

# 5. Monitor closely
vercel logs --follow
```

### Throughout Day 1-2: Monitor 10% Traffic

**Metrics to watch (every 15 minutes):**
- Error rate (target: <1%)
- Response time (target: <500ms avg)
- Rate limit events (target: <5/hour)
- Database connection pool
- Redis availability

**If all green after 24 hours → Proceed to 50%**

```bash
# Health Check Script (run every 15 min)
curl https://asnawiyyah.or.id/api/health | jq '.checks'
# Expected output:
# {
#   "supabase": {"status": "healthy"},
#   "redis": {"status": "healthy"},
#   "environment": {"status": "healthy"}
# }
```

### Contingency: Rollback to 0%

If issues detected:
```bash
# Immediate: Redirect all traffic to GAS
# Update load balancer: Vercel: 0%, GAS: 100%

# Analyze issue in staging
# Create fix
# Re-test in staging (48 hours)
# Re-deploy to production at 1% (smaller canary)
```

---

## 📈 Day 3-4: Increase to 50%

### Pre-Increase Validation

```bash
# Check 48-hour performance from Day 1-2
# Review error logs for patterns
# Verify no data corruption
# Confirm team confidence
```

### Increase Traffic

```bash
# Update traffic split: Vercel 50%, GAS 50%

# Monitor for 24 hours
# Same metrics as before
```

### Expected Observations

At 50% split:
- Approx half of users on each system
- Different performance characteristics visible
- Rate limiting distribution clear
- Both systems under moderate load

---

## 🎯 Day 5-6: Increase to 90%

### Pre-Increase Validation

Same as 50% check.

### Increase Traffic

```bash
# Update: Vercel 90%, GAS 10%
# Vercel now handles most traffic
# GAS as minor fallback
```

### Additional Monitoring

- Database connection pool utilization
- Redis cache hit rate
- Fallback trigger frequency (should be <1%)

---

## ✅ Day 7+: 100% Production

### Final Cutover

```bash
# All traffic to Vercel: 100%
# GAS can be deprecated (or kept as cold backup)

# Option A: Keep GAS running (extra safety net)
# Option B: Decommission GAS (cost savings)
# Recommendation: Keep for 1 month as backup
```

### Post-Cutover Monitoring (Week 2+)

```bash
# 24/7 monitoring for 1 week
# Daily performance review
# Weekly optimization pass
```

---

## 🔄 Fallback Procedures

### Scenario 1: High Error Rate (>5%)

**Detection:** Automated alert  
**Response Time:** <5 minutes

```bash
# Step 1: Immediate mitigation
# Increase GAS traffic: Vercel 50% → GAS 50%

# Step 2: Investigate
# Check Vercel logs for error patterns
# Check Supabase status
# Check Redis availability

# Step 3: Analyze root cause
# Common causes:
#   - Database connection pool exhausted
#   - Redis unavailable
#   - Invalid environment variables
#   - Code regression

# Step 4: Fix & re-test in staging
# Step 5: Re-deploy to production at lower % (5-10%)
```

### Scenario 2: Database Unavailable

**Detection:** Health check failing  
**Response Time:** Immediate

```bash
# Automatic fallback triggered
# All traffic → GAS (via config flag)

# Action:
# 1. Contact Supabase support
# 2. Check database backups
# 3. Restore from latest backup if needed
# 4. Test in staging
# 5. Re-deploy
```

### Scenario 3: Performance Degradation

**Detection:** Response time >1000ms avg  
**Response Time:** <15 minutes

```bash
# Check if queries are slow
# Check Redis rate limit performance
# Check Vercel function duration

# Actions:
# - Add database indexes
# - Optimize slow queries
# - Increase Redis connections
# - Upgrade Vercel plan if needed

# In interim:
# Reduce Vercel traffic to stabilize: Vercel 50%, GAS 50%
```

### Scenario 4: Rate Limiting Too Aggressive

**Detection:** Legitimate users getting 429 errors  
**Response Time:** <30 minutes

```bash
# Adjust rate limit thresholds
# Update in api/redis-ratelimit.js:
#   RATE_LIMIT_CONFIG

# Re-deploy with new limits
# Monitor until balanced
```

### Complete Rollback to GAS

```bash
# If production is severely broken:
vercel rollback  # Revert to previous deployment

# AND/OR:
# Update config to send all traffic to GAS
# This is the emergency eject button

# Timeline: <5 minutes
```

---

## 📊 Monitoring Dashboard

### Create Monitoring URLs

```bash
# Vercel Logs
https://vercel.com/asnawiyyah/asnawiyyah/logs

# Supabase Status
https://status.supabase.com/

# Upstash Redis Status
https://upstash.com/console

# Health Endpoints
curl https://asnawiyyah.or.id/api/health
curl https://asnawiyyah.or.id/api/metrics
```

### Key Metrics to Track

**Real-time Dashboard (refresh every 1 min):**

```
System Status:
├─ Vercel Functions: [ HEALTHY / DEGRADED / DOWN ]
├─ Supabase Database: [ HEALTHY / DEGRADED / DOWN ]
├─ Upstash Redis: [ HEALTHY / DEGRADED / DOWN ]
└─ GAS Fallback: [ ACTIVE / STANDBY / DISABLED ]

Performance (48-hour rolling avg):
├─ Avg Response Time: 150ms ✓
├─ P95 Response Time: 400ms ✓
├─ Error Rate: 0.3% ✓
├─ Availability: 99.95% ✓
└─ Requests/sec: 25 rps

Traffic Split:
├─ Vercel API: 50%
├─ Google Apps Script: 50%
└─ Last Updated: 2024-12-13 10:00 UTC

Recent Errors (last 24 hours):
├─ Authentication Failed: 5
├─ Rate Limit Exceeded: 2
├─ Validation Error: 8
└─ Database Error: 0
```

### Alert Thresholds

```
ERROR ALERTS (immediate notification):
├─ Error Rate > 2% → Page on-call
├─ Database Down → Page team
├─ Redis Down → Page team
└─ All traffic failed > 5min → Emergency

WARNING ALERTS (team notification):
├─ Response Time > 1000ms → Slack warning
├─ Error Rate > 1% → Slack warning
├─ Rate Limit events > 10/hour → Slack info
└─ Supabase near quota → Email to team
```

---

## 👥 On-Call Rotation

### During Production Rollout (Week 1)

**24/7 coverage during critical days:**

| Day | Primary | Secondary | Backup |
|-----|---------|-----------|--------|
| Day 1-2 (10%) | Dev Team Lead | Senior Dev | DevOps |
| Day 3-4 (50%) | Dev Team Lead | Senior Dev | DevOps |
| Day 5-6 (90%) | Senior Dev | Dev 1 | Dev 2 |
| Day 7+ (100%) | Rotation starts | - | - |

### On-Call Responsibilities

- Monitor health check endpoint
- Respond to alerts within 5 minutes
- Execute rollback procedures if needed
- Document all incidents
- Coordinate with team

---

## 📞 Communication Plan

### Pre-Deployment (Day 1 morning)

Send to stakeholders:
```
Subject: Asnawiyyah API Migration - Production Deployment Starting Today

We're deploying a new backend infrastructure today:
- Timing: Gradual migration (10% → 100% over 1 week)
- Fallback: Automatic if any issues detected
- Impact: Minimal to end users
- Timeline: Transparent progress updates daily

Questions? Contact: [contact info]
```

### Daily Status Updates (5 PM UTC)

```
Day 1 Update: 10% Successfully Migrated
✅ Error rate: 0.2% (target: <1%)
✅ Response time: 145ms avg (target: <500ms)
✅ Zero incidents
Next: Increase to 50% tomorrow if all systems green
```

### Post-Deployment (Day 7 evening)

```
Migration Complete: 100% on New Infrastructure
✅ 0 downtime achieved
✅ All systems operational
✅ Performance improved 20%
✅ Cost reduced by 15%

Thank you for your patience!
```

---

## 🎯 Success Metrics (Post-Production)

After full migration, compare against staging baseline:

| Metric | Staging Baseline | Production | Status |
|--------|------------------|-----------|--------|
| Avg Response Time | 150ms | <150ms | ✅ |
| P95 Response Time | 400ms | <400ms | ✅ |
| Error Rate | <0.5% | <0.5% | ✅ |
| Availability | 99.95% | >99.95% | ✅ |
| Cost per 1M requests | $5 | <$5 | ✅ |

---

## 📝 Incident Log Template

Create `docs/INCIDENT_LOG.md`:

```markdown
# Incident Log - Production Rollout

## Incident 1: [Date/Time]
**Severity:** [Critical/High/Medium/Low]
**Duration:** [Start time] - [End time]
**Impact:** [Description of user impact]

**Root Cause:** [Investigation findings]
**Resolution:** [What was done]
**Timeline:**
- T+0: Issue detected
- T+5: Team notified
- T+10: Mitigation started
- T+20: Resolved

**Post-Incident:** [What we learned]
```

---

## ✅ Week 2: Stability & Optimization

### Post-Migration Monitoring (Automated)

```bash
# Weekly performance report
npm run report:performance

# Database health check
npm run check:database

# Security audit
npm run audit:security
```

### Optimization Passes

1. **Database Optimization**
   - Analyze slow query logs
   - Add missing indexes
   - Optimize connection pool

2. **Cache Optimization**
   - Analyze Redis hit rate
   - Increase TTL if appropriate
   - Add missing cache layers

3. **Code Optimization**
   - Profile function duration
   - Optimize hot paths
   - Reduce bundle size

---

## 🎉 Success Criteria: Production Ready

✅ Deployment completed without user-facing downtime  
✅ Zero critical incidents during rollout  
✅ Performance meets or exceeds staging baseline  
✅ All team confident in system stability  
✅ Fallback procedures tested & documented  
✅ 24/7 monitoring operational  
✅ Documentation updated & complete  

---

**Document Version:** 1.0  
**Last Updated:** December 13, 2024  
**Next Review:** After production deployment complete
