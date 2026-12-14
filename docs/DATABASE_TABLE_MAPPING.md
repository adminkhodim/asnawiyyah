# Database Table Mapping: Supabase ↔ API Handlers

**Project:** tkjhfhyabacbyknwrysh  
**Updated:** December 13, 2024  
**Status:** Verified dari js/api.js + Table Editor screenshots

---

## ✅ Tabel yang Sudah Ada di Supabase

Berdasarkan screenshot Table Editor (scroll dua halaman):

```
admin_identities        auth_audit_log
auth_sessions           alumni
banner            ✅    berita            ✅
data_al...              galeri
izin_asatidz            izin_perpulangan
jadwal_kegiatan         kedisiplinan_logs
kedisiplinan_master     notifikasi
otp_cache               otp_challenges
pegawai                 pendaftar_ppdb    ✅
pengasuh_identities     pengaturan
programs                roles_permissions
santri_...              students
tahfidz_capaian         tahfidz_halaqah
tahfidz_jadwal_sesi     tahfidz_logs
tahfidz_presensi        tahfidz_target
unit_kegiatan           users             ✅
wali_identities         wali_santri_map
wali_s...
```

---

## 📋 Mapping: API Endpoint → Tabel Supabase

| Endpoint | Tabel Supabase | Nama di js/api.js | Status |
|----------|---------------|-------------------|--------|
| `GET /api/news` | `berita` | `berita` | ✅ Exact match |
| `GET /api/banner` | `banner` | `banner` | ✅ Exact match |
| `GET /api/ppdb/status` | `pendaftar_ppdb` | - | ✅ Confirmed |
| `POST /api/ppdb` | `pendaftar_ppdb` | - | ✅ Confirmed |
| `GET /api/admin/news` | `berita` | `berita` | ✅ Exact match |
| `POST /api/admin/news` | `berita` | `berita` | ✅ Exact match |
| `GET /api/admin/banner` | `banner` | `banner` | ✅ Exact match |
| `POST /api/admin/banner` | `banner` | `banner` | ✅ Exact match |
| `GET /api/admin/ppdb` | `pendaftar_ppdb` | - | ✅ Confirmed |
| `GET /api/health` | `users` (count check) | - | ✅ Confirmed |

---

## 🔑 Column Names Verified dari js/api.js

### Tabel `berita`
```
news_id         ← primary key
slug            ← URL slug
judul           ← title
ringkasan       ← summary
isi             ← content (HTML)
kategori        ← category
status          ← 'Publish' | 'Draft'
tanggal         ← publish date
penulis         ← author
gambar_url      ← main image URL
foto_url        ← alternative image URL
views           ← view count
created_at      ← timestamp
```

### Tabel `banner`
```
id_banner       ← primary key
nama_banner     ← banner name
gambar_url      ← image URL
tipe_aksi       ← action type
target_aksi     ← action target (URL)
urutan          ← sort order
status          ← 'Aktif' | 'Nonaktif'
created_at      ← timestamp
```

### Tabel `pendaftar_ppdb`
```
id              ← primary key
nisn            ← NISN (10 digits)
nama            ← student name
email           ← email
no_hp           ← phone
alamat          ← address
asal_sekolah    ← previous school
nama_ortu_wali  ← parent name
status          ← 'Menunggu' | 'Lolos' | 'Tidak Lolos'
no_urut         ← registration number
hasil           ← result notes
tanggal_daftar  ← registration date
```

### Tabel `users`
```
id              ← primary key
email           ← email (unique)
password_hash   ← bcrypt hash
role            ← 'admin' | 'santri' | 'wali'
status          ← 'active' | 'inactive'
created_at      ← timestamp
```

### Tabel `notifikasi`
```
id              ← primary key
judul           ← title
kategori        ← category
tanggal         ← date
ringkasan       ← summary
isi             ← content
gambar_url      ← image URL
is_popup        ← boolean
status          ← active/inactive
created_at      ← timestamp
```

### Tabel `jadwal_kegiatan`
```
id / id_jadwal  ← primary key
tipe            ← 'harian' | 'mingguan' | etc
waktu           ← time
kegiatan / nama ← activity name
deskripsi       ← description
badge           ← badge text
urutan          ← sort order
status          ← 'Aktif' | 'Nonaktif'
```

### Tabel `programs`
```
id              ← primary key
nama            ← program name
deskripsi       ← description
highlights      ← JSON array
highlights_json ← JSON (alternative)
detail          ← JSON object
detail_json     ← JSON (alternative)
status          ← 'published'
sort_order      ← sort order
```

### Tabel `roles_permissions`
```
role_key                ← role identifier
active_permissions_json ← JSON array of permissions
```

---

## 🔄 GAS Action → Supabase Table Mapping

| GAS Action | Supabase Table | Method |
|-----------|---------------|--------|
| `getKabar` | `berita` | SELECT WHERE status='Publish' |
| `getBanner` | `banner` | SELECT WHERE status='Aktif' |
| `checkStatus` | `pendaftar_ppdb` | SELECT WHERE nisn=? |
| `submitPPDB` | `pendaftar_ppdb` | INSERT |
| `saveBerita` | `berita` | INSERT/UPDATE |
| `saveBanner` | `banner` | INSERT/UPDATE |
| `deleteBanner` | `banner` | DELETE |
| `toggleBanner` | `banner` | UPDATE status |
| `getNotifikasi` | `notifikasi` | SELECT |
| `getJadwalKegiatan` | `jadwal_kegiatan` | SELECT |
| `getRolePermissions` | `roles_permissions` | SELECT |
| `program.listPublished` | `programs` | SELECT WHERE status='published' |

---

## ⚠️ Tables Requiring Additional Check

Tabel ini perlu dicek kolomnya langsung di Supabase:

1. `refresh_tokens` - Perlu kolom: `used_at`, `revoked_at`, `created_by_ip`
2. `auth_sessions` - Sudah ada, mungkin bisa dipakai untuk token management
3. `auth_audit_log` - Sudah ada, bagus untuk security logging
4. `students` vs `santri_...` - Mana yang dipakai untuk santri data?
5. `pengasuh_identities` vs `users` - Mana yang dipakai untuk admin login?

---

## 🚨 Action Items

### Immediate (sebelum deploy):
1. ✅ `api/public.js` - Updated dengan nama tabel exact
2. ✅ `api/admin.js` - Updated dengan nama tabel exact
3. ⏳ Cek apakah `refresh_tokens` table sudah ada
4. ⏳ Cek kolom `password_hash` di table `users`

### SQL to verify existing tables:
```sql
-- Cek tabel refresh_tokens
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'refresh_tokens';

-- Cek tabel users
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users';

-- Cek tabel pendaftar_ppdb
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pendaftar_ppdb';
```

---

## ✅ Kesimpulan

**Tabel kritis sudah confirmed:**
- ✅ `berita` - Siap untuk news API
- ✅ `banner` - Siap untuk banner API
- ✅ `pendaftar_ppdb` - Siap untuk PPDB API
- ✅ `users` - Siap untuk authentication
- ⏳ `refresh_tokens` - Perlu dicek

**API handlers sudah di-update:**
- ✅ `api/public.js` - Menggunakan nama tabel exact
- ✅ `api/admin.js` - Menggunakan nama tabel exact
