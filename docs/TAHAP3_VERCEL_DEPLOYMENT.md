# 🚀 TAHAP 3: Vercel Deployment - Step by Step

**Durasi:** ~10 menit  
**Output:** API live di Vercel staging dengan semua endpoints tested

---

## 📌 Prerequisites Check

Sebelum mulai, pastikan:
- ✅ `.env.local` sudah ada dengan semua credentials
- ✅ `npm install` sudah dijalankan
- ✅ Vercel CLI sudah installed (`npm i -g vercel`)

Jika belum install Vercel CLI:
```bash
npm install -g vercel
```

---

## 🎬 STEP 1: Build Project

Compile Tailwind CSS dan verifikasi syntax:

```bash
npm run build
```

**Expected output:**
```
✓ Tailwind CSS compiled to css/styles.min.css
Build successful!
```

Jika ada error, lapor ke saya sekarang.

---

## 🎬 STEP 2: Test Locally dengan Vercel Dev

Jalankan dev server yang mirror Vercel environment:

```bash
vercel dev
```

**Expected output:**
```
> Ready! Available at http://localhost:3000
```

Vercel dev server akan:
- Load `.env.local` variables
- Run serverless functions dari `api/` folder
- Mirror Vercel behavior 100%

---

## 🎬 STEP 3: Test Endpoints Locally

Buka terminal baru, test endpoints:

```bash
# Health check
curl http://localhost:3000/api/health

# Get berita (public)
curl http://localhost:3000/api/news

# Get banner (public)
curl http://localhost:3000/api/banner

# Try login (akan fail, tapi itu OK untuk test)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@asnawiyyah.sch.id","password":"Admin@123"}'
```

**Expected:**
- Health check → `{ status: "ok" }`
- News/banner → data atau error message
- Login → JWT tokens atau 401 error (normal jika ada issue)

Jika semua OK, lanjut ke STEP 4.

---

## 🎬 STEP 4: Setup Vercel Project

### 4a. Login ke Vercel

```bash
vercel login
```

Browser akan buka, login dengan akun Vercel Anda.

### 4b. Link ke Project

Pilih "Link to existing project" atau buat baru:

```bash
vercel link
```

Ikuti prompts:
- **Scope**: Pilih team/personal Anda
- **Project name**: `asnawiyyah` (atau nama pilihan)
- **Framework**: Pilih "Other"
- **Root directory**: `.` (root)

**Expected output:**
```
✓ Project linked to asnawiyyah
```

Ini akan create file `.vercel/project.json` di root (jangan commit ke git).

---

## 🎬 STEP 5: Setup Environment Variables di Vercel

Pull env vars dari `.env.local` ke Vercel:

```bash
vercel env pull
```

Ini akan create `.env.local` jika belum ada (overwrite jika sudah ada).

Atau setup manual di Vercel dashboard:
1. Buka https://vercel.com/dashboard
2. Pilih project `asnawiyyah`
3. Settings → Environment Variables
4. Add semua dari `.env.local`:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `JWT_SECRET`
   - `GAS_WEB_APP_URL`

---

## 🎬 STEP 6: Deploy ke Staging

```bash
vercel deploy --env-file .env.local
```

Flags:
- `--env-file .env.local` — Load env dari file lokal
- Jika ingin preview dulu, tambah `--prebuilt` (opsional)

**Expected output:**
```
✓ Deployment complete!
  Vercel project: asnawiyyah
  Production URL: https://asnawiyyah.vercel.app
  Staging URL: https://asnawiyyah-staging.vercel.app
```

Copy URL staging Anda (akan berupa `https://asnawiyyah-[random].vercel.app`)

---

## 🎬 STEP 7: Test di Vercel Staging

Ganti `localhost:3000` dengan URL Vercel Anda:

```bash
# Health check
curl https://asnawiyyah-[random].vercel.app/api/health

# Get berita
curl https://asnawiyyah-[random].vercel.app/api/news

# Get banner
curl https://asnawiyyah-[random].vercel.app/api/banner

# Try login
curl -X POST https://asnawiyyah-[random].vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@asnawiyyah.sch.id","password":"Admin@123"}'
```

**Success indicators:**
- ✅ Health check returns `{ status: "ok" }`
- ✅ News/banner returns data
- ✅ Login returns `{ status: "success", data: { accessToken, refreshToken, ... } }`
- ✅ Rate limit headers in response (`X-RateLimit-*`)

---

## ⚠️ Troubleshooting

| Error | Solusi |
|-------|--------|
| `Module not found: @upstash/redis` | Run `npm install` lagi, cek `node_modules` ada |
| `UPSTASH_REDIS_REST_URL not set` | Pastikan `.env.local` ada dengan semua vars |
| `Supabase connection failed` | Pastikan `SUPABASE_SERVICE_ROLE_KEY` benar (bukan anon key) |
| `401 Unauthorized` on login | Password hash di DB mungkin tidak match, test di Supabase direct |
| `429 Too Many Requests` | Redis rate limit aktif — tunggu 1 menit atau reset di console |

---

## ✅ Deployment Checklist

- [ ] `npm run build` → no errors
- [ ] `vercel dev` → server running di localhost:3000
- [ ] Test 4 endpoints locally → semua OK
- [ ] `vercel login` → authenticated
- [ ] `vercel link` → project linked
- [ ] `vercel env pull` → env vars loaded
- [ ] `vercel deploy` → deployment success
- [ ] Test 4 endpoints di Vercel URL → semua OK
- [ ] Check Vercel logs: `vercel logs [deployment-id]`

---

## 🎉 Setelah Selesai

Report progress:
```
✅ TAHAP 3 SELESAI - Vercel deployment live at [URL]
```

**Next: Testing & Production Prep**
1. Run full test suite
2. Test auth flow end-to-end
3. Verify rate limiting works
4. Set up monitoring/alerts
5. Migrate remaining GAS endpoints

