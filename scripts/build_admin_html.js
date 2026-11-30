const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const indexPath = path.join(rootDir, 'legacy', 'index_monolith_backup.html');
const adminDir = path.join(rootDir, 'admin');
const adminIndexPath = path.join(adminDir, 'index.html');

if (!fs.existsSync(adminDir)) {
    fs.mkdirSync(adminDir, { recursive: true });
}

const content = fs.readFileSync(indexPath, 'utf8');
const lines = content.split('\n');

// 1. Head snippet
const headSnippet = `<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <base href="/">
    <title>Pusat Kontrol Administrasi & Asatidz - PPTQ Asnawiyyah</title>

    <meta name="robots" content="noindex, nofollow">
    <meta name="theme-color" content="#059669">
    <link rel="icon" type="image/jpeg" href="assets/img/logo-asnawiyyah.jpg">
    <link rel="apple-touch-icon" sizes="180x180" href="assets/img/logo-asnawiyyah.jpg">

    <!-- Google Fonts & Font Awesome -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Amiri:ital@0;1&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Amiri+Quran&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <!-- Google Sign-In SDK -->
    <script src="https://accounts.google.com/gsi/client" async defer></script>

    <!-- Compiled & Minified Tailwind CSS -->
    <link rel="stylesheet" href="css/styles.min.css?v=114">

    <script>
        (function() {
            var v = new URLSearchParams(window.location.search).get('view');
            if (v && v !== 'hub') {
                document.documentElement.setAttribute('data-admin-target-view', v);
            }
        })();
    </script>
    <style>
        /* Sembunyikan scrollbar bawaan tapi izinkan scroll */
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        /* Cegah flash Dashboard OverAll Data saat membuka modul spesifik via ?view=... */
        html[data-admin-target-view] #admin-menu-hub { display: none !important; }
        html:not([data-admin-target-view]) #admin-view-loading { display: none !important; }
    </style>
</head>
<body class="bg-slate-50 dark:bg-[#0b131e] text-slate-800 dark:text-slate-100 font-sans antialiased overflow-x-hidden">
    <div id="admin-view-loading" class="fixed inset-0 z-[9998] bg-slate-50 dark:bg-[#0b131e] flex flex-col items-center justify-center gap-3">
        <img src="assets/img/logo-asnawiyyah.jpg" alt="PPTQ Asnawiyyah" class="w-14 h-14 rounded-2xl object-contain shadow-sm">
        <div class="w-7 h-7 border-[3px] border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">Memuat modul...</p>
    </div>
`;

// Helper to extract line slice (1-based line numbers inclusive)
function getSlice(start, end) {
    return lines.slice(start - 1, end).join('\n');
}

// 2. Extract page-admin (lines 7705 to 16174)
// Make sure page-admin has 'block' instead of 'hidden'
let pageAdminContent = getSlice(7705, 16174) + '\n        </div>';
pageAdminContent = pageAdminContent.replace(
    'id="page-admin" class="tab-content hidden h-screen w-full"',
    'id="page-admin" class="tab-content block h-screen w-full"'
);

// 3. Extract Modals
const modalParts = [
    // Alumni detail
    getSlice(16558, 16692),
    // Auth admin
    getSlice(16693, 16833),
    // Auth pengasuh
    getSlice(17029, 17076),
    // Perpulangan & Kedisiplinan modals (17409 - 18129)
    getSlice(17409, 18129),
    // Admin management modals (18130 - 22868) (includes toastMessage & homePosterModal)
    getSlice(18130, 22868),
    // QR preview & notification detail
    getSlice(22869, 23045),
    // Crop & inline image
    getSlice(23153, 23337),
    // Online users
    getSlice(23338, 23408),
    // Jadwal kegiatan modal
    getSlice(23457, 23575),
    // Notification dropdown popover
    getSlice(24529, 24586)
];

// 4. Scripts
const scriptSnippet = `
    <!-- ================= JAVASCRIPT DEPENDENCIES KHUSUS ADMIN ================= -->
    <script src="js/pwa.js"></script>
    <script src="js/api.js?v=115"></script>
    <script src="js/db-adapter.js?v=60"></script>
    <script src="js/data-programs.js"></script>
    <script src="js/programs.js"></script>
    <script src="js/ppdb.js"></script>
    <script src="js/roles.js?v=67"></script>
    <script src="js/alumni.js?v=66"></script>
    <script src="js/auth.js?v=125"></script>
    <script src="js/pegawai.js"></script>
    <script src="js/tahfidz.js?v=71"></script>
    <script src="js/tahfidz-evaluasi.js?v=1"></script>
    <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
    <script src="js/keaktifan-asatidz.js?v=72"></script>
    <script src="js/izin-asatidz.js?v=1"></script>
    <script src="js/perpulangan.js?v=66"></script>
    <script src="js/kedisiplinan.js?v=1"></script>
    <script src="js/panduan.js?v=2"></script>
    <script src="js/admin.js?v=125"></script>
    <script src="js/main.js?v=125"></script>

    <!-- Inisialisasi Otomatis Portal Admin Desktop -->
    <script>
        document.addEventListener('DOMContentLoaded', () => {
            // Sinkronisasi tema Dark/Light Mode
            const savedTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
            if (savedTheme === 'dark') {
                document.documentElement.classList.add('dark');
            } else {
                document.documentElement.classList.remove('dark');
            }

            // Cek status sesi login admin
            const hasAdminToken = !!(
                (typeof sessionStorage !== 'undefined' && (sessionStorage.getItem('asnawiyyah_admin_token') || sessionStorage.getItem('asnawiyyah_pengasuh_token') || sessionStorage.getItem('ASN_ADMIN_TOKEN') || sessionStorage.getItem('ASN_ACTIVE_USER'))) ||
                (typeof localStorage !== 'undefined' && (localStorage.getItem('asnawiyyah_admin_token') || localStorage.getItem('asnawiyyah_pengasuh_token') || localStorage.getItem('ASN_ADMIN_TOKEN') || localStorage.getItem('ASN_ACTIVE_USER')))
            );

            // Buka tampilan hub/view dari query parameter atau minta login
            const urlParams = new URLSearchParams(window.location.search);
            const targetView = urlParams.get('view') || 'hub';
            if (hasAdminToken || (typeof isAdminLoggedIn !== 'undefined' && isAdminLoggedIn)) {
                if (typeof showAdminView === 'function') {
                    showAdminView(targetView);
                }
            } else {
                setTimeout(() => {
                    if (typeof openAdminAuthModal === 'function') {
                        openAdminAuthModal();
                    } else if (typeof openAdminLoginModal === 'function') {
                        openAdminLoginModal();
                    }
                }, 200);
            }
        });
    </script>
</body>
</html>
`;

const finalAdminHtml = [
    headSnippet,
    pageAdminContent,
    ...modalParts,
    scriptSnippet
].join('\n');

fs.writeFileSync(adminIndexPath, finalAdminHtml, 'utf8');
console.log('✅ admin/index.html berhasil dibuat!');
console.log('Ukuran file:', fs.statSync(adminIndexPath).size, 'bytes');
console.log('Total baris:', finalAdminHtml.split('\n').length);
