const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const indexPath = path.join(rootDir, 'legacy', 'index_monolith_backup.html');
const appDir = path.join(rootDir, 'app');
const appIndexPath = path.join(appDir, 'index.html');

if (!fs.existsSync(appDir)) {
    fs.mkdirSync(appDir, { recursive: true });
}

const content = fs.readFileSync(indexPath, 'utf8');
const lines = content.split('\n');

function getSlice(start, end) {
    return lines.slice(start - 1, end).join('\n');
}

const headSnippet = `<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
    <base href="/">
    <title>PPTQ Asnawiyyah - Aplikasi Mobile Santri & Wali</title>

    <!-- PWA & Mobile Web App Setup -->
    <link rel="manifest" href="manifest.json">
    <meta name="theme-color" content="#059669">
    <link rel="icon" type="image/jpeg" href="assets/img/logo-asnawiyyah.jpg">
    <link rel="apple-touch-icon" sizes="180x180" href="assets/img/logo-asnawiyyah.jpg">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="Asnawiyyah">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="application-name" content="PPTQ Asnawiyyah">

    <!-- Google Fonts & Font Awesome -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Amiri:ital@0;1&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Amiri+Quran&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <!-- Google Sign-In SDK -->
    <script src="https://accounts.google.com/gsi/client" async defer></script>

    <!-- Compiled & Minified Tailwind CSS -->
    <link rel="stylesheet" href="css/styles.min.css?v=117">

    <style>
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        html, body {
            overscroll-behavior-y: auto;
            -webkit-tap-highlight-color: transparent;
        }
        html[data-app-deep-route="1"] #page-beranda {
            display: none !important;
        }
    </style>
    <script>
        (function () {
            try {
                var p = window.location.pathname.replace(new RegExp('/+$'), '') || '/';
                var hasTab = window.location.search.indexOf('tab=') !== -1;
                if ((p !== '/app' && p.indexOf('/app/') === 0) || hasTab) {
                    document.documentElement.setAttribute('data-app-deep-route', '1');
                }
            } catch (e) {}
        })();
    </script>
</head>
<body data-app-mode="APP" class="bg-slate-200 dark:bg-[#050a0f] text-slate-800 dark:text-slate-100 font-sans antialiased overflow-x-hidden min-h-screen">
<div class="w-full max-w-md mx-auto min-h-screen bg-slate-50 dark:bg-[#0b131e] shadow-2xl flex flex-col relative">
    <!-- ==================== MOBILE SPLASH SCREEN (LOGO OPENING / RELOAD) ==================== -->
    <div id="mobile-splash-screen"
        class="fixed inset-0 z-[9999] max-w-md mx-auto bg-white dark:bg-[#0b131e] flex flex-col items-center justify-center transition-opacity duration-500">
        <div class="relative flex flex-col items-center transform scale-105 opacity-100 transition-all duration-500 ease-out"
            id="mobile-splash-logo-container">
            <img src="assets/img/logo-asnawiyyah.jpg" alt="Asnawiyyah Logo"
                class="w-28 h-28 object-contain drop-shadow-sm rounded-2xl">
            <div class="mt-4 overflow-hidden">
                <p class="text-xs font-bold text-emerald-700 dark:text-emerald-400 tracking-[0.28em] uppercase">
                    PPTQ Asnawiyyah
                </p>
            </div>
        </div>
    </div>
`;

// Extract Mobile Header (534 to 574), force visible on all viewports, and keep ONLY Notification button on the right
const mobileHeader = `    <!-- ==================== HEADER MOBILE APP (/app) ==================== -->
    <header id="main-mobile-header"
        class="bg-brand-900 dark:bg-[#070d14] dark:border-b dark:border-emerald-500/20 text-white px-4 py-3 sticky top-0 z-50 flex justify-between items-center shadow-md">
        <!-- Logo & Nama Pesantren -->
        <div class="flex items-center cursor-pointer" onclick="switchTab('beranda')">
            <img src="assets/img/brand-header.png" alt="PPTQ Asnawiyyah" class="h-9 w-auto object-contain">
        </div>

        <!-- Tombol Aksi Kanan: Hanya Notifikasi -->
        <div class="flex items-center space-x-1.5">
            <button id="main-mobile-notif-btn" type="button" onclick="handleMobileNotificationClick(event)"
                class="relative w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-amber-400 flex items-center justify-center text-sm border border-white/10 shadow-sm transition active:scale-95"
                title="Pemberitahuan & Approval Izin">
                <i class="fa-solid fa-bell"></i>
                <span id="mobile-notif-badge"
                    class="hidden absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-rose-600 text-white text-[9.5px] font-black rounded-full flex items-center justify-center shadow border-2 border-brand-900 leading-none animate-pulse">0</span>
            </button>
        </div>
    </header>`;

// Extract Main Container with PWA Tabs
const mainStart = '<main class="flex-grow w-full mx-auto mb-16">';

// Tab 1: Beranda (ONLY mobile section 579 - 760, zero public desktop hero!)
const pageBeranda = getSlice(579, 760)
    .replace('class="block md:hidden ', 'class="block ')
    .replace(
        /<a href="\/sd-islam-unggulan\/"([\s\S]*?)<\/a>/,
        '<button type="button" onclick="switchTab(\'sd-islam\')"$1</button>'
    ) + '\n        </div>';

// Tab 2: Notifikasi (1124 - 1197)
const pageNotifikasi = getSlice(1124, 1197);

// Tab 3: Kabar (1198 - 1313)
const pageKabar = getSlice(1198, 1313);

// PPDB, Profil, Sejarah, Visi Misi, Struktur (1314 - 1743)
const pagePublicInfo = getSlice(1314, 1743);

// Tab 4: Kalender (1744 - 1879)
const pageKalender = getSlice(1744, 1879);

// Tab 5: Pengaturan (1880 - 3405) - Contains all 5 role dashboards (Wali, Asatidz, Pengasuh, Admin)
const pagePengaturan = getSlice(1880, 3405);

// Program Pilihan, Jadwal Kegiatan, Unit Kegiatan, Poskestren, Layanan, Galeri, Alumni (3406 - 4282)
const pageProgramsAndLife = getSlice(3406, 4282);

// Ibadah pages (4283 - 7522)
const pageIbadahGroup = getSlice(4283, 7522);

// Detail Berita (7523 - 7704)
const pageDetailBerita = getSlice(7523, 7704);

// Form Alumni (16177 - 16513)
const pageFormAlumni = getSlice(16177, 16513);

const mainEnd = '</main>';

// Bottom Nav (16514 - 16550) forced visible & centered in mobile frame on desktop
const bottomNav = getSlice(16514, 16550)
    .replace('class="md:hidden fixed bottom-0 left-0 right-0 ', 'class="fixed bottom-0 left-0 right-0 max-w-md mx-auto ');

// Close mobile shell wrapper
const shellEnd = '</div>';

// Modals
const modals = [
    getSlice(16693, 16833), // modal-auth-admin
    getSlice(16834, 17028), // modal-auth-parent
    getSlice(17029, 17076), // modal-auth-pengasuh
    getSlice(17077, 17210), // modal-parent-activation
    getSlice(17211, 17291), // modal-self-service-connect-student
    getSlice(17292, 17336), // otpModal
    getSlice(17337, 17369), // quickInfoModal
    getSlice(17370, 17400), // newsModal
    getSlice(17409, 17625), // modal-perpulangan-form (Izin santri wali)
    getSlice(19452, 20152), // modal-tahfidz-detail (Mutaba'ah Santri)
    getSlice(21964, 22213), // modal-izin-asatidz
    getSlice(22808, 22814), // toastMessage
    getSlice(22816, 22868), // homePosterModal
    getSlice(22869, 22923), // notifikasiDetailModal
    getSlice(22924, 23045), // modal-student-qr-preview
    getSlice(23046, 23152), // modal-ios-install-guide
    getSlice(23576, 23728), // modal-pengingat-pribadi
    getSlice(23729, 23798), // modal-koreksi-hijriyah
    getSlice(23799, 23895), // modal-info-kalender
    getSlice(23896, 24505), // modal-panduan-wali
    getSlice(24529, 24586)  // admin-notif-dropdown
];

// Scripts
const scriptSnippet = `
    <!-- PWA Controller & Service Worker -->
    <script src="js/pwa.js"></script>
    <script>
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js').then(registration => {
                    console.log('ServiceWorker PWA berhasil didaftarkan:', registration.scope);
                    registration.update();
                    if (window.SmartUpdateManager) {
                        window.SmartUpdateManager.bindServiceWorker(registration);
                    }
                }).catch(err => {
                    console.log('ServiceWorker pendaftaran gagal:', err);
                });
            });
        }
    </script>

    <!-- Data Teks Ibadah & Al-Qur'an -->
    <script src="data-maulid-dibai.js"></script>
    <script src="data-qasidah-burdah.js"></script>
    <script src="data-tahlil-yasin.js"></script>
    <script src="data-manaqib.js"></script>

    <!-- Core APIs, Auth & Dynamic Roles -->
    <script src="js/api.js?v=115"></script>
    <script src="js/db-adapter.js?v=60"></script>
    <script src="js/data-programs.js"></script>
    <script src="js/programs.js"></script>
    <script src="js/ppdb.js"></script>
    <script src="js/alumni.js?v=66"></script>
    <script src="js/ibadah.js?v=73"></script>
    <script src="js/manaqib.js?v=1"></script>
    <script src="js/jadwal-sholat.js"></script>
    <script src="js/kiblat.js?v=86"></script>
    <script src="js/roles.js?v=67"></script>
    <script src="js/auth.js?v=123"></script>
    <script src="js/tahfidz.js?v=71"></script>
    <script src="js/tahfidz-evaluasi.js?v=1"></script>
    <script src="js/perpulangan.js?v=66"></script>
    <script src="js/kedisiplinan.js?v=1"></script>
    <script src="js/keaktifan-asatidz.js?v=72"></script>
    <script src="js/izin-asatidz.js?v=1"></script>
    <script src="js/panduan.js?v=2"></script>
    <script src="js/admin.js?v=120"></script>
    <script src="js/main.js?v=123"></script>

    <!-- Bootstrap Inisialisasi PWA SuperApp Multi-Role -->
    <script>
        document.addEventListener('DOMContentLoaded', () => {
            // Terapkan mode tampilan PWA App
            if (typeof applyAppModeUI === 'function' && typeof ASN_APP_MODES !== 'undefined') {
                applyAppModeUI(ASN_APP_MODES.APP);
            }

            // Sinkronkan rute /app/... maupun ?tab=...
            if (typeof handleClientRouting === 'function') {
                handleClientRouting();
            } else {
                const urlParams = new URLSearchParams(window.location.search);
                const targetTab = urlParams.get('tab') || 'beranda';
                if (document.getElementById('page-' + targetTab)) {
                    switchTab(targetTab, false);
                } else {
                    switchTab('beranda', false);
                }
            }

            // Pastikan identitas & tampilan role di tab Pengaturan diperbarui
            if (typeof renderCurrentRoleUI === 'function') {
                renderCurrentRoleUI();
            }
        });
    </script>
</body>
</html>
`;

const finalAppHtml = [
    headSnippet,
    mobileHeader,
    mainStart,
    pageBeranda,
    pageNotifikasi,
    pageKabar,
    pagePublicInfo,
    pageKalender,
    pagePengaturan,
    pageProgramsAndLife,
    pageIbadahGroup,
    pageDetailBerita,
    pageFormAlumni,
    mainEnd,
    bottomNav,
    shellEnd,
    ...modals,
    scriptSnippet
].join('\n');

fs.writeFileSync(appIndexPath, finalAppHtml, 'utf8');
console.log('✅ app/index.html berhasil dibuat!');
console.log('Ukuran file:', fs.statSync(appIndexPath).size, 'bytes');
console.log('Total baris:', finalAppHtml.split('\n').length);
