---
name: asnawiyyah-pwa-design-fidelity
description: Panduan wajib untuk menjaga kemiripan visual 100% saat migrasi atau mengubah UI di apps/pwa (Next.js 16 + Tailwind CSS v4) mengikuti apps/pwa/desain.md.
---

# Skill: Presisi Desain `apps/pwa` (PPTQ Asnawiyyah)

Selalu baca [`./desain.md`](./desain.md) sebelum membuat atau mengubah komponen/halaman di `apps/pwa`.

## Alur Kerja Wajib Setiap Halaman / Menu

Setiap kali memigrasi atau memperbaiki satu halaman/menu di `apps/pwa`, **wajib** ikuti 4 langkah berurutan ini:

1. **Inspeksi Tampilan Lama:** Buka dan periksa halaman aslinya di `https://www.asnawiyyah.or.id/app` (catatan struktur, header, hero card, warna, badge, tombol, layout kartu/grid, isi data, dan interaksi).
2. **Simpan ke `desain.md`:** Dokumentasikan spesifikasi visual & struktur halaman tersebut di `apps/pwa/desain.md`.
3. **Simpan ke `skill.md`:** Tambahkan aturan khusus / checklist kemiripan halaman tersebut di `apps/pwa/skill.md`.
4. **Terapkan ke Next.js (`apps/pwa`):** Implementasikan halaman sesuai spesifikasi, verifikasi `npm run build` lulus, lalu commit & push.

---

## Aturan Wajib

1. **Shell Mobile-First Konsisten**
   - Bungkus aplikasi dalam frame terpusat `max-w-[430px] mx-auto min-h-screen bg-[#f4f7f8]` di atas latar desktop `#e9eff2`.
   - Top Header (`sticky`) dan Bottom Nav (`fixed`, 5 tab: `Beranda`, `Ibadah`, `Berita`, `Kalender`, `Pengaturan`) wajib menggunakan hijau brand `#0f5c35`.

2. **Beranda (`/`)**
   - Kartu jadwal sholat berbentuk **kompak 2 kolom** (kiri: lokasi, pasaran pill, tanggal Masehi; kanan: sholat berikutnya, countdown monospace, tanggal Hijriyah).
   - Menu cepat **4×2 ikon pastel** bersih (tanpa border card kaku per tombol).
   - Banner carousel dengan rasio landscape ~`3:1` dan **4 dot indikator** di bawah (aktif = pill hijau memanjang).
   - Section `Headline` diawali batang vertikal oranye `#f59e0b`, link kanan `Lihat Semua >`, dan kartu artikel horizontal (teks kiri + thumbnail persegi kanan).

3. **Portal Ibadah (`/ibadah`)**
   - Pertahankan urutan: Header kembali `←` → Hero gradient `PANDUAN AMALIAH` → Grid 4×2 ikon pastel (`Al-Qur'an`, `Maulid`, `Tahlil & Yasin`, `Wirid`, `Jadwal Sholat`, `Arah Kiblat`, `Doa`, `Tutorial Ibadah`) → Panel `Pilih Fitur Ibadah`.
   - Reader Arab (`/ibadah/[modul]`) wajib `dir="rtl"`, font `Amiri`, berharakat lengkap, dengan kontrol ukuran font.

4. **Kalender (`/kalender`)**
   - Kartu hijau header harus **menyatu langsung** di dalam container putih yang sama dengan grid kalender di bawahnya.
   - Header hari dimulai dari **`Ahad`** (merah `#dc2626`).
   - Setiap sel tanggal wajib menampilkan 3 informasi: angka Hijriyah kecil (Arab-Indic), angka Masehi bold, dan nama pasaran Jawa (`Pon`/`Wage`/`Kliwon`/`Legi`/`Pahing`).
   - Sediakan 3 tab agenda di bawah grid: `Agenda Saya`, `Hari Besar`, `Puasa`.

5. **Pengaturan (`/pengaturan`)**
   - Mode umum wajib urut dari atas ke bawah:
     1. Accordion `Pintu Akses Resmi` (3 opsi: `Wali Santri` [`Email OTP`], `Pengelola / Admin` [`1-Klik / OTP`], `Khidmat Pengasuh` [`1-KLIK` dengan border amber lembut])
     2. `TAMPILAN APLIKASI` (toggle Light/Dark)
     3. `LOKASI & JADWAL SHALAT` (dropdown kota + 5 mini-tile sejajar)
     4. `NOTIFIKASI` (toggle pengingat azan + pilihan lantunan reguler/subuh + tombol `Tes Bunyi Azan`)
     5. `BANTUAN & SARAN` (`Beri Masukan & Saran`)
     6. `MEDIA SOSIAL PESANTREN` (4 kolom: `Instagram`, `YouTube`, `Facebook`, `TikTok`)
     7. `INFORMASI LEMBAGA & PRIVASI` (`Tentang PPTQ Asnawiyyah`, `Kebijakan Privasi & Keamanan Data`)
     8. Kartu hijau tua `EDISI RESMI WALI SANTRI` / `Panduan Penggunaan Aplikasi` (tombol kuning `Buka Panduan Bergambar` + tombol `Bagikan`).
   - Mode Admin login: tampilkan kartu profil gradient hijau tua, `PUSAT KONTROL ADMIN` (`22 Modul Aktif`, grid 7 kolom), dan `KEAMANAN & SESI`.

6. **Program Pilihan (`/program`)**
   - Jangan tambahkan hero banner atau filter/search bar.
   - Gunakan 1 container putih `rounded-3xl` dengan header `←`, eyebrow `PROGRAM PILIHAN`, dan judul `Pilihan jenjang & program pendidikan Al-Qur'an`.
   - Tampilkan **selalu 1 kolom vertikal** (`aspect-[21/9]`) — jangan pakai `md:grid-cols-3` di dalam frame `max-w-[430px]` agar teks tidak terpotong di layar desktop.
   - Setiap kartu wajib berupa foto *full-bleed* + overlay gelap `from-black/90 via-black/40 to-transparent` + badge kategori warna-warni (`blue-500`, `amber-500`, `#0f7a46`, `purple-600`) + `selengkapnya >` (`text-amber-300`) + judul putih + deskripsi `line-clamp-1`.

7. **Detail Program Pilihan (`/program/[slug]`)**
   - Wajib memiliki **10 section berurutan** sesuai `apps/pwa/desain.md` bagian F (`Header Kembali` → `Hero Gradient` → `Intro` → `Video Profil Lazy YouTube` → `Keunggulan` → `Target Output (bg-emerald-700)` → `Galeri Carousel` → `Fasilitas` → `Prosedur & Persyaratan` → `Biaya Pendidikan` → `Bottom CTA`).
   - Tema warna hero & bottom CTA wajib mengikuti program: biru (`sd-islam-unggulan`), hijau (`tahfidz-anak` & `dewasa-putra`), ungu (`dewasa-putri`).
   - Semua gambar wajib memakai `referrerPolicy="no-referrer"`, `loading="lazy"`, dan fallback aman jika gagal dimuat.

8. **Jadwal Kegiatan (`/jadwal-kegiatan`)**
   - Pisahkan dari tab `Kalender` (`/kalender`). Menu cepat `Jadwal Kegiatan` di Beranda wajib mengarah ke `/jadwal-kegiatan`.
   - Gunakan segmented pill bar 4 tab (`Harian`, `Mingguan`, `Bulanan`, `Tahunan`) dari Supabase `jadwal_kegiatan?status=eq.Aktif&order=urutan.asc`.
   - Tab `Harian` wajib berbentuk **timeline vertikal** dengan highlight amber untuk baris `Hafalan` & `Kajian`.

9. **Unit Kegiatan (`/unit-kegiatan`)**
   - Wajib memiliki hero gradient hijau `Wadah Kreativitas & Potensi Santri` (`text-amber-300`) tanpa tab/filter.
   - Ambil data dari Supabase `unit_kegiatan?status=eq.Aktif&order=urutan.asc` (gambar dari `gambar_url`/`gambar`/`image` dengan `referrerPolicy="no-referrer"`).

10. **Profil Pesantren (`/profil`) & Submenu (`/profil/sejarah`, `/profil/visi-misi`, `/profil/struktur`)**
    - Pertahankan grid **3 kolom** submenu (`Sejarah`, `Visi Misi`, `Struktur`) di bawah hero gradient `linear-gradient(135deg, #022c22 0%, #064e3b 50%, #047857 100%)`.
    - Setiap submenu wajib memiliki tombol kembali `←` ke `/profil` dan tombol rumah kanan ke `/`.
    - `/profil/struktur` wajib memakai grid 2 kolom avatar lingkaran berborder hijau `#0f7a46` dari Supabase `pengaturan` (`struktur_kepengurusan`).

11. **Ikatan Alumni (`/alumni`) & Form Pendataan (`/alumni/form`)**
    - `/alumni` wajib membaca Supabase `alumni?izin_publikasi=eq.Ya&order=id.desc&select=*` (jangan tampilkan nomor kontak di direktori publik).
    - Tombol `Update Data Alumni (Form)` wajib mengarah ke `/alumni/form` (wizard 3 langkah) yang mengirim ke Supabase `POST /rest/v1/alumni` dengan nama kolom persis (`nama_lengkap`, `jenis_kelamin`, `no_whatsapp`, `media_sosial`, `tahun_masuk`, `tahun_lulus`, `program_terakhir`, `kesibukan`, `instansi_perusahaan`, `kesan_pesan`, `provinsi`, `kabupaten`, `kecamatan`, `desa_kelurahan`, `alamat_lengkap`, `latitude`, `longitude`, `izin_publikasi`).

12. **Galeri Foto & Video (`/galeri`)**
    - Gunakan kartu `aspect-video` (16:9) 1 kolom dengan `object-contain`, overlay gelap bawah, pill kategori `bg-purple-600`, dan tag `text-emerald-200`.
    - Sertakan section `Video Highlight Kegiatan` (YouTube `ZQZqPcAlrk0`) dan kartu `Ikuti Media Sosial Resmi PPTQ Asnawiyyah` (`Instagram`, `YouTube`, `Facebook`).

13. **Penerimaan Santri Baru (`/psb` & `/psb/daftar`)**
    - `/psb` mengadopsi `apps/psb` dalam frame mobile `max-w-[430px]`.
    - Tombol **`Isi Formulir Pendaftaran`** wajib mengarah ke **`/psb/daftar`** di dalam `apps/pwa` (tidak melempar pengguna keluar aplikasi).
    - `/psb/daftar` wajib mengikuti `/app/ppdb/`: sub-tab `Formulir Daftar` & `Cek Kelulusan`, wave banner, 3-step wizard (`Isi Data Diri` → `Upload Berkas` → `Kartu & Bukti`), Sections A/B/C + EMIS opsional, dan `Dokumen Resmi & Download`.

14. **Submenu Al-Qur'an (`/ibadah/quran`, `/ibadah/quran/[nomor]`, `/ibadah/quran/halaman/[page]`)**
    - Tombol `Al-Qur'an` di `/ibadah` wajib mengarah ke `/ibadah/quran` di dalam aplikasi.
    - `/ibadah/quran` wajib memiliki 2 tab: `Daftar Surah (1-114)` (API `equran.id/api/v2/surat`) dan `Qur'an Pojok (Per Halaman & Juz)` (604 halaman, 30 Juz).
    - `/ibadah/quran/[nomor]` wajib memiliki toggle `Latin`, `Terjemah`, dan `Putar Murottal`.
    - `/ibadah/quran/halaman/[page]` wajib menampilkan Mushaf Kemenag RI (`QK_001.webp`..`QK_604.webp`) dengan tema `Malam`/`Putih`/`Sepia` dan zoom.

15. **Submenu Maulid (`/ibadah/maulid`)**
    - Tombol `Maulid` di `/ibadah` wajib mengarah langsung ke `/ibadah/maulid`.
    - Tampilkan 4 kartu kitab sesuai `apps/pwa/desain.md` Bagian N (`Qasidah Burdah` highlight emerald → `/ibadah/qasidah-burdah`, `Maulid Ad-Diba'i` → `/ibadah/maulid-dibai`, `Simtuddurar`, & `Al-Barzanji`).

16. **6 Submenu Ibadah Lainnya (`/ibadah/tahlil-yasin`, `/ibadah/wirid`, `/ibadah/jadwal-sholat`, `/ibadah/arah-kiblat`, `/ibadah/doa`, `/ibadah/tutorial-ibadah`)**
    - Seluruh 8 ikon di `/ibadah` wajib navigasi langsung ke rute khusus masing-masing.
    - `/ibadah/tahlil-yasin` wajib memiliki 3 tab (`Susunan Tahlil`, `Surat Yasin`, `Doa Arwah`) + toggle `Latin` & `Terjemah`.
    - `/ibadah/wirid`, `/ibadah/doa`, dan `/ibadah/tutorial-ibadah` wajib memiliki hero banner, search bar, filter chips, dan modal rincian daftar isi/materi.

17. **Berita (`AsnawiyyahNews`: `/berita` & `/berita/[id]`)**
    - `/berita` wajib memiliki bar kategori hijau tua `#0f5c35` (aktif: `bg-white text-emerald-900`), kartu Featured Headline `aspect-[16/10]`, dan section `Warta & Artikel Lainnya`.
    - `/berita/[id]` wajib memiliki sticky sub-header `AsnawiyyahNews` (Bagikan, Markah, `aA` ukuran teks), callout ringkasan emerald, formatter Markdown bersih (tanpa `#` / `**` / `*` mentah), dan footer bagikan (`WhatsApp`, `Facebook`, `Salin`).

18. **Sistem Login (`Pintu Akses Resmi` di `/pengaturan`)**
    - Ketiga tombol (`Wali Santri`, `Pengelola / Admin`, `Khidmat Pengasuh`) wajib membuka **modal in-app** sesuai `apps/pwa/desain.md` Bagian V (tanpa melempar keluar `/pengaturan`).
    - Setelah login berhasil, simpan sesi ke `localStorage` dan tampilkan state profil + `PUSAT KONTROL ADMIN` / Dashboard Wali.

19. **Performa & Kebersihan Kode**
   - Jangan pernah merender `<img src="">` kosong; selalu cek validitas URL dan tangani `onError`.
   - Jangan memunculkan popup update yang menutupi konten utama Beranda.
   - Gunakan font `Plus Jakarta Sans` untuk UI Latin dan `Amiri` untuk teks Arab.
   - Verifikasi hasil dengan `npm run build` di `apps/pwa` sebelum commit.
