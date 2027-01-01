# Desain Sistem Aplikasi Mobile (PWA) — PPTQ Asnawiyyah

Dokumen ini menyimpan standar desain visual, layout, palet warna, tipografi, dan pola UX dari tampilan lama (`https://www.asnawiyyah.or.id/app` — `app/index.html`) berdasarkan **5 tangkapan layar referensi** agar seluruh migrasi dan pengembangan di `apps/pwa` (Next.js 16 + Tailwind CSS v4) **presisi 100%**.

> Catatan: Desain sistem untuk Portal Admin desktop berada di [`../../desain.md`](../../desain.md).

---

## 1. Identitas Visual & Palet Warna

| Peran | Kode / Class Acuan | Penggunaan |
|---|---|---|
| Latar Belakang Desktop Luar | `#e9eff2` / `bg-slate-200/70` | Area kiri/kanan di luar frame mobile `max-w-[430px]` |
| Latar Belakang Konten App | `#f4f7f8` / `bg-[#f4f7f8]` | Area `<main>` di dalam frame mobile |
| Surface Kartu | `#ffffff` (`bg-white`) | Kartu menu, headline, kalender, pengaturan (`rounded-2xl`, border halus `#e5eaf0`) |
| Hijau Utama (Brand) | `#0f5c35` / `bg-[#0f5c35]` (emerald-800/900) | Header atas, bottom navigation bar, kartu hero gradient |
| Gradient Kartu Hero | `from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25]` | Kartu sholat Beranda, hero Ibadah, header Kalender, kartu profil Admin |
| Aksen Emas / Kuning | `#facc15` (`text-amber-300` / `bg-amber-400`) | Ikon lonceng header, pin lokasi, pill `PANDUAN AMALIAH`, badge countdown |
| Aksen Oranye / Batang Judul | `#f59e0b` (`bg-amber-500`) | Batang vertikal kecil `| Headline` |
| Aksen Mint / Hijau Muda | `#e6f6ee` / `text-[#0f7a46]` | Pill status (`AMALIAH`, `22 Modul Aktif`, counter agenda, tile sholat aktif) |
| Teks Utama | `#0f172a` (`text-slate-900`) | Judul artikel, tanggal, nama menu utama |
| Teks Sekunder | `#64748b` (`text-slate-500`) | Label kecil, nama pasaran, subtitle |
| Hari Ahad / Merah | `#dc2626` (`text-rose-600`) | Label & angka hari Ahad pada kalender |

---

## 2. Shell Layout Global

- **Frame Mobile:** Terpusat di layar desktop dengan lebar **`max-w-[430px]`**, `min-h-screen`, shadow halus.
- **Top Header (`h-14`–`h-16`, sticky, `bg-[#0f5c35]`):**
  - Kiri: Logo lingkaran putih `PPTQ ASNAWIYYAH` + kaligrafi Arab + subjudul `PILANGWETAN - KEBONAGUNG - DEMAK` (`assets/img/brand-header.png`).
  - Kanan: Tombol lingkaran transparan (`bg-white/15`) dengan ikon lonceng **kuning emas** (`#facc15`).
- **Bottom Navigation Bar (fixed, `h-16`, `bg-[#0f5c35]`):**
  - 5 tab sejajar: `Beranda`, `Ibadah`, `Berita`, `Kalender`, `Pengaturan`.
  - Tab aktif: ikon & label sedikit lebih terang (hijau neon/putih terang atau amber sesuai highlight).
  - Tab non-aktif: ikon putih transparan (`text-white/80`).

---

## 3. Spesifikasi per Halaman (Berdasarkan Screenshot Referensi)

### A. Beranda (`/`)
1. **Kartu Ringkas Jadwal Sholat & Tanggal (Gradient Hijau):**
   - Tata letak **2 kolom kompak** (bukan kartu tinggi):
     - **Kiri:** ikon pin emas + `Kab. Demak, Jawa Tengah` · pill gelap transparan `Jumat Pon` · ikon kalender hijau muda + `1 Januari 2027`.
     - **Kanan:** `Zuhur 11:43 WIB` (teks kuning/putih) · kotak countdown gelap monospace `03:55:08` · ikon bulan sabit + `23 Rajab 1448 H`.
2. **Grid Menu Cepat (4 kolom × 2 baris, tanpa kotak kartu individual):**
   - Ikon berada di atas lingkaran/kotak rounded pastel dengan label pendek di bawahnya:
     - `Program Pilihan` (cokelat/amber)
     - `Jadwal Kegiatan` (pink/rose)
     - `Unit Kegiatan` (biru)
     - `SD Islam Unggulan` (biru langit)
     - `Profil` (hijau teal)
     - `Alumni` (oranye)
     - `Galeri` (ungu)
     - `PSB` (hijau emerald)
3. **Banner Carousel:**
   - Kartu penuh `rounded-2xl`, rasio landscape ~`3:1`, shadow halus.
   - Indikator 4 titik di bawah banner (aktif = pill hijau memanjang `#0f7a46`, non-aktif = titik abu-abu).
4. **Section Headline:**
   - Header: batang vertikal oranye kecil + **`Headline`** (bold) di kiri, **`Lihat Semua >`** di kanan.
   - Kartu artikel horizontal putih `rounded-2xl`:
     - Kiri: badge kategori pill solid (`KEGIATAN` emerald, `ARTIKEL` teal, dst.) + ikon mata & angka views + judul bold 2 baris (`line-clamp-2`).
     - Kanan: thumbnail persegi `rounded-xl` (`w-20 h-20` / `w-16 h-16`, `object-cover`).

### B. Portal Ibadah & Yaumiyyah (`/ibadah`)
1. **Card Header Kembali:** Tombol panah kiri `←` dalam lingkaran abu-abu muda + eyebrow `AMALIAH SANTRI` + judul bold `Portal Ibadah & Yaumiyyah`.
2. **Kartu Hero Gradient Hijau:**
   - Pill kuning **`PANDUAN AMALIAH`** (`text-emerald-950`).
   - Judul besar **`Ibadah & Dzikir Harian Santri`**.
   - Subjudul italic: *"Basahilah Lidahmu dengan Dzikir dan Al-Qur'an Setiap Saat"*.
3. **Card Grid Menu Ibadah (4 kolom × 2 baris):**
   - Kotak ikon pastel (`rounded-2xl`) dengan label di bawah:
     - `Al-Qur'an` (hijau emerald)
     - `Maulid` (ungu)
     - `Tahlil & Yasin` (biru)
     - `Wirid` (indigo)
     - `Jadwal Sholat` (oranye/amber)
     - `Arah Kiblat` (teal/emerald)
     - `Doa` (oranye lembut)
     - `Tutorial Ibadah` (hijau mint)
4. **Card Bawah `Pilih Fitur Ibadah`:**
   - Header: ikon buku hijau + **`Pilih Fitur Ibadah`** di kiri, pill mint **`AMALIAH`** di kanan.
   - Area isi dengan empty state italic: *"Klik salah satu menu ikon di atas untuk memilih amaliah dan jadwal."* (atau panel konten fitur aktif saat dipilih).

### C. Kalender (`/kalender`)
1. **Unified Card (Header Hijau Menyatu dengan Grid Kalender):**
   - **Bagian Atas Hijau:**
     - Kiri: judul **`Jumat Pon, 1 Januari 2027`** + subjudul **`23 Rajab 1448`**.
     - Kanan: 2 tombol ikon lingkaran transparan (`i` info & `⚙` pengaturan kalender).
   - **Navigasi Bulan:** Panah `<` kiri, tengah **`Januari 2027`** (bold) + **`Rajab - Sya'ban 1448`** (hijau kecil), panah `>` kanan.
   - **Header Hari:** `Ahad` (merah), `Senin`, `Selasa`, `Rabu`, `Kamis`, `Jumat`, `Sabtu`.
   - **Setiap Sel Tanggal (3 baris kompak):**
     - Pojok kiri atas: angka Hijriyah Arab-Indic kecil (contoh `٢٣`).
     - Tengah: angka Masehi bold (`1`).
     - Bawah: nama pasaran Jawa (`Pon`, `Wage`, `Kliwon`, `Legi`, `Pahing`).
     - Titik warna indikator agenda di bawah pasaran (emerald/amber/sky).
     - Sel aktif / hari ini: bingkai hijau `border-[#0f7a46]` + fill mint lembut `bg-emerald-50/70`.
2. **Bagian Tab Agenda Bawah:**
   - 3 tab dengan underline hijau aktif: **`Agenda Saya`**, **`Hari Besar`**, **`Puasa`**.
   - Header: **`Agenda Jumat Pon, 1 Januari`** + pill mint counter **`1`**.
   - Tombol aksi kecil: **`+ Tambah`** dan **`G Sync Google`**.
   - Daftar kartu agenda (contoh: *Tahun Baru Masehi* + pill `Agenda Nasional`).

### D. Pengaturan — Mode Tamu / Umum (`/pengaturan`)
1. **Accordion `Pintu Akses Resmi`** (ikon gembok hijau + koper emas + chevron kanan):
   - **`Wali Santri`** + pill mint **`Email OTP`** — *"Pantau perkembangan anak"* (ikon hijau pastel `bg-emerald-50`).
   - **`Pengelola / Admin`** + pill biru lembut **`1-Klik / OTP`** — *"Operasional & CMS pesantren"* (ikon biru pastel `bg-blue-50`).
   - **`Khidmat Pengasuh`** + pill kuning **`1-KLIK`** — *"Kiai & Asatidz Pesantren"* (card dengan border tipis amber `#fde68a` + latar krem lembut `#fffdf2`).
2. **Card `TAMPILAN APLIKASI`** (judul kategori uppercase dengan batang vertikal hijau kecil):
   - Baris `Mode Tampilan` / `Mode Terang (Light)` dengan ikon matahari kuning + toggle switch kanan.
3. **Card `LOKASI & JADWAL SHALAT`:**
   - Dropdown `PILIH KOTA / KAB. LOKASI ANDA` (default: `Kab. Demak (PPTQ Asnawiyyah)`).
   - **5 mini-tile sejajar** (`Subuh`, `Dzuhur`, `Ashar`, `Maghrib`, `Isya`) berisi label + jam WIB; tile waktu aktif diberi aksen mint/hijau muda.
4. **Card `NOTIFIKASI`:**
   - Baris `Pengingat Azan & Shalat` + toggle switch hijau aktif.
   - Dropdown `Lantunan Azan Reguler:` (`Makkah Al-Mukarramah`).
   - Dropdown `Khusus Waktu Subuh:` (`Subuh Abu Hazim (Tatswib Subuh)`) dengan label kanan `Ada Tatswib Subuh`.
   - Footer baris: `Mode: Suara & Spanduk Aplikasi` + tombol pill `Tes Bunyi Azan`.
5. **Card `BANTUAN & SARAN`:**
   - Baris `Beri Masukan & Saran` (*"Bantu kami meningkatkan kualitas layanan aplikasi"*, ikon ungu pastel) + chevron `>`.
6. **Card `MEDIA SOSIAL PESANTREN`:**
   - Grid **4 kolom** tile putih: `Instagram`, `YouTube`, `Facebook`, `TikTok`.
7. **Card `INFORMASI LEMBAGA & PRIVASI`:**
   - `Tentang PPTQ Asnawiyyah` `>`
   - `Kebijakan Privasi & Keamanan Data` `>`
8. **Kartu Gradient Hijau Tua `Panduan Penggunaan Aplikasi`:**
   - Ikon kotak kuning + pill kuning **`EDISI RESMI WALI SANTRI`**.
   - Judul **`Panduan Penggunaan Aplikasi`**.
   - Deskripsi panduan instalasi Android/iPhone, aktivasi NIS, verifikasi OTP, pantau hafalan & presensi sholat.
   - 2 tombol sejajar: tombol kuning penuh **`Buka Panduan Bergambar`** + tombol gelap transparan **`Bagikan`**.

### E. Program Pilihan (`/program`)
- **Tanpa kartu hero banner terpisah.**
- **Container Utama:** 1 kartu putih besar (`rounded-3xl bg-white p-4 shadow-sm border border-slate-100 space-y-4`).
- **Header Internal (dengan `border-b border-slate-100 pb-3`):**
  - Tombol kembali persegi membulat (`h-8 w-8 rounded-lg bg-slate-100 text-slate-700`) berisi panah `←`.
  - Eyebrow: **`PROGRAM PILIHAN`** (`text-[10px] font-bold uppercase tracking-widest text-[#0f7a46]`).
  - Judul: **`Pilihan jenjang & program pendidikan Al-Qur'an`** (`text-base font-bold text-slate-800`).
- **Daftar Kartu Program (selalu 1 kolom vertikal di dalam frame `max-w-[430px]`, `space-y-3`):**
  - Setiap kartu: `relative aspect-[21/9] rounded-2xl overflow-hidden shadow-sm flex flex-col justify-end p-3.5`.
  - Background: gambar `object-cover` *full-bleed* (dengan fallback gradient hijau tua jika gambar gagal/kosong) + overlay `bg-gradient-to-t from-black/90 via-black/40 to-transparent`.
  - Konten bawah (`relative z-10 space-y-1`):
    1. **Baris Meta:** kiri pill badge kategori uppercase (`text-[8px] font-extrabold px-2 py-0.5 rounded-full`), kanan teks **`selengkapnya >`** (`text-[10px] font-bold text-amber-300`).
    2. **Judul:** `text-base font-bold text-white leading-snug`.
    3. **Deskripsi:** `text-[10px] text-emerald-100 line-clamp-1`.
- **4 Program Resmi & Warna Badge:**
  1. **SD Islam Unggulan Asnawiyyah** — badge `ANAK-ANAK` (`bg-blue-500 text-white`)
  2. **Pesantren Tahfidz Anak** — badge `ANAK-ANAK` (`bg-amber-500 text-emerald-950`)
  3. **Pesantren Dewasa Putra** — badge `DEWASA PUTRA` (`bg-[#0f7a46] text-white`)
  4. **Pesantren Dewasa Putri** — badge `DEWASA PUTRI` (`bg-purple-600 text-white`)

### F. Detail Program Pilihan (`/program/[slug]`)
Berlaku untuk seluruh 4 program: `sd-islam-unggulan`, `tahfidz-anak`, `dewasa-putra`, `dewasa-putri`.
- **Tema Warna Hero & Bottom CTA:**
  - `sd-islam-unggulan`: biru (`from-blue-900 via-blue-800 to-cyan-800`, badge `bg-blue-500 text-white`, eyebrow `text-blue-700`)
  - `tahfidz-anak`: hijau (`from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25]`, badge `bg-amber-500 text-emerald-950`, eyebrow `text-[#0f7a46]`)
  - `dewasa-putra`: hijau (`from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25]`, badge `bg-[#0f7a46] text-white`, eyebrow `text-[#0f7a46]`)
  - `dewasa-putri`: ungu (`from-purple-900 via-purple-800 to-[#0a3f25]`, badge `bg-purple-600 text-white`, eyebrow `text-purple-700`)
- **Container Utama:** 1 kartu putih `rounded-3xl border border-slate-100 bg-white p-4 shadow-sm space-y-6`.
- **10 Section Berurutan:**
  1. **Header Kembali:** tombol persegi `←` (`bg-slate-100`) → `/program` + eyebrow `PROGRAM UNGGULAN`.
  2. **Hero Gradient Card:** badge usia uppercase + judul bold + subtitle kuning italic (`text-amber-300`) + ikon watermark dekoratif (`text-white/10`).
  3. **Intro Summary Card:** `bg-slate-50 border border-slate-100 rounded-2xl p-4`.
  4. **Video Profil Kegiatan:** lazy YouTube thumbnail (`aspect-video rounded-2xl`) dengan tombol play merah (`bg-red-600`); saat diklik berubah menjadi iframe YouTube.
  5. **Keunggulan & Metode Pembelajaran:** 3 kartu (`bg-slate-50 rounded-2xl p-3.5`) dengan wadah ikon pastel.
  6. **Target Output Santri:** kartu hijau **`bg-emerald-700 text-white rounded-2xl p-4`** berisi daftar `bg-white/10 rounded-xl p-2.5` dengan ikon ceklis kuning `text-amber-400`.
  7. **Galeri Dokumentasi Kegiatan:** badge `X Foto Tersedia`, carousel `aspect-video` dengan counter `1 / X`, panah prev/next, caption, dan strip thumbnail.
  8. **Fasilitas Santri:** daftar tile `bg-slate-50 rounded-xl p-3` dengan ikon centang hijau.
  9. **Prosedur & Persyaratan Pendaftaran:** langkah prosedur + foto prosedur (jika ada), diikuti daftar kartu syarat berikon lingkaran hijau (`bg-emerald-500 text-white`).
  10. **Biaya Pendidikan & Bottom CTA Banner:** 2 kartu biaya (`Biaya Pendaftaran` & `Biaya Syahriyah (Bulanan)`) dengan daftar *termasuk* (centang hijau) dan *tidak termasuk* (`line-through`, x merah), ditutup banner CTA gradient bertema sama dengan tombol kuning **`Daftar Sekarang ke Form PPDB`** (`/psb`) dan tombol hijau **`Konsultasi via WA`**.

### G. Jadwal Kegiatan (`/jadwal-kegiatan`)
- **Container Utama:** 1 kartu putih `rounded-3xl border border-slate-100 bg-white p-4 shadow-sm space-y-5`.
- **Header Internal:** tombol `←` persegi (`h-8 w-8 rounded-lg bg-slate-100`) → `/`, eyebrow **`INFORMASI SANTRI`**, judul **`Jadwal Kegiatan Pesantren`**.
- **Tanpa hero banner.** Langsung masuk ke **segmented pill bar** (`bg-slate-100 p-1 rounded-2xl flex gap-1`) dengan 4 tab: `Harian`, `Mingguan`, `Bulanan`, `Tahunan` (aktif: `bg-white text-emerald-900 shadow-sm`).
- **Tampilan per Tab:**
  - **`Harian`:** section header `RUTINITAS SANTRI HARIAN` + pill `24 Jam`, diikuti **timeline vertikal** (`border-l-2 border-emerald-100 pl-4 ml-2 space-y-2.5`). Baris `Hafalan` & `Kajian` diberi highlight amber (`bg-amber-50/50 border-amber-100`, dot `bg-amber-500`, time pill `bg-amber-100 text-amber-800`).
  - **`Mingguan`:** kartu `bg-slate-50 border-slate-100 rounded-2xl p-4`, baris atas label hari + pill kategori + tombol lonceng pengingat.
  - **`Bulanan`:** kartu horizontal dengan kotak badge kiri `P-1`..`P-4` (`w-10 h-10 rounded-2xl`), label `PEKAN KE-X`, tombol lonceng, judul, & deskripsi.
  - **`Tahunan`:** kartu dengan pill periode Hijriyah (`Bulan Muharram`, dll.) + tombol lonceng, judul, & deskripsi.

### H. Unit Kegiatan (`/unit-kegiatan`)
- **Container Utama:** 1 kartu putih `rounded-3xl border border-slate-100 bg-white p-4 shadow-sm space-y-4`.
- **Header Internal:** tombol `←` persegi → `/`, eyebrow **`PENGEMBANGAN BAKAT & MINAT`**, judul **`Unit Kegiatan Pesantren`**.
- **Hero Gradient Card:** `from-[#0d6b3d] via-[#0f5c35] to-[#0a3f25] rounded-3xl p-5 text-white`, judul kuning **`Wadah Kreativitas & Potensi Santri`**, subtitle `text-xs text-emerald-100`.
- **Daftar Kartu Unit:** kartu `bg-slate-50 border border-slate-100 rounded-3xl p-4 space-y-3` dengan foto penuh **`h-36 w-full rounded-2xl object-cover`** (`referrerPolicy="no-referrer"`), baris meta (pill amber kategori `bg-amber-100 text-amber-800` + jadwal kanan dengan ikon kalender), judul bold, & deskripsi lengkap.

### I. Profil Pesantren (`/profil`) & 3 Submenu
- **Halaman Utama `/profil`:**
  - Header internal: tombol `←` persegi (`h-9 w-9 rounded-xl bg-slate-100`) → `/`, eyebrow **`TENTANG KAMI`**, judul **`Profil PPTQ Asnawiyyah`**.
  - **Hero Gradient Card** (`linear-gradient(135deg, #022c22 0%, #064e3b 50%, #047857 100%)`, `rounded-[2rem]`, aksen lingkaran putih tipis kanan):
    - 2 pill atas: kuning **`Pilangwetan, Demak`** (`bg-amber-400 text-emerald-950`) & frosted **`Berdiri sejak 1981`**.
    - Kicker `Pondok Pesantren Tahfidzul Qur'an`, judul **`PPTQ Asnawiyyah`**, subtitle deskripsi singkat.
  - **Grid 3 Submenu (`grid-cols-3 gap-3`):**
    1. **`Sejarah`** (`/profil/sejarah`, ikon landmark)
    2. **`Visi Misi`** (`/profil/visi-misi`, ikon target/bullseye)
    3. **`Struktur`** (`/profil/struktur`, ikon sitemap)
    - Setiap card putih `rounded-[1.5rem]`, lingkaran ikon `bg-emerald-50 text-emerald-700`, label uppercase kecil bold.
- **Submenu `/profil/sejarah`:**
  - Header `←` (kembali ke `/profil`) + ikon rumah kanan (ke `/`).
  - Kartu highlight **`Didirikan` / `1981` / `5 Desember 1981`** (`bg-emerald-50 border-emerald-100 rounded-3xl`) + kartu narasi `bg-slate-50 rounded-3xl`.
- **Submenu `/profil/visi-misi`:**
  - Header `←` + ikon rumah kanan.
  - Kartu `rounded-3xl bg-slate-50` dengan kotak ikon putih `Target` + heading **`Arah & Tujuan`** + narasi visi & misi dari Supabase `pengaturan`.
- **Submenu `/profil/struktur`:**
  - Header `←` + ikon rumah kanan.
  - Grid **2 kolom** kartu pengurus (`bg-slate-50 rounded-3xl p-4 text-center`): avatar lingkaran `h-24 w-24 border-2 border-[#0f7a46]` (`referrerPolicy="no-referrer"` + fallback inisial), pill jabatan `bg-[#e6f6ee] text-[#0f5c35]`, dan nama bold. Data dari Supabase `pengaturan` (`struktur_kepengurusan`).

### J. Ikatan Alumni (`/alumni`) & Form Pendataan (`/alumni/form`)
- **Halaman `/alumni`:**
  - Container putih `rounded-3xl bg-white p-4 shadow-sm border border-slate-100 space-y-5`.
  - Header internal: tombol `←` (`h-8 w-8 rounded-lg bg-slate-100`) → `/`, eyebrow **`HIMPUNAN ALUMNI PESANTREN`**, judul **`Jaringan & Kiprah Alumni (HASANAH)`**.
  - Hero Gradient Card: pill kuning **`HASANAH`**, judul **`Himpunan Alumni PPTQ Asnawiyyah`**, subtitle kuning italic *"Sambung Sanad, Rekat Silaturahmi, dan Berkhidmat untuk Ummat"*.
  - **Kiprah & Testimoni Alumni:** data *live* dari Supabase `alumni?izin_publikasi=eq.Ya&order=id.desc&select=*`, kartu dengan avatar foto/inisial berwarna, nama, `Alumni Angkatan <tahun>`, badge profesi/instansi, dan kutipan italic.
  - **Sebaran Studi Lanjutan Alumni:** 5 chip kampus/pesantren.
  - **Agenda & Kegiatan Forum HASANAH:** 3 kartu putih (`Silaturahmi Akbar & Reuni`, `Kajian Sanad & Halaqah`, `Khidmat & Beasiswa Santri`).
  - **Bottom CTA Banner:** tombol kuning **`Update Data Alumni (Form)`** → `/alumni/form`.
- **Halaman `/alumni/form` (Wizard 3 Langkah):**
  - Progress bar hijau atas (`1/3` → `2/3` → `3/3`).
  - Step 1 (**Identitas & Kontak**): `Nama Lengkap *`, `Jenis Kelamin *`, `Nomor WhatsApp Aktif *`, `Link Media Sosial (Opsional)`.
  - Step 2 (**Riwayat & Aktivitas**): `Tahun Masuk *`, `Tahun Lulus *`, `Program Terakhir *`, `Kesibukan Saat Ini *`, `Instansi/Perusahaan`, `Kesan & Pesan / Testimoni`.
  - Step 3 (**Domisili & Konfirmasi**): `Provinsi *`, `Kabupaten / Kota *`, `Kecamatan *`, `Desa / Kelurahan *`, `Alamat Lengkap *`, tombol opsional GPS, checkbox izin publikasi, dan tombol **`Simpan Data`** (`POST /rest/v1/alumni`).

### K. Galeri Foto & Video (`/galeri`)
- **Container Utama:** 1 kartu putih `rounded-3xl bg-white p-4 shadow-sm border border-slate-100 space-y-5`.
- **Header Internal:** tombol `←` (`h-8 w-8 rounded-lg bg-slate-100`) → `/`, eyebrow **`DOKUMENTASI PESANTREN`**, judul **`Galeri Foto & Video PPTQ Asnawiyyah`**.
- **Filter Pills:** baris horizontal geser (`Semua`, + kategori unik dari Supabase `galeri`), aktif `bg-[#0f5c35] text-white rounded-2xl`, non-aktif `bg-slate-100 text-slate-600 rounded-2xl`.
- **Grid Foto (1 kolom di frame mobile):**
  - Kartu `relative aspect-video rounded-2xl overflow-hidden bg-slate-100 border border-slate-100`:
  - Gambar `object-contain` (`referrerPolicy="no-referrer"`).
  - Overlay bawah `bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3.5`: pill kategori **`bg-purple-600 text-white`**, judul putih bold, dan tag (`text-emerald-200`) dengan ikon tag.
- **Section Bawah:**
  1. **`Video Highlight Kegiatan`:** batang hijau + link kanan `Buka di YouTube` + iframe YouTube 16:9 (`ZQZqPcAlrk0`, `rounded-3xl`).
  2. **`Ikuti Media Sosial Resmi PPTQ Asnawiyyah`:** kartu `bg-slate-50 rounded-3xl p-5 text-center` dengan 3 tombol warna (`Instagram` `bg-rose-500`, `YouTube` `bg-red-600`, `Facebook` `bg-blue-600`).

### L. Penerimaan Santri Baru (`/psb` & `/psb/daftar`)
- **Halaman `/psb` (mengadopsi `psb.asnawiyyah.or.id` dalam frame mobile PWA):**
  - Header `←` → `/`, eyebrow **`PENERIMAAN SANTRI BARU`**, judul **`PSB 2027/2028`**.
  - **Hero Gradient Card:** pill kuning **`DIBUKA · TA 2027/2028`**, judul **`Penerimaan Santri Baru PPTQ Asnawiyyah`**, info kuota **`Sampai Kuota Terpenuhi`**, tombol kuning **`Isi Formulir Pendaftaran`** → **`/psb/daftar`** (di dalam aplikasi, **tidak keluar ke browser eksternal**), dan tombol **`Konsultasi Panitia (WA)`**.
  - **4 Program Pendidikan:** link langsung ke `/program/[slug]`.
  - **Alur Pendaftaran & FAQ:** accordion `<details>` ringkas.
- **Halaman `/psb/daftar` (mengadopsi `/app/ppdb/`):**
  - Header `←` → `/psb`, eyebrow **`LAYANAN PENDAFTARAN`**, judul **`Penerimaan Santri Baru (PSB)`**.
  - **Sub-tab Switcher:** `Formulir Daftar` & `Cek Kelulusan` (input 10 digit NISN → cek ke Supabase `ppdb`).
  - **Wave Info Banner:** badge `DIBUKA`, `Gelombang 1 — TA 2027/2028`, jadwal & biaya (`Rp 100.000`), dan `SISA KUOTA: 100 / 100`.
  - **3-Step Progress Stepper:** `1. Isi Data Diri` → `2. Upload Berkas` → `3. Kartu & Bukti`.
  - **Step 1:** Section A (`Identitas Calon Santri`: Nama, NIK 16 digit, No. KK 16 digit, JK, Tempat/Tgl Lahir), Section B (`Alamat Domisili`), Section C (`Orang Tua / Wali & Pendidikan`), `Program Pendidikan Pilihan *`, dan accordion opsional `Data Tambahan EMIS`.
  - **Step 2:** Upload berkas pendukung (`Pas Foto`, `Kartu Keluarga`, `Akta Kelahiran`, `Bukti Pembayaran`) + tombol `Kirim Pendaftaran` (`POST /rest/v1/ppdb`).
  - **Step 3:** Kartu Bukti Pendaftaran dengan ringkasan data & tombol cetak.
  - **Bottom Section:** `Dokumen Resmi & Download` (`3 Berkas Aktif`).

### M. Submenu Ibadah — Al-Qur'an Digital (`/ibadah/quran`)
- **Halaman Index `/ibadah/quran`:**
  - Header: tombol `←` → `/ibadah`, eyebrow **`AL-QUR'AN DIGITAL`**, judul **`Daftar Surah`** (atau `Qur'an Pojok (Per Halaman & Juz)`).
  - 2-tab pill bar: **`Daftar Surah (1-114)`** & **`Qur'an Pojok (Per Halaman & Juz)`**.
  - **Tab Daftar Surah:** input pencarian surah + daftar 114 surah (`equran.id/api/v2/surat`) dengan nomor kotak kiri, nama Latin + `Mekah/Madinah • X Ayat`, serta nama Arab + arti di kanan.
  - **Tab Qur'an Pojok:** kartu `Mushaf Qur'an Pojok (604 Halaman)` + input lompat cepat (`1-604`) + selector horizontal `Juz 1`–`Juz 30` + daftar kartu halaman (`Halaman X`, `Lembar ke-Y`, `Ayat Pojok`).
- **Surah Reader (`/ibadah/quran/[nomor]`):**
  - Header kembali + tombol **`Tampilkan Latin`**, **`Tampilkan Terjemah`**, **`Putar Murottal`**.
  - Kartu ayat: badge nomor bulat emerald, teks Arab RTL `Amiri` (`leading-[2.4]`), serta Latin & Terjemahan opsional.
- **Mushaf Pojok Reader (`/ibadah/quran/halaman/[page]`):**
  - Toolbar: `←`, pill `Juz X`, dropdown pilih halaman `1-604`, tema kertas (`Malam`, `Putih`, `Sepia`), zoom (`-`/`100%`/`+`), dan navigasi `<` / `>`.
  - Menampilkan gambar Mushaf Kemenag RI (`https://media.qurankemenag.net/khat2/QK_XXX.webp`).

### N. Submenu Ibadah — Kitab Maulid Nabi (`/ibadah/maulid`)
- **Header Card:** tombol `← Kembali` (`/ibadah`) di kiri + pill ungu **`MAULID`** (`bg-purple-100 text-purple-800`) dan judul **`Kitab Maulid Nabi`** di kanan.
- **4 Kartu Kitab (`space-y-2.5`):**
  1. **Qasidah Burdah (قصيدة البردة)** — kartu highlight gradient emerald (`border-2 border-emerald-500/30`), ikon kotak emerald solid, pill `10 FASAL`, menuju `/ibadah/qasidah-burdah`.
  2. **Maulid Ad-Diba'i (الإمام الديبعي)** — kartu putih, ikon kotak ungu lembut (`bg-purple-100 text-purple-700`), menuju `/ibadah/maulid-dibai`.
  3. **Maulid Simtuddurar (سمط الدرر)** — kartu putih, ikon abu-abu (`bg-slate-100 text-slate-600`), subjudul *Al-Habib Ali bin Muhammad Al-Habsyi*.
  4. **Maulid Al-Barzanji (البرزنجي)** — kartu putih, ikon abu-abu, subjudul *Sayyid Ja'far bin Hasan Al-Barzanji*.

### O. Submenu Ibadah — Tahlil & Yasin (`/ibadah/tahlil-yasin`)
- Header: `← Kembali` (`/ibadah`) + pill biru **`AMALIAH NU`** / **`Susunan Tahlil Lengkap`**.
- Segmented 3-tab bar: **`Susunan Tahlil`**, **`Surat Yasin`**, **`Doa Arwah`**.
- Toggle bar: **`Tampilkan Latin`** & **`Tampilkan Terjemah`** (plus **`Putar Murottal`** di tab Surat Yasin).
- Memakai data offline `/data/data-tahlil-yasin.js` (`dataTahlil` & `dataYasin`).

### P. Submenu Ibadah — Wirid (`/ibadah/wirid`)
- Header: `← Kembali` + pill indigo **`AMALIAH NAHDLIYIN`** / **`Kumpulan Wirid & Dzikir`**.
- Hero gradient indigo gelap (`REFERENSI NU ONLINE`, `8 Kategori Utama`, ayat QS. Ar-Ra'd: 28).
- Pencarian + filter chips (9 chip) + 8 kartu kategori (`Wirid Harian`, `Shalawat`, `Asmaul Husna`, `Istighotsah & Mujahadah`, `Ratib`, `Hizib`, `Manaqib Syekh Abdul Qadir` → `/ibadah/manaqib`, `Dala'ilul Khairat`). Klik kategori membuka modal daftar isi.

### Q. Submenu Ibadah — Jadwal Sholat (`/ibadah/jadwal-sholat`)
- Header rapi (tanpa overlap di mobile) + dropdown pilih **11 kota** (`Kab. Demak (PPTQ Asnawiyyah)`, Semarang, Kudus, Jepara, Surakarta, Surabaya, Jakarta, Bandung, Yogyakarta, Makassar, Medan) + tombol `Salin`.
- Hero countdown hijau (`WAKTU TERDEKAT`, jam sholat berikutnya, countdown live, tombol `Hari Ini`) + **8 kartu waktu** (`Imsak`, `Subuh`, `Terbit`, `Dhuha`, `Zuhur`, `Ashar`, `Maghrib`, `Isya'`).

### R. Submenu Ibadah — Arah Kiblat (`/ibadah/arah-kiblat`)
- Kartu kompas gradient teal gelap (`#0c7062` → `#053e36`), header `←` + judul `Arah Kiblat`, tombol GPS & dropdown kota.
- Menampilkan derajat kiblat (mis. **`294.48°`**), dial kompas `U/T/S/B`, jarak ke Masjidil Haram (`8.333 km`), dan tombol sensor kompas perangkat.

### S. Submenu Ibadah — Doa (`/ibadah/doa`)
- Header: `← Kembali` + pill oranye **`AMALIAH NAHDLIYIN`** / **`Kumpulan Doa Harian & Pilihan`**.
- Hero gradient amber/oranye (`REFERENSI NU ONLINE DOA`, `10 Kategori Utama`, QS. Ghafir: 60).
- Pencarian + filter chips + 10 kartu kategori doa dengan modal daftar isi.

### T. Submenu Ibadah — Tutorial Ibadah (`/ibadah/tutorial-ibadah`)
- Header: `← Kembali` + pill emerald **`FIKIH SYAFI'IYYAH`** / **`Tutorial & Panduan Ibadah Santri`**.
- Hero gradient emerald (`FIKIH IBADAH SANTRI`, `8 Bab Panduan Praktis`, HR. Bukhari 631).
- Pencarian + filter chips + 8 bab panduan dengan modal rincian materi.

### U. Berita (`AsnawiyyahNews`: `/berita` & `/berita/[id]`)
- **Halaman `/berita`:**
  - Top bar putih: `←` + pill **`Terverifikasi`** (`bg-emerald-50 text-emerald-700`) + input cari `Cari berita...`.
  - Bar kategori hijau tua (`bg-[#0f5c35] rounded-xl px-2 py-1`): `Semua`, `Dawuh Pengasuh`, `Kabar Alumni`, `Warta Pondok`, `Prestasi Santri`, `Artikel & Opini`, `Kajian Keilmuan`, `PSB` (aktif: `bg-white text-emerald-900`).
  - **Featured Headline Card:** gambar `aspect-[16/10]`, badge kategori, penulis, tanggal, views, judul bold, ringkasan 2 baris, & CTA **`Baca Selengkapnya →`**.
  - **Warta & Artikel Lainnya:** titik hijau + counter kanan + kartu horizontal (`w-24 h-20` thumbnail, badge kategori, tanggal, penulis, views, judul 2 baris).
- **Halaman `/berita/[id]`:**
  - Sticky sub-header: `←` + wordmark **`AsnawiyyahNews`** + tombol **Bagikan**, **Markah (Bookmark)**, & **`aA` Ukuran Teks** (`Kecil`/`Normal`/`Besar`).
  - Kartu artikel: badge + tanggal, judul `h1`, baris penulis + `X kali dibaca`, gambar `aspect-video`, callout ringkasan (`border-l-4 border-emerald-600 bg-emerald-50/60 italic`), isi artikel terformat rapi (heading, bold, italic tanpa simbol Markdown mentah), & footer bagikan (**`WhatsApp`**, **`Facebook`**, **`Salin`**, **`← AsnawiyyahNews`**).

### V. Sistem Login (`Pintu Akses Resmi` di `/pengaturan`)
Seluruh 3 opsi login membuka **modal di dalam `/pengaturan`** (tidak melempar keluar aplikasi):
1. **Modal `Masuk Wali Santri` (`Wali Santri` · `Email OTP`):**
   - Tab 1 (**`Masuk Cepat NIS & PIN`**, default): `Nomor Induk Santri (NIS)` + `PIN Tanggal Lahir Santri` (`date`) + tombol **`Masuk ke Dashboard Wali Santri`**.
   - Tab 2 (**`Google / Email OTP`**): tombol Google Sign-In + input `Email Wali Santri Terdaftar` + tombol **`Kirim Kode OTP ke Email`** → verifikasi kode OTP.
   - Footer: `Aktivasi Akun Santri Baru`, `Buka Panduan Bergambar`, & `Bantuan WhatsApp`.
2. **Modal `Masuk Pengelola / Admin` (`Pengelola / Admin` · `1-Klik / OTP`):**
   - Tab 1 (**`1-Klik Google`**, default): badge `SSO RESMI GOOGLE` + `INSTAN`, tombol Google Sign-In + `Buka Pilihan Akun Google`.
   - Tab 2 (**`Email OTP`**): input `Email Resmi Pengelola` + tombol **`Kirim Kode OTP`**.
3. **Modal `Pintu Khidmat Pengasuh` (`Khidmat Pengasuh` · `1-KLIK`):**
   - Tanpa PIN/OTP: langsung tombol Google Sign-In 1-Klik dengan keterangan pencocokan otomatis daftar resmi pengasuh.

### W. Pengaturan — Mode Admin Login (`/pengaturan`)
1. **Kartu Profil Gradient Hijau Tua:**
   - Avatar lingkaran dengan badge ikon kamera di pojok kanan bawah.
   - Nama (`Admin`) + pill teal `ADMIN` + email + `Akses Operasional & CMS Aktif`.
   - Tombol kanan **`→ Keluar`** dalam pill transparan.
2. **Card `PUSAT KONTROL ADMIN`:**
   - Header dengan batang hijau + pill kanan **`22 Modul Aktif`**.
   - Grid ikon pastel **7 kolom** ringkas untuk modul-modul admin (`Berita`, `Banner`, `Notifikasi`, `Data Santri`, `Perpulangan`, `Kedisiplinan`, `Wali Santri`, `Pegawai`, `Tahfidz`, `Evaluasi`, `Keaktifan`, `Izin Asatidz`, `PSB`, `Galeri`, `Program`, `Unit`, `Jadwal Kegiatan`, `Alumni`, `Profil`, `Sosmed`, `Pengguna`, `Peran`).
3. **Card `KEAMANAN & SESI`:**
   - Baris key-value: `Mekanisme Sesi` (`Server HMAC-SHA256 Token`), `Level Hak Akses` (`Full Operational Admin`), `Audit Status` (`● Terotentikasi`).
4. Diikuti card `TAMPILAN APLIKASI`, `LOKASI & JADWAL SHALAT`, dan `NOTIFIKASI`.

---

## 4. Checklist Kemiripan Sebelum Rilis
- [ ] Header & Bottom Nav memakai hijau brand `#0f5c35` dengan lebar frame `max-w-[430px]`.
- [ ] Beranda: kartu sholat kompak 2 kolom + menu cepat 4×2 ikon pastel tanpa border card tebal + indikator dot banner + `| Headline` dengan batang oranye.
- [ ] Portal Ibadah: header `←`, hero gradient `PANDUAN AMALIAH`, grid 4×2 ikon pastel, panel bawah `Pilih Fitur Ibadah`.
- [ ] Kalender: header hijau menyatu ke grid, angka Hijriyah kecil + Masehi + nama Pasaran di setiap sel, tab `Agenda Saya` / `Hari Besar` / `Puasa`.
- [ ] Pengaturan: accordion `Pintu Akses Resmi`, toggle Light/Dark, dropdown lokasi + 5 mini-tile sholat, pengaturan azan + tombol `Tes Bunyi Azan`.
