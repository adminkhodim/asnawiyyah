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

// 1. Head and Header up to line 487, then clean Desktop & Mobile headers for Public Web ONLY
let headerBlock = getSlice(1, 487) + `
                <!-- Tombol Aksi Kanan Desktop: Hanya Daftar PPDB -->
                <div id="desk-action-menu" class="flex items-center space-x-2">
                    <button onclick="switchTab('ppdb')"
                        class="bg-amber-500 hover:bg-amber-400 text-brand-dark px-3.5 py-2 rounded-xl font-extrabold text-xs shadow-md transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 flex items-center space-x-1.5">
                        <i class="fa-solid fa-user-plus text-xs"></i>
                        <span>Daftar PPDB</span>
                    </button>
                </div>

            </div>
        </header>

    </div>

    <!-- ==================== HEADER MOBILE WEB PUBLIK (Hanya Pasang App + Menu) ==================== -->
    <header id="main-mobile-header"
        class="md:hidden bg-brand-900 dark:bg-[#070d14] dark:border-b dark:border-emerald-500/20 text-white px-4 py-3 sticky top-0 z-50 flex justify-between items-center shadow-md">
        <div class="flex items-center cursor-pointer" onclick="switchTab('beranda')">
            <img src="assets/img/brand-header.png" alt="PPTQ Asnawiyyah" class="h-9 w-auto object-contain">
        </div>

        <div class="flex items-center space-x-2">
            <!-- Tombol Install PWA Khusus Mobile Web Publik -->
            <button id="mobile-btn-install-app" onclick="triggerInstallApp()"
                class="hidden bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-xl font-bold text-[10.5px] shadow-sm border border-emerald-400/30 items-center space-x-1 transition active:scale-95"
                title="Pasang Aplikasi Asnawiyyah">
                <i class="fa-solid fa-cloud-arrow-down text-emerald-200"></i>
                <span>Pasang</span>
            </button>

            <!-- Tombol Hamburger Menu Website Publik -->
            <button type="button" onclick="togglePublicMobileDrawer()"
                class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm border border-white/10 shadow-xs transition active:scale-95"
                title="Menu Navigasi Website">
                <i class="fa-solid fa-bars" id="public-mobile-menu-icon"></i>
            </button>
        </div>
    </header>

    <!-- ==================== MOBILE WEBSITE DRAWER (PUBLIC WEB ONLY) ==================== -->
    <div id="public-mobile-drawer" class="hidden md:hidden fixed inset-0 z-[9990] bg-slate-950/60 backdrop-blur-xs transition-opacity" onclick="if(event.target === this) togglePublicMobileDrawer(false)">
        <div class="bg-white dark:bg-[#0f172a] w-72 max-w-[85vw] h-full shadow-2xl border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto animate-fade-in-up">
            <div class="p-4 bg-brand-900 dark:bg-[#070d14] text-white flex items-center justify-between border-b border-brand-800">
                <div class="flex items-center gap-2.5">
                    <img src="assets/img/logo-asnawiyyah.jpg" alt="Logo" class="w-8 h-8 rounded-xl object-cover">
                    <div>
                        <p class="text-xs font-black tracking-wide uppercase">PPTQ Asnawiyyah</p>
                        <p class="text-[10px] text-emerald-300">Website Resmi Lembaga</p>
                    </div>
                </div>
                <button type="button" onclick="togglePublicMobileDrawer(false)" class="w-8 h-8 rounded-xl bg-white/10 text-white flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <nav class="flex-1 p-3 space-y-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <button onclick="switchTab('beranda'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-house text-emerald-600 w-4 text-center"></i><span>Beranda</span>
                </button>
                <div class="pt-2 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Tentang Kami</div>
                <button onclick="switchTab('profil', true, '/sejarah-berdirinya'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-landmark text-emerald-600 w-4 text-center"></i><span>Profil & Sejarah</span>
                </button>
                <button onclick="switchTab('profil', true, '/tujuan-visi-misi'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-bullseye text-emerald-600 w-4 text-center"></i><span>Visi & Misi</span>
                </button>
                <button onclick="switchTab('profil', true, '/struktur-kepengurusan'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-sitemap text-emerald-600 w-4 text-center"></i><span>Struktur Pengurus</span>
                </button>
                <div class="pt-2 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Pendidikan & Santri</div>
                <button onclick="switchTab('program-pilihan'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-graduation-cap text-amber-600 w-4 text-center"></i><span>Semua Program Pilihan</span>
                </button>
                <button onclick="switchTab('jadwal-kegiatan'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-calendar-check text-rose-600 w-4 text-center"></i><span>Jadwal Kegiatan</span>
                </button>
                <button onclick="switchTab('unit-kegiatan'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-people-group text-blue-600 w-4 text-center"></i><span>Unit Kegiatan Santri</span>
                </button>
                <button onclick="switchTab('alumni'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-user-graduate text-indigo-600 w-4 text-center"></i><span>Ikatan Alumni</span>
                </button>
                <div class="pt-2 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Informasi & Layanan</div>
                <button onclick="switchTab('kabar'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-newspaper text-emerald-600 w-4 text-center"></i><span>Berita & Warta</span>
                </button>
                <button onclick="switchTab('galeri'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-photo-film text-sky-600 w-4 text-center"></i><span>Galeri Dokumentasi</span>
                </button>
                <button onclick="switchTab('kalender'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-slate-800 flex items-center gap-2.5">
                    <i class="fa-solid fa-calendar-days text-amber-600 w-4 text-center"></i><span>Kalender Pesantren</span>
                </button>
                <button onclick="switchTab('ppdb'); togglePublicMobileDrawer(false)" class="w-full text-left px-3 py-2.5 mt-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold flex items-center gap-2.5 shadow-sm">
                    <i class="fa-solid fa-user-plus w-4 text-center"></i><span>Daftar PPDB Online</span>
                </button>
            </nav>
            <div class="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2 bg-slate-50 dark:bg-slate-900/50">
                <a href="/app" class="w-full px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm">
                    <i class="fa-solid fa-mobile-screen-button"></i><span>Buka Aplikasi PWA (/app)</span>
                </a>
                <a href="/admin" class="w-full px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2">
                    <i class="fa-solid fa-shield-halved text-amber-500"></i><span>Portal Admin (/admin)</span>
                </a>
            </div>
        </div>
    </div>

    <!-- ==================== AREA UTAMA (RESPONSIVE WRAPPER) ==================== -->
    <main class="flex-grow w-full mx-auto mb-0">
`;

// Bump CSS version so sw.js never pairs new HTML with stale CSS
headerBlock = headerBlock
    .replace('<html lang="id">', '<html lang="id" class="overflow-x-hidden">')
    .replace('css/styles.min.css?v=107', 'css/styles.min.css?v=121');

// Auto-redirect old installed PWAs (standalone mode opening '/') directly to '/app' without reinstalling!
headerBlock = headerBlock.replace(
    '<base href="/">',
    `<base href="/">
    <script>
        (function() {
            var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
            if (isStandalone && (window.location.pathname === '/' || window.location.pathname === '/index.html')) {
                window.location.replace('/app' + window.location.search);
            }
        })();
    </script>`
);

// 2. Main Content Blocks: Beranda (Omit #beranda-mobile-section, make #beranda-desktop-section responsive!)
let desktopBeranda = getSlice(763, 1121);
desktopBeranda = desktopBeranda
    // Rename ID so legacy @media rule for #beranda-desktop-section doesn't hide it on mobile
    .replace('id="beranda-desktop-section"', 'id="beranda-public-section"')
    // Make wrapper visible on all screens and prevent horizontal overflow
    .replace('class="hidden md:block w-full bg-slate-50 dark:bg-[#0b131e] text-slate-800 dark:text-slate-100 pb-24 space-y-12"',
             'class="block w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-[#0b131e] text-slate-800 dark:text-slate-100 pb-12 md:pb-24 space-y-8 md:space-y-12"')
    // Hero section responsive padding & grid
    .replace('pt-12 pb-24 overflow-hidden', 'pt-8 pb-12 md:pt-12 md:pb-24 overflow-hidden')
    .replace('px-6 xl:px-8 grid grid-cols-12 gap-10 items-center', 'px-4 sm:px-6 xl:px-8 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center')
    .replace('<div class="col-span-7 space-y-6">', '<div class="col-span-1 md:col-span-7 space-y-4 md:space-y-6 relative z-20">')
    .replace('text-4xl xl:text-5xl font-extrabold', 'text-3xl sm:text-4xl xl:text-5xl font-extrabold')
    .replace('flex items-center gap-4 pt-2', 'flex flex-nowrap sm:flex-wrap items-center gap-2.5 md:gap-4 pt-2')
    .replace('class="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition duration-200 shadow-lg shadow-emerald-500/20"',
             'class="flex-1 sm:flex-none px-3 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-base whitespace-nowrap text-center transition duration-200 shadow-lg shadow-emerald-500/20"')
    .replace('class="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold backdrop-blur border border-white/15 transition duration-200"',
             'class="flex-1 sm:flex-none px-3 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-base whitespace-nowrap text-center backdrop-blur border border-white/15 transition duration-200"')
    .replace('<div class="col-span-5 relative flex justify-end items-end h-[400px]">', '<div class="flex col-span-1 md:col-span-5 relative justify-center md:justify-end items-end h-auto md:h-[400px] mt-3 md:mt-0 overflow-hidden md:overflow-visible">')
    .replace('class="absolute -bottom-[7rem] -right-[2rem] w-[135%] max-w-none object-contain animate-slide-up-dynamic z-10 pointer-events-none"',
             'class="block w-full max-w-xs sm:max-w-sm h-auto md:w-[135%] md:h-auto md:max-w-none object-contain object-bottom md:absolute md:-bottom-[7rem] md:-right-[2rem] animate-slide-up-dynamic z-10 pointer-events-none"')
    // Floating Stats bar responsive (flush 0px under hero santri image on mobile)
    .replace('max-w-7xl mx-auto px-8 mt-12 relative z-20', 'max-w-7xl mx-auto px-4 sm:px-6 md:px-8 mt-0 md:mt-12 relative z-20')
    .replace('p-6 shadow-xl border border-slate-200/80 dark:border-[#253447] text-slate-900 dark:text-slate-100 grid grid-cols-4 divide-x divide-slate-100 dark:divide-[#253447]',
             'p-3.5 sm:p-5 md:p-6 shadow-xl border border-slate-200/80 dark:border-[#253447] text-slate-900 dark:text-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-0 md:divide-x divide-slate-100 dark:divide-[#253447]')
    .replace(/<div class="px-6 text-center/g, '<div class="px-2 sm:px-4 md:px-6 text-center')
    .replace(/text-3xl font-extrabold text-emerald-700/g, 'text-2xl md:text-3xl font-extrabold text-emerald-700')
    // Padding & Grids across sections
    .replace(/max-w-7xl mx-auto px-8 mt-6/g, 'max-w-7xl mx-auto px-4 sm:px-6 md:px-8 mt-4 md:mt-6')
    .replace(/aspect-\[3\/1\] rounded-3xl/g, 'aspect-[3/1] rounded-2xl md:rounded-3xl bg-emerald-950/10')
    .replace(/max-w-7xl mx-auto px-8/g, 'max-w-7xl mx-auto px-4 sm:px-6 md:px-8')
    .replace('grid grid-cols-12 gap-10 items-center bg-white dark:bg-[#15202d] p-10 rounded-3xl',
             'grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center bg-white dark:bg-[#15202d] p-6 md:p-10 rounded-3xl')
    .replace('col-span-5 border-r border-slate-100 dark:border-[#253447] pr-10 space-y-5',
             'col-span-1 lg:col-span-5 lg:border-r border-slate-100 dark:border-[#253447] lg:pr-10 space-y-4 md:space-y-5')
    .replace('col-span-7 grid grid-cols-3 gap-6', 'col-span-1 lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5 md:gap-6')
    .replace('id="beranda-program-showcase" class="grid grid-cols-3 gap-8"',
             'id="beranda-program-showcase" class="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-8"')
    .replace('grid grid-cols-12 gap-8 items-start', 'grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start')
    .replace('col-span-8 space-y-6', 'col-span-1 lg:col-span-8 space-y-6')
    .replace('col-span-4 bg-white', 'col-span-1 lg:col-span-4 bg-white')
    .replace('rounded-3xl p-10 text-white', 'rounded-3xl p-6 md:p-10 text-white')
    .replace('grid grid-cols-4 gap-4', 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4')
    .replace('flex items-center justify-between pt-4 border-t border-white/10',
             'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-white/10');

const pageBeranda = `        <!-- ==================== TABS 1: BERANDA (RESPONSIVE PUBLIC WEB) ==================== -->
        <div id="page-beranda" class="tab-content block">
${desktopBeranda}`;

const pageNotifikasi = getSlice(1124, 1197);
const pageKabar = getSlice(1198, 1313);
const pagePPDB = getSlice(1314, 1539);
const pageProfil = getSlice(1540, 1640);
const pageSejarah = getSlice(1641, 1682);
const pageVisiMisi = getSlice(1683, 1712);
const pagePengurus = getSlice(1713, 1743);
const pageKalender = getSlice(1744, 1879);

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

// Clean Footer without PWA mobile bottom nav bar
const footerOnly = getSlice(16551, 16557).replace('pb-20 md:pb-6', 'pb-8 md:pb-6');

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

        function togglePublicMobileDrawer(forceState) {
            const drawer = document.getElementById('public-mobile-drawer');
            if (!drawer) return;
            const shouldShow = typeof forceState === 'boolean' ? forceState : drawer.classList.contains('hidden');
            if (shouldShow) {
                drawer.classList.remove('hidden');
            } else {
                drawer.classList.add('hidden');
            }
        }
        window.togglePublicMobileDrawer = togglePublicMobileDrawer;
    </script>

    <!-- Public Core Scripts -->
    <script src="js/api.js?v=115"></script>
    <script src="js/db-adapter.js?v=60"></script>
    <script src="js/data-programs.js"></script>
    <script src="js/programs.js"></script>
    <script src="js/ppdb.js"></script>
    <script src="js/alumni.js?v=66"></script>
    <script src="js/public-cms.js?v=1"></script>
    <script src="js/panduan.js?v=2"></script>
    <script src="js/main.js?v=123"></script>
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
    footerOnly,
    ...publicModals,
    publicScriptSnippet
].join('\n');

fs.writeFileSync(targetPath, finalPublicHtml, 'utf8');
console.log('✅ index.html (Web Publik Responsif) berhasil diperbarui!');
console.log('Ukuran file baru:', fs.statSync(targetPath).size, 'bytes');
console.log('Total baris:', finalPublicHtml.split('\n').length);
