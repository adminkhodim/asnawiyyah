# ✅ STEP 3: Database Tables - Hybrid Dual-Database Strategy

**Supabase Project ID:** tkjhfhyabacbyknwrysh ✅  
**Status:** Project sudah siap  
**Strategy:** Supabase (Primary) + Apps Script (Backup)

---

## 🎯 Hybrid Database Strategy

```
┌─────────────────────────────────────────┐
│         Vercel API Layer                │
└──────────┬──────────────────────────────┘
           │
      ┌────┴────┐
      ↓         ↓
┌──────────┐ ┌────────────┐
│ Supabase │ │ Apps Script│
│(Primary) │ │  (Backup)  │
│PostgreSQL│ │ Sheets DB  │
└──────────┘ └────────────┘
     ↑              ↑
     └──────┬───────┘
            │
      UI menampilkan
      (diprioritaskan Supabase)
```

**Prinsip:**
- ✅ Data ditulis ke **KEDUA tempat** (Supabase + Apps Script)
- ✅ Data dibaca dari **Supabase dulu** (lebih cepat)
- ✅ Jika Supabase gagal → fallback ke Apps Script
- ✅ Sinkronisasi regular untuk consistency

---

## 📋 STEP 3: Create Database Tables

**Waktu:** 10-15 menit  
**Kesulitan:** ⭐ Mudah (copy-paste SQL)

### BAGIAN A: Buka SQL Editor

**Langkah 1: Di Supabase dashboard, klik sidebar kiri**
- Cari icon SQL (terlihat seperti "{ }")
- Atau cari "SQL Editor"

**Langkah 2: Klik "New Query"**

**Hasil:** Text editor terbuka untuk SQL

---

### BAGIAN B: Copy-Paste SQL Tables

**Langkah 1: Copy SQL berikut (seluruhnya):**

```sql
-- ============================================================
-- TABLE 1: Users (untuk authentication)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'admin' CHECK (role IN ('admin', 'santri', 'wali')),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- ============================================================
-- TABLE 2: Refresh Tokens (untuk token management)
-- ============================================================
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  used_at TIMESTAMP,
  revoked_at TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  created_by_ip VARCHAR(50)
);

-- ============================================================
-- TABLE 3: Berita/News (untuk artikel/berita)
-- ============================================================
CREATE TABLE IF NOT EXISTS berita (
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

-- ============================================================
-- TABLE 4: Banner (untuk promosi/iklan)
-- ============================================================
CREATE TABLE IF NOT EXISTS banner (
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

-- ============================================================
-- TABLE 5: PPDB Pendaftar (untuk registrasi PPDB)
-- ============================================================
CREATE TABLE IF NOT EXISTS ppdb_pendaftar (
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

-- ============================================================
-- CREATE INDEXES (untuk performa query)
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_berita_status ON berita(status);
CREATE INDEX IF NOT EXISTS idx_berita_tanggal ON berita(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_banner_status ON banner(status);
CREATE INDEX IF NOT EXISTS idx_ppdb_nisn ON ppdb_pendaftar(nisn);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE berita ENABLE ROW LEVEL SECURITY;
ALTER TABLE banner ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- CREATE PUBLIC READ POLICIES
-- ============================================================
CREATE POLICY "berita_public_read" ON berita
  FOR SELECT USING (status = 'Publish');

CREATE POLICY "banner_public_read" ON banner
  FOR SELECT USING (status = 'Aktif');

-- ============================================================
-- DONE! Tables created successfully
-- ============================================================
```

**Langkah 2: Paste di SQL Editor**
- Di text editor Supabase, delete text default
- Paste seluruh SQL di atas
- Lihat syntax highlighting (warna-warni)

**Langkah 3: Klik tombol "Run"**
- Tombol berwarna hijau di kanan bawah
- Atau tekan `Ctrl + Enter`

**Langkah 4: Tunggu hasil**
- Jika berhasil → lihat "Success" atau "Executed"
- Jika error → lihat error message (cek typo di SQL)

**Hasil yang diharapkan:**
```
✅ Executed successfully
5 tables created
5 indexes created
2 policies enabled
```

---

### BAGIAN C: Verifikasi Tabel Sudah Dibuat

**Langkah 1: Klik "Table Editor" (sidebar kiri)**

**Langkah 2: Di dropdown, pilih nama tabel satu per satu:**

```
✅ users
✅ refresh_tokens
✅ berita
✅ banner
✅ ppdb_pendaftar
```

**Langkah 3: Verifikasi muncul di list:**
- Jika tabel ada → SUKSES ✅
- Jika tabel tidak muncul → cek SQL error

---

## 📊 Hasil STEP 3

Setelah SQL dijalankan, Anda akan memiliki:

**5 Database Tables:**
```
✅ users                 - Penyimpanan user/admin
✅ refresh_tokens        - Token management
✅ berita               - News/artikel
✅ banner               - Promotional banners
✅ ppdb_pendaftar       - PPDB registrations
```

**5 Database Indexes:**
```
✅ idx_berita_status    - Query berita faster
✅ idx_berita_tanggal   - Sort by date
✅ idx_banner_status    - Query banner faster
✅ idx_ppdb_nisn        - Lookup PPDB by NISN
✅ idx_refresh_tokens   - User token lookup
```

**2 Security Policies (RLS):**
```
✅ berita_public_read   - Public dapat baca artikel
✅ banner_public_read   - Public dapat baca banner
```

---

## 🎯 Checklist STEP 3

- [ ] Buka SQL Editor di Supabase
- [ ] Click "New Query"
- [ ] Copy-paste seluruh SQL di atas
- [ ] Click "Run"
- [ ] Lihat "Success" message
- [ ] Buka "Table Editor"
- [ ] Verifikasi 5 tabel ada
- [ ] Verifikasi 5 indexes ada
- [ ] Verifikasi 2 policies ada

---

## ✅ STEP 3 COMPLETE

Setelah semua selesai, laporkan:

**"✅ STEP 3 SELESAI - 5 tables created"**

Maka saya akan lanjutkan ke STEP 4: **Insert Test Admin User** ✅
