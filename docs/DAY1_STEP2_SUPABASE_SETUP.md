# ✅ STEP 2: Create Supabase Staging Project

**Time:** 9:30 AM  
**Duration:** 15-20 minutes  
**Goal:** Create Supabase project & get credentials

---

## Task 2.1: Create Supabase Project

**Instructions:**

1. **Go to:** https://supabase.com/dashboard

2. **Login or Sign Up**
   - If already have account → Click "Sign In"
   - New account → Click "Sign Up" (use email)

3. **Create New Project**
   - Click "New Project" button
   - Fill in details:
     ```
     Organization: (your org or new)
     Project name: asnawiyyah-staging
     Database password: [Create strong password - save it!]
     Region: Choose closest to your location
       (e.g., Singapore, US-East, EU-West)
     ```

4. **Click "Create new project"**

5. **Wait for project creation** (5-10 minutes)
   - You'll see a spinner/progress bar
   - Page will auto-refresh when ready
   - You'll see project dashboard

**Expected output:**
```
Project URL: https://[project-id].supabase.co
Anon Key visible
Service Role Key visible
```

---

## Task 2.2: Get Supabase Credentials

Once project is ready, navigate to project dashboard:

1. **Go to:** Project Settings → API
   - URL icon → Copy **Project URL** → Save as SUPABASE_URL
   - "anon public" key → Copy → Save as SUPABASE_ANON_KEY
   - "service_role secret" key → Copy → Save as SUPABASE_SERVICE_ROLE_KEY

**Save these values somewhere safe (temporary file or document):**

```
SUPABASE_URL=https://[your-project-id].supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**What to verify:**
- ✅ All 3 credentials copied correctly
- ✅ No extra spaces or characters
- ✅ Credentials are long (500+ chars)

---

## Task 2.3: Test Supabase Connection

In Supabase console, go to: **SQL Editor → New Query**

**Run simple test query:**
```sql
SELECT NOW();
```

**Expected output:**
```
│    now     │
├────────────┤
│ 2024-12-13 │
│ 10:15:00   │
```

**What to verify:**
- ✅ Query executed successfully
- ✅ Returned current timestamp
- ✅ No connection errors

---

## ✅ STEP 2 SIGN-OFF

If ALL tasks completed: **STEP 2 COMPLETE ✅**

**Summary:**
```
✅ Supabase project created
✅ Project ID: [your-project-id]
✅ All 3 credentials obtained
✅ Connection tested successfully

CREDENTIALS READY:
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
```

---

## ⚠️ Troubleshooting

**Project creation stuck?**
```
- Wait 10+ minutes
- Refresh page
- Check Supabase status: status.supabase.com
```

**Can't find credentials?**
```
1. Project Dashboard
2. Click "Settings" icon (bottom left)
3. Go to "API" tab
4. Under "Project API keys" section
5. Copy both keys
```

**Connection test failed?**
```
- Check internet connection
- Verify credentials are correct
- Check Supabase status page
- Try again in 2-3 minutes
```

---

## 🎯 Ready for STEP 3?

Once you've completed STEP 2 and confirm:
- ✅ Supabase project created
- ✅ All 3 credentials saved
- ✅ Connection tested

Reply with:

**"✅ STEP 2 COMPLETE - [Supabase Project ID]"**

Then I'll guide you through STEP 3: Create Database Tables (10:30 AM)

---

**STEP 2 Timeline:** ~15-20 minutes  
**Current Time:** 9:30 AM  
**Target Completion:** 9:50 AM  
**Waiting for:** Supabase project to be ready
