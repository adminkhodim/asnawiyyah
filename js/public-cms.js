// ==================== PUBLIC CMS READ-ONLY LOADERS ====================
// Diekstrak untuk halaman publik (index.html) agar tetap ringan tanpa memuat js/admin.js

// ==================== RENDER PROFIL LEMBAGA (PUBLIK) ====================
window.APP_CONFIG = window.APP_CONFIG || {};

async function loadPublicProfilLembaga() {
    try {
        const data = await apiGet("getPengaturan");
        if (data && data.status === "success" && data.data) {
            let config = data.data;
            if (Array.isArray(config)) {
                const dict = {};
                config.forEach(r => { if (r && r.key) dict[r.key] = r.value; });
                config = dict;
            }
            window.APP_CONFIG.sejarah = config.sejarah || "";
            window.APP_CONFIG.visi_misi = config.visi_misi || "";
            window.APP_CONFIG.struktur_kepengurusan = config.struktur_kepengurusan || "";

            renderPublicProfilLembaga();
        }
    } catch (e) {
        console.error("Gagal load profil publik:", e);
    }
}

function renderPublicProfilLembaga() {
    const containerSejarah = document.getElementById('public-sejarah-container');
    const containerVisiMisi = document.getElementById('public-visimisi-container');
    const containerPengurus = document.getElementById('public-pengurus-container');

    if (containerSejarah) {
        const textSejarah = window.APP_CONFIG.sejarah || "Sejarah belum ditambahkan.";
        const pTags = textSejarah.split('\n').filter(t => t.trim() !== '').map(p => `<p class="leading-relaxed mb-3 last:mb-0">${p}</p>`).join('');
        containerSejarah.innerHTML = pTags;
    }

    if (containerVisiMisi) {
        const textVisiMisi = window.APP_CONFIG.visi_misi || "Visi misi belum ditambahkan.";
        const pTags = textVisiMisi.split('\n').filter(t => t.trim() !== '').map(p => `<p class="leading-relaxed mb-3 last:mb-0">${p}</p>`).join('');
        containerVisiMisi.innerHTML = `
                    <div class="flex items-center gap-3 mb-4">
                        <div class="w-10 h-10 rounded-xl bg-white dark:bg-[#1c2836] border border-slate-100 dark:border-[#253447] flex items-center justify-center text-brand-600 dark:text-emerald-400 shadow-sm">
                            <i class="fa-solid fa-bullseye"></i>
                        </div>
                        <div>
                            <h4 class="font-bold text-slate-800 dark:text-slate-100">Arah & Tujuan</h4>
                        </div>
                    </div>
                    ${pTags}
                `;
    }

    if (containerPengurus) {
        containerPengurus.innerHTML = '';
        let struct = [];
        try {
            const rawStruct = window.APP_CONFIG.struktur_kepengurusan;
            struct = rawStruct ? (typeof rawStruct === 'string' ? JSON.parse(rawStruct) : rawStruct) : [];
            if (!Array.isArray(struct)) struct = [];
        } catch (e) { struct = []; }

        if (struct.length === 0) {
            containerPengurus.innerHTML = `<p class="col-span-full text-center text-xs text-slate-400 dark:text-slate-500 italic py-4">Data kepengurusan belum ditambahkan.</p>`;
        } else {
            struct.forEach(p => {
                const fallbackAvatar = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(p.nama || 'P') + '&background=047857&color=ffffff&bold=true';
                const imgSrc = p.foto || fallbackAvatar;
                containerPengurus.innerHTML += `
                            <div class="bg-slate-50 dark:bg-[#1c2836] rounded-3xl overflow-hidden border border-slate-100 dark:border-[#253447] p-4 text-center space-y-3 flex flex-col items-center hover:shadow-md transition">
                                <div class="w-24 h-24 rounded-full overflow-hidden border-2 border-brand-600 shadow-sm shrink-0 bg-white dark:bg-[#15202d]">
                                    <img src="${imgSrc}" alt="${p.nama}" class="w-full h-full object-cover" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${fallbackAvatar}'">
                                </div>
                                <div>
                                    <span class="bg-brand-100 dark:bg-emerald-950/40 text-brand-800 dark:text-emerald-300 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">${p.jabatan || 'Pengurus'}</span>
                                    <h4 class="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">${p.nama || 'Tanpa Nama'}</h4>
                                </div>
                            </div>
                        `;
            });
        }
    }
}

window.loadPublicProfilLembaga = loadPublicProfilLembaga;
window.renderPublicProfilLembaga = renderPublicProfilLembaga;

async function loadPengaturan() {
    try {
        const data = await apiGet("getPengaturan");

        if (data && data.status === "success" && data.data) {
            let config = data.data;
            if (Array.isArray(config)) {
                const dict = {};
                config.forEach(r => { if (r && r.key) dict[r.key] = r.value; });
                config = dict;
            }

            // Update iframe video highlight dengan URL embed resmi
            const iframeVideo = document.getElementById('highlight-video-iframe') || document.querySelector('iframe[title="Video Dokumentasi PPTQ Asnawiyyah"]');
            if (iframeVideo && config.video_highlight) {
                const embedUrl = (typeof formatYoutubeEmbedUrl === 'function')
                    ? formatYoutubeEmbedUrl(config.video_highlight)
                    : config.video_highlight;
                if (embedUrl && (embedUrl.includes('youtube.com/embed/') || embedUrl.includes('youtube-nocookie.com/embed/'))) {
                    iframeVideo.src = embedUrl;
                }
            }

            // Update tautan eksternal YouTube
            const externalLink = document.getElementById('highlight-video-external-link');
            if (externalLink && config.video_highlight) {
                externalLink.href = config.video_highlight;
            }

            // Update social links
            const sosmedContainer = document.getElementById('galeri-social-links') || document.querySelector('.bg-slate-50.p-5.rounded-3xl.border.border-slate-100.text-center.space-y-3');
            if (sosmedContainer) {
                const igLink = sosmedContainer.querySelector('a[href*="instagram"]');
                const ytLink = sosmedContainer.querySelector('a[href*="youtube"]');
                const fbLink = sosmedContainer.querySelector('a[href*="facebook"]');

                if (igLink && config.link_instagram) igLink.href = config.link_instagram;
                if (ytLink && config.link_youtube) ytLink.href = config.link_youtube;
                if (fbLink && config.link_facebook) fbLink.href = config.link_facebook;
            }
        }
    } catch (err) {
        console.error("Gagal memuat pengaturan klien:", err);
    }
}

// ==================== GALERI LOGIC (CLIENT & ADMIN) ====================
let mockGaleriData = [];

async function loadGaleri() {
    try {
        if (!isApiConfigured()) {
            renderGaleriList();
            if (document.getElementById('admin-galeri-list')) renderAdminGaleriList();
            return;
        }

        const loader = document.getElementById('admin-galeri-loader');
        if (loader) loader.classList.remove('hidden');

        const response = await apiGet("getGaleri");
        if (loader) loader.classList.add('hidden');

        if (response && response.status === "success") {
            mockGaleriData = response.data || [];
        }

        renderGaleriList();
        if (document.getElementById('admin-galeri-list')) renderAdminGaleriList();
    } catch (err) {
        console.error("Kesalahan jaringan saat memuat galeri:", err);
        const loader = document.getElementById('admin-galeri-loader');
        if (loader) loader.classList.add('hidden');
    }
}

let mockUnitKegiatanData = [
    {
        id: "UKS_01_SEMUT",
        nama: 'Teater "SEMUT"',
        kategori: "Divisi Teater HASANAH",
        jadwal: "2x Semesta / Tahun",
        deskripsi: "Unit kegiatan santri PPTQ Asnawiyyah yang berfokus pada pementasan drama atau teater di bawah naungan lembaga semi otonom HASANAH. Ditujukan sebagai wadah kreativitas untuk melatih mental dan rasa percaya diri santri saat berada di tengah masyarakat.",
        gambar: "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=800&auto=format&fit=crop",
        urutan: 1,
        status: "Aktif"
    },
    {
        id: "UKS_02_MADING",
        nama: 'Mading "EL-Fata"',
        kategori: "Karya Literasi",
        jadwal: "Awal Bulan Hijriyah",
        deskripsi: "Unit kegiatan yang berfokus pada kreasi majalah dinding sebagai salah satu media untuk menampilkan karya seni, tulisan, dan kreativitas santri PPTQ Asnawiyyah yang terbit secara berkala setiap awal bulan Hijriyah.",
        gambar: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=800&auto=format&fit=crop",
        urutan: 2,
        status: "Aktif"
    },
    {
        id: "UKS_03_PERPUS",
        nama: 'Perpustakaan "Bait Al-Hikmah"',
        kategori: "Pusat Baca Santri",
        jadwal: "HASANAH",
        deskripsi: "Perpustakaan milik PPTQ Asnawiyyah yang berada di bawah naungan HASANAH. Dibangun guna melestarikan budaya membaca di kalangan santri serta menjadi jembatan penghubung antara santri dengan wawasan dunia luar lewat koleksi buku yang tersedia.",
        gambar: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=800&auto=format&fit=crop",
        urutan: 3,
        status: "Aktif"
    },
    {
        id: "UKS_04_REBANA",
        nama: 'Rebana "Az-Zahra"',
        kategori: "Seni Musik Islami",
        jadwal: "Malam Jumat & Event",
        deskripsi: "Unit kegiatan seni musik dengan aliran Hadroh Banjari Kontemporer (terbang, tam, darbuka, jidor). Ditampilkan rutin pada malam Jumat saat acara diba'an dan sebagai pembuka acara-acara penting di PPTQ Asnawiyyah.",
        gambar: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=800&auto=format&fit=crop",
        urutan: 4,
        status: "Aktif"
    },
    {
        id: "UKS_05_PERS",
        nama: "Divisi PERS Asnawiyyah",
        kategori: "Media & Publikasi",
        jadwal: "Dokumentasi",
        deskripsi: "Divisi khusus yang berkonsentrasi pada media sosial resmi pesantren (Facebook, Instagram, YouTube, Twitter/X). Berperan mengabadikan dan mempublikasikan seluruh kegiatan serta event pesantren untuk mengenalkan PPTQ Asnawiyyah ke dunia luar.",
        gambar: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?q=80&w=800&auto=format&fit=crop",
        urutan: 5,
        status: "Aktif"
    }
];
let filteredUnitKegiatanData = [];

async function loadUnitKegiatan() {
    try {
        const loader = document.getElementById('admin-uks-loader');
        if (loader) loader.classList.remove('hidden');

        if (!isApiConfigured()) {
            if (loader) loader.classList.add('hidden');
            renderPublicUnitKegiatanList();
            if (typeof renderAdminUnitKegiatanList === 'function') renderAdminUnitKegiatanList();
            return;
        }

        const response = await apiGet("getUnitKegiatan");
        if (loader) loader.classList.add('hidden');

        if (response && response.status === "success" && Array.isArray(response.data) && response.data.length > 0) {
            mockUnitKegiatanData = response.data;
        }

        renderPublicUnitKegiatanList();
        if (typeof renderAdminUnitKegiatanList === 'function') renderAdminUnitKegiatanList();
    } catch (err) {
        console.warn("Gagal memuat unit kegiatan dari server, menggunakan data lokal:", err);
        const loader = document.getElementById('admin-uks-loader');
        if (loader) loader.classList.add('hidden');
        renderPublicUnitKegiatanList();
        if (typeof renderAdminUnitKegiatanList === 'function') renderAdminUnitKegiatanList();
    }
}

function renderPublicUnitKegiatanList() {
    const container = document.getElementById('public-unit-kegiatan-container');
    if (!container) return;

    const activeItems = mockUnitKegiatanData.filter(item => item.status === "Aktif");
    if (activeItems.length === 0) {
        container.innerHTML = `<div class="p-6 text-center text-slate-400 text-xs">Belum ada unit kegiatan santri yang dipublikasikan.</div>`;
        return;
    }

    container.innerHTML = activeItems.map((item, idx) => {
        const isEven = idx % 2 === 1;
        const flexDir = isEven ? "md:flex-row-reverse" : "md:flex-row";
        const imgUrl = item.gambar || "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=800&auto=format&fit=crop";

        return `
                    <div class="bg-slate-50 p-4 md:p-5 rounded-3xl border border-slate-100 flex flex-col ${flexDir} gap-4 items-center">
                        <div class="w-full md:w-48 h-36 rounded-2xl overflow-hidden shrink-0 border border-slate-200">
                            <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.nama)}" class="w-full h-full object-cover">
                        </div>
                        <div class="space-y-1.5 w-full">
                            <div class="flex items-center justify-between">
                                <span class="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">${escapeHtml(item.kategori || 'Unit Kegiatan')}</span>
                                <span class="text-[10px] text-slate-400 font-semibold"><i class="fa-solid fa-calendar-check mr-1"></i>${escapeHtml(item.jadwal || '-')}</span>
                            </div>
                            <h3 class="text-sm md:text-base font-bold text-slate-800">${escapeHtml(item.nama)}</h3>
                            <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(item.deskripsi)}</p>
                        </div>
                    </div>
                `;
    }).join('');
}

let mockJadwalKegiatanData = [
    // --- HARIAN (11 Agenda) ---
    { id: "JDW_HARIAN_01", tipe: "harian", waktu: "03.30 – 04.30 WIB", kegiatan: "Bangun Pagi & Qiyamul Lail", deskripsi: "Shalat Tahajud, Hajat, Witir, & Persiapan Shalat Subuh.", badge: "24 Jam", urutan: 1, status: "Aktif" },
    { id: "JDW_HARIAN_02", tipe: "harian", waktu: "04.30 – 05.30 WIB", kegiatan: "Shalat Subuh Berjamaah & Zikir Pagi", deskripsi: "Shalat Subuh di Masjid Utama, dilanjutkan Pembacaan Zikir Ratib Pagi.", badge: "", urutan: 2, status: "Aktif" },
    { id: "JDW_HARIAN_03", tipe: "harian", waktu: "05.30 – 07.00 WIB", kegiatan: "Halaqah Hafalan Al-Qur'an (Pagi)", deskripsi: "Setoran Hafalan Baru (Sabaq) & Bimbingan Talaqqi bersama Asatidz.", badge: "Hafalan", urutan: 3, status: "Aktif" },
    { id: "JDW_HARIAN_04", tipe: "harian", waktu: "07.00 – 08.00 WIB", kegiatan: "Makan Pagi & Persiapan KBM", deskripsi: "Sarapan, MCK, dan persiapan masuk kelas formal/madrasah.", badge: "", urutan: 4, status: "Aktif" },
    { id: "JDW_HARIAN_05", tipe: "harian", waktu: "08.00 – 11.30 WIB", kegiatan: "Kegiatan Belajar Mengajar (KBM)", deskripsi: "Pelajaran Sekolah Formal / Pengajian Kitab Diniyah secara terstruktur.", badge: "", urutan: 5, status: "Aktif" },
    { id: "JDW_HARIAN_06", tipe: "harian", waktu: "11.30 – 12.30 WIB", kegiatan: "Shalat Dzuhur & Makan Siang", deskripsi: "Shalat Dzuhur Berjamaah dilanjutkan makan siang santri.", badge: "", urutan: 6, status: "Aktif" },
    { id: "JDW_HARIAN_07", tipe: "harian", waktu: "12.30 – 15.00 WIB", kegiatan: "Istirahat Siang (Qailulah)", deskripsi: "Tidur siang sunnah & Pendalaman materi hafalan mandiri.", badge: "", urutan: 7, status: "Aktif" },
    { id: "JDW_HARIAN_08", tipe: "harian", waktu: "15.00 – 17.30 WIB", kegiatan: "Shalat Ashar & Muraja'ah Sore", deskripsi: "Shalat Ashar Berjamaah, Muraja'ah Hafalan Pekanan, & Olahraga ringan.", badge: "", urutan: 8, status: "Aktif" },
    { id: "JDW_HARIAN_09", tipe: "harian", waktu: "17.30 – 19.30 WIB", kegiatan: "Maghrib, Ratib, & Kajian Kitab", deskripsi: "Shalat Maghrib Berjamaah, Pembacaan Ratib Al-Haddad, & Pengajian Kitab Kuning.", badge: "Kajian", urutan: 9, status: "Aktif" },
    { id: "JDW_HARIAN_10", tipe: "harian", waktu: "19.30 – 21.30 WIB", kegiatan: "Shalat Isya, Makan Malam & Belajar Mandiri", deskripsi: "Shalat Isya Berjamaah, Makan Malam, & Belajar Mandiri terpadu di asrama.", badge: "", urutan: 10, status: "Aktif" },
    { id: "JDW_HARIAN_11", tipe: "harian", waktu: "21.30 – 03.30 WIB", kegiatan: "Istirahat Malam (Jam Wajib Tidur)", deskripsi: "Seluruh fasilitas penerangan umum dimatikan untuk pengkondisian istirahat santri.", badge: "Wajib Tidur", urutan: 11, status: "Aktif" },

    // --- MINGGUAN (5 Agenda) ---
    { id: "JDW_MINGGUAN_01", tipe: "mingguan", waktu: "Senin & Kamis", kegiatan: "Puasa Sunnah & Buka Bersama", deskripsi: "Pelaksanaan Puasa Sunnah Senin-Kamis dilanjutkan doa & buka puasa bersama santri di aula.", badge: "Sunnah", urutan: 1, status: "Aktif" },
    { id: "JDW_MINGGUAN_02", tipe: "mingguan", waktu: "Selasa Kliwon", kegiatan: "Pengajian Akbar Ihya 'Ulumuddin", deskripsi: "Kajian rutin Seloso Kliwon pengajian kitab Ihya 'Ulumuddin bersama Pengasuh Utama.", badge: "Rutin", urutan: 2, status: "Aktif" },
    { id: "JDW_MINGGUAN_03", tipe: "mingguan", waktu: "Jumat (Sayyidul Ayyam)", kegiatan: "Ro'an Kebersihan & Al-Kahfi", deskripsi: "Kerja bakti lingkungan (Ro'an), pembacaan Surat Al-Kahfi, Yasin & Tahlil, serta Shalat Jumat Berjamaah.", badge: "Utama", urutan: 3, status: "Aktif" },
    { id: "JDW_MINGGUAN_04", tipe: "mingguan", waktu: "Sabtu", kegiatan: "Muhadharah & Seni Hadroh", deskripsi: "Latihan public speaking 3 bahasa (Muhadharah), seni rebana/hadroh, & keahlian IT santri.", badge: "Ekstrakurikuler", urutan: 4, status: "Aktif" },
    { id: "JDW_MINGGUAN_05", tipe: "mingguan", waktu: "Ahad", kegiatan: "Kunjungan Wali Santri & Olahraga", deskripsi: "Pagi hari olahraga bersama & kegiatan jalan sehat, dilanjutkan waktu kunjungan resmi wali santri.", badge: "Sambang Wali", urutan: 5, status: "Aktif" },

    // --- BULANAN (4 Agenda) ---
    { id: "JDW_BULANAN_01", tipe: "bulanan", waktu: "Pekan Ke-1", kegiatan: "Sema'an Al-Qur'an Bil-Ghaib", deskripsi: "Khataman Al-Qur'an hafalan santri secara bergantian dalam satu hari di majlis utama.", badge: "P-1", urutan: 1, status: "Aktif" },
    { id: "JDW_BULANAN_02", tipe: "bulanan", waktu: "Pekan Ke-2", kegiatan: "Ujian Hafalan Bulanan (Munaqasyah)", deskripsi: "Evaluasi ketercapaian target hafalan baru & kualitas tajwid santri langsung di depan Dewan Penguji.", badge: "P-2", urutan: 2, status: "Aktif" },
    { id: "JDW_BULANAN_03", tipe: "bulanan", waktu: "Pekan Ke-3", kegiatan: "Majlis Ta'lim & Silaturahmi Wali Santri", deskripsi: "Pengajian rutin bulanan khusus orang tua/wali santri bersama jajaran Pengasuh Pesantren.", badge: "P-3", urutan: 3, status: "Aktif" },
    { id: "JDW_BULANAN_04", tipe: "bulanan", waktu: "Pekan Ke-4", kegiatan: "Santunan Yatim & Bakti Sosial", deskripsi: "Kegiatan kepedulian sosial santri berbagi kepada anak yatim & warga sekitar lingkungan pesantren.", badge: "P-4", urutan: 4, status: "Aktif" },

    // --- TAHUNAN (5 Agenda) ---
    { id: "JDW_TAHUNAN_01", tipe: "tahunan", waktu: "Bulan Muharram", kegiatan: "Peringatan Tahun Baru Islam & Santunan", deskripsi: "Peringatan 1 Muharram 1448 H, pawai obor santri, dan santunan akbar anak yatim.", badge: "Muharram", urutan: 1, status: "Aktif" },
    { id: "JDW_TAHUNAN_02", tipe: "tahunan", waktu: "Bulan Rabiul Awal", kegiatan: "Peringatan Maulid Nabi Muhammad SAW", deskripsi: "Pembacaan Kitab Simtuddurar / Barzanji bersama habaib dan alim ulama Demak.", badge: "Maulid", urutan: 2, status: "Aktif" },
    { id: "JDW_TAHUNAN_03", tipe: "tahunan", waktu: "Rajab & Sya'ban", kegiatan: "Wisuda Tahfidz & Haul Pesantren", deskripsi: "Ujian Imtihan Akhirussanah, Wisuda Khotmil Qur'an, & Peringatan Haul Masyayikh PPTQ Asnawiyyah.", badge: "Wisuda", urutan: 3, status: "Aktif" },
    { id: "JDW_TAHUNAN_04", tipe: "tahunan", waktu: "Bulan Ramadhan", kegiatan: "Karantina Tahfidz & Pasaran Kitab", deskripsi: "Program percepatan hafalan Ramadhan & pengajian pasaran kitab kuning kilatan.", badge: "Ramadhan", urutan: 4, status: "Aktif" },
    { id: "JDW_TAHUNAN_05", tipe: "tahunan", waktu: "Bulan Syawal", kegiatan: "Libur Idul Fitri & Halal Bihalal", deskripsi: "Masa perpulangan libur Idul Fitri santri dan silaturahmi Halal Bihalal Keluarga Besar PPTQ Asnawiyyah.", badge: "Syawal", urutan: 5, status: "Aktif" }
];

let currentAdminJadwalFilter = "all";

async function loadJadwalKegiatan() {
    try {
        const cached = localStorage.getItem('asn_cached_jadwal_kegiatan');
        if (cached) {
            try {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    mockJadwalKegiatanData = parsed;
                }
            } catch (e) { }
        }

        renderPublicJadwalKegiatan();
        if (typeof renderAdminJadwalKegiatanList === 'function') renderAdminJadwalKegiatanList();

        if (!isApiConfigured()) {
            return;
        }

        const response = await apiGet("getJadwalKegiatan");
        if (response && response.status === "success" && Array.isArray(response.data) && response.data.length > 0) {
            mockJadwalKegiatanData = response.data;
            try {
                localStorage.setItem('asn_cached_jadwal_kegiatan', JSON.stringify(mockJadwalKegiatanData));
            } catch (e) { }
            renderPublicJadwalKegiatan();
            if (typeof renderAdminJadwalKegiatanList === 'function') renderAdminJadwalKegiatanList();
        }
    } catch (err) {
        console.warn("Gagal memuat jadwal kegiatan dari server, menggunakan data lokal:", err);
        renderPublicJadwalKegiatan();
        if (typeof renderAdminJadwalKegiatanList === 'function') renderAdminJadwalKegiatanList();
    }
}

function renderPublicJadwalKegiatan() {
    const harianContainer = document.getElementById('public-jadwal-harian-list');
    const mingguanContainer = document.getElementById('public-jadwal-mingguan-list');
    const bulananContainer = document.getElementById('public-jadwal-bulanan-list');
    const tahunanContainer = document.getElementById('public-jadwal-tahunan-list');

    const activeItems = mockJadwalKegiatanData.filter(j => (j.status || 'Aktif') === 'Aktif');

    // 1. Harian
    if (harianContainer) {
        const harianItems = activeItems.filter(j => j.tipe === 'harian').sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (harianItems.length === 0) {
            harianContainer.innerHTML = `<div class="p-6 text-center text-slate-400 text-xs">Belum ada agenda harian santri.</div>`;
        } else {
            harianContainer.innerHTML = harianItems.map(item => {
                const isHighlighted = item.badge && (item.badge.toLowerCase().includes('hafalan') || item.badge.toLowerCase().includes('kajian') || item.badge.toLowerCase().includes('quran'));
                return `
                            <div class="relative group">
                                <div class="absolute -left-[21px] top-1 w-3 h-3 ${isHighlighted ? 'bg-amber-500' : 'bg-brand-600'} rounded-full border-2 border-white dark:border-[#15202d]"></div>
                                <div class="${isHighlighted ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/40' : 'bg-slate-50 dark:bg-[#1c2836] border-slate-100 dark:border-[#253447]'} p-3 rounded-2xl border transition hover:shadow-xs">
                                    <div class="flex items-center justify-between">
                                        <span class="text-[10px] font-extrabold ${isHighlighted ? 'text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40' : 'text-brand-700 dark:text-emerald-400 bg-brand-50 dark:bg-emerald-950/40'} px-2 py-0.5 rounded-lg">${escapeHtml(item.waktu)}</span>
                                        ${item.badge ? `<span class="text-[9px] font-bold px-2 py-0.5 rounded-full ${isHighlighted ? 'bg-amber-200/60 text-amber-900 dark:bg-amber-900 dark:text-amber-200' : 'bg-brand-100 dark:bg-brand-900/50 text-brand-800 dark:text-emerald-300'}">${escapeHtml(item.badge)}</span>` : ''}
                                    </div>
                                    <h4 class="text-xs font-bold ${isHighlighted ? 'text-amber-900 dark:text-amber-300' : 'text-slate-800 dark:text-slate-100'} mt-1">${escapeHtml(item.kegiatan)}</h4>
                                    <p class="text-[11px] ${isHighlighted ? 'text-amber-800/80 dark:text-amber-400/80' : 'text-slate-500 dark:text-slate-400'} mt-0.5">${escapeHtml(item.deskripsi || '')}</p>
                                </div>
                            </div>
                        `;
            }).join('');
        }
    }

    // 2. Mingguan
    if (mingguanContainer) {
        const mingguanItems = activeItems.filter(j => j.tipe === 'mingguan').sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (mingguanItems.length === 0) {
            mingguanContainer.innerHTML = `<div class="col-span-full p-6 text-center text-slate-400 text-xs">Belum ada agenda mingguan santri.</div>`;
        } else {
            mingguanContainer.innerHTML = mingguanItems.map(item => {
                let badgeBg = 'bg-brand-100 text-brand-800 dark:bg-emerald-950/80 dark:text-emerald-300';
                if (item.badge && item.badge.toLowerCase().includes('sunnah')) badgeBg = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
                if (item.badge && item.badge.toLowerCase().includes('rutin')) badgeBg = 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300';
                if (item.badge && item.badge.toLowerCase().includes('ekstra')) badgeBg = 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300';
                if (item.badge && item.badge.toLowerCase().includes('wali')) badgeBg = 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300';

                const safeTitle = (item.kegiatan || '').replace(/'/g, "\\'");
                const safeDesc = (item.deskripsi || '').replace(/'/g, "\\'");
                const safeWaktu = (item.waktu || '').replace(/'/g, "\\'");

                return `
                            <div class="p-4 bg-slate-50 dark:bg-[#1c2836] rounded-2xl border border-slate-100 dark:border-[#253447] space-y-1 hover:shadow-xs transition">
                                <div class="flex justify-between items-center">
                                    <span class="text-xs font-bold text-brand-800 dark:text-emerald-400">${escapeHtml(item.waktu)}</span>
                                    <div class="flex items-center gap-1.5">
                                        ${item.badge ? `<span class="text-[9px] ${badgeBg} font-bold px-2 py-0.5 rounded-full">${escapeHtml(item.badge)}</span>` : ''}
                                        <button type="button" onclick="saveEventToPersonalCalendar('${safeTitle}', '${safeDesc}', '${safeWaktu}')"
                                            class="p-1 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                                            title="Tambahkan Pengingat ke Kalender Saya">
                                            <i class="fa-regular fa-bell text-xs"></i>
                                        </button>
                                    </div>
                                </div>
                                <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(item.kegiatan)}</h4>
                                <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">${escapeHtml(item.deskripsi || '')}</p>
                            </div>
                        `;
            }).join('');
        }
    }

    // 3. Bulanan
    if (bulananContainer) {
        const bulananItems = activeItems.filter(j => j.tipe === 'bulanan').sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (bulananItems.length === 0) {
            bulananContainer.innerHTML = `<div class="p-6 text-center text-slate-400 text-xs">Belum ada agenda bulanan santri.</div>`;
        } else {
            const boxColors = [
                'bg-brand-100 text-brand-700 dark:bg-emerald-950 dark:text-emerald-300',
                'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
                'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
                'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
            ];

            bulananContainer.innerHTML = bulananItems.map((item, idx) => {
                const boxColor = boxColors[idx % boxColors.length];
                const safeTitle = (item.kegiatan || '').replace(/'/g, "\\'");
                const safeDesc = (item.deskripsi || '').replace(/'/g, "\\'");
                const safeWaktu = (item.waktu || '').replace(/'/g, "\\'");

                return `
                            <div class="p-4 bg-slate-50 dark:bg-[#1c2836] rounded-2xl border border-slate-100 dark:border-[#253447] flex items-start space-x-3.5 hover:shadow-xs transition">
                                <div class="w-10 h-10 ${boxColor} rounded-2xl flex items-center justify-center font-bold text-sm shrink-0">
                                    ${escapeHtml(item.badge || ('P-' + (idx + 1)))}
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="text-[10px] font-bold text-brand-700 dark:text-emerald-400 uppercase tracking-wider">${escapeHtml(item.waktu)}</span>
                                        <button type="button" onclick="saveEventToPersonalCalendar('${safeTitle}', '${safeDesc}', '${safeWaktu}')"
                                            class="p-1 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                                            title="Tambahkan Pengingat ke Kalender Saya">
                                            <i class="fa-regular fa-bell text-xs"></i>
                                        </button>
                                    </div>
                                    <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 mt-0.5">${escapeHtml(item.kegiatan)}</h4>
                                    <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">${escapeHtml(item.deskripsi || '')}</p>
                                </div>
                            </div>
                        `;
            }).join('');
        }
    }

    // 4. Tahunan
    if (tahunanContainer) {
        const tahunanItems = activeItems.filter(j => j.tipe === 'tahunan').sort((a, b) => (Number(a.urutan) || 0) - (Number(b.urutan) || 0));
        if (tahunanItems.length === 0) {
            tahunanContainer.innerHTML = `<div class="col-span-full p-6 text-center text-slate-400 text-xs">Belum ada agenda tahunan santri.</div>`;
        } else {
            tahunanContainer.innerHTML = tahunanItems.map(item => {
                let badgeBg = 'bg-brand-100 text-brand-700 dark:bg-emerald-950/80 dark:text-emerald-300';
                if (item.waktu.toLowerCase().includes('muharram')) badgeBg = 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300';
                if (item.waktu.toLowerCase().includes('rajab') || item.waktu.toLowerCase().includes('sya')) badgeBg = 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300';
                if (item.waktu.toLowerCase().includes('ramadhan')) badgeBg = 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
                if (item.waktu.toLowerCase().includes('syawal')) badgeBg = 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300';

                const safeTitle = (item.kegiatan || '').replace(/'/g, "\\'");
                const safeDesc = (item.deskripsi || '').replace(/'/g, "\\'");
                const safeWaktu = (item.waktu || '').replace(/'/g, "\\'");

                return `
                            <div class="p-4 bg-slate-50 dark:bg-[#1c2836] rounded-2xl border border-slate-100 dark:border-[#253447] space-y-1 hover:shadow-xs transition">
                                <div class="flex justify-between items-center">
                                    <span class="inline-block text-[10px] font-extrabold ${badgeBg} px-2 py-0.5 rounded-md">
                                        ${escapeHtml(item.waktu)}
                                    </span>
                                    <button type="button" onclick="saveEventToPersonalCalendar('${safeTitle}', '${safeDesc}', '${safeWaktu}')"
                                        class="p-1 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                                        title="Tambahkan Pengingat ke Kalender Saya">
                                        <i class="fa-regular fa-bell text-xs"></i>
                                    </button>
                                </div>
                                <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1">${escapeHtml(item.kegiatan)}</h4>
                                <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">${escapeHtml(item.deskripsi || '')}</p>
                            </div>
                        `;
            }).join('');
        }
    }
}