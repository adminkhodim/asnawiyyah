# Desain Sistem Portal Admin — PPTQ Asnawiyyah

Dokumen ini menyimpan standar desain visual, komponen, layout, dan pola UX dari tampilan lama (`https://asnawiyyah.or.id/admin` — `admin/index.html` + `js/*.js`) sebagai acuan resmi untuk seluruh pengembangan dan penyempurnaan di `apps/admin` (Next.js + Tailwind CSS v4).

---

## 1. Identitas Visual & Palet Warna

### Warna Dasar (Light & Dark Mode)
| Peran | Light Mode | Dark Mode |
|---|---|---|
| Background Utama | `#f8fafc` (`bg-slate-50`) | `#0b131e` |
| Surface Kartu / Header | `#ffffff` (`bg-white`) | `#0f1926` / `bg-slate-900` |
| Border Halus | `#e2e8f0` (`border-slate-200/80`) | `#1e293b` (`border-slate-800`) |
| Teks Utama | `#0f172a` (`text-slate-900`) | `#f1f5f9` (`text-slate-100`) |
| Teks Sekunder | `#64748b` (`text-slate-500`) | `#94a3b8` (`text-slate-400`) |
| Aksen Utama (Brand) | `#047857` / `#059669` (`emerald-700`/`600`) | `#34d399` (`emerald-400`) |

### Gradien Sidebar
- Sidebar menggunakan latar hijau tua pesantren (`emerald-800` → `emerald-900` / gradien vertikal) dengan teks putih/emerald lembut (`text-emerald-50/90`).

### Gradien Kartu KPI (4–6 Variasi Standar)
| Tema KPI | Class Tailwind | Pill Footer Teks |
|---|---|---|
| Emerald / Hijau | `from-emerald-500 to-green-600` (atau `from-emerald-600 to-green-600`) | `text-emerald-700` |
| Indigo / Violet | `from-indigo-500 to-violet-600` | `text-indigo-700` |
| Sky / Biru | `from-sky-500 to-blue-600` | `text-blue-700` |
| Amber / Oranye | `from-amber-500 to-orange-500` | `text-orange-600` |
| Pink / Rose | `from-pink-500 to-rose-500` | `text-rose-600` |
| Purple / Fuchsia | `from-purple-500 to-fuchsia-600` | `text-purple-700` |

---

## 2. Tipografi & Ikonografi
- **Font Utama**: `Plus Jakarta Sans` (weights `400, 500, 600, 700, 800`)
- **Font Arab**: `Amiri` (`400, 700`) untuk teks Arab/Al-Qur'an
- **Skala Tipografi**:
  - Judul Halaman: `text-lg sm:text-xl font-extrabold tracking-tight`
  - Eyebrow / Label Kategori: `text-[10px] font-extrabold tracking-wider uppercase text-slate-400`
  - Judul Kartu KPI: `text-[11px] font-bold text-white/90`
  - Angka KPI: `text-2xl font-extrabold tracking-tight` (satuan `text-[11px] font-bold`)
  - Header Tabel: `text-[10px] font-extrabold tracking-wider uppercase text-slate-400`
  - Isi Tabel / Form: `text-xs`
- **Ikon**: `lucide-react` (konsisten `h-3.5 w-3.5` di tombol, `h-4 w-4` di sidebar & aksi).

---

## 3. Struktur Layout Shell (`AdminShell`)

### A. Sidebar Kiri
- **Lebar**: `w-60` (terbuka) / `w-[72px]` (collapsed), mobile menggunakan drawer `w-72`.
- **Tombol Collapse**: lingkaran putih kecil dengan chevron emerald di sisi kanan border sidebar (`top-12 -right-3`).
- **Tab Aktif**: menonjol menyatu ke area konten (`rounded-l-full bg-slate-50 font-bold text-emerald-800`, tanpa margin kanan `pr-0`).
- **Item Non-aktif**: `mr-2.5 rounded-xl py-2 px-3 text-xs font-semibold text-emerald-50/90 hover:bg-white/10`.
- **Jarak Antar Kategori**: `space-y-3`, seluruh kategori **default terbuka (`true`)** dan preferensi buka/tutup disimpan di `localStorage` (`asnawiyyah_admin_open_groups`).
- **Footer Sidebar**: tautan eksternal `khodim.com`.

### B. Topbar (`h-16`)
- **Kiri**: tombol menu mobile + indikator titik hijau `Admin > [Nama Halaman]`.
- **Tengah**: kolom pencarian cepat menu & modul (`Alt+F`).
- **Kanan**: tombol `Web Publik` (`https://asnawiyyah.or.id`), `Mobile App` (`/tautan-sosmed`), toggle Dark/Light Mode, ikon lonceng Notifikasi dengan badge angka aktif (`/notifikasi`), dan dropdown profil user (`Nama (ROLE)` + tombol Keluar).

---

## 4. Hierarki & Nama Resmi 23 Menu Sidebar

1. **RINGKASAN & OVERVIEW**
   - `Dashboard Utama` (`/`)
2. **KESANTRIAN & KETERTIBAN**
   - `Data Santri` (`/santri`)
   - `Data Wali Santri` (`/wali-santri`)
   - `Izin & Perpulangan` (`/perpulangan`)
   - `Kedisiplinan & Tarbiyah` (`/kedisiplinan`)
   - `Unit Kegiatan (UKS)` (`/unit-kegiatan`)
3. **AKADEMIK & TAHFIDZ**
   - `Tahfidz Qur'an` (`/tahfidz`)
   - `Evaluasi Tahfidz` (`/tahfidz-evaluasi`)
   - `Jadwal Kegiatan` (`/jadwal-kegiatan`)
   - `Manajemen Program` (`/program`)
4. **KEPEGAWAIAN & SDM**
   - `Data Pegawai` (`/pegawai`)
   - `Keaktifan Asatidz` (`/keaktifan-asatidz`)
   - `Izin Asatidz` (`/izin-asatidz`)
5. **PENDAFTARAN & ALUMNI**
   - `Data Pendaftar PPDB` (`/ppdb`)
   - `Rekap Alumni` (`/alumni`)
6. **PORTAL & PUBLIKASI**
   - `Manajemen Berita` (`/berita`)
   - `Banner Slider` (`/banner`)
   - `Manajemen Galeri` (`/galeri`)
   - `Profil & Kepengurusan` (`/profil-lembaga`)
   - `Tautan & Sosmed` (`/tautan-sosmed`)
7. **SISTEM & HAK AKSES**
   - `Manajemen Pengguna` (`/users`)
   - `Manajemen Peran` (`/roles`)
   - `Notifikasi Broadcast` (`/notifikasi`)

*(Catatan: route lama `/pengaturan` otomatis redirect ke `/tautan-sosmed`.)*

---

## 5. Standar Komponen UI

### A. Kartu KPI Ringkas (Proporsional 1 Layar Laptop)
- Padding: `p-4`
- Radius: `rounded-2xl shadow-sm`
- Ikon pojok kanan atas: wadah `h-6 w-6 rounded-lg bg-white/20` dengan ikon `h-3.5 w-3.5`
- Nilai utama: `mt-2 text-2xl font-extrabold`
- Baris bawah: `mt-3 flex items-center justify-between` dengan subteks `text-[10px] text-white/85` dan pill putih `rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold`.

### B. Bar Filter & Tab Pills
- Container: `rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs`
- Tab aktif: `rounded-full` atau `rounded-xl` warna `bg-emerald-700 text-white` (atau `bg-rose-600` pada Notifikasi).
- Setiap tab menampilkan angka counter real-time, contoh: `Semua (128)`, `• Online (2)`.

### C. Tombol Aksi
- **Primary**: `rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white`
- **Secondary / Outlined**: `rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700`
- **Edit (Soft Amber)**: `border-amber-200 bg-amber-50 text-amber-700`
- **Preview / Lihat (Soft Sky)**: `border-sky-200 bg-sky-50 text-sky-700`
- **Hapus / Danger (Soft Rose)**: `bg-rose-50 text-rose-600 hover:bg-rose-100`

### D. Tabel Data & Daftar Kartu
- Gunakan tabel (`overflow-x-auto`) untuk data padat (Santri, Wali, Tahfidz, Evaluasi, Pegawai, Users, Roles, PPDB).
- Gunakan **kartu horizontal** untuk jadwal & publikasi (Jadwal Kegiatan, Berita & Publikasi).
- Gunakan **grid kartu** untuk media visual & katalog peran (Banner Slider, Galeri Foto, Katalog Peran, Notifikasi 2 kolom).
- Selalu sediakan pagination untuk dataset besar (>1.000 baris seperti `tahfidz_logs`).

### E. Feedback, Modal & Cetak
- **Dilarang memakai `alert()` / `confirm()` bawaan browser** — wajib gunakan `useUiFeedback()` (`showToast` & `confirmAction`).
- **Modal**: `rounded-3xl bg-white p-6 shadow-2xl` di atas overlay `bg-slate-950/50 backdrop-blur-xs`.
- **Cetak Laporan**: gunakan **iframe terisolasi** (`@page A4 landscape/portrait`) lengkap dengan kop resmi PPTQ Asnawiyyah, logo `/assets/img/logo-asnawiyyah.jpg`, strip KPI, tabel berwarna emerald `#065f46`, dan blok tanda tangan.

---

## 6. Pola Media & Gambar Eksternal
Untuk mencegah gambar gagal tampil (terutama dari Google Drive):
1. Normalisasi URL relatif (`assets/...` → `https://asnawiyyah.or.id/...`).
2. Normalisasi tautan Google Drive (`drive.google.com`, `docs.google.com`, `googleusercontent.com` → `https://lh3.googleusercontent.com/d/{FILE_ID}`).
3. Selalu pasang `referrerPolicy="no-referrer"` pada tag `<img>`.
4. Sediakan fallback ikon/placeholder bila `onError` terpanggil.

---

## 7. Ringkasan Pola Khas per Modul Utama
- **Dashboard Utama (`/`)**: sapaan + live clock WIB, banner Otoritas, filter `Today / Last 7 days / 30 days / 90 days / All time`, 4 kartu KPI ringkas, grafik batang *Aktivitas Kehadiran Harian* + donut *Rasio Disiplin & Akurasi*, ringkasan `pendaftar` PPDB & `berita` terbaru.
- **Tahfidz Qur'an (`/tahfidz`)**: 4 KPI (Santri Aktif, Rata-rata Juz, Ziyadah Pekan Ini, Muroja'ah Pekan Ini), filter Halaqah/Kategori/Status/Muhafiz, tombol *Kelola Halaqah* (4 tab: Kelompok, Plotting, Matriks Beban, Jadwal & Sesi), *Target Massal*, *Presensi Halaqah*, *Kelola Kurikulum*, Ekspor Excel/CSV/Print, serta modal *Detail Mutaba'ah Santri* (4 tab) + cetak rapor A4.
- **Evaluasi Tahfidz (`/tahfidz-evaluasi`)**: filter *Periode Data*, Gender, Tipe (`Ziyadah`/`Sabqi`/`Manzil`/`Tasmi'`), Nilai, Halaqah; paginasi 50 baris/halaman; ekspor Excel/CSV & cetak A4 landscape.
- **Manajemen Program (`/program`)**: 4 KPI (`Total`, `Published`, `Draft`, `Archived`), kolom `Program` (thumbnail + `name` + `ID`), `Kategori`, `Status`, `Versi` (`v{n}`), `Terakhir Diperbarui`, dan aksi lifecycle (`Edit`, `Preview`, `Publish/Unpublish`, `Arsipkan/Pulihkan`).
- **Jadwal Kegiatan (`/jadwal-kegiatan`)**: 4 KPI (`Total`, `Harian`, `Mingguan`, `Periodik & Khusus`), tab counter (`Semua`, `Harian`, `Mingguan`, `Bulanan`, `Tahunan`), daftar kartu horizontal dengan badge tipe/waktu/label/urutan.
- **Manajemen Berita (`/berita`)**: 4 KPI (`Total Berita`, `Total Pembaca`, `Kategori Rubrik`, `Redaksi Penulis`), pill filter kategori, kartu horizontal berita dengan thumbnail + views + `Pratinjau` / `Edit` / `Hapus`.
- **Profil & Kepengurusan (`/profil-lembaga`)**: 4 KPI, 3 tab (*Sejarah Pesantren* split editor + live preview, *Visi, Misi & Tujuan*, *Struktur Kepengurusan*), terhubung ke `pengaturan` (`sejarah`, `visi_misi`, `struktur_kepengurusan`).
- **Tautan & Sosmed (`/tautan-sosmed`)**: form terfokus `video_highlight`, `link_instagram`, `link_youtube`, `link_facebook` dengan pratinjau embed YouTube.
- **Manajemen Pengguna (`/users`)**: 4 KPI, tab `Semua`, `• Online`, `Wali Santri`, `Asatidz`, `Pengurus`, `Bendahara`, `Pengasuh`, `Admin`, kolom WhatsApp clickable, relasi santri terhubung (`wali_santri_map`), status `last_seen_at`.
- **Manajemen Peran (`/roles`)**: 4 KPI, tabel matriks RBAC 5 tingkat (`Penuh (CRUD)`, `Lihat Saja`, `Entri & Input`, `Milik Sendiri`, `Tutup`) + `Aksi Cepat` + **Katalog Peran & Direktori Pengguna** (7 kartu peran dengan modal `Lihat Akun` & `Rincian Izin`).
- **Notifikasi Broadcast (`/notifikasi`)**: form inline di atas (dengan upload file lokal ≤ 2 MB, toggle `Pop-up Beranda`, tombol `Pratinjau` & `Simpan & Publikasikan`) + grid 2 kolom `DAFTAR NOTIFIKASI` di bawah dengan tab `Semua` / `Aktif` / `Nonaktif`.
