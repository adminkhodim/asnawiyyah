const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const backupPath = path.join(rootDir, 'legacy', 'index_monolith_backup.html');
const targetPath = path.join(rootDir, 'index.html');

const content = fs.readFileSync(backupPath, 'utf8');
const lines = content.split('\n');

function getSlice(start, end) {
    return lines.slice(start - 1, end).join('\n');
}

// 1. Head and Header up to line 578
let headerBlock = getSlice(1, 578);

headerBlock = headerBlock.replace(
    /onclick="switchTab\('beranda', true, '\/app'\)"/g,
    `onclick="window.location.href='/app'"`
);
headerBlock = headerBlock.replace(
    /onclick="switchTab\('admin', true, '\/admin'\)"/g,
    `onclick="window.location.href='/admin'"`
);
headerBlock = headerBlock.replace(
    /onclick="handleMobileNotificationClick\(event\)"/g,
    `onclick="switchTab('notifikasi')"`
);

// 2. Main Content Blocks
const pageBeranda = getSlice(579, 1123);
const pageNotifikasi = getSlice(1124, 1197);
const pageKabar = getSlice(1198, 1313);
const pagePPDB = getSlice(1314, 1539);
const pageProfil = getSlice(1540, 1640);
const pageSejarah = getSlice(1641, 1682);
const pageVisiMisi = getSlice(1683, 1712);
const pagePengurus = getSlice(1713, 1743);
const pageKalender = getSlice(1744, 1879);

// Public version of page-pengaturan
const publicPengaturan = `
        <!-- ==================== TABS 10: PORTAL AKSES & PENGATURAN ==================== -->
        <div id="page-pengaturan" class="tab-content hidden max-w-2xl mx-auto px-4 py-6 space-y-6">
            <div class="text-center space-y-2">
                <div class="inline-flex items-center justify-center w-14 h-14 rounded-3xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 text-2xl shadow-sm mb-1">
                    <i class="fa-solid fa-door-open"></i>
                </div>
                <h2 class="text-xl font-black text-slate-800 dark:text-slate-100 tracking-tight">Portal Layanan Terpadu</h2>
                <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Silakan pilih portal akses sesuai dengan peran Anda di lingkungan PPTQ Asnawiyyah.</p>
            </div>

            <div class="grid grid-cols-1 gap-4 pt-2">
                <!-- 1. Portal Wali Santri -->
                <div class="bg-white dark:bg-[#15202d] p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-[#253447] flex items-center justify-between gap-4 transition hover:shadow-md">
                    <div class="flex items-center gap-3.5">
                        <div class="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                            <i class="fa-solid fa-users"></i>
                        </div>
                        <div>
                            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">Portal Wali & Santri</h3>
                            <p class="text-[11px] text-slate-400">Monitoring tahfidz, mutaba'ah, KTS digital, dan izin perpulangan.</p>
                        </div>
                    </div>
                    <a href="/app" class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shrink-0 active:scale-95 shadow-sm">
                        Buka App <i class="fa-solid fa-arrow-right ml-1"></i>
                    </a>
                </div>

                <!-- 2. Portal Asatidz & Pengasuh -->
                <div class="bg-white dark:bg-[#15202d] p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-[#253447] flex items-center justify-between gap-4 transition hover:shadow-md">
                    <div class="flex items-center gap-3.5">
                        <div class="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                            <i class="fa-solid fa-chalkboard-user"></i>
                        </div>
                        <div>
                            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">Portal Asatidz & Pengasuh</h3>
                            <p class="text-[11px] text-slate-400">Pusat kontrol asatidz di HP, input setoran, dan presensi halaqah.</p>
                        </div>
                    </div>
                    <a href="/app?tab=pengaturan" class="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold transition shrink-0 active:scale-95 shadow-sm">
                        Masuk <i class="fa-solid fa-arrow-right ml-1"></i>
                    </a>
                </div>

                <!-- 3. Portal Admin Desktop -->
                <div class="bg-white dark:bg-[#15202d] p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-[#253447] flex items-center justify-between gap-4 transition hover:shadow-md">
                    <div class="flex items-center gap-3.5">
                        <div class="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                            <i class="fa-solid fa-shield-halved"></i>
                        </div>
                        <div>
                            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">Portal Admin (Desktop)</h3>
                            <p class="text-[11px] text-slate-400">Dashboard administrasi layar penuh, kelola master data, & ekspor Excel.</p>
                        </div>
                    </div>
                    <a href="/admin" class="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-xl text-xs font-bold transition shrink-0 active:scale-95 shadow-sm">
                        Portal Admin <i class="fa-solid fa-arrow-right ml-1"></i>
                    </a>
                </div>

                <!-- 4. Pengaturan Tampilan Tema -->
                <div class="bg-white dark:bg-[#15202d] p-5 rounded-3xl shadow-sm border border-slate-100 dark:border-[#253447] flex items-center justify-between gap-4">
                    <div class="flex items-center gap-3.5">
                        <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xl shrink-0">
                            <i class="fa-solid fa-circle-half-stroke"></i>
                        </div>
                        <div>
                            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-100">Tema Tampilan</h3>
                            <p class="text-[11px] text-slate-400">Beralih antara mode Terang (Light) dan Gelap (Dark).</p>
                        </div>
                    </div>
                    <button type="button" onclick="toggleDarkMode()" class="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95">
                        Ganti Tema
                    </button>
                </div>
            </div>
        </div>
`;

const programsAndPages = getSlice(3406, 4282);
const pageDetailBerita = getSlice(7523, 7704);
const pageFormAlumni = getSlice(16177, 16513);
const bottomNavAndFooter = getSlice(16514, 16557);

// Public Modals
const publicModals = [
    getSlice(17337, 17369), // quickInfoModal
    getSlice(17370, 17400), // newsModal
    getSlice(22808, 22814), // toastMessage
    getSlice(22816, 22868), // homePosterModal
    getSlice(22869, 22923), // notifikasiDetailModal
    getSlice(23005, 23045), // pwa-update-banner
    getSlice(23046, 23152), // modal-ios-install-guide
    getSlice(23576, 23728), // modal-pengingat-pribadi
    getSlice(23729, 23798), // modal-koreksi-hijriyah
    getSlice(23799, 23895)  // modal-info-kalender
];

// Public Scripts
const publicScriptSnippet = `
    <!-- PWA Smart Install & In-App Update Controller -->
    <script src="js/pwa.js"></script>
    <script>
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js').then(registration => {
                    console.log('ServiceWorker PWA berhasil didaftarkan:', registration.scope);
                    if (window.SmartUpdateManager) {
                        window.SmartUpdateManager.bindServiceWorker(registration);
                    }
                }).catch(err => {
                    console.log('ServiceWorker pendaftaran gagal:', err);
                });
            });
        }
    </script>

    <!-- Public Core Scripts -->
    <script src="js/api.js?v=107"></script>
    <script src="js/db-adapter.js?v=60"></script>
    <script src="js/data-programs.js"></script>
    <script src="js/programs.js"></script>
    <script src="js/ppdb.js"></script>
    <script src="js/alumni.js?v=66"></script>
    <script src="js/panduan.js?v=2"></script>
    <script src="js/main.js?v=90"></script>
</body>
</html>
`;

const finalPublicHtml = [
    headerBlock,
    pageBeranda,
    pageNotifikasi,
    pageKabar,
    pagePPDB,
    pageProfil,
    pageSejarah,
    pageVisiMisi,
    pagePengurus,
    pageKalender,
    publicPengaturan,
    programsAndPages,
    pageDetailBerita,
    pageFormAlumni,
    bottomNavAndFooter,
    ...publicModals,
    publicScriptSnippet
].join('\n');

fs.writeFileSync(targetPath, finalPublicHtml, 'utf8');
console.log('✅ index.html (Web Publik) berhasil dirampingkan!');
console.log('Ukuran file baru:', fs.statSync(targetPath).size, 'bytes');
console.log('Total baris:', finalPublicHtml.split('\n').length);
