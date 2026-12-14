# 🚀 TAHAP 2: Upstash Redis Setup - Step by Step

**Durasi:** ~3 menit  
**Output:** Redis database ready + env vars untuk Vercel

---

## 📌 Apa itu Upstash Redis?

Upstash = Serverless Redis (seperti Vercel untuk databases)
- Free tier: 10,000 commands/hari, cukup untuk testing
- Dipakai untuk: Rate limiting, session cache, token blacklist
- Tidak butuh server sendiri — langsung pakai API

---

## 🎬 STEP 1: Buka Upstash Console

1. Buka: https://console.upstash.com
2. Login atau buat akun baru (pakai GitHub/Google OK)
3. Setelah login, Anda akan lihat dashboard

---

## 🎬 STEP 2: Create Redis Database

1. Klik tombol **"Create Database"** atau **"+ New Database"**
2. Pilih pengaturan:
   - **Name:** `asnawiyyah-ratelimit` (atau nama apapun)
   - **Region:** Pilih region terdekat (Asia Timur, Tokyo, Singapore)
   - **Type:** Pilih **Redis** (bukan Kafka)
   - **Pricing:** Pilih **Free tier** (cukup untuk testing)
3. Klik **Create**
4. Tunggu ~30 detik sampai database ready

**Status ready:** Layar akan berubah ke detail database dengan URL dan token

---

## 🎬 STEP 3: Copy Credentials

Setelah database ready, Anda akan lihat detail seperti ini:

```
Endpoint: https://xxxxxx.upstash.io
Token:    AXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**Copy dua baris ini ke text editor atau notes:**
```
UPSTASH_REDIS_REST_URL=https://xxxxxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=AXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## 🎬 STEP 4: Test Koneksi (Opsional)

Di command line, jalankan:
```bash
curl -X POST https://[ENDPOINT_URL]/ping \
  -H "Authorization: Bearer [TOKEN]" \
  -H "Content-Type: application/json"
```

**Expected response:**
```json
{
  "result": "PONG"
}
```

Jika dapat PONG, berarti Redis sudah siap! ✅

---

## 🎬 STEP 5: Simpan Credentials ke File

Buat atau edit file `.env.local` di root project:

```bash
# Supabase (dari setup sebelumnya)
SUPABASE_URL=https://tkjhfhyabacbyknwrysh.supabase.co
SUPABASE_ANON_KEY=[copas dari Supabase dashboard]
SUPABASE_SERVICE_ROLE_KEY=[copas dari Supabase settings]

# JWT
JWT_SECRET=[generate random, contoh: openssl rand -hex 32]

# Upstash Redis (dari STEP 3)
UPSTASH_REDIS_REST_URL=https://[endpoint]
UPSTASH_REDIS_REST_TOKEN=[token]

# GAS Fallback
GAS_WEB_APP_URL=https://script.google.com/macros/s/[ID]/exec
```

---

## ✅ Checklist Selesai

- [ ] Buka https://console.upstash.com
- [ ] Login dengan GitHub/Google
- [ ] Klik Create Database
- [ ] Isi: Name, Region, Type (Redis), Tier (Free)
- [ ] Klik Create
- [ ] Copy Endpoint & Token
- [ ] Paste ke `.env.local`
- [ ] (Opsional) Test dengan curl /ping

---

## 🎉 Setelah Selesai

Report progress:
```
✅ TAHAP 2 SELESAI - Upstash Redis setup done
```

Maka saya akan lanjut ke **TAHAP 3: Vercel Deployment**

---

## 💡 Tips

- **Free tier Upstash cukup untuk staging** — 10,000 commands/hari OK untuk testing
- Kalau deploy ke production, upgrade ke paid tier
- Token jangan di-share — simpan aman di `.env.local` (di `.gitignore`)
- Jika lupa token, bisa generate token baru di Upstash console

