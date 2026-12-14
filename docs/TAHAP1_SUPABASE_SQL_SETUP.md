# 🚀 TAHAP 1: Supabase SQL Setup - Step by Step

**Durasi:** ~5 menit  
**Output:** Tabel `user_tokens` + Admin user ready untuk login

---

## 📌 Persiapan

Sebelum mulai, pastikan Anda sudah:
- ✅ Login ke Supabase: https://supabase.com/dashboard
- ✅ Buka project `asnawiyyah-db` (atau nama project Anda)
- ✅ Copy SQL dari bagian di bawah

---

## 🎬 STEP 1: Buka SQL Editor

1. Di dashboard Supabase, klik sidebar **SQL Editor** (icon database)
2. Klik tombol **+ New Query** di pojok kanan atas
3. Sebuah editor baru akan terbuka dengan tab kosong "Untitled query"

**Screenshot indicator:** Anda harus lihat editor dengan syntax highlighting

---

## 🎬 STEP 2: Copy SQL Script

Salin **SELURUH** SQL di bawah ini (dari `CREATE TABLE` sampai `SELECT`):

```sql
-- ============================================================
-- STEP 1: Buat tabel user_tokens (token management kustom)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    TEXT NOT NULL,
  token      TEXT UNIQUE NOT NULL,
  revoked    BOOLEAN DEFAULT false,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- Index untuk performa query
CREATE INDEX IF NOT EXISTS idx_user_tokens_token  ON user_tokens(token);
CREATE INDEX IF NOT EXISTS idx_user_tokens_user   ON user_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tokens_active ON user_tokens(user_id) WHERE revoked = false;

-- ============================================================
-- STEP 2: Pastikan kolom di tabel users sudah ada
-- ============================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS role   VARCHAR(50) DEFAULT 'admin';
ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

-- ============================================================
-- STEP 3: Insert admin user pertama
-- Password: Admin@123 (WAJIB ganti setelah login pertama!)
-- ============================================================
INSERT INTO users (email, password_hash, role, status)
VALUES (
  'admin@asnawiyyah.sch.id',
  '$2b$10$Ia2EQh1ZzG10iL1Ma5yuE.az2bXCGgoCztL24pNhCfjaXhx12/Sdq',
  'admin',
  'active'
)
ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- STEP 4: Verifikasi semua tabel sudah setup dengan benar
-- ============================================================
SELECT 
  'user_tokens' as table_name,
  COUNT(*) as column_count,
  'Created' as status
FROM information_schema.columns
WHERE table_name = 'user_tokens' AND table_schema = 'public'
UNION ALL
SELECT 
  'users',
  COUNT(*),
  'Updated'
FROM information_schema.columns
WHERE table_name = 'users' AND table_schema = 'public';
```

---

## 🎬 STEP 3: Paste ke SQL Editor

1. Klik di area editor (kotak putih kosong)
2. Tekan `Ctrl+A` (select all jika ada teks sebelumnya)
3. Paste: `Ctrl+V`
4. Semua SQL akan muncul di editor

---

## 🎬 STEP 4: Jalankan Query

1. Klik tombol **Run** (hijau, di pojok kanan atas)
   - Atau tekan `Ctrl+Enter`

2. Tunggu sampai hasil muncul di bawah

**Status sukses:** Lihat bagian bawah editor, akan ada dua hasil:
```
table_name    | column_count | status
--------------+--------------+---------
user_tokens   | 6            | Created
users         | 11           | Updated
```

Jika ada error, baca pesan error-nya (biasanya di warna merah).

---

## ✅ STEP 5: Verifikasi Hasil

Jalankan query ini TERPISAH untuk double-check:

```sql
-- Cek tabel user_tokens
SELECT * FROM user_tokens LIMIT 1;

-- Cek admin user sudah terinsert
SELECT email, role, status FROM users WHERE email = 'admin@asnawiyyah.sch.id';
```

**Expected output:**
- Query pertama: Tabel kosong (0 rows) → OK, belum ada token yang disimpan
- Query kedua: 1 row dengan email `admin@asnawiyyah.sch.id`, role `admin`, status `active`

---

## ⚠️ Jika Ada Error

| Error | Solusi |
|-------|--------|
| `relation "user_tokens" already exists` | Bagus! Tabel sudah ada. Lanjut ke STEP 5 untuk verifikasi |
| `column "password_hash" of relation "users" already exists` | Bagus! Kolom sudah ada. Lanjut ke STEP 5 |
| `duplicate key value violates unique constraint "users_email_key"` | Admin sudah ada di DB. Cek dengan query di STEP 5 |
| `permission denied for schema public` | Hubungi admin Supabase, role user perlu ALTER TABLE permission |

---

## 📋 Checklist Sukses

- [ ] Buka SQL Editor di Supabase
- [ ] Copy-paste SQL script di atas
- [ ] Klik Run
- [ ] Lihat hasil: 2 tabel (user_tokens Created, users Updated)
- [ ] Jalankan query verifikasi
- [ ] Email admin@asnawiyyah.sch.id muncul dengan role admin

---

## 🎉 Setelah Selesai

Report progress dengan mengetik:
```
✅ TAHAP 1 SELESAI - Supabase SQL setup done
```

Maka saya akan lanjut ke **TAHAP 2: Upstash Redis Setup**

---

## 💡 Tips

- Jangan khawatir kalau ada "ON CONFLICT DO NOTHING" — itu untuk mencegah error jika sudah ada
- Password admin `Admin@123` WAJIB diganti setelah login pertama
- Jangan share hash password ini ke orang lain — hash sudah aman (tidak bisa di-decrypt)
- Jika ingin reset password admin: drop row di `users` dan insert ulang dengan hash baru

