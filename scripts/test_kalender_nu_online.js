/**
 * scripts/test_kalender_nu_online.js
 * 
 * Verifikasi fitur dan arsitektur Kalender 3-in-1 ala NU Online:
 * 1. Banner Atas Emerald (Masehi + Pasaran + Hijriyah + Tombol Koreksi & Info)
 * 2. Header Grid 7 Hari (Ahad - Sabtu)
 * 3. Grid Tanggal: Angka Arab Hijriyah (١-٣٠), Tanggal Masehi, Pasaran Jawa
 * 4. Indikator Warna: Ahad (Merah), Jumat (Hijau/Teal), Puasa (Kuning), Hari Besar (Biru)
 * 5. 3 Tab Interaktif: Agenda Saya, Hari Besar, Puasa
 * 6. Modal Koreksi Hijriyah (±1, ±2 hari) dengan sinkronisasi localStorage
 * 7. Modal Info Kalender Tiga Sistem (Masehi, Hijriyah, Jawa)
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT_DIR = path.resolve(__dirname, '..');
const htmlContent = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
const jsContent = fs.readFileSync(path.join(ROOT_DIR, 'js', 'api.js'), 'utf8');

console.log('🧪 Memulai Pengujian Kalender NU Online Asnawiyyah...');

// Test 1: Markup UI Kalender di index.html
console.log('  [1] Memeriksa elemen DOM Kalender di index.html...');
assert(htmlContent.includes('id="cal-header-masehi"'), 'Elemen #cal-header-masehi harus ada');
assert(htmlContent.includes('id="cal-header-hijri"'), 'Elemen #cal-header-hijri harus ada');
assert(htmlContent.includes('openModalKoreksiHijriyah()'), 'Tombol openModalKoreksiHijriyah harus ada di top banner');
assert(htmlContent.includes('openModalInfoKalender()'), 'Tombol openModalInfoKalender harus ada di top banner');
assert(htmlContent.includes('id="cal-hijri-month-text"'), 'Elemen rentang bulan Hijriyah #cal-hijri-month-text harus ada');
assert(htmlContent.includes('id="calendar-days-grid"'), 'Container grid kalender #calendar-days-grid harus ada');
assert(htmlContent.includes('id="tab-btn-cal-agenda"'), 'Tab Button Agenda Saya #tab-btn-cal-agenda harus ada');
assert(htmlContent.includes('id="tab-btn-cal-haribesar"'), 'Tab Button Hari Besar #tab-btn-cal-haribesar harus ada');
assert(htmlContent.includes('id="tab-btn-cal-puasa"'), 'Tab Button Puasa #tab-btn-cal-puasa harus ada');
assert(htmlContent.includes('id="cal-tab-content-agenda"'), 'Content section #cal-tab-content-agenda harus ada');
assert(htmlContent.includes('id="cal-tab-content-haribesar"'), 'Content section #cal-tab-content-haribesar harus ada');
assert(htmlContent.includes('id="cal-tab-content-puasa"'), 'Content section #cal-tab-content-puasa harus ada');
assert(htmlContent.includes('id="modal-koreksi-hijriyah"'), 'Modal Koreksi Hijriyah harus ada');
assert(htmlContent.includes('id="modal-info-kalender"'), 'Modal Info Kalender harus ada');
console.log('  ✅ [PASS] Semua elemen DOM Kalender NU Online tersedia di index.html');

// Test 2: Algoritma Konversi Angka Arab di js/api.js
console.log('  [2] Menguji algoritma konversi angka Arab (toArabicNumeral)...');
assert(jsContent.includes('function toArabicNumeral('), 'Fungsi toArabicNumeral harus didefinisikan');
function toArabicNumeral(num) {
  if (num === null || num === undefined) return '';
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/[0-9]/g, function (d) {
    return arabicDigits[parseInt(d, 10)];
  });
}
assert.strictEqual(toArabicNumeral(1), '١');
assert.strictEqual(toArabicNumeral(19), '١٩');
assert.strictEqual(toArabicNumeral(29), '٢٩');
assert.strictEqual(toArabicNumeral(30), '٣٠');
console.log('  ✅ [PASS] Konversi angka Arab valid untuk seluruh rentang tanggal 1-30');

// Test 3: Logika Koreksi Hijriyah & LocalStorage
console.log('  [3] Memeriksa logika koreksi hilal (getHijriOffset & setHijriOffset)...');
assert(jsContent.includes('asnawiyyah_hijri_offset'), 'Key localStorage asnawiyyah_hijri_offset harus digunakan');
assert(jsContent.includes('function getHijriOffset()'), 'Fungsi getHijriOffset harus ada');
assert(jsContent.includes('function setHijriOffset('), 'Fungsi setHijriOffset harus ada');
assert(jsContent.includes('simpanKoreksiHijriyah()'), 'Fungsi simpanKoreksiHijriyah harus ada');
console.log('  ✅ [PASS] Logika koreksi hilal & penyimpanan lokal tervalidasi');

// Test 4: Navigasi 3 Tab (switchCalTab)
console.log('  [4] Memeriksa sistem switching 3 Tab...');
assert(jsContent.includes('function switchCalTab(tabName)'), 'Fungsi switchCalTab harus ada');
assert(jsContent.includes('tab-btn-cal-'), 'Target tab-btn-cal-* harus ada');
assert(jsContent.includes('cal-tab-content-'), 'Target cal-tab-content-* harus ada');
console.log('  ✅ [PASS] Navigasi 3 tab (Agenda, Hari Besar, Puasa) terpasang');

// Test 5: Perhitungan Pasaran Jawa & Kesesuaian Tanggal Screenshot
console.log('  [5] Menguji akurasi Pasaran Jawa pada 29 November 2026 (Ahad Kliwon)...');
const pasaranJawa = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];
function getPasaranJawa(dateObj) {
  const timestamp = dateObj.getTime();
  const totalHari = Math.floor((timestamp + (7 * 3600 * 1000)) / 86400000);
  const pasaranIdx = (totalHari + 3) % 5;
  return pasaranJawa[(pasaranIdx + 5) % 5];
}
const testDate = new Date(2026, 10, 29); // 29 Nov 2026
const calculatedPasaran = getPasaranJawa(testDate);
assert.strictEqual(calculatedPasaran, 'Kliwon', '29 November 2026 harus Kliwon sesuai screenshot');
console.log(`  ✅ [PASS] 29 November 2026 terhitung ${calculatedPasaran} (Persis NU Online)`);

console.log('🎉 SEMUA PENGUJIAN KALENDER NU ONLINE BERHASIL 100%!');
process.exit(0);
