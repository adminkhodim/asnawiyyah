---
name: asnawiyyah-pwa-design-fidelity
description: Panduan wajib untuk menjaga kemiripan visual 100% saat migrasi atau mengubah UI di apps/pwa (Next.js 16 + Tailwind CSS v4) mengikuti apps/pwa/desain.md.
---

# Skill: Presisi Desain `apps/pwa` (PPTQ Asnawiyyah)

Selalu baca [`./desain.md`](./desain.md) sebelum membuat atau mengubah komponen/halaman di `apps/pwa`.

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

6. **Performa & Kebersihan Kode**
   - Jangan pernah merender `<img src="">` kosong; selalu cek validitas URL dan tangani `onError`.
   - Jangan memunculkan popup update yang menutupi konten utama Beranda.
   - Gunakan font `Plus Jakarta Sans` untuk UI Latin dan `Amiri` untuk teks Arab.
   - Verifikasi hasil dengan `npm run build` di `apps/pwa` sebelum commit.
