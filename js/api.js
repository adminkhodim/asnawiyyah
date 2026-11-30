        // ==================== ASNAWIYYAH GLOBAL CONFIGURATION ====================
        // Seluruh komunikasi backend melewati adapter ini dengan konfigurasi tersentralisasi.
        window.ASNAWIYYAH_CONFIG = window.ASNAWIYYAH_CONFIG || {};
        if (!window.ASNAWIYYAH_CONFIG.apiUrl) {
            window.ASNAWIYYAH_CONFIG.apiUrl = "https://script.google.com/macros/s/AKfycbxIz6j4rpOTzR5JrLURjC17TZ8QNKtTIcEtOQRRsSrmKT8phmj0eq6Dfo6q_7tVlLEXZA/exec";
        }
        window.ASNAWIYYAH_CONFIG.supabaseUrl = "https://tkjhfhyabacbyknwrysh.supabase.co";
        window.ASNAWIYYAH_CONFIG.supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRramhmaHlhYmFjYnlrbndyeXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4MDk1MDMsImV4cCI6MjEwNjM4NTUwM30.uIeUO_v29ztXFUyDAxb_50ybP62BO0ta_QEzgwWFdlo";
        window.ASNAWIYYAH_CONFIG.dbProvider = "hybrid";

        // Backward-compatibility alias
        const WEB_APP_URL = window.ASNAWIYYAH_CONFIG.apiUrl;

        function getApiUrl() {
            return (window.ASNAWIYYAH_CONFIG && window.ASNAWIYYAH_CONFIG.apiUrl) || WEB_APP_URL || "";
        }

        /**
         * Akselerasi Query Cepat (Fast-Read) langsung dari Supabase REST API (<50ms).
         * Menyediakan fallback otomatis ke Google Apps Script jika terjadi offline / network issue.
         */
        async function fetchFromSupabase(action, params = {}) {
            const config = window.ASNAWIYYAH_CONFIG || {};
            const sbUrl = config.supabaseUrl;
            const sbKey = config.supabaseKey;
            if (!sbUrl || !sbKey) return null;

            const headers = {
                'apikey': sbKey,
                'Authorization': `Bearer ${sbKey}`,
                'Accept': 'application/json'
            };

            try {
                if (action === "getSettings") {
                    const settingKey = params.key;
                    let url = `${sbUrl}/rest/v1/pengaturan?select=*`;
                    if (settingKey) url += `&key=eq.${encodeURIComponent(settingKey)}`;
                    const res = await fetch(url, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;
                    if (settingKey && rows.length > 0) {
                        return { status: "success", data: rows[0] };
                    }
                    return { status: "success", data: rows };
                }

                if (action === "getBanner") {
                    const res = await fetch(`${sbUrl}/rest/v1/banner?status=eq.Aktif&order=urutan.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        data: rows.map(b => ({
                            id: b.id_banner,
                            nama: b.nama_banner,
                            gambar: b.gambar_url,
                            tipeAksi: b.tipe_aksi,
                            targetAksi: b.target_aksi,
                            urutan: b.urutan,
                            status: b.status
                        }))
                    };
                }

                if (action === "getKabar") {
                    const res = await fetch(`${sbUrl}/rest/v1/berita?status=eq.Publish&order=created_at.desc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        data: rows.map(n => {
                            let img = n.gambar_url || n.foto_url || "";
                            // Jika gambar kosong atau URL kopi tidak relevan, ekstrak gambar pertama dari isi artikel
                            if ((!img || img.includes('photo-1584286595398-a59f21d313f5')) && n.isi) {
                                const m = String(n.isi).match(/<img[^>]+src=["']([^"']+)["']/i);
                                if (m && m[1] && !m[1].includes('photo-1584286595398-a59f21d313f5')) {
                                    img = m[1];
                                }
                            }
                            return {
                                news_id: n.news_id,
                                slug: n.slug,
                                tanggal: n.tanggal,
                                judul: n.judul,
                                kategori: n.kategori,
                                ringkasan: n.ringkasan,
                                isi: n.isi,
                                penulis: n.penulis || "Admin",
                                gambar: img || "https://images.unsplash.com/photo-1585036156171-384164a8c675?q=80&w=600&auto=format&fit=crop",
                                views: Number(n.views) || 0
                            };
                        })
                    };
                }

                if (action === "getNotifikasi") {
                    const res = await fetch(`${sbUrl}/rest/v1/notifikasi?order=created_at.desc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        data: rows.map(notif => ({
                            id: notif.id,
                            judul: notif.judul,
                            kategori: notif.kategori,
                            tanggal: notif.tanggal,
                            ringkasan: notif.ringkasan,
                            isi: notif.isi,
                            gambar: notif.gambar_url || "",
                            is_popup: Boolean(notif.is_popup),
                            isPopup: Boolean(notif.is_popup),
                            status: notif.status
                        }))
                    };
                }

                if (action === "getGaleri") {
                    const res = await fetch(`${sbUrl}/rest/v1/galeri?status=eq.Aktif&order=timestamp.desc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        data: rows.map(g => ({
                            id: g.id_galeri,
                            judul: g.judul,
                            kategori: g.kategori,
                            keterangan: g.keterangan,
                            gambar: g.gambar_url,
                            status: g.status,
                            timestamp: g.timestamp
                        }))
                    };
                }

                if (action === "getUnitKegiatan") {
                    const res = await fetch(`${sbUrl}/rest/v1/unit_kegiatan?status=eq.Aktif&order=urutan.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;
                    return {
                        status: "success",
                        data: rows.map(u => ({
                            id: u.id_kegiatan,
                            nama: u.nama,
                            kategori: u.kategori,
                            jadwal: u.jadwal,
                            deskripsi: u.deskripsi,
                            gambar: u.gambar_url,
                            urutan: u.urutan,
                            status: u.status
                        }))
                    };
                }

                if (action === "getJadwalKegiatan") {
                    const res = await fetch(`${sbUrl}/rest/v1/jadwal_kegiatan?status=eq.Aktif&order=urutan.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;
                    return {
                        status: "success",
                        data: rows.map(j => ({
                            id: j.id || j.id_jadwal,
                            tipe: (j.tipe || 'harian').toLowerCase(),
                            waktu: j.waktu || '',
                            kegiatan: j.kegiatan || j.nama || '',
                            deskripsi: j.deskripsi || '',
                            badge: j.badge || '',
                            urutan: Number(j.urutan) || 1,
                            status: j.status || 'Aktif'
                        }))
                    };
                }

                if (action === "auth.admin.getRolePermissions" || action === "getRolePermissions" || action === "admin.getRolePermissions") {
                    const res = await fetch(`${sbUrl}/rest/v1/roles_permissions?select=*`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;
                    const permissionsMap = {};
                    rows.forEach(r => {
                        if (r.role_key && Array.isArray(r.active_permissions_json)) {
                            permissionsMap[r.role_key] = r.active_permissions_json;
                        }
                    });
                    if (Object.keys(permissionsMap).length === 0) return null;
                    return {
                        status: "success",
                        success: true,
                        permissions: permissionsMap,
                        source: "supabase"
                    };
                }

                if (action === "program.listPublished") {
                    const res = await fetch(`${sbUrl}/rest/v1/programs?status=eq.published&order=sort_order.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        success: true,
                        status: "success",
                        data: rows.map(p => {
                            let highlights = p.highlights;
                            if (typeof highlights === 'string') {
                                try { highlights = JSON.parse(highlights); } catch(e) { highlights = []; }
                            }
                            if (!Array.isArray(highlights)) {
                                let hJson = p.highlights_json;
                                if (typeof hJson === 'string') {
                                    try { hJson = JSON.parse(hJson); } catch(e) { hJson = []; }
                                }
                                highlights = Array.isArray(hJson) ? hJson : [];
                            }

                            let detail = p.detail;
                            if (typeof detail === 'string') {
                                try { detail = JSON.parse(detail); } catch(e) { detail = null; }
                            }
                            if (!detail || typeof detail !== 'object') {
                                let dJson = p.detail_json;
                                if (typeof dJson === 'string') {
                                    try { dJson = JSON.parse(dJson); } catch(e) { dJson = null; }
                                }
                                detail = (dJson && typeof dJson === 'object') ? dJson : {};
                            }

                            return {
                                id: p.id,
                                name: p.name,
                                badge: p.badge,
                                image: p.image,
                                description: p.description,
                                highlights,
                                detail
                            };
                        })
                    };
                }

                if (action === "program.getPublished") {
                    const progId = params.id || "";
                    if (!progId) return null;
                    const res = await fetch(`${sbUrl}/rest/v1/programs?id=eq.${encodeURIComponent(progId)}&status=eq.published`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!rows || rows.length === 0) return null;
                    const p = rows[0];

                    let highlights = p.highlights;
                    if (typeof highlights === 'string') {
                        try { highlights = JSON.parse(highlights); } catch(e) { highlights = []; }
                    }
                    if (!Array.isArray(highlights)) {
                        let hJson = p.highlights_json;
                        if (typeof hJson === 'string') {
                            try { hJson = JSON.parse(hJson); } catch(e) { hJson = []; }
                        }
                        highlights = Array.isArray(hJson) ? hJson : [];
                    }

                    let detail = p.detail;
                    if (typeof detail === 'string') {
                        try { detail = JSON.parse(detail); } catch(e) { detail = null; }
                    }
                    if (!detail || typeof detail !== 'object') {
                        let dJson = p.detail_json;
                        if (typeof dJson === 'string') {
                            try { dJson = JSON.parse(dJson); } catch(e) { dJson = null; }
                        }
                        detail = (dJson && typeof dJson === 'object') ? dJson : {};
                    }

                    return {
                        success: true,
                        status: "success",
                        data: {
                            id: p.id,
                            name: p.name,
                            badge: p.badge,
                            image: p.image,
                            description: p.description,
                            highlights,
                            detail
                        }
                    };
                }

                if (action === "alumni.getTestimonials") {
                    const res = await fetch(`${sbUrl}/rest/v1/alumni?izin_publikasi=eq.Ya&order=id.desc&select=*`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return rows.filter(a => a.kesan_pesan && String(a.kesan_pesan).trim() !== "").map(a => {
                        let fotoUrl = a.foto || "";
                        if (fotoUrl && fotoUrl.includes('drive.google.com')) {
                            const idMatch = fotoUrl.match(/id=([a-zA-Z0-9_-]+)/) || fotoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                            if (idMatch && idMatch[1]) {
                                fotoUrl = `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
                            }
                        }
                        return {
                            id: a.id,
                            nama: a.nama_lengkap || "",
                            tahunMasuk: a.tahun_masuk || "",
                            tahunLulus: a.tahun_lulus || "",
                            angkatan: a.tahun_lulus || a.tahun_masuk || "-",
                            program: a.program_terakhir || "",
                            kesibukan: a.kesibukan || "",
                            instansi: a.instansi_perusahaan || a.kesibukan || "Alumni",
                            pekerjaan: a.instansi_perusahaan || a.kesibukan || "Alumni",
                            kesan: a.kesan_pesan || "",
                            pesan: a.kesan_pesan || "",
                            foto: fotoUrl
                        };
                    });
                }

                if (action === "alumni.getAll" || action === "admin.alumni.list") {
                    const res = await fetch(`${sbUrl}/rest/v1/alumni?order=id.desc&select=*`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        success: true,
                        data: rows.map(a => {
                            let fotoUrl = a.foto || "";
                            if (fotoUrl && fotoUrl.includes('drive.google.com')) {
                                const idMatch = fotoUrl.match(/id=([a-zA-Z0-9_-]+)/) || fotoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                                if (idMatch && idMatch[1]) {
                                    fotoUrl = `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
                                }
                            }
                            return {
                                id: a.id,
                                timestamp: a.timestamp || "",
                                nama: a.nama_lengkap || "",
                                nama_lengkap: a.nama_lengkap || "",
                                jenis_kelamin: a.jenis_kelamin || "Laki-laki",
                                no_whatsapp: a.no_whatsapp || "",
                                media_sosial: a.media_sosial || "",
                                tahun_masuk: a.tahun_masuk || "",
                                tahun_lulus: a.tahun_lulus || "",
                                program_terakhir: a.program_terakhir || "",
                                kesibukan: a.kesibukan || "",
                                instansi_perusahaan: a.instansi_perusahaan || "",
                                kesan_pesan: a.kesan_pesan || "",
                                provinsi: a.provinsi || "",
                                kabupaten: a.kabupaten || "",
                                kecamatan: a.kecamatan || "",
                                desa_kelurahan: a.desa_kelurahan || "",
                                alamat_lengkap: a.alamat_lengkap || "",
                                latitude: a.latitude || "",
                                longitude: a.longitude || "",
                                foto: fotoUrl,
                                izin_publikasi: a.izin_publikasi || "Ya"
                            };
                        })
                    };
                }

                if (action === "getPengaturan") {
                    const res = await fetch(`${sbUrl}/rest/v1/pengaturan?select=*`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    const settings = {};
                    rows.forEach(r => { settings[r.key] = r.value; });
                    return {
                        status: "success",
                        data: settings
                    };
                }

                // Presensi Kehadiran Halaqah (Fast Read)
                if (action === "getTahfidzPresensi") {
                    let url = `${sbUrl}/rest/v1/tahfidz_presensi?select=*&order=tanggal.desc`;
                    if (params.tanggal) url += `&tanggal=eq.${encodeURIComponent(params.tanggal)}`;
                    if (params.sesi) url += `&sesi=eq.${encodeURIComponent(params.sesi)}`;
                    if (params.halaqahId) url += `&halaqah_id=eq.${encodeURIComponent(params.halaqahId)}`;
                    const res = await fetch(url, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        success: true,
                        data: rows.map(r => ({
                            presensiId: r.presensi_id,
                            tanggal: r.tanggal,
                            sesi: r.sesi,
                            halaqahId: r.halaqah_id,
                            namaHalaqah: r.nama_halaqah,
                            studentId: r.student_id,
                            nis: r.nis,
                            studentName: r.student_name,
                            status: r.status,
                            keterangan: r.keterangan,
                            muhafiz: r.muhafiz,
                            updatedAt: r.updated_at
                        }))
                    };
                }

                // 8. Manajemen Pengguna Terpadu (Users + Wali Santri Map)
                if (action === "auth.admin.userList" || action === "admin.users.list" || action === "admin.userList" || action === "getUsers") {
                    const res = await fetch(`${sbUrl}/rest/v1/users?order=created_at.desc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;

                    let mapRows = [];
                    try {
                        const mRes = await fetch(`${sbUrl}/rest/v1/wali_santri_map?select=*`, { headers });
                        if (mRes.ok) mapRows = await mRes.json();
                    } catch (e) {}

                    const users = rows.map(u => {
                        const userMaps = mapRows.filter(m => m.wali_id === u.user_id);
                        return {
                            userId: u.user_id,
                            employeeId: u.employee_id || "",
                            employee_id: u.employee_id || "",
                            name: u.name,
                            email: u.email || "",
                            phone: u.phone || "",
                            role: u.role,
                            photoUrl: u.photo_url || "",
                            status: u.status || "ACTIVE",
                            created_at: u.created_at,
                            last_login_at: u.last_login_at,
                            last_seen_at: u.last_seen_at,
                            device_info: u.device_info,
                            linkedStudents: userMaps.map(m => ({
                                studentId: m.student_id,
                                relationship: m.relationship
                            }))
                        };
                    });

                    const summary = {
                        total: users.length,
                        wali: users.filter(u => u.role === 'WALI_SANTRI').length,
                        asatidz: users.filter(u => u.role === 'ASATIDZ' || u.role === 'PEGAWAI' || u.role === 'EDITOR').length,
                        pengurus: users.filter(u => u.role === 'PENGURUS').length,
                        bendahara: users.filter(u => u.role === 'BENDAHARA').length,
                        pengasuh: users.filter(u => u.role === 'PENGASUH').length,
                        admin: users.filter(u => u.role === 'ADMIN').length,
                        superAdmin: users.filter(u => u.role === 'SUPER_ADMIN').length
                    };

                    return {
                        success: true,
                        status: "success",
                        users: users,
                        summary: summary
                    };
                }

                // 9. Master Data Santri (Students)
                if (action === "getStudents" || action === "student.list" || action === "auth.student.list") {
                    const res = await fetch(`${sbUrl}/rest/v1/students?order=name.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;
                    const students = rows.map(s => ({
                        id: s.student_id,
                        student_id: s.student_id,
                        nis: s.nis || "",
                        nik: s.nik || "",
                        name: s.name,
                        gender: s.gender || "L",
                        birth_date: s.birth_date || "",
                        program: s.program || "Tahfidz",
                        kelas_sekolah: s.kelas_sekolah || s.kelas || "",
                        kelasSekolah: s.kelas_sekolah || s.kelas || "",
                        status: s.status || "ACTIVE",
                        photo_url: s.photo_url || ""
                    }));

                    return {
                        success: true,
                        status: "success",
                        data: students,
                        summary: {
                            total: students.length,
                            putra: students.filter(s => (s.gender || '').toUpperCase() === 'L').length,
                            putri: students.filter(s => (s.gender || '').toUpperCase() === 'P').length,
                            aktif: students.filter(s => (s.status || '').toUpperCase() === 'ACTIVE').length
                        }
                    };
                }

                // 10. Data Pegawai / Asatidz
                if (action === "getEmployees" || action === "employee.list" || action === "auth.employee.list") {
                    const res = await fetch(`${sbUrl}/rest/v1/pegawai?order=nama.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows) || rows.length === 0) return null;
                    return {
                        success: true,
                        status: "success",
                        data: rows.map(p => ({
                            id: p.employee_id,
                            employeeId: p.employee_id,
                            employee_id: p.employee_id,
                            nama: p.nama,
                            name: p.nama,
                            nip: p.nip || "",
                            gender: p.gender || "L",
                            jabatan: p.jabatan || "Pengajar",
                            spesialisasi: p.spesialisasi || "",
                            telepon: p.telepon || "",
                            email: p.email || "",
                            status: p.status || "ACTIVE"
                        }))
                    };
                }

                // 11. Dashboard Tahfidz Al-Qur'an (Fast Read Akselerasi Supabase <350ms)
                if (action === "getTahfidzDashboard" || action === "tahfidz.dashboard" || action === "auth.tahfidz.dashboard") {
                    const [stRes, hlRes, lgRes, prRes, ssRes, curRes] = await Promise.all([
                        fetch(`${sbUrl}/rest/v1/students?order=name.asc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_halaqah?select=*&order=created_at.asc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_logs?select=*&order=tanggal.desc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_presensi?select=*&order=tanggal.desc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_jadwal_sesi?select=*&order=sesi_id.asc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/pengaturan?key=eq.TAHFIDZ_CURRICULUM_PROGRAMS`, { headers }).catch(() => null)
                    ]);
                    if (!stRes.ok || !hlRes.ok || !lgRes.ok) return null;
                    const [rawStudents, rawHalaqahs, rawLogs, rawPresensi, rawSesi, rawCurSetting] = await Promise.all([
                        stRes.json(), hlRes.json(), lgRes.json(), prRes.ok ? prRes.json() : [], ssRes.ok ? ssRes.json() : [],
                        (curRes && curRes.ok) ? curRes.json().catch(() => []) : []
                    ]);

                    let customCurriculumMap = {};
                    if (Array.isArray(rawCurSetting) && rawCurSetting.length > 0 && rawCurSetting[0].value) {
                        try {
                            customCurriculumMap = typeof rawCurSetting[0].value === 'string' ? JSON.parse(rawCurSetting[0].value) : rawCurSetting[0].value;
                        } catch(e) {}
                    }

                    const PRESET_A_ORDER = [
                        30, 29, 28, 27, 26, 25, 24, 23, 22, 21,
                        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
                        11, 12, 13, 14, 15, 16, 17, 18, 19, 20
                    ];
                    const PRESET_B_ORDER = [
                        30,
                        1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
                        11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
                        21, 22, 23, 24, 25, 26, 27, 28, 29
                    ];

                    const getJuzCurriculumIndex = (juz, prog = '') => {
                        const j = Number(juz);
                        const p = String(prog || '').trim();
                        if (p && customCurriculumMap[p] && Array.isArray(customCurriculumMap[p].order)) {
                            const idx = customCurriculumMap[p].order.indexOf(j);
                            if (idx !== -1) return idx;
                        }
                        if (p) {
                            const matchKey = Object.keys(customCurriculumMap).find(k => k.toLowerCase() === p.toLowerCase());
                            if (matchKey && Array.isArray(customCurriculumMap[matchKey].order)) {
                                const idx = customCurriculumMap[matchKey].order.indexOf(j);
                                if (idx !== -1) return idx;
                            }
                        }
                        const pLower = p.toLowerCase();
                        const order = pLower.includes('remaja') ? PRESET_B_ORDER : PRESET_A_ORDER;
                        const idx = order.indexOf(j);
                        return idx !== -1 ? idx : 0;
                    };

                    const parseLatestPage = (halVal) => {
                        if (!halVal) return 1;
                        const parts = String(halVal).split(',').map(s => Number(s.trim())).filter(n => !isNaN(n) && n > 0 && n <= 30);
                        return parts.length > 0 ? Math.max(...parts) : 1;
                    };

                    const halaqahList = rawHalaqahs.map((h, idx) => {
                        const stIds = Array.isArray(h.student_ids) 
                            ? h.student_ids.map(s => String(s).trim()).filter(Boolean)
                            : (typeof h.student_ids === 'string' ? h.student_ids.split(',').map(s => s.trim()).filter(Boolean) : []);
                        const hName = h.nama_halaqah || (h.muhafiz ? ('Halaqah ' + h.muhafiz) : ('Halaqah ' + (idx + 1)));
                        return {
                            halaqahId: h.halaqah_id,
                            namaHalaqah: hName,
                            muhafiz: h.muhafiz || 'Ustadz Pembina',
                            targetKurikulum: h.target_kurikulum || 'Tahfidz 30 Juz',
                            studentIds: stIds,
                            studentCount: stIds.length
                        };
                    });

                    const studentHalaqahMap = {};
                    halaqahList.forEach(h => {
                        h.studentIds.forEach(id => {
                            studentHalaqahMap[id] = h;
                            studentHalaqahMap[id.toLowerCase()] = h;
                        });
                    });

                    const logsByStudent = {};
                    const oneWeekAgo = new Date();
                    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

                    let weeklyZiyadahCount = 0;
                    let weeklyMurajaahCount = 0;
                    let weeklyZiyadahPages = 0;
                    let weeklyMurajaahPages = 0;
                    const weeklyZiyadahPagesMap = {};
                    const weeklyMurajaahPagesMap = {};

                    rawLogs.forEach(l => {
                        const sId = l.student_id;
                        const sNis = l.nis;
                        if (sId) {
                            if (!logsByStudent[sId]) logsByStudent[sId] = [];
                            logsByStudent[sId].push(l);
                        }
                        if (sNis && sNis !== sId) {
                            if (!logsByStudent[sNis]) logsByStudent[sNis] = [];
                            logsByStudent[sNis].push(l);
                        }

                        const logDate = new Date(l.tanggal || l.created_at);
                        if (logDate >= oneWeekAgo) {
                            const th = Number(l.total_halaman) || 1;
                            if (l.tipe === 'ZIYADAH') {
                                weeklyZiyadahCount++;
                                weeklyZiyadahPages += th;
                                [sId, sNis].filter(Boolean).forEach(k => {
                                    weeklyZiyadahPagesMap[k] = (weeklyZiyadahPagesMap[k] || 0) + th;
                                });
                            } else if (String(l.tipe).includes('MURAJAAH') || l.tipe === 'TASMI') {
                                weeklyMurajaahCount++;
                                weeklyMurajaahPages += th;
                                [sId, sNis].filter(Boolean).forEach(k => {
                                    weeklyMurajaahPagesMap[k] = (weeklyMurajaahPagesMap[k] || 0) + th;
                                });
                            }
                        }
                    });

                    const todayStr = new Date().toISOString().split('T')[0];
                    const presenceMap = {};
                    rawPresensi.forEach(p => {
                        const tgl = String(p.tanggal || '').split('T')[0];
                        if (tgl === todayStr) {
                            const st = String(p.status || 'HADIR').toUpperCase();
                            const ket = p.keterangan || '';
                            if (p.student_id) presenceMap[p.student_id] = { status: st, keterangan: ket };
                            if (p.nis) presenceMap[p.nis] = { status: st, keterangan: ket };
                        }
                    });

                    let totalJuzAllStudents = 0;
                    let khatam30Count = 0;
                    let santriTuntasMurojaahCount = 0;

                    const enrichedStudents = rawStudents.map(st => {
                        const sId = st.student_id;
                        const sNis = st.nis || '';
                        const sLogs = logsByStudent[sId] || logsByStudent[sNis] || [];
                        const latestLog = sLogs.length > 0 ? sLogs[0] : null;

                        let maxRank = -1;
                        let currentJuz = 30;
                        let currentHal = 1;
                        let hasZiyadah = false;

                        const studentProg = st.program || '';

                        sLogs.forEach(lg => {
                            if (lg.tipe === 'ZIYADAH' && lg.status_setoran !== 'ULANG') {
                                hasZiyadah = true;
                                const j = Number(lg.juz) || 30;
                                const r = getJuzCurriculumIndex(j, studentProg);
                                const h = parseLatestPage(lg.halaman_list);
                                if (r > maxRank || (r === maxRank && h > currentHal)) {
                                    maxRank = r;
                                    currentJuz = j;
                                    currentHal = h;
                                }
                            }
                        });

                        if (!hasZiyadah) {
                            if (latestLog && latestLog.juz) {
                                currentJuz = Number(latestLog.juz) || 30;
                                currentHal = parseLatestPage(latestLog.halaman_list);
                                maxRank = getJuzCurriculumIndex(currentJuz, studentProg);
                            } else {
                                currentJuz = 30;
                                currentHal = 1;
                                maxRank = 0;
                            }
                        }

                        const totalTuntasPages = Math.min(600, maxRank * 20 + currentHal);
                        const juzCompleted = maxRank + (currentHal >= 20 ? 1 : (currentHal / 20));
                        const percent = Math.min(100, Math.max(1, Math.round((totalTuntasPages / 600) * 100)));
                        const isKhatam30 = totalTuntasPages >= 600 || (maxRank === 29 && currentHal >= 20);

                        if (isKhatam30) khatam30Count++;
                        totalJuzAllStudents += juzCompleted;

                        let setoranPekanIni = 0;
                        sLogs.forEach(lg => {
                            const d = new Date(lg.tanggal || lg.created_at);
                            if (d >= oneWeekAgo) setoranPekanIni++;
                        });

                        const onTrack = setoranPekanIni >= 2 ? `On-Track (${setoranPekanIni}x Pekan Ini)` : (setoranPekanIni === 1 ? '1x Setor Pekan Ini' : 'Belum Setor');

                        const halaqah = studentHalaqahMap[sId] || studentHalaqahMap[sNis] || {
                            halaqahId: '',
                            namaHalaqah: 'Belum Masuk Halaqah',
                            muhafiz: 'Ustadz Pembina',
                            kategori: 'Tahfidz'
                        };
                        const isInHalaqah = !!(studentHalaqahMap[sId] || studentHalaqahMap[sNis]);

                        const targetZ = 1;
                        const targetZPekan = 10;
                        const targetM = 2;
                        const targetMPekan = 10;
                        const rZ = weeklyZiyadahPagesMap[sId] || weeklyZiyadahPagesMap[sNis] || 0;
                        const rM = weeklyMurajaahPagesMap[sId] || weeklyMurajaahPagesMap[sNis] || 0;
                        const isTuntasM = rM >= targetMPekan;
                        if (isTuntasM) santriTuntasMurojaahCount++;

                        return {
                            studentId: sId,
                            nis: sNis,
                            name: st.name || 'Santri',
                            gender: st.gender || 'L',
                            photoUrl: st.photo_url || '',
                            program: st.program || 'Tahfidz',
                            status: st.status || 'ACTIVE',
                            halaqah: halaqah,
                            isInHalaqah: isInHalaqah,
                            target: {
                                ziyadahSesi: targetZ,
                                ziyadahPekan: targetZPekan,
                                ziyadahBulan: targetZPekan * 4,
                                murajaahSesi: targetM,
                                murajaahPekan: targetMPekan,
                                murajaahBulan: targetMPekan * 4
                            },
                            rekapPekan: {
                                ziyadah: {
                                    target: targetZPekan,
                                    realita: rZ,
                                    isTuntas: rZ >= targetZPekan
                                },
                                murojaah: {
                                    target: targetMPekan,
                                    realita: rM,
                                    persen: targetMPekan > 0 ? Math.round((rM / targetMPekan) * 100) : 0,
                                    isTuntas: isTuntasM,
                                    sisaHalaman: Math.max(0, targetMPekan - rM),
                                    statusText: isTuntasM ? "Tuntas Target Muroja'ah" : (rM > 0 ? (`Kurang ${targetMPekan - rM} Hlm`) : "Belum Muroja'ah")
                                }
                            },
                            setoranTerakhir: latestLog ? {
                                juz: latestLog.juz,
                                surah: latestLog.surah || `Juz ${latestLog.juz}`,
                                halaman: latestLog.halaman_list ? `Halaman ${latestLog.halaman_list}` : 'Halaman 1',
                                totalHalaman: latestLog.total_halaman || 1,
                                tanggal: String(latestLog.tanggal || '').split('T')[0],
                                sesi: latestLog.sesi,
                                tipe: latestLog.tipe,
                                nilai: latestLog.nilai,
                                muhafiz: latestLog.muhafiz || halaqah.muhafiz || 'Ustadz Pembina'
                            } : null,
                            progress: {
                                currentJuz: currentJuz,
                                currentHalaman: currentHal,
                                curriculumRank: maxRank + 1,
                                totalHalamanTuntas: totalTuntasPages,
                                totalJuz: 30,
                                percent: percent,
                                isKhatam: isKhatam30,
                                onTrackStatus: onTrack
                            },
                            totalSetoran: sLogs.length,
                            presensiStatus: (presenceMap[sId] || presenceMap[sNis]) ? (presenceMap[sId] || presenceMap[sNis]).status : 'HADIR',
                            presensiKeterangan: (presenceMap[sId] || presenceMap[sNis]) ? (presenceMap[sId] || presenceMap[sNis]).keterangan : ''
                        };
                    });

                    const halaqahMembers = enrichedStudents.filter(st => st.isInHalaqah);
                    const activeStudentCount = halaqahMembers.length > 0 ? halaqahMembers.length : (enrichedStudents.length || 1);
                    let totalJuzHalaqahStudents = 0;
                    let khatam30HalaqahCount = 0;
                    halaqahMembers.forEach(st => {
                        const p = st.progress;
                        const jzComp = p ? ((p.curriculumRank - 1) + (p.currentHalaman >= 20 ? 1 : (p.currentHalaman / 20))) : 0;
                        totalJuzHalaqahStudents += jzComp;
                        if (p && p.isKhatam) khatam30HalaqahCount++;
                    });

                    const baseTotalJuz = totalJuzHalaqahStudents > 0 ? totalJuzHalaqahStudents : totalJuzAllStudents;
                    const avgJuz = (baseTotalJuz / activeStudentCount).toFixed(1);
                    const totalWeeklyActivity = weeklyZiyadahCount + weeklyMurajaahCount;
                    const ziyadahPercent = totalWeeklyActivity > 0 ? Math.round((weeklyZiyadahCount / totalWeeklyActivity) * 100) : 100;
                    const murajaahPercent = 100 - ziyadahPercent;

                    const muhafizList = Array.from(new Set(halaqahList.map(h => h.muhafiz).filter(Boolean)));


                    const parseSesiHariList = (val) => {
                        if (Array.isArray(val)) return val;
                        if (typeof val === 'string') {
                            try {
                                const parsed = JSON.parse(val);
                                if (Array.isArray(parsed)) return parsed;
                            } catch (e) {}
                            return val.split(',').map(x => x.trim().replace(/^["'\[\]]|["'\[\]]$/g, '')).filter(Boolean);
                        }
                        return ['Sen', 'Sel', 'Rab', 'Kam', 'Sab'];
                    };

                    const sesiList = (rawSesi && rawSesi.length > 0) ? rawSesi.map((s, idx) => ({
                        sesiId: s.sesi_id || `SESI-20260912-110${idx + 9}`,
                        id: s.sesi_id || `SESI-20260912-110${idx + 9}`,
                        namaSesi: s.nama_sesi || 'Sesi',
                        nama: s.nama_sesi || 'Sesi',
                        jenisSesi: s.jenis_sesi || 'Ziyadah',
                        jenis: s.jenis_sesi || 'Ziyadah',
                        jamMulai: (s.jam_mulai || '05:00').substring(0, 5),
                        jamSelesai: (s.jam_selesai || '06:15').substring(0, 5),
                        hariList: parseSesiHariList(s.hari_list),
                        hari: parseSesiHariList(s.hari_list),
                        status: s.status || 'Aktif Digunakan'
                    })) : [
                        { sesiId: "SESI-20260912-1109", id: "SESI-20260912-1109", namaSesi: "Pagi (Ba'da Subuh)", nama: "Pagi (Ba'da Subuh)", jenisSesi: "Muroja'ah (Pengulangan)", jenis: "Muroja'ah (Pengulangan)", jamMulai: "05:00", jamSelesai: "06:15", hariList: ["Sen", "Sel", "Rab", "Kam", "Sab"], hari: ["Sen", "Sel", "Rab", "Kam", "Sab"], status: "Aktif Digunakan" },
                        { sesiId: "SESI-20260912-1110", id: "SESI-20260912-1110", namaSesi: "Sore (Ba'da Ashar)", nama: "Sore (Ba'da Ashar)", jenisSesi: "Muroja'ah (Pengulangan)", jenis: "Muroja'ah (Pengulangan)", jamMulai: "15:30", jamSelesai: "16:30", hariList: ["Sen", "Sel", "Rab", "Kam", "Sab"], hari: ["Sen", "Sel", "Rab", "Kam", "Sab"], status: "Aktif Digunakan" },
                        { sesiId: "SESI-20260912-1112", id: "SESI-20260912-1112", namaSesi: "Malam (Ba'da magrib)", nama: "Malam (Ba'da magrib)", jenisSesi: "Ziyadah (Setoran Hafalan Baru)", jenis: "Ziyadah (Setoran Hafalan Baru)", jamMulai: "18:00", jamSelesai: "19:30", hariList: ["Sen", "Sel", "Rab", "Jum", "Sab", "Min"], hari: ["Sen", "Sel", "Rab", "Jum", "Sab", "Min"], status: "Aktif Digunakan" }
                    ];

                    return {
                        status: 'success',
                        success: true,
                        summary: {
                            khatam30Juz: khatam30HalaqahCount > 0 ? khatam30HalaqahCount : khatam30Count,
                            rataRataHafalan: `${avgJuz} Juz / Santri`,
                            totalHafalanJuz: Number(baseTotalJuz.toFixed(1)),
                            totalSantriHalaqah: halaqahMembers.length,
                            totalStudents: enrichedStudents.length,
                            aktivitasPekanIni: {
                                totalSetoranPekanIni: totalWeeklyActivity,
                                ziyadahPercent: ziyadahPercent,
                                murajaahPercent: murajaahPercent,
                                ziyadahPages: weeklyZiyadahPages,
                                murajaahPages: weeklyMurajaahPages
                            }
                        },
                        students: enrichedStudents,
                        halaqahs: halaqahList,
                        sesiList: sesiList,
                        categories: ['Semua Kategori', 'Tahfidz', 'Tahsin', 'Kitab Kuning'],
                        muhafizList: ['Semua Muhafiz', ...muhafizList]
                    };
                }

                // 11b. Jadwal Sesi Waktu Tahfidz (Fast Read Akselerasi Supabase <100ms)
                if (action === "getTahfidzSesiList" || action === "getTahfidzSesi" || action === "tahfidz.sesiList") {
                    const res = await fetch(`${sbUrl}/rest/v1/tahfidz_jadwal_sesi?order=sesi_id.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    const parseSesiHari = (val) => {
                        if (Array.isArray(val)) return val;
                        if (typeof val === 'string') {
                            try {
                                const parsed = JSON.parse(val);
                                if (Array.isArray(parsed)) return parsed;
                            } catch (e) {}
                            return val.split(',').map(x => x.trim().replace(/^["'\[\]]|["'\[\]]$/g, '')).filter(Boolean);
                        }
                        return ['Sen', 'Sel', 'Rab', 'Kam', 'Sab'];
                    };

                    const formatTimeHHMM = (t, defaultVal = "00:00") => {
                        if (!t) return defaultVal;
                        let str = String(t).trim();
                        if (str.includes('.')) str = str.replace('.', ':');
                        const parts = str.split(':');
                        if (parts.length >= 2) {
                            const h = parts[0].padStart(2, '0');
                            const m = parts[1].substring(0, 2).padStart(2, '0');
                            return `${h}:${m}`;
                        }
                        return str.padStart(5, '0');
                    };

                    return {
                        status: "success",
                        success: true,
                        data: rows.map((s, idx) => ({
                            sesiId: s.sesi_id || `SESI-20260912-110${idx + 9}`,
                            id: s.sesi_id || `SESI-20260912-110${idx + 9}`,
                            namaSesi: s.nama_sesi || 'Sesi',
                            nama: s.nama_sesi || 'Sesi',
                            jenisSesi: s.jenis_sesi || 'Muroja\'ah (Pengulangan)',
                            jenis: s.jenis_sesi || 'Muroja\'ah (Pengulangan)',
                            jamMulai: formatTimeHHMM(s.jam_mulai, '05:00'),
                            jamSelesai: formatTimeHHMM(s.jam_selesai, '06:15'),
                            hariList: parseSesiHari(s.hari_list),
                            hari: parseSesiHari(s.hari_list),
                            status: s.status || 'Aktif Digunakan'
                        }))
                    };
                }

                // 11c. Audit Keaktifan Asatidz & Muhafiz (Fast Read Akselerasi Supabase <200ms)
                if (action === "getKeaktifanAsatidz" || action === "keaktifan.getAsatidz" || action === "auth.keaktifan.asatidz") {
                    const [hlRes, ssRes, lgRes, prRes, empRes] = await Promise.all([
                        fetch(`${sbUrl}/rest/v1/tahfidz_halaqah?select=*&order=created_at.asc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_jadwal_sesi?select=*&order=sesi_id.asc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_logs?select=*&order=tanggal.desc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_presensi?select=*&order=tanggal.desc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/pegawai?select=*&order=nama.asc`, { headers })
                    ]);

                    const rawHalaqahs = hlRes.ok ? await hlRes.json() : [];
                    const rawSesi = ssRes.ok ? await ssRes.json() : [];
                    const rawLogs = lgRes.ok ? await lgRes.json() : [];
                    const rawPresensi = prRes.ok ? await prRes.json() : [];
                    const rawPegawai = empRes.ok ? await empRes.json() : [];

                    // Time calculations in WIB (UTC+7)
                    const now = new Date();
                    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
                    const wibDate = new Date(utc + (3600000 * 7));
                    const todayStr = wibDate.toISOString().split('T')[0];
                    const curH = String(wibDate.getHours()).padStart(2, '0');
                    const curM = String(wibDate.getMinutes()).padStart(2, '0');
                    const curTime = `${curH}:${curM}`;
                    const dayCodes = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
                    const currentDayCode = dayCodes[wibDate.getDay()];

                    const parseSesiHari = (val) => {
                        if (Array.isArray(val)) return val;
                        if (typeof val === 'string') {
                            try {
                                const parsed = JSON.parse(val);
                                if (Array.isArray(parsed)) return parsed;
                            } catch (e) {}
                            return val.split(',').map(x => x.trim().replace(/^["'\[\]]|["'\[\]]$/g, '')).filter(Boolean);
                        }
                        return ['Sen', 'Sel', 'Rab', 'Kam', 'Sab'];
                    };

                    const formatTimeHHMM = (t, defaultVal = "00:00") => {
                        if (!t) return defaultVal;
                        let str = String(t).trim();
                        if (str.includes('.')) str = str.replace('.', ':');
                        const parts = str.split(':');
                        if (parts.length >= 2) {
                            const h = parts[0].padStart(2, '0');
                            const m = parts[1].substring(0, 2).padStart(2, '0');
                            return `${h}:${m}`;
                        }
                        return str.padStart(5, '0');
                    };

                    const defaultSesiList = [
                        { sesiId: "SESI-20260912-1109", id: "SESI-20260912-1109", namaSesi: "Pagi (Ba'da Subuh)", nama: "Pagi (Ba'da Subuh)", jenisSesi: "Muroja'ah (Pengulangan)", jenis: "Muroja'ah (Pengulangan)", jamMulai: "05:00", jamSelesai: "06:15", hariList: ["Sen", "Sel", "Rab", "Kam", "Sab"], hari: ["Sen", "Sel", "Rab", "Kam", "Sab"], status: "Aktif Digunakan" },
                        { sesiId: "SESI-20260912-1110", id: "SESI-20260912-1110", namaSesi: "Sore (Ba'da Ashar)", nama: "Sore (Ba'da Ashar)", jenisSesi: "Muroja'ah (Pengulangan)", jenis: "Muroja'ah (Pengulangan)", jamMulai: "15:30", jamSelesai: "16:30", hariList: ["Sen", "Sel", "Rab", "Kam", "Sab"], hari: ["Sen", "Sel", "Rab", "Kam", "Sab"], status: "Aktif Digunakan" },
                        { sesiId: "SESI-20260912-1112", id: "SESI-20260912-1112", namaSesi: "Malam (Ba'da magrib)", nama: "Malam (Ba'da magrib)", jenisSesi: "Ziyadah (Setoran Hafalan Baru)", jenis: "Ziyadah (Setoran Hafalan Baru)", jamMulai: "18:00", jamSelesai: "19:30", hariList: ["Sen", "Sel", "Rab", "Jum", "Sab", "Min"], hari: ["Sen", "Sel", "Rab", "Jum", "Sab", "Min"], status: "Aktif Digunakan" }
                    ];

                    const sesiList = (rawSesi && rawSesi.length > 0) ? rawSesi.map((s, idx) => ({
                        sesiId: s.sesi_id || `SESI-20260912-110${idx + 9}`,
                        id: s.sesi_id || `SESI-20260912-110${idx + 9}`,
                        namaSesi: s.nama_sesi || 'Sesi',
                        nama: s.nama_sesi || 'Sesi',
                        jenisSesi: s.jenis_sesi || 'Muroja\'ah (Pengulangan)',
                        jenis: s.jenis_sesi || 'Muroja\'ah (Pengulangan)',
                        jamMulai: formatTimeHHMM(s.jam_mulai, '05:00'),
                        jamSelesai: formatTimeHHMM(s.jam_selesai, '06:15'),
                        hariList: parseSesiHari(s.hari_list),
                        hari: parseSesiHari(s.hari_list),
                        status: s.status || 'Aktif Digunakan'
                    })) : defaultSesiList;

                    const todaySessions = sesiList.filter(s => s.status === 'Aktif Digunakan').map(s => {
                        const isDayActive = !s.hariList || s.hariList.length === 0 || s.hariList.includes(currentDayCode);
                        let timelineStatus = 'UPCOMING';
                        if (curTime < s.jamMulai) {
                            timelineStatus = 'UPCOMING';
                        } else if (curTime >= s.jamMulai && curTime <= s.jamSelesai) {
                            timelineStatus = 'IN_PROGRESS';
                        } else {
                            timelineStatus = 'PASSED_DEADLINE';
                        }
                        return {
                            ...s,
                            isDayActive,
                            timelineStatus
                        };
                    });

                    // Map contacts from pegawai
                    const empContacts = {};
                    rawPegawai.forEach(p => {
                        const nameKey = String(p.nama || '').trim().toLowerCase();
                        empContacts[nameKey] = p.telepon || p.no_hp || p.phone || '';
                    });

                    // Halaqahs list
                    const halaqahList = (rawHalaqahs && rawHalaqahs.length > 0) ? rawHalaqahs.map((h, idx) => {
                        const stIds = Array.isArray(h.student_ids) 
                            ? h.student_ids.map(s => String(s).trim()).filter(Boolean)
                            : (typeof h.student_ids === 'string' ? h.student_ids.split(',').map(s => s.trim()).filter(Boolean) : []);
                        const mName = h.muhafiz || ('Ustadz ' + (idx + 1));
                        return {
                            halaqahId: h.halaqah_id || `HLQ-${idx + 1}`,
                            namaHalaqah: h.nama_halaqah || ('Halaqah ' + mName),
                            muhafiz: mName,
                            targetKurikulum: h.target_kurikulum || 'Tahfidz 30 Juz',
                            gender: (h.nama_halaqah && h.nama_halaqah.toLowerCase().includes('putri')) ? 'PUTRI' : 'PUTRA',
                            studentIds: stIds,
                            studentCount: stIds.length
                        };
                    }) : [];

                    // 7 days and 30 days timestamps
                    const d7Ago = new Date(wibDate);
                    d7Ago.setDate(d7Ago.getDate() - 7);
                    const d30Ago = new Date(wibDate);
                    d30Ago.setDate(d30Ago.getDate() - 30);

                    // Group logs and presence by muhafiz and student
                    const asatidzList = halaqahList.map((hlq, idx) => {
                        const muhName = hlq.muhafiz;
                        const cleanMuh = muhName.toLowerCase().replace(/^(ustadz|ustadzah|ust\.|ustd\.|kyai|nyai|gus|ning)\s+/i, '').trim();
                        const contact = empContacts[cleanMuh] || empContacts[muhName.toLowerCase()] || '';

                        const studentSet = new Set(hlq.studentIds);

                        // Logs for this halaqah / muhafiz
                        const myLogs = rawLogs.filter(l => {
                            if (l.muhafiz && l.muhafiz.toLowerCase() === muhName.toLowerCase()) return true;
                            if (l.student_id && studentSet.has(String(l.student_id).trim())) return true;
                            if (l.nis && studentSet.has(String(l.nis).trim())) return true;
                            return false;
                        });

                        // Presence for this halaqah / muhafiz
                        const myPresensi = rawPresensi.filter(p => {
                            if (p.muhafiz && p.muhafiz.toLowerCase() === muhName.toLowerCase()) return true;
                            if (p.student_id && studentSet.has(String(p.student_id).trim())) return true;
                            if (p.nis && studentSet.has(String(p.nis).trim())) return true;
                            return false;
                        });

                        // Today logs and presence
                        const todayLogs = myLogs.filter(l => String(l.tanggal || l.created_at || '').startsWith(todayStr));
                        const todayPres = myPresensi.filter(p => String(p.tanggal || p.created_at || '').startsWith(todayStr));

                        // 7 Days
                        const logs7d = myLogs.filter(l => new Date(l.tanggal || l.created_at) >= d7Ago);
                        const pres7d = myPresensi.filter(p => new Date(p.tanggal || p.created_at) >= d7Ago);
                        const days7Active = new Set([
                            ...logs7d.map(l => String(l.tanggal || l.created_at).split('T')[0]),
                            ...pres7d.map(p => String(p.tanggal || p.created_at).split('T')[0])
                        ]).size;

                        // 30 Days
                        const logs30d = myLogs.filter(l => new Date(l.tanggal || l.created_at) >= d30Ago);
                        const pres30d = myPresensi.filter(p => new Date(p.tanggal || p.created_at) >= d30Ago);
                        const days30Active = new Set([
                            ...logs30d.map(l => String(l.tanggal || l.created_at).split('T')[0]),
                            ...pres30d.map(p => String(p.tanggal || p.created_at).split('T')[0])
                        ]).size;

                        // Sesi summary today
                        let totalSesiTuntas = 0;
                        let totalSesiLewat = 0;
                        let totalSesiAktif = 0;

                        const sesiSummary = todaySessions.map(ts => {
                            if (!ts.isDayActive) return null;
                            totalSesiAktif++;

                            const sLogs = todayLogs.filter(l => !l.sesi || l.sesi === ts.namaSesi || l.sesi === ts.sesiId);
                            const sPres = todayPres.filter(p => !p.sesi || p.sesi === ts.namaSesi || p.sesi === ts.sesiId);
                            const hasActivity = sLogs.length > 0 || sPres.length > 0;

                            let firstTime = '';
                            if (sLogs.length > 0) {
                                const t = sLogs[0].created_at || sLogs[0].tanggal;
                                if (t && t.includes('T')) firstTime = t.split('T')[1].substring(0, 5);
                            }
                            if (!firstTime && sPres.length > 0) {
                                const t = sPres[0].created_at || sPres[0].tanggal;
                                if (t && t.includes('T')) firstTime = t.split('T')[1].substring(0, 5);
                            }

                            let statusKepatuhan = 'WAITING';
                            if (hasActivity) {
                                if (firstTime && firstTime > ts.jamSelesai) {
                                    statusKepatuhan = 'LATE';
                                } else {
                                    statusKepatuhan = 'ON_TIME';
                                }
                                totalSesiTuntas++;
                            } else {
                                if (ts.timelineStatus === 'PASSED_DEADLINE') {
                                    statusKepatuhan = 'MISSED_DEADLINE';
                                    totalSesiLewat++;
                                } else if (ts.timelineStatus === 'IN_PROGRESS') {
                                    statusKepatuhan = 'IN_PROGRESS';
                                } else {
                                    statusKepatuhan = 'WAITING';
                                }
                            }

                            return {
                                sesiId: ts.sesiId,
                                namaSesi: ts.namaSesi,
                                jamMulai: ts.jamMulai,
                                jamSelesai: ts.jamSelesai,
                                timelineStatus: ts.timelineStatus,
                                hasPresensi: sPres.length > 0,
                                hasSetoran: sLogs.length > 0,
                                statusKepatuhan: statusKepatuhan,
                                inputTime: firstTime || (hasActivity ? ts.jamMulai : ''),
                                presensiCount: sPres.length,
                                setoranCount: sLogs.length
                            };
                        }).filter(Boolean);

                        let statusHariIni = 'MENUNGGU_SESI';
                        if (todayLogs.length > 0 || todayPres.length > 0) {
                            statusHariIni = totalSesiLewat === 0 ? 'AKTIF_LENGKAP' : 'AKTIF_SEBAGIAN_TERLEWAT';
                        } else if (totalSesiLewat > 0) {
                            statusHariIni = 'LEWAT_DEADLINE';
                        } else if (todaySessions.some(s => s.timelineStatus === 'IN_PROGRESS')) {
                            statusHariIni = 'SEDANG_SESI';
                        }

                        const uniqueSantriSetorToday = new Set(todayLogs.map(l => l.student_id || l.nis)).size;
                        const uniqueSantriHadirToday = new Set(todayPres.filter(p => p.status === 'HADIR').map(p => p.student_id || p.nis)).size;
                        const totalHlmToday = todayLogs.reduce((acc, l) => acc + (Number(l.total_halaman) || 1), 0);

                        return {
                            id: `AST-${idx + 1}`,
                            muhafiz: muhName,
                            halaqahId: hlq.halaqahId,
                            namaHalaqah: hlq.namaHalaqah,
                            targetKurikulum: hlq.targetKurikulum,
                            gender: hlq.gender,
                            totalBinaan: hlq.studentCount,
                            telepon: contact,
                            email: '',
                            hariIni: {
                                status: statusHariIni,
                                lastActiveTime: todayLogs.length > 0 ? (todayLogs[0].created_at || '').substring(11, 16) : '',
                                presensiSantriCount: todayPres.length,
                                hadirSantriCount: uniqueSantriHadirToday,
                                setoranCount: uniqueSantriSetorToday,
                                totalLogsCount: todayLogs.length,
                                halamanCount: totalHlmToday,
                                sesiSummary: sesiSummary,
                                totalSesiHariIni: totalSesiAktif,
                                totalSesiTuntas: totalSesiTuntas,
                                totalSesiLewatDeadline: totalSesiLewat
                            },
                            pekanan: {
                                activeDaysCount: days7Active,
                                activePercentage: Math.min(100, Math.round((days7Active / 7) * 100)),
                                presensiCount: pres7d.length,
                                setoranCount: logs7d.length,
                                halamanCount: logs7d.reduce((acc, l) => acc + (Number(l.total_halaman) || 1), 0)
                            },
                            bulanan: {
                                activeDaysCount: days30Active,
                                activePercentage: Math.min(100, Math.round((days30Active / 30) * 100)),
                                presensiCount: pres30d.length,
                                setoranCount: logs30d.length,
                                halamanCount: logs30d.reduce((acc, l) => acc + (Number(l.total_halaman) || 1), 0)
                            }
                        };
                    });

                    const totalUstadz = asatidzList.length;
                    const ustadzAktifHariIni = asatidzList.filter(a => a.hariIni.presensiSantriCount > 0 || a.hariIni.setoranCount > 0).length;
                    const ustadzLewatDeadline = asatidzList.filter(a => a.hariIni.status === 'LEWAT_DEADLINE' || a.hariIni.totalSesiLewatDeadline > 0).length;

                    return {
                        status: 'success',
                        success: true,
                        data: {
                            serverTime: curTime,
                            serverDate: todayStr,
                            serverDay: currentDayCode,
                            summary: {
                                totalUstadz: totalUstadz,
                                ustadzAktifHariIni: ustadzAktifHariIni,
                                persenAktifHariIni: totalUstadz > 0 ? Math.round((ustadzAktifHariIni / totalUstadz) * 100) : 0,
                                ustadzLewatDeadline: ustadzLewatDeadline,
                                totalSetoranHariIni: asatidzList.reduce((acc, a) => acc + a.hariIni.totalLogsCount, 0),
                                totalHalamanHariIni: asatidzList.reduce((acc, a) => acc + a.hariIni.halamanCount, 0),
                                totalPresensiHariIni: asatidzList.reduce((acc, a) => acc + a.hariIni.presensiSantriCount, 0),
                                totalSesiAktifHariIni: todaySessions.filter(s => s.isDayActive).length
                            },
                            todaySessions: todaySessions,
                            asatidzList: asatidzList
                        }
                    };
                }

                // 12. Detail Santri / Mutaba'ah Riwayat & Target (Fast Read Akselerasi Supabase <200ms)
                if (action === "getTahfidzStudentDetail" || action === "tahfidz.studentDetail" || action === "auth.tahfidz.studentDetail") {
                    const cleanId = String(params.studentId || params.student_id || params.nis || params.id || "").trim();
                    if (!cleanId) return null;

                    const [stRes, tgRes, lgRes, prRes, hlRes] = await Promise.all([
                        fetch(`${sbUrl}/rest/v1/students?or=(student_id.eq.${encodeURIComponent(cleanId)},nis.eq.${encodeURIComponent(cleanId)})`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_target?student_id=eq.${encodeURIComponent(cleanId)}`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_logs?or=(student_id.eq.${encodeURIComponent(cleanId)},nis.eq.${encodeURIComponent(cleanId)})&order=tanggal.desc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_presensi?or=(student_id.eq.${encodeURIComponent(cleanId)},nis.eq.${encodeURIComponent(cleanId)})&order=tanggal.desc`, { headers }),
                        fetch(`${sbUrl}/rest/v1/tahfidz_halaqah?select=*`, { headers })
                    ]);

                    if (!stRes.ok) return null;
                    const rawStudents = await stRes.json();
                    if (!rawStudents || rawStudents.length === 0) return null;
                    const student = rawStudents[0];

                    const rawTargets = tgRes.ok ? await tgRes.json() : [];
                    const rawLogs = lgRes.ok ? await lgRes.json() : [];
                    const rawPresensi = prRes.ok ? await prRes.json() : [];
                    const rawHalaqahs = hlRes.ok ? await hlRes.json() : [];

                    // 1. Target Santri
                    let target = {
                        ziyadahSesi: 1,
                        ziyadahPekan: 10,
                        murajaahSesi: 2,
                        murajaahPekan: 10
                    };
                    if (rawTargets.length > 0) {
                        const tg = rawTargets[0];
                        target = {
                            ziyadahSesi: Number(tg.target_ziyadah_sesi) || 1,
                            ziyadahPekan: Number(tg.target_ziyadah_pekan) || 10,
                            murajaahSesi: Number(tg.target_murajaah_sesi) || 2,
                            murajaahPekan: Number(tg.target_murajaah_pekan) || 10
                        };
                    }

                    // 2. Logs Riwayat
                    const riwayat = rawLogs.map(r => ({
                        logId: r.log_id,
                        tanggal: String(r.tanggal || '').split('T')[0],
                        sesi: r.sesi || "Pagi",
                        tipe: String(r.tipe || "ZIYADAH").trim().toUpperCase(),
                        juz: Number(r.juz) || 1,
                        surah: r.surah || "",
                        satuan: String(r.satuan || "HALAMAN").trim().toUpperCase(),
                        ayatMulai: (r.ayat_mulai !== null && r.ayat_mulai !== undefined && r.ayat_mulai !== '') ? Number(r.ayat_mulai) : null,
                        ayatSampai: (r.ayat_sampai !== null && r.ayat_sampai !== undefined && r.ayat_sampai !== '') ? Number(r.ayat_sampai) : null,
                        halamanList: String(r.halaman_list || "1").trim(),
                        totalHalaman: Number(r.total_halaman) || 1,
                        nilai: String(r.nilai || "MUMTAZ").trim().toUpperCase(),
                        muhafiz: String(r.muhafiz || "").trim(),
                        catatan: String(r.catatan || "").trim(),
                        statusSetoran: String(r.status_setoran || "LANJUT").trim().toUpperCase(),
                        createdAt: r.created_at || ""
                    }));

                    // 3. Presensi Riwayat
                    const riwayatPresensi = rawPresensi.map(pr => ({
                        presensiId: pr.presensi_id,
                        tanggal: String(pr.tanggal || '').split('T')[0],
                        sesi: pr.sesi || "Pagi",
                        halaqahId: pr.halaqah_id || "",
                        namaHalaqah: pr.nama_halaqah || "",
                        studentId: pr.student_id,
                        nis: pr.nis,
                        studentName: pr.student_name || student.name,
                        status: String(pr.status || "HADIR").trim().toUpperCase(),
                        keterangan: pr.keterangan || "",
                        muhafiz: pr.muhafiz || "",
                        updatedAt: pr.updated_at || ""
                    }));

                    // 4. Kalkulasi Capaian Kurikulum
                    const getTahfidzCurriculumRank = (juz) => {
                        const j = Number(juz);
                        if (j >= 21 && j <= 30) return 30 - j;
                        if (j >= 1 && j <= 20) return 9 + j;
                        return 0;
                    };
                    const parseTahfidzLatestPage = (halVal) => {
                        if (!halVal) return 1;
                        const parts = String(halVal).split(',').map(s => Number(s.trim())).filter(n => !isNaN(n) && n > 0 && n <= 30);
                        return parts.length > 0 ? Math.max(...parts) : 1;
                    };

                    let maxRank = -1;
                    let currentJuz = 30;
                    let currentHal = 1;
                    let totalScorePoints = 0;

                    riwayat.forEach(r => {
                        if (r.tipe === "ZIYADAH" && r.statusSetoran !== "ULANG") {
                            const j = Number(r.juz) || 30;
                            const rk = getTahfidzCurriculumRank(j);
                            const h = parseTahfidzLatestPage(r.halamanList);
                            if (rk > maxRank || (rk === maxRank && h > currentHal)) {
                                maxRank = rk;
                                currentJuz = j;
                                currentHal = h;
                            }
                        }
                        if (r.nilai === "MUMTAZ") totalScorePoints += 4;
                        else if (r.nilai === "JAYYID_JIDDAN") totalScorePoints += 3;
                        else if (r.nilai === "JAYYID") totalScorePoints += 2;
                        else totalScorePoints += 1;
                    });

                    if (maxRank === -1) {
                        if (riwayat.length > 0 && riwayat[0].juz) {
                            currentJuz = Number(riwayat[0].juz) || 30;
                            currentHal = parseTahfidzLatestPage(riwayat[0].halamanList);
                            maxRank = getTahfidzCurriculumRank(currentJuz);
                        } else {
                            currentJuz = 30;
                            currentHal = 1;
                            maxRank = 0;
                        }
                    }

                    const totalTuntas = Math.min(600, maxRank * 20 + currentHal);
                    const percent = Math.min(100, Math.max(1, Math.round((totalTuntas / 600) * 100)));
                    const curriculumJuzIndex = maxRank + 1;

                    let avgNilaiText = "-";
                    if (riwayat.length > 0) {
                        const avgScore = totalScorePoints / riwayat.length;
                        if (avgScore >= 3.5) avgNilaiText = "Mumtaz (A)";
                        else if (avgScore >= 2.8) avgNilaiText = "Jayyid Jiddan (B+)";
                        else if (avgScore >= 2.0) avgNilaiText = "Jayyid (B)";
                        else avgNilaiText = "Dha'if (C)";
                    }

                    // 5. Kalkulasi 3 Indikator (Harian, Pekanan, Bulanan)
                    const todayStr = new Date().toISOString().split('T')[0];
                    const todayDate = new Date();
                    const startOfWeek = new Date();
                    startOfWeek.setDate(todayDate.getDate() - 6);
                    const startOfMonth = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);

                    let harianZReal = 0, harianMReal = 0, harianCount = 0;
                    let pekanZReal = 0, pekanMReal = 0, pekanCount = 0;
                    let bulanZReal = 0, bulanMReal = 0, bulanCount = 0;

                    riwayat.forEach(r => {
                        const d = new Date(r.tanggal || r.createdAt);
                        const hal = r.totalHalaman || 1;

                        if (r.tanggal === todayStr) {
                            harianCount++;
                            if (r.tipe === "ZIYADAH") harianZReal += hal;
                            else harianMReal += hal;
                        }
                        if (d >= startOfWeek) {
                            pekanCount++;
                            if (r.tipe === "ZIYADAH") pekanZReal += hal;
                            else pekanMReal += hal;
                        }
                        if (d >= startOfMonth) {
                            bulanCount++;
                            if (r.tipe === "ZIYADAH") bulanZReal += hal;
                            else bulanMReal += hal;
                        }
                    });

                    const targetPekanTotal = target.ziyadahPekan + target.murajaahPekan;
                    const realPekanTotal = pekanZReal + pekanMReal;
                    const pekanPercent = targetPekanTotal > 0 ? Math.min(100, Math.round((realPekanTotal / targetPekanTotal) * 100)) : 0;

                    const targetBulanTotal = (target.ziyadahPekan * 4) + (target.murajaahPekan * 4);
                    const realBulanTotal = bulanZReal + bulanMReal;
                    const bulanPercent = targetBulanTotal > 0 ? Math.min(100, Math.round((realBulanTotal / targetBulanTotal) * 100)) : 0;

                    // 6. Pencocokan Halaqah & Muhafiz
                    let studentHalaqah = "";
                    let studentMuhafiz = "";
                    const targetStudentIdLower = String(student.student_id || cleanId).toLowerCase();
                    const targetNisLower = String(student.nis || "").toLowerCase();

                    for (const h of rawHalaqahs) {
                        const memberList = Array.isArray(h.student_ids) 
                            ? h.student_ids.map(s => String(s).trim().toLowerCase())
                            : (typeof h.student_ids === 'string' ? h.student_ids.split(',').map(s => s.trim().toLowerCase()) : []);
                        if (memberList.includes(targetStudentIdLower) || (targetNisLower && memberList.includes(targetNisLower))) {
                            studentHalaqah = h.nama_halaqah || (h.muhafiz ? `Halaqah ${h.muhafiz}` : 'Halaqah Utama');
                            studentMuhafiz = h.muhafiz || 'Ustadz Pembina';
                            break;
                        }
                    }
                    if (!studentHalaqah && riwayat.length > 0 && riwayat[0].muhafiz) {
                        studentMuhafiz = riwayat[0].muhafiz;
                        studentHalaqah = `Halaqah ${studentMuhafiz}`;
                    }
                    if (!studentHalaqah) studentHalaqah = "Belum Terplot";
                    if (!studentMuhafiz) studentMuhafiz = "Menunggu Jadwal";

                    return {
                        status: "success",
                        success: true,
                        student: {
                            studentId: student.student_id,
                            nis: student.nis || "-",
                            name: student.name || "Santri",
                            gender: student.gender || "L",
                            photoUrl: student.photo_url || "",
                            program: student.program || "Tahfidz",
                            status: student.status || "ACTIVE",
                            halaqah: studentHalaqah,
                            muhafiz: studentMuhafiz
                        },
                        halaqah: studentHalaqah,
                        muhafiz: studentMuhafiz,
                        stats: {
                            capaianSaatIni: `Juz ${currentJuz} (${percent}%)`,
                            targetCapaian: "30 Juz Mutqin",
                            totalSetoran: `${riwayat.length} Kali`,
                            rataRataNilai: avgNilaiText,
                            progressJuz: currentJuz,
                            progressHalaman: currentHal,
                            curriculumJuzIndex: curriculumJuzIndex,
                            totalHalamanTuntas: totalTuntas,
                            progressMax: 30,
                            progressPercent: percent
                        },
                        target: target,
                        indikator: {
                            harian: {
                                targetText: `${target.ziyadahSesi} Halaman (Z) • ${target.murajaahSesi} Halaman (M)`,
                                realitaText: `${harianZReal + harianMReal} Halaman (${harianCount}x Setor)`,
                                ziyadahReal: harianZReal,
                                murajaahReal: harianMReal,
                                status: harianCount > 0 ? "Ada Setoran Hari Ini" : "Belum Ada Setoran"
                            },
                            pekanan: {
                                targetText: `${target.ziyadahPekan} Halaman (Z) + ${target.murajaahPekan} Halaman (M)`,
                                realitaText: `${realPekanTotal} Halaman (${pekanCount}x Setor)`,
                                percent: pekanPercent,
                                status: pekanPercent >= 100 ? "Target Pekan Tercapai" : (pekanPercent > 0 ? `${pekanPercent}% Capaian` : "0% Capaian")
                            },
                            bulanan: {
                                targetText: `${target.ziyadahPekan * 4} Halaman (Z) + ${target.murajaahPekan * 4} Halaman (M)`,
                                realitaText: `${realBulanTotal} Halaman (${bulanCount}x Setor)`,
                                percent: bulanPercent,
                                status: bulanPercent >= 100 ? "Target Bulan Tercapai" : (bulanPercent > 0 ? `${bulanPercent}% Capaian` : "0% Capaian")
                            }
                        },
                        riwayat: riwayat,
                        riwayatPresensi: riwayatPresensi
                    };
                }

                // 13. Manajemen Program Pesantren (Admin CMS Fast-Read Supabase <100ms)
                if (action === "program.list") {
                    const res = await fetch(`${sbUrl}/rest/v1/programs?order=sort_order.asc,id.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        success: true,
                        status: "success",
                        data: rows.map(p => {
                            let highlights = p.highlights;
                            if (typeof highlights === 'string') {
                                try { highlights = JSON.parse(highlights); } catch(e) { highlights = []; }
                            }
                            if (!Array.isArray(highlights)) {
                                let hJson = p.highlights_json;
                                if (typeof hJson === 'string') {
                                    try { hJson = JSON.parse(hJson); } catch(e) { hJson = []; }
                                }
                                highlights = Array.isArray(hJson) ? hJson : [];
                            }

                            let detail = p.detail;
                            if (typeof detail === 'string') {
                                try { detail = JSON.parse(detail); } catch(e) { detail = null; }
                            }
                            if (!detail || typeof detail !== 'object') {
                                let dJson = p.detail_json;
                                if (typeof dJson === 'string') {
                                    try { dJson = JSON.parse(dJson); } catch(e) { dJson = null; }
                                }
                                detail = (dJson && typeof dJson === 'object') ? dJson : {};
                            }

                            return {
                                ...p,
                                highlights,
                                detail
                            };
                        })
                    };
                }

                // 14. Data Pendaftar PPDB (Admin List & Status Check Cepat <100ms)
                if (action === "getPPDB") {
                    const res = await fetch(`${sbUrl}/rest/v1/pendaftar?order=created_at.desc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        status: "success",
                        success: true,
                        data: rows.map(p => ({
                            id: p.id,
                            tanggalDaftar: p.tanggal_daftar || p.timestamp || (p.created_at ? p.created_at.split('T')[0] : '-'),
                            nama: p.nama || '',
                            nisn: p.nisn || '',
                            wali: p.wali || '',
                            whatsapp: p.no_wa || p.whatsapp || '',
                            program: p.program || '',
                            status: p.status || 'Pending'
                        }))
                    };
                }

                if (action === "checkStatus") {
                    const nisn = String(params.nisn || params.nisnInput || params.id || "").trim();
                    if (!nisn) return null;
                    const res = await fetch(`${sbUrl}/rest/v1/pendaftar?nisn=eq.${encodeURIComponent(nisn)}&limit=1`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!rows || rows.length === 0) {
                        return {
                            status: "not_found",
                            message: "NISN tidak terdaftar"
                        };
                    }
                    const p = rows[0];
                    return {
                        status: "success",
                        data: {
                            nama: p.nama || '',
                            nisn: p.nisn || '',
                            wali: p.wali || '',
                            program: p.program || '',
                            status: p.status || 'Pending',
                            tanggalDaftar: p.tanggal_daftar || p.timestamp || (p.created_at ? p.created_at.split('T')[0] : '-')
                        }
                    };
                }

                // 15. Izin Santri & Perpulangan (Modul 20 Fast-Read Supabase <50ms)
                if (action === "getIzinPerpulanganList" || action === "perpulangan.list" || action === "auth.perpulangan.list") {
                    let query = `${sbUrl}/rest/v1/izin_perpulangan?select=*&order=created_at.desc`;
                    if (params.studentId || params.student_id) {
                        query += `&student_id=eq.${encodeURIComponent(params.studentId || params.student_id)}`;
                    } else if (params.studentNis || params.student_nis || params.nis) {
                        query += `&student_nis=eq.${encodeURIComponent(params.studentNis || params.student_nis || params.nis)}`;
                    }
                    if (params.waliId || params.wali_id) {
                        query += `&wali_id=eq.${encodeURIComponent(params.waliId || params.wali_id)}`;
                    }
                    if (params.status && params.status !== 'ALL') {
                        query += `&status=eq.${encodeURIComponent(params.status)}`;
                    }
                    if (params.kategori && params.kategori !== 'ALL') {
                        query += `&kategori=eq.${encodeURIComponent(params.kategori)}`;
                    }

                    const res = await fetch(query, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows)) return null;

                    const list = rows.map(r => ({
                        idIzin: r.id_izin,
                        id_izin: r.id_izin,
                        id: r.id_izin,
                        studentId: r.student_id,
                        student_id: r.student_id,
                        studentNis: r.student_nis,
                        student_nis: r.student_nis,
                        studentName: r.student_name,
                        student_name: r.student_name,
                        nama_santri: r.student_name,
                        nama: r.student_name,
                        waliId: r.wali_id,
                        wali_id: r.wali_id,
                        waliName: r.wali_name || '',
                        wali_name: r.wali_name || '',
                        waliPhone: r.wali_phone || '',
                        wali_phone: r.wali_phone || '',
                        kategori: r.kategori,
                        alasan: r.alasan || '',
                        penjemputNama: r.penjemput_nama || '',
                        penjemput_nama: r.penjemput_nama || '',
                        penjemputHubungan: r.penjemput_hubungan || 'Orang Tua',
                        penjemput_hubungan: r.penjemput_hubungan || 'Orang Tua',
                        penjemputKontak: r.penjemput_kontak || '',
                        penjemput_kontak: r.penjemput_kontak || '',
                        tglMulai: r.tgl_mulai,
                        tgl_mulai: r.tgl_mulai,
                        jamMulai: r.jam_mulai,
                        jam_mulai: r.jam_mulai,
                        tglKembali: r.tgl_kembali,
                        tgl_kembali: r.tgl_kembali,
                        jamKembali: r.jam_kembali,
                        jam_kembali: r.jam_kembali,
                        status: r.status,
                        pengurusApprovedBy: r.pengurus_approved_by || '',
                        pengurus_approved_by: r.pengurus_approved_by || '',
                        pengurusApprovedAt: r.pengurus_approved_at || null,
                        pengurus_approved_at: r.pengurus_approved_at || null,
                        pengurusCatatan: r.pengurus_catatan || '',
                        pengurus_catatan: r.pengurus_catatan || '',
                        pengasuhApprovedBy: r.pengasuh_approved_by || '',
                        pengasuh_approved_by: r.pengasuh_approved_by || '',
                        pengasuhApprovedAt: r.pengasuh_approved_at || null,
                        pengasuh_approved_at: r.pengasuh_approved_at || null,
                        pengasuhCatatan: r.pengasuh_catatan || '',
                        pengasuh_catatan: r.pengasuh_catatan || '',
                        alasanPenolakan: r.alasan_penolakan || '',
                        alasan_penolakan: r.alasan_penolakan || '',
                        checkoutAt: r.checkout_at || null,
                        checkout_at: r.checkout_at || null,
                        checkoutPetugas: r.checkout_petugas || '',
                        checkout_petugas: r.checkout_petugas || '',
                        checkinAt: r.checkin_at || null,
                        checkin_at: r.checkin_at || null,
                        checkinPetugas: r.checkin_petugas || '',
                        checkin_petugas: r.checkin_petugas || '',
                        catatanKeterlambatan: r.catatan_keterlambatan || '',
                        catatan_keterlambatan: r.catatan_keterlambatan || '',
                        createdAt: r.created_at,
                        created_at: r.created_at,
                        updatedAt: r.updated_at,
                        updated_at: r.updated_at
                    }));

                    return {
                        success: true,
                        status: "success",
                        data: list,
                        summary: {
                            total: list.length,
                            menungguPengurus: list.filter(r => r.status === 'MENUNGGU_PENGURUS').length,
                            menungguPengasuh: list.filter(r => r.status === 'MENUNGGU_PENGASUH').length,
                            disetujui: list.filter(r => r.status === 'DISETUJUI').length,
                            keluar: list.filter(r => r.status === 'KELUAR').length,
                            kembali: list.filter(r => r.status === 'KEMBALI').length,
                            terlambat: list.filter(r => r.status === 'TERLAMBAT').length,
                            ditolak: list.filter(r => r.status === 'DITOLAK').length
                        }
                    };
                }

                if (action === "getIzinPerpulanganById" || action === "perpulangan.getById") {
                    const id = String(params.idIzin || params.id || params.id_izin || "").trim();
                    if (!id) return null;
                    const res = await fetch(`${sbUrl}/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(id)}`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!rows || rows.length === 0) return null;
                    const r = rows[0];
                    return {
                        success: true,
                        status: "success",
                        data: {
                            idIzin: r.id_izin,
                            id_izin: r.id_izin,
                            id: r.id_izin,
                            studentId: r.student_id,
                            student_id: r.student_id,
                            studentNis: r.student_nis,
                            student_nis: r.student_nis,
                            studentName: r.student_name,
                            student_name: r.student_name,
                            nama_santri: r.student_name,
                            nama: r.student_name,
                            waliId: r.wali_id,
                            wali_id: r.wali_id,
                            waliName: r.wali_name || '',
                            wali_name: r.wali_name || '',
                            waliPhone: r.wali_phone || '',
                            wali_phone: r.wali_phone || '',
                            kategori: r.kategori,
                            alasan: r.alasan || '',
                            penjemputNama: r.penjemput_nama || '',
                            penjemput_nama: r.penjemput_nama || '',
                            penjemputHubungan: r.penjemput_hubungan || 'Orang Tua',
                            penjemput_hubungan: r.penjemput_hubungan || 'Orang Tua',
                            penjemputKontak: r.penjemput_kontak || '',
                            penjemput_kontak: r.penjemput_kontak || '',
                            tglMulai: r.tgl_mulai,
                            tgl_mulai: r.tgl_mulai,
                            jamMulai: r.jam_mulai,
                            jam_mulai: r.jam_mulai,
                            tglKembali: r.tgl_kembali,
                            tgl_kembali: r.tgl_kembali,
                            jamKembali: r.jam_kembali,
                            jam_kembali: r.jam_kembali,
                            status: r.status,
                            pengurusApprovedBy: r.pengurus_approved_by || '',
                            pengurus_approved_by: r.pengurus_approved_by || '',
                            pengurusApprovedAt: r.pengurus_approved_at || null,
                            pengurus_approved_at: r.pengurus_approved_at || null,
                            pengurusCatatan: r.pengurus_catatan || '',
                            pengurus_catatan: r.pengurus_catatan || '',
                            pengasuhApprovedBy: r.pengasuh_approved_by || '',
                            pengasuh_approved_by: r.pengasuh_approved_by || '',
                            pengasuhApprovedAt: r.pengasuh_approved_at || null,
                            pengasuh_approved_at: r.pengasuh_approved_at || null,
                            pengasuhCatatan: r.pengasuh_catatan || '',
                            pengasuh_catatan: r.pengasuh_catatan || '',
                            alasanPenolakan: r.alasan_penolakan || '',
                            alasan_penolakan: r.alasan_penolakan || '',
                            checkoutAt: r.checkout_at || null,
                            checkout_at: r.checkout_at || null,
                            checkoutPetugas: r.checkout_petugas || '',
                            checkout_petugas: r.checkout_petugas || '',
                            checkinAt: r.checkin_at || null,
                            checkin_at: r.checkin_at || null,
                            checkinPetugas: r.checkin_petugas || '',
                            checkin_petugas: r.checkin_petugas || '',
                            catatanKeterlambatan: r.catatan_keterlambatan || '',
                            catatan_keterlambatan: r.catatan_keterlambatan || '',
                            createdAt: r.created_at,
                            created_at: r.created_at,
                            updatedAt: r.updated_at,
                            updated_at: r.updated_at
                        }
                    };
                }

                // 16. Izin Asatidz & Delegasi Badal (Fast-Read Supabase <50ms)
                if (action === "getIzinAsatidz" || action === "tahfidz.getIzinAsatidz") {
                    let query = `${sbUrl}/rest/v1/izin_asatidz?select=*&order=created_at.desc`;
                    if (params.asatidzId || params.asatidz_id) {
                        query += `&asatidz_id=eq.${encodeURIComponent(params.asatidzId || params.asatidz_id)}`;
                    }
                    if (params.badalId || params.badal_id) {
                        query += `&badal_id=eq.${encodeURIComponent(params.badalId || params.badal_id)}`;
                    }
                    if (params.status && params.status !== 'ALL') {
                        query += `&status=eq.${encodeURIComponent(params.status)}`;
                    }
                    const res = await fetch(query, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    if (!Array.isArray(rows)) return null;

                    const list = rows.map(r => ({
                        idIzin: r.id_izin,
                        id_izin: r.id_izin,
                        id: r.id_izin,
                        asatidzId: r.asatidz_id,
                        asatidz_id: r.asatidz_id,
                        namaAsatidz: r.nama_asatidz,
                        nama_asatidz: r.nama_asatidz,
                        tanggalMulai: r.tanggal_mulai,
                        tanggal_mulai: r.tanggal_mulai,
                        tanggalSelesai: r.tanggal_selesai,
                        tanggal_selesai: r.tanggal_selesai,
                        sesi: r.sesi,
                        kategori: r.kategori,
                        alasan: r.alasan,
                        badalId: r.badal_id,
                        badal_id: r.badal_id,
                        namaBadal: r.nama_badal,
                        nama_badal: r.nama_badal,
                        catatanBadal: r.catatan_badal || '',
                        catatan_badal: r.catatan_badal || '',
                        lampiranUrl: r.lampiran_url || '',
                        lampiran_url: r.lampiran_url || '',
                        status: r.status,
                        pengasuhApprovedBy: r.pengasuh_approved_by || '',
                        pengasuh_approved_by: r.pengasuh_approved_by || '',
                        pengasuhApprovedAt: r.pengasuh_approved_at || '',
                        pengasuh_approved_at: r.pengasuh_approved_at || '',
                        catatanPengasuh: r.catatan_pengasuh || '',
                        catatan_pengasuh: r.catatan_pengasuh || '',
                        createdAt: r.created_at,
                        created_at: r.created_at,
                        updatedAt: r.updated_at,
                        updated_at: r.updated_at
                    }));

                    return {
                        success: true,
                        status: "success",
                        data: list,
                        summary: {
                            total: list.length,
                            pending: list.filter(r => r.status === 'PENDING').length,
                            approved: list.filter(r => r.status === 'APPROVED').length,
                            rejected: list.filter(r => r.status === 'REJECTED').length
                        }
                    };
                }

                // ==================== MODUL 22: KEDISIPLINAN & TARBIYAH SANTRI ====================
                if (action === "getKedisiplinanMasterList") {
                    const res = await fetch(`${sbUrl}/rest/v1/kedisiplinan_master?select=*&order=urutan.asc`, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        success: true,
                        status: "success",
                        data: rows.map(r => ({
                            ruleId: r.rule_id,
                            kodePasal: r.kode_pasal || '',
                            namaPelanggaran: r.nama_pelanggaran,
                            kategori: r.kategori || 'RINGAN',
                            poinDefault: Number(r.poin_default) || 5,
                            rekomendasiTazir: r.rekomendasi_tazir || '',
                            status: r.status || 'AKTIF',
                            urutan: Number(r.urutan) || 1
                        }))
                    };
                }

                if (action === "getKedisiplinanLogs") {
                    let query = `${sbUrl}/rest/v1/kedisiplinan_logs?select=*&order=tanggal.desc,created_at.desc`;
                    if (params.studentId || params.student_id) {
                        query += `&student_id=eq.${encodeURIComponent(params.studentId || params.student_id)}`;
                    }
                    if (params.nis) {
                        query += `&nis=eq.${encodeURIComponent(params.nis)}`;
                    }
                    if (params.kategori && params.kategori !== 'SEMUA') {
                        query += `&kategori=eq.${encodeURIComponent(params.kategori)}`;
                    }
                    if (params.statusTazir && params.statusTazir !== 'SEMUA') {
                        query += `&status_tazir=eq.${encodeURIComponent(params.statusTazir)}`;
                    }
                    const res = await fetch(query, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();
                    return {
                        success: true,
                        status: "success",
                        data: rows.map(r => ({
                            recordId: r.record_id,
                            studentId: r.student_id,
                            studentName: r.student_name,
                            nis: r.nis,
                            gender: r.gender || 'L',
                            kamarAsrama: r.kamar_asrama || '',
                            ruleId: r.rule_id || '',
                            namaPelanggaran: r.nama_pelanggaran,
                            kategori: r.kategori,
                            poin: Number(r.poin) || 0,
                            tanggal: r.tanggal,
                            waktu: r.waktu || '',
                            lokasi: r.lokasi || '',
                            bentukTazir: r.bentuk_tazir || '',
                            kronologi: r.kronologi || '',
                            statusTazir: r.status_tazir || 'SEDANG_TAZIR',
                            tanggalTuntas: r.tanggal_tuntas || '',
                            pencatatId: r.pencatat_id || '',
                            namaPencatat: r.nama_pencatat || '',
                            catatanPengasuh: r.catatan_pengasuh || '',
                            notifWaliStatus: r.notif_wali_status || 'PENDING',
                            createdAt: r.created_at
                        }))
                    };
                }

                if (action === "getKedisiplinanStudentSummary") {
                    const nis = params.nis;
                    const studentId = params.studentId || params.student_id;
                    if (!nis && !studentId) return null;

                    let query = `${sbUrl}/rest/v1/kedisiplinan_logs?select=*&order=tanggal.desc`;
                    if (studentId) query += `&student_id=eq.${encodeURIComponent(studentId)}`;
                    else if (nis) query += `&nis=eq.${encodeURIComponent(nis)}`;

                    const res = await fetch(query, { headers });
                    if (!res.ok) return null;
                    const rows = await res.json();

                    let totalPoin = 0;
                    let activeTazirCount = 0;
                    rows.forEach(r => {
                        totalPoin += Number(r.poin) || 0;
                        if (r.status_tazir !== 'TUNTAS') activeTazirCount++;
                    });

                    let statusAdab = "TERPUJI";
                    if (totalPoin >= 100) statusAdab = "PEMANGGILAN_WALI";
                    else if (totalPoin >= 75) statusAdab = "PERLU_PERHATIAN";
                    else if (totalPoin >= 50) statusAdab = "PERINGATAN_SP1";
                    else if (totalPoin >= 30) statusAdab = "PEMBINAAN";

                    return {
                        success: true,
                        status: "success",
                        data: {
                            totalPoin,
                            activeTazirCount,
                            statusAdab,
                            logs: rows.map(r => ({
                                recordId: r.record_id,
                                namaPelanggaran: r.nama_pelanggaran,
                                kategori: r.kategori,
                                poin: Number(r.poin) || 0,
                                tanggal: r.tanggal,
                                bentukTazir: r.bentuk_tazir || '',
                                statusTazir: r.status_tazir,
                                tanggalTuntas: r.tanggal_tuntas || ''
                            }))
                        }
                    };
                }
            } catch (err) {
                console.warn("[SUPABASE FETCH ERROR]", action, err);
                return null;
            }

            return null;
        }

        async function apiGet(action, params = {}) {
            // 1. Akselerasi tercepat via Supabase Cloud DB
            try {
                const sbData = await fetchFromSupabase(action, params);
                if (sbData) return sbData;
            } catch (sbErr) {
                console.warn("[SUPABASE FAILOVER] Beralih ke Google Apps Script:", sbErr);
            }

            // 2. Fallback aman ke Google Apps Script
            const endpoint = getApiUrl();
            if (!endpoint) throw new Error("API URL belum dikonfigurasi.");

            const url = new URL(endpoint);
            url.searchParams.set("action", action);
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
            });

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: { "Accept": "application/json" }
            });

            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        }

        async function apiPost(action, payload = {}) {
            // Akselerasi Cepat via Supabase untuk Read Actions
            const fastReadActions = [
                'auth.admin.userList', 'admin.users.list', 'admin.userList', 'getUsers',
                'getStudents', 'student.list', 'auth.student.list',
                'getEmployees', 'employee.list', 'auth.employee.list',
                'getBanner', 'getKabar', 'getNotifikasi', 'getGaleri', 'getUnitKegiatan', 'getJadwalKegiatan', 'getPengaturan',
                'getTahfidzPresensi',
                'getTahfidzDashboard', 'tahfidz.dashboard', 'auth.tahfidz.dashboard',
                'getTahfidzStudentDetail', 'tahfidz.studentDetail', 'auth.tahfidz.studentDetail',
                'getTahfidzSesiList', 'getTahfidzSesi', 'tahfidz.sesiList',
                'getKeaktifanAsatidz', 'keaktifan.getAsatidz', 'auth.keaktifan.asatidz',
                'program.list',
                'getPPDB', 'checkStatus',
                'getIzinPerpulanganList', 'perpulangan.list', 'auth.perpulangan.list',
                'getIzinPerpulanganById', 'perpulangan.getById'
            ];
            if (fastReadActions.includes(action)) {
                try {
                    const sbData = await fetchFromSupabase(action, payload);
                    if (sbData) return sbData;
                } catch (sbErr) {
                    console.warn('[SUPABASE FAILOVER] apiPost beralih ke Apps Script:', sbErr);
                }
            }

            const endpoint = getApiUrl();
            if (!endpoint) throw new Error("API URL belum dikonfigurasi.");

            const adminToken = (typeof getAdminSessionToken === "function" ? getAdminSessionToken() : null) ||
                (typeof window !== "undefined" && typeof window.getAdminSessionToken === "function" ? window.getAdminSessionToken() : null) ||
                (typeof sessionStorage !== "undefined" && (sessionStorage.getItem("asnawiyyah_admin_token") || sessionStorage.getItem("asnawiyyah_pengasuh_token"))) ||
                (typeof localStorage !== "undefined" && (localStorage.getItem("asnawiyyah_admin_token") || localStorage.getItem("asnawiyyah_pengasuh_token"))) ||
                "";
            const bodyPayload = { action, ...payload };
            if (adminToken && !bodyPayload.token) {
                bodyPayload.token = adminToken;
            }

            // Jalankan sinkronisasi Supabase secara proaktif untuk write actions agar Cloud DB selalu termutakhirkan
            const isJadwalWrite = action === 'saveJadwalKegiatan' || action === 'toggleJadwalKegiatan' || action === 'deleteJadwalKegiatan';
            const isNewsUpdateOrDelete = action === 'updateBerita' || action === 'deleteBerita';
            const isNewNewsCreate = action === 'saveBerita';
            const isNewsWrite = isNewsUpdateOrDelete || isNewNewsCreate;
            const isNewsViewWrite = action === 'recordNewsView';
            const isAlumniWrite = action === 'alumni.create' || action === 'saveAlumniData' || action === 'alumni.delete';
            const isPPDBWrite = action === 'submitPendaftaran' || action === 'updateStatusPPDB' || action === 'savePPDB' || action === 'savePPDBStatus';
            const isSesiWrite = action === 'saveTahfidzSesi' || action === 'deleteTahfidzSesi';
            const isNewTahfidzLog = (action === 'saveTahfidzLog' || action === 'tahfidz.saveLog' || action === 'auth.tahfidz.saveLog') && !payload.logId && !payload.log_id;
            const isTahfidzWrite = [
                'saveTahfidzLog', 'tahfidz.saveLog', 'auth.tahfidz.saveLog',
                'deleteTahfidzLog', 'tahfidz.deleteLog',
                'saveTahfidzHalaqah', 'deleteTahfidzHalaqah',
                'saveTahfidzPresensi', 'saveTahfidzPlotting'
            ].includes(action);
            const isPerpulanganWrite = [
                'perpulangan.submit', 'submitPermohonanIzin', 'submitIzinPerpulangan',
                'perpulangan.approvePengurus', 'approveIzinPengurus',
                'perpulangan.approvePengasuh', 'approveIzinPengasuh',
                'perpulangan.reject', 'rejectIzin', 'rejectIzinPerpulangan',
                'perpulangan.gateCheck', 'gateCheckIzin',
                'perpulangan.delete', 'deleteIzinPerpulangan'
            ].includes(action);

            const isNotifikasiWrite = action === 'saveNotifikasi' || action === 'admin.saveNotifikasi' || action === 'deleteNotifikasi' || action === 'admin.deleteNotifikasi';
            const isSettingsWrite = action === 'savePengaturan';
            const isKedisiplinanWrite = ['saveKedisiplinanLog', 'updateStatusTazir', 'saveKedisiplinanRule', 'deleteKedisiplinanRule'].includes(action);

            // Catatan: Untuk pembuatan berita baru (saveBerita) atau setoran tahfidz tanpa logId,
            // tunggu respons resmi Google Apps Script agar ID di Supabase dijamin 100% identik dengan baris di Google Sheets.
            let supabaseWritePromise = null;
            if (isJadwalWrite || isNewsUpdateOrDelete || isNewsViewWrite || isAlumniWrite || isPPDBWrite || isSesiWrite || (isTahfidzWrite && !isNewTahfidzLog) || isPerpulanganWrite || isNotifikasiWrite || isSettingsWrite || isKedisiplinanWrite) {
                supabaseWritePromise = syncToSupabaseOnWrite(action, payload).catch(e => console.warn("[SUPABASE DUAL-WRITE WARN]", e));
            }

            let result = null;
            try {
                const response = await fetch(endpoint, {
                    method: "POST",
                    // text/plain menghindari CORS preflight OPTIONS pada Apps Script Web App.
                    headers: {
                        "Content-Type": "text/plain;charset=utf-8",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(bodyPayload)
                });

                if (response.ok) {
                    const text = await response.text();
                    try {
                        result = JSON.parse(text);
                    } catch (parseErr) {
                        console.warn("[APPS SCRIPT RESPONSE NOT JSON]", text.substring(0, 150));
                    }
                }
            } catch (netErr) {
                console.warn("[APPS SCRIPT POST FAILED]", netErr);
            }

            // Tunggu sinkronisasi Supabase selesai jika dipanggil sebelumnya
            if (supabaseWritePromise) {
                await supabaseWritePromise;
            }
            // Untuk berita (baik baru maupun perbarui), selalu sinkronkan ulang ke Supabase membawa data resmi (news_id, slug, & drive url resmi) dari Apps Script
            if (isNewsWrite && result && (result.success || result.status === "success")) {
                await syncToSupabaseOnWrite(action, payload, result).catch(e => console.warn("[DUAL-WRITE CATCH]", e));
            } else if (!supabaseWritePromise && result && (result.success || result.status === "success")) {
                await syncToSupabaseOnWrite(action, payload, result).catch(e => console.warn("[DUAL-WRITE CATCH]", e));
            }

            // Security Remediation (P1): Jangan palsukan status berhasil jika Apps Script gagal.
            // Transparansi status transaksi wajib dipertahankan agar tidak terjadi desinkronisasi data.
            if (!result || (result.status === "error" && !result.success)) {
                return result || {
                    success: false,
                    status: "error",
                    message: "Gagal menghubungkan ke backend server. Periksa koneksi internet Anda."
                };
            }

            return result || { success: true, status: "success" };
        }

        /**
         * Sinkronisasi Otomatis Dual-Write ke Supabase Cloud DB (<50ms)
         * Memastikan setiap perubahan data (Create, Update, Delete) di Spreadsheet
         * langsung tereplikasi secara instan ke Cloud PostgreSQL Supabase pada SEMUA modul.
         */
        async function syncToSupabaseOnWrite(action, payload = {}, response = {}) {
            // Security Remediation (P0/P1):
            // Mutasi langsung dari browser client via public anon key dinonaktifkan.
            // Seluruh hak INSERT/UPDATE/DELETE telah dicabut dari role anon di PostgreSQL RLS.
            // Mutasi resmi hanya dikelola via backend berotentikasi.
            return;
            
            const config = window.ASNAWIYYAH_CONFIG || {};
            const sbUrl = config.supabaseUrl;
            const sbKey = config.supabaseKey;
            if (!sbUrl || !sbKey) return;

            const headers = {
                'apikey': sbKey,
                'Authorization': `Bearer ${sbKey}`,
                'Content-Type': 'application/json',
                'Prefer': 'resolution=merge-duplicates,return=representation'
            };

            try {
                // ==================== 1. DATA SANTRI ====================
                if (action === 'saveStudent' || action === 'student.save') {
                    const studentId = (response && (response.studentId || response.student_id)) || payload.studentId || payload.student_id || ('STD_' + Date.now());
                    const genderVal = (payload.gender || '').toUpperCase();
                    const studentRow = {
                        student_id: studentId,
                        nis: String(payload.nis || '').trim(),
                        nik: payload.nik ? String(payload.nik).trim() : null,
                        name: String(payload.name || payload.nama || '').trim(),
                        gender: (genderVal === 'P' || genderVal === 'PUTRI' || genderVal === 'PEREMPUAN') ? 'P' : 'L',
                        birth_date: payload.birthDate || payload.birth_date || null,
                        photo_url: payload.photoUrl || payload.photo_url || null,
                        program: payload.program || 'Reguler',
                        kelas_sekolah: payload.kelas_sekolah || payload.kelasSekolah || payload.kelas || '',
                        status: ((payload.status || 'ACTIVE').toUpperCase() === 'AKTIF' || (payload.status || 'ACTIVE').toUpperCase() === 'ACTIVE') ? 'ACTIVE' : 'INACTIVE'
                    };
                    try {
                        const postRes = await fetch(`${sbUrl}/rest/v1/students?on_conflict=student_id`, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify(studentRow)
                        });
                        if (!postRes.ok) {
                            console.warn('[SUPABASE DUAL-WRITE] Upsert student failed (' + postRes.status + '), attempting PATCH fallback...');
                            const patchRes = await fetch(`${sbUrl}/rest/v1/students?student_id=eq.${encodeURIComponent(studentId)}`, {
                                method: 'PATCH',
                                headers,
                                body: JSON.stringify(studentRow)
                            });
                            if (!patchRes.ok && studentRow.nis) {
                                await fetch(`${sbUrl}/rest/v1/students?nis=eq.${encodeURIComponent(studentRow.nis)}`, {
                                    method: 'PATCH',
                                    headers,
                                    body: JSON.stringify(studentRow)
                                });
                            }
                        }
                    } catch (netErr) {
                        console.warn('[SUPABASE DUAL-WRITE EXCEPTION]', netErr);
                    }
                }
                else if (action === 'deleteStudent' || action === 'student.delete') {
                    const studentId = payload.studentId || payload.student_id;
                    if (studentId) {
                        await fetch(`${sbUrl}/rest/v1/students?student_id=eq.${encodeURIComponent(studentId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }

                // ==================== 2. DATA USER & WALI SANTRI ====================
                else if (action === 'auth.admin.userSave' || action === 'admin.users.save' || action === 'admin.userSave') {
                    const user = payload.user || payload;
                    const userId = (response && (response.userId || response.user_id)) || user.userId || user.user_id;
                    if (userId) {
                        const userRow = {
                            user_id: userId,
                            employee_id: user.employeeId || user.employee_id || null,
                            name: user.name || '',
                            email: user.email || null,
                            phone: user.phone || null,
                            role: user.role || 'WALI_SANTRI',
                            photo_url: user.photoUrl || user.photo_url || null,
                            status: user.status || 'ACTIVE'
                        };
                        await fetch(`${sbUrl}/rest/v1/users`, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify(userRow)
                        });

                        // Hubungkan santri jika peran adalah WALI_SANTRI dan terdapat studentNis
                        if (user.role === 'WALI_SANTRI' && user.studentNis) {
                            try {
                                const sRes = await fetch(`${sbUrl}/rest/v1/students?nis=eq.${encodeURIComponent(user.studentNis)}&select=student_id`, {
                                    headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                                });
                                if (sRes.ok) {
                                    const sRows = await sRes.json();
                                    if (sRows && sRows.length > 0) {
                                        const sId = sRows[0].student_id;
                                        const mapId = `MAP_${userId.replace(/[^a-zA-Z0-9]/g, '')}_${sId.replace(/[^a-zA-Z0-9]/g, '')}`;
                                        await fetch(`${sbUrl}/rest/v1/wali_santri_map`, {
                                            method: 'POST',
                                            headers,
                                            body: JSON.stringify({
                                                map_id: mapId,
                                                wali_id: userId,
                                                student_id: sId,
                                                relationship: user.relationship || 'Wali',
                                                status: 'ACTIVE'
                                            })
                                        });
                                    }
                                }
                            } catch (mapErr) {
                                console.warn('[WALI MAP SYNC WARN]', mapErr);
                            }
                        }
                    }
                }
                else if (action === 'auth.admin.userToggleStatus') {
                    const userId = payload.userId || payload.user_id;
                    const newStatus = payload.status;
                    if (userId && newStatus) {
                        await fetch(`${sbUrl}/rest/v1/users?user_id=eq.${encodeURIComponent(userId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus })
                        });
                    }
                }
                else if (action === 'auth.admin.userDelete' || action === 'admin.users.delete' || action === 'admin.userDelete') {
                    const userId = payload.userId || payload.user_id;
                    if (userId) {
                        // 1. Hapus relasi wali di wali_santri_map jika ada
                        await fetch(`${sbUrl}/rest/v1/wali_santri_map?wali_id=eq.${encodeURIComponent(userId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        }).catch(e => console.warn('[SB DELETE WALI MAP WARN]', e));

                        // 2. Hapus baris user di tabel users
                        await fetch(`${sbUrl}/rest/v1/users?user_id=eq.${encodeURIComponent(userId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        }).catch(e => console.warn('[SB DELETE USER WARN]', e));
                    }
                }

                // ==================== 3. DATA PEGAWAI / ASATIDZ ====================
                else if (action === 'saveEmployee' || action === 'employee.save') {
                    const employeeId = (response && (response.employeeId || response.employee_id)) || payload.employeeId || payload.employee_id || ('PEG_' + Date.now());
                    const empRow = {
                        employee_id: employeeId,
                        nama: payload.nama || payload.name || '',
                        nip: payload.nip || null,
                        gender: (payload.gender || 'L').toUpperCase().startsWith('P') ? 'P' : 'L',
                        jabatan: payload.jabatan || 'Asatidz',
                        spesialisasi: payload.spesialisasi || null,
                        telepon: payload.telepon || payload.phone || null,
                        email: payload.email || null,
                        status: payload.status || 'ACTIVE'
                    };
                    await fetch(`${sbUrl}/rest/v1/pegawai`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(empRow)
                    });

                    // Sinkronisasi otomatis ke akun login Users jika diminta atau pegawai memiliki email
                    const shouldSyncUser = payload.createAccount === true || payload.createAccount === 'true' || payload.syncUser === true;
                    if (shouldSyncUser && empRow.email) {
                        try {
                            let targetRole = payload.userRole || '';
                            if (!targetRole) {
                                const j = (empRow.jabatan || '').toLowerCase();
                                if (j.includes('bendahara') || j.includes('keuangan')) targetRole = 'BENDAHARA';
                                else if (j.includes('tu') || j.includes('tata usaha') || j.includes('administrasi')) targetRole = 'EDITOR';
                                else if (j.includes('musyrif') || j.includes('pembina') || j.includes('pengasuh')) targetRole = 'PENGASUH';
                                else if (j.includes('kepala') || j.includes('pimpinan')) targetRole = 'ADMIN';
                                else targetRole = 'ASATIDZ';
                            }

                            // Cek apakah akun user untuk pegawai ini sudah ada
                            const uCheck = await fetch(`${sbUrl}/rest/v1/users?or=(employee_id.eq.${encodeURIComponent(employeeId)},email.eq.${encodeURIComponent(empRow.email)})&select=user_id,role`, {
                                headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                            });
                            let existingUserId = null;
                            if (uCheck.ok) {
                                const existingRows = await uCheck.json();
                                if (existingRows && existingRows.length > 0) {
                                    existingUserId = existingRows[0].user_id;
                                    if (!payload.userRole && existingRows[0].role) {
                                        targetRole = existingRows[0].role;
                                    }
                                }
                            }

                            const finalUserId = existingUserId || ('USR_' + employeeId.replace(/[^a-zA-Z0-9]/g, ''));
                            const userStatus = (empRow.status === 'INACTIVE' || empRow.status === 'NONAKTIF' || empRow.status === 'CUTI') ? 'SUSPENDED' : 'ACTIVE';

                            const syncUserRow = {
                                user_id: finalUserId,
                                employee_id: employeeId,
                                name: empRow.nama,
                                email: empRow.email,
                                phone: empRow.telepon || null,
                                role: targetRole,
                                status: userStatus
                            };

                            await fetch(`${sbUrl}/rest/v1/users`, {
                                method: 'POST',
                                headers,
                                body: JSON.stringify(syncUserRow)
                            });
                        } catch (uSyncErr) {
                            console.warn('[USER SYNC FROM PEGAWAI WARN]', uSyncErr);
                        }
                    }
                }
                else if (action === 'deleteEmployee' || action === 'employee.delete') {
                    const employeeId = payload.employeeId || payload.employee_id;
                    if (employeeId) {
                        await fetch(`${sbUrl}/rest/v1/pegawai?employee_id=eq.${encodeURIComponent(employeeId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                        try {
                            await fetch(`${sbUrl}/rest/v1/users?employee_id=eq.${encodeURIComponent(employeeId)}`, {
                                method: 'PATCH',
                                headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                                body: JSON.stringify({ status: 'SUSPENDED' })
                            });
                        } catch (uDelErr) {
                            console.warn('[USER DEACTIVATE ON PEGAWAI DELETE WARN]', uDelErr);
                        }
                    }
                }

                // ==================== 4. TAHFIDZ (LOG SETORAN & HALAQAH) ====================
                else if (action === 'saveTahfidzLog') {
                    const padZ = (n) => String(n).padStart(2, '0');
                    const dNow = new Date();
                    const fallbackLogId = `TFZ-${dNow.getFullYear()}${padZ(dNow.getMonth() + 1)}${padZ(dNow.getDate())}-${padZ(dNow.getHours())}${padZ(dNow.getMinutes())}${padZ(dNow.getSeconds())}-${Math.floor(1000 + Math.random() * 9000)}`;
                    const logId = (response && (response.logId || response.log_id)) || payload.logId || payload.log_id || fallbackLogId;
                    const studentId = String(payload.studentId || payload.student_id || '').trim();
                    const studentName = String(payload.studentName || payload.student_name || payload.nama_santri || payload.name || 'Santri').trim();
                    const tipeVal = String(payload.tipe || 'ZIYADAH').trim().toUpperCase();
                    const statusVal = String(payload.statusSetoran || payload.status_setoran || 'LANJUT').trim().toUpperCase();
                    const juzVal = Math.min(30, Math.max(1, Number(payload.juz) || 30));
                    const halListVal = String(payload.halamanList || payload.halaman_list || payload.halaman || '1').trim();
                    const totHalVal = Number(payload.totalHalaman || payload.total_halaman) || 1;

                    const logRow = {
                        log_id: logId,
                        student_id: studentId || 'STD-000',
                        student_name: studentName,
                        nis: String(payload.nis || '').trim(),
                        gender: (payload.gender || 'L').toUpperCase().startsWith('P') ? 'P' : 'L',
                        tanggal: payload.tanggal || new Date().toISOString().split('T')[0],
                        sesi: payload.sesi || "Pagi (Ba'da Subuh)",
                        tipe: tipeVal,
                        juz: juzVal,
                        surah: payload.surah || `Juz ${juzVal}`,
                        halaman_list: halListVal,
                        total_halaman: totHalVal,
                        nilai: String(payload.nilai || 'MUMTAZ').toUpperCase(),
                        muhafiz: payload.muhafiz || 'Ustadz Pembina',
                        catatan: payload.catatan || '',
                        status_setoran: statusVal,
                        satuan: String(payload.satuan || 'HALAMAN').toUpperCase(),
                        ayat_mulai: (payload.ayatMulai !== undefined && payload.ayatMulai !== null && payload.ayatMulai !== '') ? Number(payload.ayatMulai) : null,
                        ayat_sampai: (payload.ayatSampai !== undefined && payload.ayatSampai !== null && payload.ayatSampai !== '') ? Number(payload.ayatSampai) : null,
                        created_at: new Date().toISOString()
                    };

                    try {
                        await fetch(`${sbUrl}/rest/v1/tahfidz_logs`, {
                            method: 'POST',
                            headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
                            body: JSON.stringify(logRow)
                        });
                    } catch (logErr) {
                        console.warn('[SUPABASE TAHFIDZ_LOGS INSERT WARN]', logErr);
                    }

                    // Auto-sync Capaian Santri di Supabase (tahfidz_capaian)
                    if (studentId) {
                        try {
                            const capaianPayload = {
                                student_id: studentId,
                                student_name: studentName,
                                status_terakhir: statusVal,
                                updated_at: new Date().toISOString()
                            };

                            if (payload.halaqahId || payload.halaqah_id) {
                                capaianPayload.halaqah_id = payload.halaqahId || payload.halaqah_id;
                            }
                            if (payload.namaHalaqah || payload.nama_halaqah) {
                                capaianPayload.nama_halaqah = payload.namaHalaqah || payload.nama_halaqah;
                            }
                            if (payload.muhafiz) {
                                capaianPayload.muhafiz_pembina = payload.muhafiz;
                            }

                            if (tipeVal === 'ZIYADAH') {
                                if (statusVal === 'LANJUT') {
                                    capaianPayload.juz_aktif = String(juzVal);
                                    capaianPayload.halaman_terakhir = halListVal;
                                }
                            } else if (tipeVal === 'MURAJAAH_SABQI' || tipeVal === 'SABQI') {
                                capaianPayload.sabqi_halaman = halListVal;
                            } else if (tipeVal === 'MURAJAAH_MANZIL' || tipeVal === 'MANZIL') {
                                capaianPayload.manzil_juz = String(juzVal);
                                capaianPayload.manzil_halaman = halListVal;
                            }

                            await fetch(`${sbUrl}/rest/v1/tahfidz_capaian`, {
                                method: 'POST',
                                headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
                                body: JSON.stringify(capaianPayload)
                            });
                        } catch (capErr) {
                            console.warn('[SUPABASE TAHFIDZ_CAPAIAN UPSERT WARN]', capErr);
                        }
                    }
                }
                else if (action === 'deleteTahfidzLog') {
                    const logId = payload.logId || payload.log_id;
                    if (logId) {
                        await fetch(`${sbUrl}/rest/v1/tahfidz_logs?log_id=eq.${encodeURIComponent(logId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
                else if (action === 'saveTahfidzHalaqah') {
                    const halaqahId = (response && (response.halaqahId || response.halaqah_id)) || payload.halaqahId || payload.halaqah_id || ('HLQ_' + Date.now());
                    const halaqahRow = {
                        halaqah_id: halaqahId,
                        muhafiz: payload.muhafiz || 'Ustadz Pembina',
                        target_kurikulum: payload.targetKurikulum || payload.target_kurikulum || 'Reguler',
                        student_ids: Array.isArray(payload.studentIds) ? payload.studentIds : (payload.studentIds ? [payload.studentIds] : []),
                        created_at: new Date().toISOString()
                    };
                    await fetch(`${sbUrl}/rest/v1/tahfidz_halaqah`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(halaqahRow)
                    });
                }
                else if (action === 'deleteTahfidzHalaqah') {
                    const halaqahId = payload.halaqahId || payload.halaqah_id;
                    if (halaqahId) {
                        await fetch(`${sbUrl}/rest/v1/tahfidz_halaqah?halaqah_id=eq.${encodeURIComponent(halaqahId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
                else if (action === 'saveTahfidzPlotting') {
                    const halaqahId = payload.halaqahId || payload.halaqah_id;
                    const rawList = payload.studentIds || payload.student_ids || [];
                    const studentIds = Array.isArray(rawList) 
                        ? rawList.map(s => String(s).trim()).filter(Boolean) 
                        : (typeof rawList === 'string' ? rawList.split(',').map(s => s.trim()).filter(Boolean) : []);
                    if (halaqahId) {
                        await fetch(`${sbUrl}/rest/v1/tahfidz_halaqah?halaqah_id=eq.${encodeURIComponent(halaqahId)}`, {
                            method: 'PATCH',
                            headers,
                            body: JSON.stringify({
                                student_ids: studentIds
                            })
                        });
                    }
                }
                else if (action === 'saveTahfidzPresensi' || action === 'tahfidz.savePresensi' || action === 'auth.tahfidz.savePresensi') {
                    const p = payload.payload || payload.data || payload;
                    const tanggal = p.tanggal || new Date().toISOString().split('T')[0];
                    const sesi = p.sesi || "Pagi (Ba'da Subuh)";
                    const halaqahId = p.halaqahId || p.halaqah_id || '';
                    const namaHalaqah = p.namaHalaqah || p.nama_halaqah || '';
                    const muhafiz = p.muhafiz || '';
                    const rawRecords = Array.isArray(p.records) ? p.records : [];

                    for (const item of rawRecords) {
                        const sId = String(item.studentId || item.student_id || item.nis || '').trim();
                        const nis = String(item.nis || sId).trim();
                        const sName = String(item.studentName || item.student_name || item.name || '').trim();
                        const status = String(item.status || 'HADIR').toUpperCase().trim();
                        const ket = String(item.keterangan || '').trim();
                        const itemHalId = String(item.halaqahId || item.halaqah_id || halaqahId).trim();
                        const itemHalName = String(item.namaHalaqah || item.nama_halaqah || namaHalaqah).trim();

                        if (status === 'HADIR') {
                            // Exception-based: bersihkan baris udzur di Supabase jika santri berstatus Hadir
                            await fetch(`${sbUrl}/rest/v1/tahfidz_presensi?tanggal=eq.${encodeURIComponent(tanggal)}&sesi=eq.${encodeURIComponent(sesi)}&student_id=eq.${encodeURIComponent(sId)}`, {
                                method: 'DELETE',
                                headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                            });
                        } else {
                            // Catat santri berhalangan (Sakit, Izin, Pulang) ke Supabase PostgreSQL
                            const presensiId = item.presensiId || item.presensi_id || ('PRS_' + tanggal.replace(/-/g, '') + '_' + sId.replace(/[^a-zA-Z0-9]/g, ''));
                            const presRow = {
                                presensi_id: presensiId,
                                tanggal: tanggal,
                                sesi: sesi,
                                halaqah_id: itemHalId,
                                nama_halaqah: itemHalName,
                                student_id: sId,
                                nis: nis,
                                student_name: sName,
                                status: status,
                                keterangan: ket,
                                muhafiz: muhafiz,
                                updated_at: new Date().toISOString()
                            };
                            await fetch(`${sbUrl}/rest/v1/tahfidz_presensi`, {
                                method: 'POST',
                                headers,
                                body: JSON.stringify(presRow)
                            });
                        }
                    }
                }
                else if (action === 'saveTahfidzSesi') {
                    const s = payload.payload || payload.data || payload;
                    const sesiId = s.sesiId || s.sesi_id || s.id || ('SESI-' + Date.now());
                    const jamMulai = (s.jamMulai || s.jam_mulai || '05:00').substring(0, 5);
                    const jamSelesai = (s.jamSelesai || s.jam_selesai || '06:00').substring(0, 5);
                    const rawHari = s.hariList || s.hari || [];
                    const hariList = Array.isArray(rawHari) ? rawHari : (typeof rawHari === 'string' ? rawHari.split(',').map(x => x.trim()).filter(Boolean) : []);
                    const sesiRow = {
                        sesi_id: sesiId,
                        nama_sesi: s.namaSesi || s.nama_sesi || s.nama || 'Sesi',
                        jenis_sesi: s.jenisSesi || s.jenis_sesi || s.jenis || 'Ziyadah',
                        jam_mulai: jamMulai,
                        jam_selesai: jamSelesai,
                        hari_list: hariList,
                        status: s.status || 'Aktif Digunakan'
                    };
                    await fetch(`${sbUrl}/rest/v1/tahfidz_jadwal_sesi`, {
                        method: 'POST',
                        headers: {
                            ...headers,
                            'Prefer': 'resolution=merge-duplicates'
                        },
                        body: JSON.stringify(sesiRow)
                    });
                }
                else if (action === 'deleteTahfidzSesi') {
                    const sesiId = payload.sesiId || payload.sesi_id || payload.id;
                    if (sesiId) {
                        await fetch(`${sbUrl}/rest/v1/tahfidz_jadwal_sesi?sesi_id=eq.${encodeURIComponent(sesiId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
                else if (action === 'saveTahfidzCurriculum') {
                    const rowSetting = {
                        key: payload.key || 'TAHFIDZ_CURRICULUM_PROGRAMS',
                        value: typeof payload.value === 'string' ? payload.value : JSON.stringify(payload.value || {}),
                        keterangan: payload.keterangan || 'Konfigurasi kurikulum tahfidz',
                        updated_at: new Date().toISOString()
                    };
                    try {
                        await fetch(`${sbUrl}/rest/v1/pengaturan?on_conflict=key`, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify(rowSetting)
                        });
                    } catch (curErr) {
                        console.warn('[SUPABASE TAHFIDZ CURRICULUM SYNC WARN]', curErr);
                    }
                }
                else if (action === 'savePengaturan') {
                    const d = payload.payload || payload.data || payload;
                    const keys = ['sejarah', 'visi_misi', 'struktur_kepengurusan', 'video_highlight', 'link_instagram', 'link_youtube', 'link_facebook'];
                    for (const k of keys) {
                        if (d[k] !== undefined) {
                            const val = typeof d[k] === 'object' ? JSON.stringify(d[k]) : String(d[k]);
                            try {
                                await fetch(`${sbUrl}/rest/v1/pengaturan?on_conflict=key`, {
                                    method: 'POST',
                                    headers: {
                                        ...headers,
                                        'Prefer': 'resolution=merge-duplicates'
                                    },
                                    body: JSON.stringify({
                                        key: k,
                                        value: val,
                                        updated_at: new Date().toISOString()
                                    })
                                });
                            } catch (pErr) {
                                console.warn('[SUPABASE PENGATURAN SYNC WARN]', k, pErr);
                            }
                        }
                    }
                }

                // ==================== 5. BERITA & KABAR PESANTREN ====================
                else if (action === 'saveBerita' || action === 'updateBerita') {
                    const d = payload.data || payload;
                    const respData = (response && response.data) || {};
                    const newsId = (response && (response.newsId || response.news_id)) || respData.news_id || respData.newsId || d.news_id || d.id || ('NWS_' + Date.now());
                    const slugVal = (response && response.slug) || respData.slug || d.slug || (d.judul ? d.judul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : ('berita-' + Date.now()));
                    
                    let fileBase64 = '';
                    if (d.file) {
                        if (typeof d.file === 'string' && d.file.length > 50) {
                            fileBase64 = d.file.startsWith('data:') ? d.file : `data:image/webp;base64,${d.file}`;
                        } else if (d.file && typeof d.file === 'object' && d.file.base64) {
                            fileBase64 = `data:${d.file.mimeType || 'image/webp'};base64,${d.file.base64}`;
                        }
                    }

                    let imgUrl = (response && (response.url || response.gambar_url || response.fileUrl)) || respData.url || fileBase64 || d.gambar || d.gambar_url || d.gambarLama || '';

                    // Normalisasi Google Drive link jika ada
                    if (imgUrl && (imgUrl.includes('drive.google.com') || imgUrl.includes('googleusercontent.com') || imgUrl.includes('docs.google.com'))) {
                        const driveMatch = imgUrl.match(/(?:id=|d\/|open\?id=)([a-zA-Z0-9_-]{25,})/);
                        if (driveMatch && driveMatch[1]) {
                            imgUrl = `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
                        }
                    }
                    
                    if (!imgUrl || imgUrl.includes('photo-1584286595398-a59f21d313f5')) {
                        imgUrl = 'https://images.unsplash.com/photo-1585036156171-384164a8c675?q=80&w=1200&auto=format&fit=crop';
                    }

                    // Format tanggal seragam dengan Google Sheets (DD/MM/YYYY HH:mm:ss)
                    let tglVal = (response && response.tanggal) || respData.tanggal || d.tanggal;
                    if (!tglVal) {
                        const now = new Date();
                        const pad = n => String(n).padStart(2, '0');
                        tglVal = `${pad(now.getDate())}/${pad(now.getMonth()+1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
                    }

                    const isUpdate = action === 'updateBerita' || Boolean(d.news_id);
                    const newsRow = {
                        news_id: newsId,
                        slug: slugVal,
                        tanggal: tglVal,
                        judul: d.judul || 'Kabar Pesantren',
                        kategori: d.kategori || 'Kabar',
                        ringkasan: d.ringkasan || null,
                        isi: d.isi || '<p></p>',
                        gambar_url: imgUrl,
                        foto_url: imgUrl,
                        penulis: d.penulis || 'Admin',
                        status: d.status || 'Publish'
                    };

                    if (isUpdate) {
                        // Jangan sertakan kolom 'views' saat update agar views yang sudah berjalan tidak ter-reset ke 0!
                        if (typeof d.views !== 'undefined' && Number(d.views) > 0) {
                            try {
                                const curRes = await fetch(`${sbUrl}/rest/v1/berita?news_id=eq.${encodeURIComponent(newsId)}&select=views&limit=1`, {
                                    headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                                });
                                if (curRes.ok) {
                                    const cRows = await curRes.json();
                                    const currentDbViews = (cRows && cRows[0] && Number(cRows[0].views)) || 0;
                                    newsRow.views = Math.max(currentDbViews, Number(d.views) || 0);
                                }
                            } catch(e) {}
                        }

                        await fetch(`${sbUrl}/rest/v1/berita?news_id=eq.${encodeURIComponent(newsId)}`, {
                            method: 'PATCH',
                            headers: {
                                'apikey': sbKey,
                                'Authorization': `Bearer ${sbKey}`,
                                'Content-Type': 'application/json',
                                'Prefer': 'return=representation'
                            },
                            body: JSON.stringify(newsRow)
                        });
                    } else {
                        newsRow.views = 0;
                        newsRow.created_at = new Date().toISOString();
                        await fetch(`${sbUrl}/rest/v1/berita`, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify(newsRow)
                        });
                    }
                }
                else if (action === 'deleteBerita') {
                    const newsId = (payload.data && (payload.data.news_id || payload.data.id)) || payload.news_id || payload.id;
                    if (newsId) {
                        await fetch(`${sbUrl}/rest/v1/berita?news_id=eq.${encodeURIComponent(newsId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
                else if (action === 'recordNewsView') {
                    const newsId = (payload.data && (payload.data.news_id || payload.data.id)) || payload.news_id || payload.id;
                    const slug = (payload.data && payload.data.slug) || payload.slug;
                    if (newsId || slug) {
                        try {
                            const filter = newsId ? `news_id=eq.${encodeURIComponent(newsId)}` : `slug=eq.${encodeURIComponent(slug)}`;
                            const gRes = await fetch(`${sbUrl}/rest/v1/berita?${filter}&select=news_id,views&limit=1`, {
                                headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                            });
                            if (gRes.ok) {
                                let rows = await gRes.json();
                                if (!rows || rows.length === 0) {
                                    const judulVal = (payload.data && payload.data.judul) || payload.judul;
                                    if (judulVal) {
                                        const jRes = await fetch(`${sbUrl}/rest/v1/berita?judul=eq.${encodeURIComponent(judulVal)}&select=news_id,views&limit=1`, {
                                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                                        });
                                        if (jRes.ok) rows = await jRes.json();
                                    }
                                }
                                if (rows && rows.length > 0) {
                                    const clientV = Number(payload.views || (payload.data && payload.data.views) || 0);
                                    const currentV = Number(rows[0].views) || 0;
                                    const targetV = Math.max(currentV + 1, clientV);
                                    await fetch(`${sbUrl}/rest/v1/berita?news_id=eq.${encodeURIComponent(rows[0].news_id)}`, {
                                        method: 'PATCH',
                                        headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ views: targetV })
                                    });
                                }
                            }
                        } catch (errView) {
                            console.warn('[SUPABASE RECORD VIEW SYNC WARN]', errView);
                        }
                    }
                }

                // ==================== 6. BANNER SLIDER ====================
                else if (action === 'saveBanner') {
                    const bannerId = (response && (response.id || response.id_banner)) || payload.id || payload.id_banner || ('BNR_' + Date.now());
                    const imgUrl = (response && (response.url || response.gambar_url || response.fileUrl)) || payload.gambar || payload.gambarUrl || payload.gambarLama || 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=1200&auto=format&fit=crop';
                    const bannerRow = {
                        id_banner: bannerId,
                        nama_banner: payload.nama || payload.nama_banner || 'Banner Asnawiyyah',
                        gambar_url: imgUrl,
                        tipe_aksi: payload.tipeAksi || payload.tipe_aksi || 'tab',
                        target_aksi: payload.targetAksi || payload.target_aksi || 'ppdb',
                        urutan: Number(payload.urutan) || 1,
                        status: payload.status || 'Aktif'
                    };
                    await fetch(`${sbUrl}/rest/v1/banner`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(bannerRow)
                    });
                }
                else if (action === 'toggleBanner') {
                    const bId = payload.bannerId || payload.id || payload.id_banner;
                    const newStatus = payload.newStatus || payload.status;
                    if (bId && newStatus) {
                        await fetch(`${sbUrl}/rest/v1/banner?id_banner=eq.${encodeURIComponent(bId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus })
                        });
                    }
                }
                else if (action === 'deleteBanner') {
                    const bId = payload.bannerId || payload.id || payload.id_banner;
                    if (bId) {
                        await fetch(`${sbUrl}/rest/v1/banner?id_banner=eq.${encodeURIComponent(bId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }

                // ==================== 7. WARTA & NOTIFIKASI ====================
                else if (action === 'saveNotifikasi' || action === 'admin.saveNotifikasi') {
                    const d = payload.data || payload;
                    const notifId = (response && (response.id || response.notifId)) || d.id || ('NOTIF_' + Date.now());
                    const imgUrl = (response && (response.url || response.gambar_url || response.fileUrl)) || d.gambar || d.gambar_url || d.gambarLama || null;
                    const statusVal = d.status || 'Aktif';
                    const isPopupVal = Boolean(d.is_popup === true || d.is_popup === 1 || String(d.is_popup) === "1" || String(d.is_popup).toLowerCase() === "true" || d.isPopup === true || d.isPopup === 1 || String(d.isPopup) === "1" || String(d.isPopup).toLowerCase() === "true");

                    const notifRow = {
                        id: notifId,
                        judul: d.judul || 'Warta Pengumuman',
                        kategori: d.kategori || 'Pengumuman',
                        tanggal: d.tanggal || new Date().toISOString().split('T')[0],
                        ringkasan: d.ringkasan || null,
                        isi: d.isi || '',
                        gambar_url: imgUrl,
                        is_popup: isPopupVal,
                        status: statusVal
                    };

                    // Utamakan PATCH jika record sudah ada untuk update instan
                    let patched = false;
                    if (d.id) {
                        try {
                            const pRes = await fetch(`${sbUrl}/rest/v1/notifikasi?id=eq.${encodeURIComponent(notifId)}`, {
                                method: 'PATCH',
                                headers: {
                                    'apikey': sbKey,
                                    'Authorization': `Bearer ${sbKey}`,
                                    'Content-Type': 'application/json',
                                    'Prefer': 'return=representation'
                                },
                                body: JSON.stringify(notifRow)
                            });
                            if (pRes.ok) {
                                const pJson = await pRes.json().catch(() => []);
                                if (Array.isArray(pJson) && pJson.length > 0) {
                                    patched = true;
                                }
                            }
                        } catch (pErr) {
                            console.warn('[SB NOTIF PATCH WARN]', pErr);
                        }
                    }

                    if (!patched) {
                        notifRow.created_at = new Date().toISOString();
                        await fetch(`${sbUrl}/rest/v1/notifikasi`, {
                            method: 'POST',
                            headers: {
                                ...headers,
                                'Prefer': 'resolution=merge-duplicates,return=representation'
                            },
                            body: JSON.stringify(notifRow)
                        }).catch(e => console.warn('[SB NOTIF POST WARN]', e));
                    }

                    // Bersihkan cache notifikasi di browser agar data terbaru selalu termuat
                    try {
                        if (typeof localStorage !== 'undefined') localStorage.removeItem('asn_cached_notifikasi');
                    } catch (e) {}
                }
                else if (action === 'deleteNotifikasi' || action === 'admin.deleteNotifikasi') {
                    const notifId = payload.id || (payload.data && payload.data.id) || payload.notifId || (payload.data && payload.data.notifId);
                    if (notifId) {
                        await fetch(`${sbUrl}/rest/v1/notifikasi?id=eq.${encodeURIComponent(notifId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        }).catch(e => console.warn('[SB NOTIF DELETE WARN]', e));
                    }
                    try {
                        if (typeof localStorage !== 'undefined') localStorage.removeItem('asn_cached_notifikasi');
                    } catch (e) {}
                }

                // ==================== 8. GALERI FOTO ====================
                else if (action === 'saveGaleri') {
                    const galeriId = (response && (response.id || response.id_galeri)) || payload.id || payload.id_galeri || ('GLR_' + Date.now());
                    const imgUrl = (response && (response.url || response.gambar_url || response.fileUrl)) || payload.gambar || payload.gambarUrl || payload.gambarLama || 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=800&auto=format&fit=crop';
                    const galeriRow = {
                        id_galeri: galeriId,
                        judul: payload.judul || 'Foto Galeri',
                        kategori: payload.kategori || 'Kegiatan Santri',
                        keterangan: payload.keterangan || null,
                        gambar_url: imgUrl,
                        status: payload.status || 'Aktif',
                        timestamp: new Date().toISOString()
                    };
                    await fetch(`${sbUrl}/rest/v1/galeri`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(galeriRow)
                    });
                }
                else if (action === 'toggleGaleri') {
                    const gId = payload.galeriId || payload.id || payload.id_galeri;
                    const newStatus = payload.newStatus || payload.status;
                    if (gId && newStatus) {
                        await fetch(`${sbUrl}/rest/v1/galeri?id_galeri=eq.${encodeURIComponent(gId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus })
                        });
                    }
                }
                else if (action === 'deleteGaleri') {
                    const gId = payload.galeriId || payload.id || payload.id_galeri;
                    if (gId) {
                        await fetch(`${sbUrl}/rest/v1/galeri?id_galeri=eq.${encodeURIComponent(gId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }

                // ==================== 9. UNIT KEGIATAN SANTRI (UKS) ====================
                else if (action === 'saveUnitKegiatan') {
                    const uksId = (response && (response.id || response.id_kegiatan)) || payload.id || payload.id_kegiatan || ('UKS_' + Date.now());
                    const imgUrl = (response && (response.url || response.gambar_url || response.fileUrl)) || payload.gambar || payload.gambarUrl || payload.gambarLama || 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=800&auto=format&fit=crop';
                    const uksRow = {
                        id_kegiatan: uksId,
                        nama: payload.nama || 'Unit Kegiatan Santri',
                        kategori: payload.kategori || 'Ekstrakurikuler',
                        jadwal: payload.jadwal || '-',
                        deskripsi: payload.deskripsi || '',
                        gambar_url: imgUrl,
                        urutan: Number(payload.urutan) || 1,
                        status: payload.status || 'Aktif',
                        timestamp: new Date().toISOString()
                    };
                    await fetch(`${sbUrl}/rest/v1/unit_kegiatan`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(uksRow)
                    });
                }
                else if (action === 'toggleUnitKegiatan') {
                    const uId = payload.id || payload.id_kegiatan;
                    const newStatus = payload.newStatus || payload.status;
                    if (uId && newStatus) {
                        await fetch(`${sbUrl}/rest/v1/unit_kegiatan?id_kegiatan=eq.${encodeURIComponent(uId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus })
                        });
                    }
                }
                else if (action === 'deleteUnitKegiatan') {
                    const uId = payload.id || payload.id_kegiatan;
                    if (uId) {
                        await fetch(`${sbUrl}/rest/v1/unit_kegiatan?id_kegiatan=eq.${encodeURIComponent(uId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
                else if (action === 'saveJadwalKegiatan') {
                    const jId = payload.id || (response && response.id) || ('JDW_' + Date.now());
                    const jRow = {
                        id: jId,
                        tipe: (payload.tipe || 'harian').toLowerCase(),
                        waktu: payload.waktu || '',
                        kegiatan: payload.kegiatan || payload.nama || '',
                        deskripsi: payload.deskripsi || '',
                        badge: payload.badge || '',
                        urutan: Number(payload.urutan) || 1,
                        status: payload.status || 'Aktif',
                        timestamp: new Date().toISOString()
                    };
                    const sbRes = await fetch(`${sbUrl}/rest/v1/jadwal_kegiatan`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(jRow)
                    });
                    if (!sbRes.ok) {
                        const errTxt = await sbRes.text();
                        console.warn('[SUPABASE JADWAL SAVE ERROR]', sbRes.status, errTxt);
                    }
                }
                else if (action === 'toggleJadwalKegiatan') {
                    const jId = payload.id;
                    const newStatus = payload.newStatus || payload.status;
                    if (jId && newStatus) {
                        await fetch(`${sbUrl}/rest/v1/jadwal_kegiatan?id=eq.${encodeURIComponent(jId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus })
                        });
                    }
                }
                else if (action === 'deleteJadwalKegiatan') {
                    const jId = payload.id;
                    if (jId) {
                        await fetch(`${sbUrl}/rest/v1/jadwal_kegiatan?id=eq.${encodeURIComponent(jId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }

                // ==================== 10. PENGATURAN WEBSITE & PROFIL ====================
                else if (action === 'savePengaturan') {
                    const ignoreKeys = ['token', 'action', 'apiKey', 'adminToken'];
                    const promises = [];
                    for (const [k, v] of Object.entries(payload)) {
                        if (!ignoreKeys.includes(k) && v !== undefined) {
                            const valStr = (typeof v === 'object') ? JSON.stringify(v) : String(v);
                            promises.push(
                                fetch(`${sbUrl}/rest/v1/pengaturan`, {
                                    method: 'POST',
                                    headers,
                                    body: JSON.stringify({
                                        key: k,
                                        value: valStr,
                                        update_terakhir: new Date().toISOString()
                                    })
                                })
                            );
                        }
                    }
                    if (promises.length > 0) await Promise.all(promises);
                }

                // ==================== 11. PROGRAM PESANTREN (CMS) ====================
                else if (action === 'program.create' || action === 'program.update') {
                    const p = payload.payload || payload;
                    if (p && p.id) {
                        const progRow = {
                            id: p.id,
                            name: p.name || '',
                            badge: p.badge || null,
                            image: p.image || null,
                            description: p.description || null,
                            highlights_json: p.highlights ? JSON.stringify(p.highlights) : null,
                            detail_json: p.detail ? JSON.stringify(p.detail) : null,
                            version: Number(p.version) || 1,
                            updated_at: new Date().toISOString()
                        };
                        await fetch(`${sbUrl}/rest/v1/programs`, {
                            method: 'POST',
                            headers,
                            body: JSON.stringify(progRow)
                        });
                    }
                }
                else if (action === 'program.publish') {
                    const pId = payload.id;
                    if (pId) {
                        await fetch(`${sbUrl}/rest/v1/programs?id=eq.${encodeURIComponent(pId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'published', published_at: new Date().toISOString() })
                        });
                    }
                }
                else if (action === 'program.unpublish') {
                    const pId = payload.id;
                    if (pId) {
                        await fetch(`${sbUrl}/rest/v1/programs?id=eq.${encodeURIComponent(pId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'draft' })
                        });
                    }
                }
                else if (action === 'program.archive') {
                    const pId = payload.id;
                    if (pId) {
                        await fetch(`${sbUrl}/rest/v1/programs?id=eq.${encodeURIComponent(pId)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'archived' })
                        });
                    }
                }
                else if (action === 'program.delete') {
                    const pId = payload.id;
                    if (pId) {
                        await fetch(`${sbUrl}/rest/v1/programs?id=eq.${encodeURIComponent(pId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }

                // ==================== 12. ALUMNI ====================
                else if (action === 'alumni.create' || action === 'saveAlumniData') {
                    const d = payload.data || payload;
                    let photoUrl = (response && (response.fotoUrl || response.photoUrl || response.foto || response.url)) || d.foto || d.photoUrl || null;
                    if (photoUrl && photoUrl.includes('drive.google.com')) {
                        const idMatch = photoUrl.match(/id=([a-zA-Z0-9_-]+)/) || photoUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                        if (idMatch && idMatch[1]) {
                            photoUrl = `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
                        }
                    }
                    const alumniRow = {
                        id: (response && response.id) || d.id || ('ALM_' + Date.now()),
                        timestamp: new Date().toLocaleString('id-ID'),
                        nama_lengkap: d.nama_lengkap || d.nama || '',
                        jenis_kelamin: d.jenis_kelamin || d.jk || 'Laki-laki',
                        no_whatsapp: d.no_whatsapp || d.wa || d.telepon || '',
                        media_sosial: d.media_sosial || d.medsos || null,
                        tahun_masuk: String(d.tahun_masuk || d.masuk || ''),
                        tahun_lulus: String(d.tahun_lulus || d.lulus || ''),
                        program_terakhir: d.program_terakhir || d.program || 'Tahfidz Dewasa Putra',
                        kesibukan: d.kesibukan || '-',
                        instansi_perusahaan: d.instansi_perusahaan || d.instansi || null,
                        kesan_pesan: d.kesan_pesan || d.kesan || null,
                        provinsi: d.provinsi || null,
                        kabupaten: d.kabupaten || null,
                        kecamatan: d.kecamatan || null,
                        desa_kelurahan: d.desa_kelurahan || d.desa || null,
                        alamat_lengkap: d.alamat_lengkap || d.alamat || null,
                        latitude: String(d.latitude || d.lat || ''),
                        longitude: String(d.longitude || d.lng || ''),
                        foto: photoUrl,
                        izin_publikasi: d.izin_publikasi || d.izin || 'Ya'
                    };
                    await fetch(`${sbUrl}/rest/v1/alumni`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(alumniRow)
                    });
                }
                else if (action === 'alumni.delete') {
                    const alumniId = payload.id || (payload.data && payload.data.id);
                    if (alumniId) {
                        await fetch(`${sbUrl}/rest/v1/alumni?id=eq.${encodeURIComponent(alumniId)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }

                // ==================== 13. PENDAFTARAN PPDB ====================
                else if (action === 'submitPendaftaran') {
                    const p = payload.payload || payload.data || payload;
                    const pRow = {
                        id: (response && (response.id || response.pendaftarId)) || ('PPDB_' + Date.now()),
                        nama: p.nama || '',
                        nisn: String(p.nisn || '').trim(),
                        wali: p.wali || '',
                        no_wa: p.whatsapp || p.no_wa || null,
                        program: p.program || '',
                        status: 'Pending',
                        timestamp: new Date().toLocaleString('id-ID'),
                        created_at: new Date().toISOString()
                    };
                    await fetch(`${sbUrl}/rest/v1/pendaftar`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(pRow)
                    });
                }
                else if (action === 'updateStatusPPDB' || action === 'savePPDBStatus' || action === 'savePPDB') {
                    const nisn = payload.nisn;
                    const newStatus = payload.status || payload.newStatus;
                    if (nisn && newStatus) {
                        await fetch(`${sbUrl}/rest/v1/pendaftar?nisn=eq.${encodeURIComponent(nisn)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: newStatus })
                        });
                    }
                }

                // ==================== 14. ROLE PERMISSIONS & MATRIX RBAC ====================
                else if (action === 'auth.admin.saveRolePermissions' || action === 'admin.saveRolePermissions' || action === 'saveRolePermissions') {
                    const roleKey = String(payload.roleKey || payload.role_key || '').trim().toUpperCase();
                    if (roleKey) {
                        const perms = Array.isArray(payload.permissions) ? payload.permissions : (Array.isArray(payload.active_permissions_json) ? payload.active_permissions_json : []);
                        const countActive = perms.includes('*') ? 28 : perms.length;
                        const roleDef = (window.ROLE_DEFINITIONS && window.ROLE_DEFINITIONS[roleKey]) || {};
                        const roleName = roleDef.name || roleKey;
                        const actorEmail = (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.email) || 'ADMIN_USER';

                        const row = {
                            role_key: roleKey,
                            role_name: roleName,
                            total_active: countActive,
                            active_permissions_json: perms,
                            updated_at: new Date().toISOString(),
                            updated_by: actorEmail
                        };

                        await fetch(`${sbUrl}/rest/v1/roles_permissions?role_key=eq.${encodeURIComponent(roleKey)}`, {
                            method: 'PATCH',
                            headers,
                            body: JSON.stringify(row)
                        });
                    }
                }

                // ==================== 15. IZIN PERPULANGAN SANTRI (MODUL 20) ====================
                else if (action === 'perpulangan.submit' || action === 'submitPermohonanIzin' || action === 'submitIzinPerpulangan') {
                    const d = payload.payload || payload.data || payload;
                    const idIzin = (response && (response.idIzin || response.id_izin || (response.data && response.data.idIzin))) || d.idIzin || d.id_izin || ('IZN-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000));
                    const nowIso = new Date().toISOString();
                    const row = {
                        id_izin: idIzin,
                        student_id: String(d.studentId || d.student_id || '').trim(),
                        student_nis: String(d.studentNis || d.student_nis || d.nis || '').trim(),
                        student_name: String(d.studentName || d.student_name || d.nama || '').trim(),
                        wali_id: String(d.waliId || d.wali_id || (window.ASNIdentity && window.ASNIdentity.currentUser && (window.ASNIdentity.currentUser.userId || window.ASNIdentity.currentUser.id)) || 'WALI_USER').trim(),
                        wali_name: String(d.waliName || d.wali_name || '').trim(),
                        wali_phone: String(d.waliPhone || d.wali_phone || '').trim(),
                        kategori: String(d.kategori || 'Pulang ke Rumah / Libur Terjadwal').trim(),
                        alasan: String(d.alasan || '').trim(),
                        penjemput_nama: String(d.penjemputNama || d.penjemput_nama || d.waliName || '').trim(),
                        penjemput_hubungan: String(d.penjemputHubungan || d.penjemput_hubungan || 'Orang Tua').trim(),
                        penjemput_kontak: String(d.penjemputKontak || d.penjemput_kontak || d.waliPhone || '').trim(),
                        tgl_mulai: String(d.tglMulai || d.tgl_mulai || '').trim(),
                        jam_mulai: String(d.jamMulai || d.jam_mulai || '08:00').trim(),
                        tgl_kembali: String(d.tglKembali || d.tgl_kembali || '').trim(),
                        jam_kembali: String(d.jamKembali || d.jam_kembali || '17:00').trim(),
                        status: 'MENUNGGU_PENGURUS',
                        created_at: nowIso,
                        updated_at: nowIso
                    };
                    // Resolusi Otomatis Nama Santri & NIS jika diajukan manual tanpa memilih dari list
                    if ((!row.student_nis || !row.student_id) && row.student_name) {
                        try {
                            const cachedStudents = window.adminStudentsData || 
                                (localStorage.getItem('ASNAWIYYAH_STUDENTS_CACHE') ? JSON.parse(localStorage.getItem('ASNAWIYYAH_STUDENTS_CACHE')) : null);
                            let matchedStudent = null;
                            const normKey = row.student_name.toLowerCase().replace(/['’`"]/g, '').replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
                            const compactKey = normKey.replace(/\s+/g, '');

                            if (Array.isArray(cachedStudents) && cachedStudents.length > 0) {
                                matchedStudent = cachedStudents.find(s => {
                                    const sNorm = String(s.name || s.nama || '').toLowerCase().replace(/['’`"]/g, '').replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
                                    return sNorm === normKey || sNorm.replace(/\s+/g, '') === compactKey || sNorm.replace(/\s+/g, '').includes(compactKey) || compactKey.includes(sNorm.replace(/\s+/g, ''));
                                });
                            }

                            if (matchedStudent) {
                                row.student_id = matchedStudent.student_id || matchedStudent.id || row.student_id;
                                row.student_nis = matchedStudent.nis || row.student_nis;
                                row.student_name = matchedStudent.name || matchedStudent.nama || row.student_name;
                            }
                        } catch (e) {}
                    }

                    // Resolusi Otomatis Nama Wali Santri & No WA sesuai wali_id di Supabase
                    if ((!row.wali_name || row.wali_name === 'Wali Santri' || !row.wali_phone) && row.wali_id && row.wali_id !== 'ADMIN_MANUAL') {
                        try {
                            // 1. Cek di tabel users Supabase berdasarkan user_id
                            const uRes = await fetch(`${sbUrl}/rest/v1/users?user_id=eq.${encodeURIComponent(row.wali_id)}&select=name,phone&limit=1`, { headers });
                            if (uRes.ok) {
                                const uData = await uRes.json();
                                if (Array.isArray(uData) && uData.length > 0 && uData[0].name) {
                                    row.wali_name = uData[0].name;
                                    if (!row.wali_phone && uData[0].phone) row.wali_phone = uData[0].phone;
                                }
                            }
                            // 2. Jika belum ditemukan, cek di tabel wali_identities berdasarkan identity_id
                            if (!row.wali_name || row.wali_name === 'Wali Santri') {
                                const wRes = await fetch(`${sbUrl}/rest/v1/wali_identities?identity_id=eq.${encodeURIComponent(row.wali_id)}&select=name,phone&limit=1`, { headers });
                                if (wRes.ok) {
                                    const wData = await wRes.json();
                                    if (Array.isArray(wData) && wData.length > 0 && wData[0].name) {
                                        row.wali_name = wData[0].name;
                                        if (!row.wali_phone && wData[0].phone) row.wali_phone = wData[0].phone;
                                    }
                                }
                            }
                        } catch (e) {
                            console.warn('[AUTO-RESOLVE WALI SUPABASE WARN]', e);
                        }
                    }

                    // 3. Fallback ke profil data santri jika nama wali masih belum terisi
                    if (!row.wali_name || row.wali_name === 'Wali Santri') {
                        try {
                            const cachedStudents = window.adminStudentsData || 
                                (localStorage.getItem('ASNAWIYYAH_STUDENTS_CACHE') ? JSON.parse(localStorage.getItem('ASNAWIYYAH_STUDENTS_CACHE')) : null);
                            if (Array.isArray(cachedStudents) && cachedStudents.length > 0) {
                                const ms = cachedStudents.find(s => (row.student_nis && s.nis === row.student_nis) || (row.student_id && s.id === row.student_id) || (row.student_name && s.name === row.student_name));
                                if (ms) {
                                    if (ms.nama_wali || ms.wali || ms.nama_ayah || ms.nama_ibu) {
                                        row.wali_name = ms.nama_wali || ms.wali || ms.nama_ayah || ms.nama_ibu;
                                    }
                                    if (!row.wali_phone && (ms.no_hp_wali || ms.no_wa_wali || ms.telepon_wali)) {
                                        row.wali_phone = ms.no_hp_wali || ms.no_wa_wali || ms.telepon_wali;
                                    }
                                }
                            }
                        } catch (e) {}
                    }

                    if (!row.wali_name) {
                        row.wali_name = (row.penjemput_nama && (row.penjemput_hubungan.toLowerCase().includes('wali') || row.penjemput_hubungan.toLowerCase().includes('orang tua') || row.penjemput_hubungan.toLowerCase().includes('ayah') || row.penjemput_hubungan.toLowerCase().includes('ibu'))) 
                            ? row.penjemput_nama 
                            : 'Wali Santri';
                    }

                    await fetch(`${sbUrl}/rest/v1/izin_perpulangan`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(row)
                    });
                }
                else if (action === 'perpulangan.approvePengurus' || action === 'approveIzinPengurus') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    if (id) {
                        const nowIso = new Date().toISOString();
                        const actor = payload.approvedBy || payload.actorName || (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.name) || 'Pengurus Keamanan';
                        const patchBody = {
                            status: 'MENUNGGU_PENGASUH',
                            pengurus_approved_by: actor,
                            pengurus_approved_at: nowIso,
                            pengurus_catatan: payload.catatan || payload.pengurusCatatan || '',
                            updated_at: nowIso
                        };
                        if (payload.tgl_mulai || payload.tglMulai) patchBody.tgl_mulai = payload.tgl_mulai || payload.tglMulai;
                        if (payload.jam_mulai || payload.jamMulai) patchBody.jam_mulai = payload.jam_mulai || payload.jamMulai;
                        if (payload.tgl_kembali || payload.tglKembali) patchBody.tgl_kembali = payload.tgl_kembali || payload.tglKembali;
                        if (payload.jam_kembali || payload.jamKembali) patchBody.jam_kembali = payload.jam_kembali || payload.jamKembali;

                        await fetch(`${sbUrl}/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify(patchBody)
                        });
                    }
                }
                else if (action === 'perpulangan.approvePengasuh' || action === 'approveIzinPengasuh') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    if (id) {
                        const nowIso = new Date().toISOString();
                        const actor = payload.approvedBy || payload.actorName || (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.name) || 'Dewan Pengasuh';
                        const patchBody = {
                            status: 'DISETUJUI',
                            pengasuh_approved_by: actor,
                            pengasuh_approved_at: nowIso,
                            pengasuh_catatan: payload.catatan || payload.pengasuhCatatan || '',
                            updated_at: nowIso
                        };
                        if (payload.tgl_mulai || payload.tglMulai) patchBody.tgl_mulai = payload.tgl_mulai || payload.tglMulai;
                        if (payload.jam_mulai || payload.jamMulai) patchBody.jam_mulai = payload.jam_mulai || payload.jamMulai;
                        if (payload.tgl_kembali || payload.tglKembali) patchBody.tgl_kembali = payload.tgl_kembali || payload.tglKembali;
                        if (payload.jam_kembali || payload.jamKembali) patchBody.jam_kembali = payload.jam_kembali || payload.jamKembali;

                        await fetch(`${sbUrl}/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify(patchBody)
                        });
                    }
                }
                else if (action === 'perpulangan.reject' || action === 'rejectIzin' || action === 'rejectIzinPerpulangan') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    if (id) {
                        const nowIso = new Date().toISOString();
                        await fetch(`${sbUrl}/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                status: 'DITOLAK',
                                alasan_penolakan: payload.alasan || payload.alasanPenolakan || 'Tidak memenuhi kriteria perizinan',
                                updated_at: nowIso
                            })
                        });
                    }
                }
                else if (action === 'perpulangan.gateCheck' || action === 'gateCheckIzin') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    const checkType = String(payload.type || payload.checkType || payload.tipeAksi || 'OUT').toUpperCase();
                    if (id) {
                        const nowIso = new Date().toISOString();
                        const petugas = payload.petugas || payload.petugasName || (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.name) || 'Petugas Gerbang';
                        let patchBody = { updated_at: nowIso };

                        if (checkType === 'OUT' || checkType === 'CHECKOUT' || checkType === 'KELUAR') {
                            patchBody.status = 'KELUAR';
                            patchBody.checkout_at = nowIso;
                            patchBody.checkout_petugas = petugas;
                        } else {
                            const isLate = Boolean(payload.isLate);
                            patchBody.status = isLate ? 'TERLAMBAT' : 'KEMBALI';
                            patchBody.checkin_at = nowIso;
                            patchBody.checkin_petugas = petugas;
                            if (payload.catatanKeterlambatan || payload.catatan) {
                                patchBody.catatan_keterlambatan = payload.catatanKeterlambatan || payload.catatan;
                            }
                        }

                        await fetch(`${sbUrl}/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify(patchBody)
                        });
                    }
                }
                else if (action === 'perpulangan.delete' || action === 'deleteIzinPerpulangan') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    if (id) {
                        await fetch(`${sbUrl}/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
                else if (action === 'submitIzinAsatidz' || action === 'tahfidz.submitIzinAsatidz') {
                    const nowIso = new Date().toISOString();
                    const row = {
                        id_izin: payload.idIzin || payload.id_izin || '',
                        asatidz_id: payload.asatidzId || payload.asatidz_id || '',
                        nama_asatidz: payload.namaAsatidz || payload.nama_asatidz || '',
                        tanggal_mulai: payload.tanggalMulai || payload.tglMulai || '',
                        tanggal_selesai: payload.tanggalSelesai || payload.tglSelesai || payload.tanggalMulai || payload.tglMulai || '',
                        sesi: payload.sesi || 'FULL_DAY',
                        kategori: payload.kategori || 'SAKIT',
                        alasan: payload.alasan || '',
                        badal_id: payload.badalId || payload.badal_id || '',
                        nama_badal: payload.namaBadal || payload.nama_badal || '',
                        catatan_badal: payload.catatanBadal || payload.catatan_badal || '',
                        lampiran_url: payload.lampiranUrl || payload.lampiran_url || '',
                        status: payload.status || 'PENDING',
                        created_at: payload.created_at || nowIso,
                        updated_at: payload.updated_at || nowIso
                    };

                    await fetch(`${sbUrl}/rest/v1/izin_asatidz`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(row)
                    });
                }
                else if (action === 'approveIzinAsatidz' || action === 'tahfidz.approveIzinAsatidz') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    if (id) {
                        const nowIso = new Date().toISOString();
                        const decision = String(payload.decision || payload.status || 'APPROVED').toUpperCase();
                        const finalStatus = (decision === 'REJECT' || decision === 'REJECTED' || decision === 'TOLAK') ? 'REJECTED' : 'APPROVED';
                        const patchBody = {
                            status: finalStatus,
                            pengasuh_approved_by: payload.approvedBy || payload.pengasuhApprovedBy || 'Dewan Pengasuh',
                            pengasuh_approved_at: nowIso,
                            catatan_pengasuh: payload.catatan || payload.catatanPengasuh || '',
                            updated_at: nowIso
                        };

                        await fetch(`${sbUrl}/rest/v1/izin_asatidz?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'PATCH',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify(patchBody)
                        });
                    }
                }
                else if (action === 'deleteIzinAsatidz' || action === 'tahfidz.deleteIzinAsatidz') {
                    const id = payload.idIzin || payload.id_izin || payload.id;
                    if (id) {
                        await fetch(`${sbUrl}/rest/v1/izin_asatidz?id_izin=eq.${encodeURIComponent(id)}`, {
                            method: 'DELETE',
                            headers: { 'apikey': sbKey, 'Authorization': `Bearer ${sbKey}` }
                        });
                    }
                }
            } catch (syncErr) {
                console.warn('[SUPABASE DUAL-WRITE SYNC ERROR]', action, syncErr);
            }
        }

        window.syncToSupabaseOnWrite = syncToSupabaseOnWrite;
        window.fetchFromSupabase = fetchFromSupabase;
        window.apiGet = apiGet;
        window.apiPost = apiPost;

        function isApiConfigured() {
            return Boolean(getApiUrl());
        }

        function escapeHtml(value) {
            return String(value ?? "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        /**
         * Mengonversi semua variasi URL YouTube (watch?v=, youtu.be/, shorts/, playlist)
         * menjadi URL embed resmi yang aman disematkan dalam <iframe> tanpa terblokir X-Frame-Options.
         */
        /**
         * Mengonversi semua variasi URL YouTube (watch?v=, youtu.be/, shorts/, playlist, m.youtube.com)
         * menjadi URL embed resmi yang aman disematkan dalam <iframe> tanpa terblokir X-Frame-Options.
         */
        function formatYoutubeEmbedUrl(rawUrl) {
            if (!rawUrl || typeof rawUrl !== 'string') return "https://www.youtube.com/embed/ZQZqPcAlrk0?rel=0";
            const trimmed = rawUrl.trim();
            if (!trimmed) return "https://www.youtube.com/embed/ZQZqPcAlrk0?rel=0";

            // Jika sudah berformat embed, kembalikan langsung dengan rel=0
            if (trimmed.includes('youtube.com/embed/') || trimmed.includes('youtube-nocookie.com/embed/')) {
                return trimmed.includes('?') ? trimmed : `${trimmed}?rel=0`;
            }

            // 1. Playlist: youtube.com/playlist?list=ID
            const playlistMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
            if (playlistMatch && playlistMatch[1] && !trimmed.includes('watch?v=')) {
                return `https://www.youtube.com/embed/videoseries?list=${playlistMatch[1]}&rel=0`;
            }

            // 2. Short Link: youtu.be/VIDEO_ID
            const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
            if (shortMatch && shortMatch[1]) {
                return `https://www.youtube.com/embed/${shortMatch[1]}?rel=0`;
            }

            // 3. Watch Link (desktop www atau mobile m.youtube.com): watch?v=VIDEO_ID
            const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
            if (watchMatch && watchMatch[1]) {
                return `https://www.youtube.com/embed/${watchMatch[1]}?rel=0`;
            }

            // 4. Shorts: youtube.com/shorts/VIDEO_ID
            const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
            if (shortsMatch && shortsMatch[1]) {
                return `https://www.youtube.com/embed/${shortsMatch[1]}?rel=0`;
            }

            // Sanitasi ketat: jika bukan link video yang valid, JANGAN kembalikan URL mentah (seperti m.youtube.com)
            // agar iframe tidak memicu 'X-Frame-Options: sameorigin'. Gunakan fallback embed resmi pesantren.
            return "https://www.youtube.com/embed/ZQZqPcAlrk0?rel=0";
        }

        // ==================== STATE MANAGEMENT DATA ====================
        let mockNewsData = [
            {
                news_id: "NEWS_1",
                slug: "santri-pptq-asnawiyyah-sabet-juara-olimpiade-matematika",
                tanggal: "5 Juli 2026",
                kategori: "Prestasi",
                judul: "Santri PPTQ Asnawiyyah Sabet Juara Olimpiade Matematika",
                ringkasan: "Alhamdulillah, santri PPTQ Asnawiyyah kembali meraih prestasi membanggakan dengan meraih juara pertama olimpiade matematika...",
                isi: "Alhamdulillah, santri PPTQ Asnawiyyah kembali meraih prestasi membanggakan dengan meraih juara pertama olimpiade matematika tingkat Provinsi Jawa Tengah.\n\nKeberhasilan ini membuktikan bahwa kurikulum terintegrasi yang menggabungkan khazanah salaf klasik dan sains teknologi mampu bersaing di kancah nasional. Semoga prestasi ini memacu santri lainnya.",
                penulis: "Humas Pesantren",
                gambar: "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=800&auto=format&fit=crop",
                views: 124
            },
            {
                news_id: "NEWS_2",
                slug: "silahturahmi-tokoh-ulama-nasional-pengarahan-keilmuan",
                tanggal: "2 Juli 2026",
                kategori: "Kajian",
                judul: "Silahturahmi Tokoh Ulama Nasional & Pengarahan Keilmuan",
                ringkasan: "Pesantren menyambut hangat silaturahmi tokoh ulama nasional yang memberikan wejangan mendalam bagi para santri...",
                isi: "Pesantren menyambut hangat silaturahmi tokoh ulama nasional di Aula Utama. Beliau memberikan pengarahan keilmuan kepada seluruh santri agar tetap bersemangat menuntut ilmu di tengah derasnya modernitas global.\n\nBeliau menekankan pentingnya penguasaan literatur klasik sebagai akar moderasi beragama.",
                penulis: "Kesiswaan",
                gambar: "https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=800&auto=format&fit=crop",
                views: 89
            }
        ];

        let mockBannerData = [
            {
                id: "BAN_1",
                nama: "Penerimaan Santri Baru TA 2026/2027",
                gambar: "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=1200&auto=format&fit=crop",
                tipeAksi: "tab",
                targetAksi: "ppdb",
                urutan: 1,
                status: "Aktif"
            },
            {
                id: "BAN_2",
                nama: "Dokumentasi Sema'an Rutin Bil-Ghaib",
                gambar: "https://images.unsplash.com/photo-1585036156171-384164a8c675?q=80&w=1200&auto=format&fit=crop",
                tipeAksi: "tab",
                targetAksi: "kabar",
                urutan: 2,
                status: "Aktif"
            },
            {
                id: "BAN_3",
                nama: "Program Unggulan Tahfidz & Kepesantrenan",
                gambar: "https://images.unsplash.com/photo-1542810634-71277d95dcbb?q=80&w=1200&auto=format&fit=crop",
                tipeAksi: "tab",
                targetAksi: "program-pilihan",
                urutan: 3,
                status: "Aktif"
            }
        ];

        let heroSlideTimer = null;
        let currentHeroSlide = 0;
        let previousTabBeforeNews = 'beranda';
        let isAdminLoggedIn = !!(
            (typeof sessionStorage !== 'undefined' && (sessionStorage.getItem('asnawiyyah_admin_token') || sessionStorage.getItem('asnawiyyah_pengasuh_token'))) ||
            (typeof localStorage !== 'undefined' && (localStorage.getItem('asnawiyyah_admin_token') || localStorage.getItem('asnawiyyah_pengasuh_token')))
        );
        let isLoggedIn = true;


        // ==================== UTILITY, MODAL & KALENDER ====================
        function showToast(message) {
            const toast = document.getElementById('toastMessage');
            const toastText = document.getElementById('toastText');
            toastText.innerText = message;
            toast.classList.remove('translate-y-20', 'opacity-0');
            toast.classList.add('translate-y-0', 'opacity-100');
            setTimeout(() => {
                toast.classList.remove('translate-y-0', 'opacity-100');
                toast.classList.add('translate-y-20', 'opacity-0');
            }, 3500);
        }

        function simulateDownload(fileName) {
            showToast(`Mengunduh berkas: ${fileName}...`);
        }

        function copyShareLink() {
            const dummy = document.createElement('input');
            dummy.value = window.location.href;
            document.body.appendChild(dummy);
            dummy.select();
            document.execCommand('copy');
            document.body.removeChild(dummy);
            showToast("Tautan berhasil disalin!");
        }

        // ==================== LOGIKA KALENDER (TRI-KALENDER: MASEHI, HIJRIYAH & JAWA ALA NU ONLINE) ====================
        let currentCalDate = new Date();
        let selectedCalDay = new Date().getDate();
        let activeCalTab = 'agenda'; // 'agenda' | 'haribesar' | 'puasa'

        const namaBulanIndo = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        const namaHariIndo = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const namaHariNu = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const pasaranJawa = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"];

        const namaBulanHijriyah = [
            "",
            "Muharram",
            "Safar",
            "Rabi'ul Awwal",
            "Rabi'ul Akhir",
            "Jumadal Ula",
            "Jumadal Akhirah",
            "Rajab",
            "Sya'ban",
            "Ramadhan",
            "Syawal",
            "Dzulqa'dah",
            "Dzulhijjah"
        ];

        // Konverter Angka Latin ke Angka Arab (seperti pada Kalender NU Online)
        function toArabicNumeral(num) {
            if (num === null || num === undefined) return '';
            const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
            return String(num).replace(/[0-9]/g, d => arabicDigits[d]);
        }

        // Koreksi Kalender Hijriyah Dinamis (Dapat disesuaikan hasil rukyatul hilal LF PBNU)
        function getHijriOffset() {
            try {
                const saved = localStorage.getItem('asnawiyyah_hijri_offset');
                if (saved !== null) return parseInt(saved, 10);
            } catch (e) {}
            return 0; // Default 0 matches 19 Jumadal Akhirah pada 29 Nov 2026 (persis NU Online)
        }

        function setHijriOffset(val) {
            try {
                localStorage.setItem('asnawiyyah_hijri_offset', String(val));
            } catch (e) {}
            renderCalendar();
        }

        // Database Hari Besar Islam Berdasarkan Kalender Hijriyah (Format: "Bulan-Tanggal")
        const HARI_BESAR_ISLAM = {
            "1-1": { title: "Tahun Baru Islam", desc: "1 Muharram - Awal Tahun Baru Hijriyah", type: "holiday", badgeColor: "amber", icon: "fa-star-and-crescent" },
            "1-9": { title: "Puasa Tasu'a", desc: "9 Muharram - Puasa Sunnah Tasu'a", type: "fasting", badgeColor: "emerald", icon: "fa-moon" },
            "1-10": { title: "Hari Asyura & Puasa Asyura", desc: "10 Muharram - Puasa Sunnah Pelebur Dosa Setahun", type: "fasting", badgeColor: "emerald", icon: "fa-moon" },
            "3-12": { title: "Maulid Nabi Muhammad SAW", desc: "12 Rabi'ul Awwal - Peringatan Kelahiran Rasulullah SAW", type: "holiday", badgeColor: "amber", icon: "fa-mosque" },
            "7-27": { title: "Isra' Mi'raj Nabi Muhammad SAW", desc: "27 Rajab - Peristiwa Agung Isra' & Mi'raj", type: "holiday", badgeColor: "amber", icon: "fa-mosque" },
            "8-15": { title: "Malam Nisfu Sya'ban", desc: "15 Sya'ban - Malam Pertengahan Bulan Sya'ban & Doa Bersama", type: "event", badgeColor: "indigo", icon: "fa-star" },
            "9-1": { title: "Awal Puasa Ramadhan", desc: "1 Ramadhan - Pembuka Ibadah Puasa Wajib Umat Islam", type: "ramadhan", badgeColor: "emerald", icon: "fa-moon" },
            "9-17": { title: "Peringatan Nuzulul Qur'an", desc: "17 Ramadhan - Peringatan Turunnya Al-Qur'anul Karim", type: "holiday", badgeColor: "amber", icon: "fa-book-quran" },
            "10-1": { title: "Hari Raya Idul Fitri", desc: "1 Syawal - Hari Kemenangan & Shalat Ied (Haram Puasa)", type: "eid", badgeColor: "rose", icon: "fa-mosque" },
            "10-2": { title: "Hari Raya Idul Fitri (Hari Ke-2)", desc: "2 Syawal - Silaturahmi Syawal & Halalbihalal", type: "eid", badgeColor: "rose", icon: "fa-mosque" },
            "12-8": { title: "Hari Tarwiyah", desc: "8 Dzulhijjah - Puasa Sunnah Tarwiyah", type: "fasting", badgeColor: "emerald", icon: "fa-moon" },
            "12-9": { title: "Hari Arafah", desc: "9 Dzulhijjah - Puasa Sunnah Arafah Penghapus Dosa 2 Tahun", type: "fasting", badgeColor: "emerald", icon: "fa-moon" },
            "12-10": { title: "Hari Raya Idul Adha", desc: "10 Dzulhijjah - Shalat Ied Qurban & Penyembelihan (Haram Puasa)", type: "eid", badgeColor: "rose", icon: "fa-cow" },
            "12-11": { title: "Hari Tasyrik Ke-1", desc: "11 Dzulhijjah - Hari Tasyrik Qurban (Haram Puasa)", type: "tasyrik", badgeColor: "rose", icon: "fa-ban" },
            "12-12": { title: "Hari Tasyrik Ke-2", desc: "12 Dzulhijjah - Hari Tasyrik Qurban (Haram Puasa)", type: "tasyrik", badgeColor: "rose", icon: "fa-ban" },
            "12-13": { title: "Hari Tasyrik Ke-3", desc: "13 Dzulhijjah - Hari Tasyrik Qurban (Haram Puasa)", type: "tasyrik", badgeColor: "rose", icon: "fa-ban" }
        };

        // Agenda Tahunan Nasional & Pesantren (Berdasarkan Penanggalan Masehi "Bulan-Tanggal")
        const AGENDA_MASEHI = {
            "1-1": { title: "Tahun Baru Masehi", desc: "1 Januari - Libur Nasional", type: "national", badgeColor: "red", icon: "fa-calendar" },
            "5-1": { title: "Hari Buruh Internasional", desc: "1 Mei - Libur Nasional", type: "national", badgeColor: "red", icon: "fa-flag" },
            "8-17": { title: "HUT Kemerdekaan RI", desc: "17 Agustus - Upacara Bendera Santri & Asatidz", type: "national", badgeColor: "red", icon: "fa-flag" },
            "10-22": { title: "Hari Santri Nasional", desc: "22 Oktober - Apel Akbar & Kirab Resolusi Jihad", type: "pesantren", badgeColor: "emerald", icon: "fa-users" },
            "11-10": { title: "Hari Pahlawan", desc: "10 November - Peringatan Jasa Pahlawan Nasional", type: "national", badgeColor: "red", icon: "fa-award" },
            "11-25": { title: "Hari Guru Nasional", desc: "25 November - Apresiasi Guru & Pendidik", type: "national", badgeColor: "red", icon: "fa-chalkboard-user" }
        };

        function getPasaranJawa(dateObj) {
            const timestamp = dateObj.getTime();
            const totalHari = Math.floor((timestamp + (7 * 3600 * 1000)) / 86400000);
            const pasaranIdx = (totalHari + 3) % 5;
            return pasaranJawa[(pasaranIdx + 5) % 5];
        }

        function getHijriDate(dateObj, offsetDays = getHijriOffset()) {
            if (!dateObj) dateObj = new Date();
            try {
                const targetTime = dateObj.getTime() + (offsetDays * 86400000);
                const adjustedDate = new Date(targetTime);

                let fmt;
                try {
                    fmt = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
                        day: 'numeric',
                        month: 'numeric',
                        year: 'numeric'
                    });
                } catch (e1) {
                    fmt = new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
                        day: 'numeric',
                        month: 'numeric',
                        year: 'numeric'
                    });
                }
                const parts = fmt.formatToParts(adjustedDate);
                let day = 1, month = 1, year = 1448;
                for (const p of parts) {
                    if (p.type === 'day') day = parseInt(p.value, 10);
                    if (p.type === 'month') month = parseInt(p.value, 10);
                    if (p.type === 'year') {
                        const cleanYear = p.value.replace(/[^0-9]/g, '');
                        if (cleanYear) year = parseInt(cleanYear, 10);
                    }
                }
                const monthName = namaBulanHijriyah[month] || `Bulan ${month}`;
                return {
                    day,
                    month,
                    year,
                    monthName,
                    formatted: `${day} ${monthName} ${year} H`,
                    arabicDay: toArabicNumeral(day)
                };
            } catch (e) {
                return {
                    day: 1,
                    month: 1,
                    year: 1448,
                    monthName: "Hijriyah",
                    formatted: "1448 H",
                    arabicDay: '١'
                };
            }
        }

        function getIslamicCalendarInfo(dateObj) {
            const hijri = getHijriDate(dateObj);
            const dayOfWeek = dateObj.getDay();
            const masehiKey = `${dateObj.getMonth() + 1}-${dateObj.getDate()}`;
            const hijriKey = `${hijri.month}-${hijri.day}`;

            const holiday = HARI_BESAR_ISLAM[hijriKey] || null;
            const national = AGENDA_MASEHI[masehiKey] || null;

            // Hari yang Diharamkan Berpuasa (1 Syawal & 10-13 Dzulhijjah)
            const isHaramPuasa = (hijri.month === 10 && hijri.day === 1) ||
                                 (hijri.month === 12 && [10, 11, 12, 13].includes(hijri.day));

            // Puasa Wajib Ramadhan
            const isRamadhan = (hijri.month === 9);

            // Puasa Sunnah Ayyamul Bidh (13, 14, 15 Hijriyah) kecuali Ramadhan & 13 Dzulhijjah
            const isAyyamulBidh = !isRamadhan && !isHaramPuasa && [13, 14, 15].includes(hijri.day);

            // Puasa Sunnah Rutin Senin & Kamis
            const isSeninKamis = !isRamadhan && !isHaramPuasa && (dayOfWeek === 1 || dayOfWeek === 4);

            let fastingInfo = null;
            if (isRamadhan) {
                fastingInfo = { name: `Puasa Ramadhan (Hari Ke-${hijri.day})`, type: 'ramadhan', tag: 'Wajib' };
            } else if (isAyyamulBidh) {
                const urutan = hijri.day === 13 ? "Hari Ke-1" : hijri.day === 14 ? "Hari Ke-2" : "Hari Ke-3";
                fastingInfo = { name: `Puasa Ayyamul Bidh (${urutan})`, type: 'ayyamul-bidh', tag: 'Sunnah' };
            } else if (isSeninKamis) {
                fastingInfo = { name: `Puasa Sunnah ${dayOfWeek === 1 ? 'Senin' : 'Kamis'}`, type: 'senin-kamis', tag: 'Sunnah' };
            } else if (holiday && holiday.type === 'fasting') {
                fastingInfo = { name: holiday.title, type: 'khusus', tag: 'Sunnah' };
            }

            return {
                hijri,
                holiday,
                national,
                fastingInfo,
                isHaramPuasa,
                isSayyidulAyyam: dayOfWeek === 5
            };
        }

        // ==================== PENYIMPANAN AGENDA PRIBADI & GOOGLE SYNC ====================
        function getMyLocalAgendas() {
            try {
                return JSON.parse(localStorage.getItem('asnawiyyah_agenda_saya') || '[]');
            } catch (e) {
                return [];
            }
        }

        function saveMyLocalAgenda(agenda) {
            const list = getMyLocalAgendas();
            list.unshift(agenda);
            localStorage.setItem('asnawiyyah_agenda_saya', JSON.stringify(list));
        }

        function deleteMyLocalAgenda(id) {
            const list = getMyLocalAgendas().filter(a => a.id !== id);
            localStorage.setItem('asnawiyyah_agenda_saya', JSON.stringify(list));
            const y = currentCalDate.getFullYear();
            const m = currentCalDate.getMonth();
            const targetDate = new Date(y, m, selectedCalDay);
            selectCalDate(y, m, selectedCalDay, getPasaranJawa(targetDate), targetDate.getDay());
            renderCalendar();
            if (typeof showToast === 'function') {
                showToast("🗑️ Agenda berhasil dihapus.");
            }
        }

        function getMyGoogleEvents(year, month) {
            try {
                return JSON.parse(localStorage.getItem(`asnawiyyah_gcal_events_${year}_${month}`) || '[]');
            } catch (e) {
                return [];
            }
        }

        function syncFromGoogleCalendar() {
            const GOOGLE_CLIENT_ID = "967127815898-6padn433letamnjfuacb5eg8pnv728p4.apps.googleusercontent.com";
            if (typeof google === 'undefined' || !google.accounts || !google.accounts.oauth2) {
                if (typeof showToast === 'function') {
                    showToast("⚠️ Layanan Google Identity sedang memuat. Coba beberapa saat lagi.");
                }
                return;
            }

            try {
                const tokenClient = google.accounts.oauth2.initTokenClient({
                    client_id: GOOGLE_CLIENT_ID,
                    scope: 'https://www.googleapis.com/auth/calendar.events.readonly',
                    callback: async (resp) => {
                        if (resp.error) {
                            if (typeof showToast === 'function') {
                                showToast("⚠️ Izin sinkronisasi Google Calendar dibatalkan.");
                            }
                            return;
                        }
                        if (typeof showToast === 'function') {
                            showToast("🔄 Mengambil jadwal dari Google Calendar...");
                        }
                        try {
                            const year = currentCalDate.getFullYear();
                            const month = currentCalDate.getMonth();
                            const timeMin = new Date(year, month, 1).toISOString();
                            const lastDay = new Date(year, month + 1, 0).getDate();
                            const timeMax = new Date(year, month, lastDay, 23, 59, 59).toISOString();

                            const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`, {
                                headers: { 'Authorization': `Bearer ${resp.access_token}` }
                            });
                            if (!res.ok) throw new Error("Status " + res.status);
                            const data = await res.json();
                            const gEvents = (data.items || []).map(item => ({
                                id: item.id,
                                judul: item.summary || 'Agenda Google',
                                tanggal: item.start?.dateTime ? item.start.dateTime.substring(0, 10) : item.start?.date,
                                jam: item.start?.dateTime ? item.start.dateTime.substring(11, 16) : 'Sepanjang Hari',
                                isAllDay: !item.start?.dateTime,
                                catatan: item.description || '',
                                source: 'google',
                                link: item.htmlLink || 'https://calendar.google.com'
                            }));

                            localStorage.setItem(`asnawiyyah_gcal_events_${year}_${month}`, JSON.stringify(gEvents));
                            if (typeof showToast === 'function') {
                                showToast(`✅ Berhasil menyinkronkan ${gEvents.length} agenda dari Google Calendar!`);
                            }
                            renderCalendar();
                        } catch (err) {
                            console.error("GCal fetch error:", err);
                            if (typeof showToast === 'function') {
                                showToast("⚠️ Gagal mengambil agenda: " + err.message);
                            }
                        }
                    }
                });
                tokenClient.requestAccessToken({ prompt: '' });
            } catch (initErr) {
                console.error("OAuth init error:", initErr);
                if (typeof showToast === 'function') {
                    showToast("⚠️ Izinkan pop-up peramban untuk otentikasi Google.");
                }
            }
        }

        // ==================== TABS SWITCHER ALA NU ONLINE ====================
        function switchCalTab(tabName) {
            activeCalTab = tabName;
            const tabs = ['agenda', 'haribesar', 'puasa'];

            tabs.forEach(t => {
                const btn = document.getElementById(`tab-btn-cal-${t}`);
                const content = document.getElementById(`cal-tab-content-${t}`);
                if (!btn || !content) return;

                if (t === tabName) {
                    btn.className = "flex-1 py-2.5 text-center text-teal-700 dark:text-emerald-400 border-b-2 border-teal-600 dark:border-emerald-400 font-bold transition";
                    btn.style.borderBottomColor = "#058864";
                    btn.style.borderBottomWidth = "2px";
                    btn.style.color = "#058864";
                    content.classList.remove('hidden');
                    content.style.display = "block";
                } else {
                    btn.className = "flex-1 py-2.5 text-center text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 border-b-2 border-transparent font-semibold transition";
                    btn.style.borderBottomColor = "transparent";
                    btn.style.borderBottomWidth = "2px";
                    btn.style.color = "";
                    content.classList.add('hidden');
                    content.style.display = "none";
                }
            });
        }

        // ==================== RENDER UTAMA KALENDER ====================
        function renderCalendar() {
            const year = currentCalDate.getFullYear();
            const month = currentCalDate.getMonth();

            const monthYearText = document.getElementById('cal-month-year-text');
            if (monthYearText) monthYearText.innerText = `${namaBulanIndo[month]} ${year}`;

            const firstDateObj = new Date(year, month, 1);
            const lastDate = new Date(year, month + 1, 0).getDate();
            const lastDateObj = new Date(year, month, lastDate);

            // Subheader Rentang Bulan Hijriyah
            const hijriMonthText = document.getElementById('cal-hijri-month-text');
            if (hijriMonthText) {
                const hStart = getHijriDate(firstDateObj);
                const hEnd = getHijriDate(lastDateObj);
                if (hStart.month === hEnd.month) {
                    hijriMonthText.innerText = `${hStart.monthName} ${hStart.year}`;
                } else if (hStart.year === hEnd.year) {
                    hijriMonthText.innerText = `${hStart.monthName} - ${hEnd.monthName} ${hEnd.year}`;
                } else {
                    hijriMonthText.innerText = `${hStart.monthName} ${hStart.year} - ${hEnd.monthName} ${hEnd.year}`;
                }
            }

            const gridContainer = document.getElementById('calendar-days-grid');
            if (!gridContainer) return;
            gridContainer.innerHTML = "";

            const firstDayIndex = firstDateObj.getDay();

            // Sel kosong di awal bulan
            for (let i = 0; i < firstDayIndex; i++) {
                const prevDate = new Date(year, month, 1 - (firstDayIndex - i));
                const prevDay = prevDate.getDate();
                const emptyCell = document.createElement('div');
                emptyCell.className = "p-1 min-h-[50px] sm:min-h-[56px] flex flex-col justify-between items-center bg-slate-50/30 dark:bg-[#15202d]/20 rounded-xl text-slate-300 dark:text-slate-600 text-xs font-semibold opacity-40 select-none";
                emptyCell.innerHTML = `<span></span><span class="text-xs">${prevDay}</span><span></span>`;
                gridContainer.appendChild(emptyCell);
            }

            const today = new Date();
            const eventsInMonth = [];
            const fastingInMonth = [];
            const allLocalAgendas = getMyLocalAgendas();
            const allGoogleAgendas = getMyGoogleEvents(year, month);

            // Pastikan selectedCalDay berada dalam rentang bulan aktif
            if (selectedCalDay > lastDate) selectedCalDay = 1;

            for (let day = 1; day <= lastDate; day++) {
                const thisDate = new Date(year, month, day);
                const dayOfWeek = thisDate.getDay();
                const pasaran = getPasaranJawa(thisDate);
                const calInfo = getIslamicCalendarInfo(thisDate);
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const isSelected = day === selectedCalDay;

                const pad = n => String(n).padStart(2, '0');
                const thisDateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
                const hasPersonalAgenda = allLocalAgendas.some(a => a.tanggal === thisDateStr) || allGoogleAgendas.some(a => a.tanggal === thisDateStr);

                // Koleksi Agenda & Hari Besar Bulan Ini
                if (calInfo.holiday) {
                    eventsInMonth.push({
                        day,
                        dateObj: thisDate,
                        pasaran,
                        dayOfWeek,
                        title: calInfo.holiday.title,
                        desc: calInfo.holiday.desc,
                        badgeText: "Hari Besar Islam",
                        badgeClass: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
                        dotColor: "bg-sky-500",
                        type: 'holiday'
                    });
                }
                if (calInfo.national) {
                    eventsInMonth.push({
                        day,
                        dateObj: thisDate,
                        pasaran,
                        dayOfWeek,
                        title: calInfo.national.title,
                        desc: calInfo.national.desc,
                        badgeText: "Agenda Nasional",
                        badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
                        dotColor: "bg-rose-500",
                        type: 'national'
                    });
                }

                // Koleksi Jadwal Puasa Bulan Ini
                if (calInfo.fastingInfo) {
                    fastingInMonth.push({
                        day,
                        dateObj: thisDate,
                        pasaran,
                        dayOfWeek,
                        hijri: calInfo.hijri,
                        name: calInfo.fastingInfo.name,
                        tag: calInfo.fastingInfo.tag,
                        type: calInfo.fastingInfo.type
                    });
                }

                // Dot Indikator ala NU Online (Kuning: Puasa, Biru: Hari Besar, Emerald: Agenda Saya)
                const dots = [];
                if (calInfo.fastingInfo) {
                    dots.push(`<span class="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="${calInfo.fastingInfo.name}"></span>`);
                }
                if (calInfo.holiday || calInfo.national) {
                    dots.push(`<span class="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" title="${calInfo.holiday ? calInfo.holiday.title : calInfo.national.title}"></span>`);
                }
                if (hasPersonalAgenda) {
                    dots.push(`<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Agenda Saya"></span>`);
                }

                let dotHtml = '';
                if (dots.length > 0) {
                    dotHtml = `<div class="flex items-center gap-0.5 mt-0.5">${dots.join('')}</div>`;
                } else {
                    dotHtml = `<span class="w-1.5 h-1.5 inline-block mt-0.5"></span>`;
                }

                // Warna Angka Masehi ala NU Online:
                // Ahad = Merah, Jumat = Toska/Emerald, Lainnya = Gelap/Terang
                let masehiColor = "text-slate-800 dark:text-slate-100";
                if (dayOfWeek === 0 || calInfo.holiday || calInfo.national) {
                    masehiColor = "text-red-500 dark:text-red-400";
                } else if (dayOfWeek === 5) {
                    masehiColor = "text-teal-600 dark:text-emerald-400";
                }

                const dayCell = document.createElement('div');
                let cellClass = "p-1 min-h-[50px] sm:min-h-[56px] rounded-xl flex flex-col justify-between items-center cursor-pointer transition select-none ";

                if (isSelected) {
                    // Highlight aktif persis kotak 29 Kliwon di NU Online
                    cellClass += "border-2 border-teal-600 dark:border-teal-400 bg-teal-50/80 dark:bg-emerald-950/40 shadow-xs font-bold ";
                    dayCell.style.borderColor = "#058864";
                    dayCell.style.borderWidth = "2px";
                    dayCell.style.backgroundColor = "rgba(5, 136, 100, 0.12)";
                } else {
                    cellClass += "border border-slate-100 dark:border-[#253447] hover:border-teal-400/60 dark:hover:border-emerald-600/60 hover:bg-slate-50 dark:hover:bg-[#1c2836] ";
                }

                dayCell.className = cellClass;
                dayCell.onclick = () => selectCalDate(year, month, day, pasaran, dayOfWeek);

                // Angka Arab Hijriyah di pojok kiri atas
                const arabicHijri = toArabicNumeral(calInfo.hijri.day);

                dayCell.innerHTML = `
                    <div class="flex justify-between items-center w-full px-1 leading-none">
                        <span class="text-[9px] font-bold text-slate-500 dark:text-slate-400" title="${calInfo.hijri.formatted}">${arabicHijri}</span>
                        ${isToday ? '<span class="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" title="Hari Ini"></span>' : '<span></span>'}
                    </div>
                    <span class="text-xs sm:text-sm font-extrabold my-0 leading-tight ${masehiColor}">${day}</span>
                    <span class="text-[7.5px] sm:text-[8.5px] font-medium leading-none text-slate-400 dark:text-slate-400">${pasaran}</span>
                    ${dotHtml}
                `;
                gridContainer.appendChild(dayCell);
            }

            // Sel kosong di akhir bulan agar genap kelipatan 7
            const totalCells = firstDayIndex + lastDate;
            const remaining = (7 - (totalCells % 7)) % 7;
            for (let j = 1; j <= remaining; j++) {
                const nextCell = document.createElement('div');
                nextCell.className = "p-1 min-h-[50px] sm:min-h-[56px] flex flex-col justify-between items-center bg-slate-50/30 dark:bg-[#15202d]/20 rounded-xl text-slate-300 dark:text-slate-600 text-xs font-semibold opacity-40 select-none";
                nextCell.innerHTML = `<span></span><span class="text-xs">${j}</span><span></span>`;
                gridContainer.appendChild(nextCell);
            }

            // Render isi 3 Tab (Agenda Saya, Hari Besar, Puasa)
            renderCalendarTabs(eventsInMonth, fastingInMonth, month);

            // Perbarui Header Tanggal Terpilih
            const targetDate = new Date(year, month, selectedCalDay);
            selectCalDate(year, month, selectedCalDay, getPasaranJawa(targetDate), targetDate.getDay());

            initCalendarSyncToggle();
            switchCalTab(activeCalTab);
        }

        // ==================== RENDER TIGA TAB KONTEN ====================
        function renderCalendarTabs(eventsInMonth, fastingInMonth, month) {
            const calYear = currentCalDate.getFullYear();
            const monthName = namaBulanIndo[month];

            // 1. TAB HARI BESAR
            const haribesarContainer = document.getElementById('cal-haribesar-list');
            if (haribesarContainer) {
                if (eventsInMonth.length === 0) {
                    haribesarContainer.innerHTML = `
                        <div class="p-5 text-center rounded-2xl bg-slate-50 dark:bg-[#1c2836] border border-dashed border-slate-200 dark:border-[#253447] text-xs text-slate-400">
                            <i class="fa-solid fa-moon text-lg text-slate-300 dark:text-slate-600 mb-1.5 block"></i>
                            Tidak ada hari besar khusus di bulan ${monthName}.
                        </div>
                    `;
                } else {
                    haribesarContainer.innerHTML = eventsInMonth.map(ev => `
                        <div class="p-3 bg-slate-50 dark:bg-[#1c2836] rounded-2xl border border-slate-100 dark:border-[#253447] flex items-center justify-between space-x-3 transition hover:border-teal-500/40">
                            <div class="flex items-center space-x-3 min-w-0 flex-1">
                                <div class="w-10 h-10 rounded-xl bg-teal-50 dark:bg-emerald-950/60 text-teal-700 dark:text-emerald-300 flex flex-col items-center justify-center font-bold shrink-0 shadow-2xs border border-teal-200/40 dark:border-emerald-800/40">
                                    <span class="text-xs font-black leading-none">${ev.day}</span>
                                    <span class="text-[8px] uppercase font-semibold leading-none mt-0.5">${monthName.substring(0, 3)}</span>
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">${ev.title}</h4>
                                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-md ${ev.badgeClass}">${ev.badgeText}</span>
                                    </div>
                                    <p class="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">${namaHariNu[ev.dayOfWeek]} ${ev.pasaran} • ${ev.desc}</p>
                                </div>
                            </div>
                            <button type="button" onclick="saveEventToPersonalCalendar('${escapeHtml(ev.title)}', '${escapeHtml(ev.desc)}', ${calYear}, ${month}, ${ev.day})"
                                class="p-2 rounded-xl bg-white dark:bg-[#253447] hover:bg-teal-50 dark:hover:bg-emerald-950/60 text-slate-400 hover:text-teal-700 dark:hover:text-emerald-300 border border-slate-200/70 dark:border-slate-700 transition active:scale-90 shrink-0"
                                title="Simpan ke Google Calendar">
                                <i class="fa-solid fa-bell text-xs"></i>
                            </button>
                        </div>
                    `).join('');
                }
            }

            // 2. TAB PUASA
            const puasaContainer = document.getElementById('cal-puasa-list');
            if (puasaContainer) {
                if (fastingInMonth.length === 0) {
                    puasaContainer.innerHTML = `
                        <div class="p-5 text-center rounded-2xl bg-slate-50 dark:bg-[#1c2836] border border-dashed border-slate-200 dark:border-[#253447] text-xs text-slate-400">
                            <i class="fa-solid fa-ban text-lg text-rose-300 mb-1.5 block"></i>
                            Bulan ini diharamkan berpuasa (Bulan Syawal/Tasyrik).
                        </div>
                    `;
                } else {
                    puasaContainer.innerHTML = fastingInMonth.map(f => `
                        <div class="p-3 bg-slate-50 dark:bg-[#1c2836] rounded-2xl border border-slate-100 dark:border-[#253447] flex items-center justify-between space-x-3 transition hover:border-amber-400/40">
                            <div class="flex items-center space-x-3 min-w-0 flex-1">
                                <div class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex flex-col items-center justify-center font-bold shrink-0 shadow-2xs border border-amber-200/40 dark:border-amber-800/40">
                                    <span class="text-xs font-black leading-none">${f.day}</span>
                                    <span class="text-[8px] uppercase font-semibold leading-none mt-0.5">${monthName.substring(0, 3)}</span>
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">${f.name}</h4>
                                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                            ${f.tag || 'Sunnah'}
                                        </span>
                                    </div>
                                    <p class="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                                        ${namaHariNu[f.dayOfWeek]} ${f.pasaran} • ${f.hijri.day} ${f.hijri.monthName} ${f.hijri.year} H
                                    </p>
                                </div>
                            </div>
                            <button type="button" onclick="saveEventToPersonalCalendar('Sahur & ${escapeHtml(f.name)}', 'Jadwal Puasa ${escapeHtml(f.name)} di PPTQ Asnawiyyah', ${calYear}, ${month}, ${f.day})"
                                class="p-2 rounded-xl bg-white dark:bg-[#253447] hover:bg-amber-50 dark:hover:bg-amber-950/60 text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 border border-slate-200/70 dark:border-slate-700 transition active:scale-90 shrink-0"
                                title="Pasang Pengingat Sahur">
                                <i class="fa-solid fa-bell text-xs"></i>
                            </button>
                        </div>
                    `).join('');
                }
            }
        }

        function changeCalMonth(delta) {
            currentCalDate.setMonth(currentCalDate.getMonth() + delta);
            renderCalendar();
        }

        // ==================== PILIH TANGGAL TERTENTU ====================
        function selectCalDate(year, month, day, pasaran, dayOfWeek) {
            selectedCalDay = day;
            const thisDate = new Date(year, month, day);
            const info = getIslamicCalendarInfo(thisDate);
            const hari = namaHariNu[dayOfWeek];
            const bulan = namaBulanIndo[month];

            // 1. Perbarui Banner Atas (Persis Format NU Online)
            const headerMasehiEl = document.getElementById('cal-header-masehi');
            const headerHijriEl = document.getElementById('cal-header-hijri');
            if (headerMasehiEl) {
                headerMasehiEl.innerText = `${hari} ${pasaran}, ${day} ${bulan} ${year}`;
            }
            if (headerHijriEl) {
                headerHijriEl.innerText = `${info.hijri.day} ${info.hijri.monthName} ${info.hijri.year}`;
            }

            // 2. Perbarui Tombol Tambah Agenda pada Tab Agenda Saya
            const addAgendaLabel = document.getElementById('cal-btn-add-agenda-label');
            if (addAgendaLabel) {
                addAgendaLabel.innerText = `Tambah Agenda ${day} ${bulan}`;
            }

            // 3. Muat Agenda yang cocok pada tanggal terpilih (Lokal + Google + Hari Besar + Puasa)
            const agendaEmpty = document.getElementById('cal-agenda-empty');
            const agendaList = document.getElementById('cal-agenda-list');
            const emptyText = document.getElementById('cal-agenda-empty-text');

            const pad = n => String(n).padStart(2, '0');
            const targetDateStr = `${year}-${pad(month + 1)}-${pad(day)}`;

            const localAgendas = getMyLocalAgendas().filter(a => a.tanggal === targetDateStr);
            const googleAgendas = getMyGoogleEvents(year, month).filter(a => a.tanggal === targetDateStr);

            const allEventsOnDay = [];

            // a. Agenda Pribadi Santri / Wali (Tersimpan Lokal)
            localAgendas.forEach(a => {
                allEventsOnDay.push({
                    id: a.id,
                    title: a.judul,
                    desc: `${a.jam || 'Sepanjang Hari'}${a.catatan ? ' • ' + a.catatan : ''}`,
                    badgeText: "Agenda Saya",
                    badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
                    isLocal: true,
                    agendaObj: a
                });
            });

            // b. Agenda dari Google Calendar API
            googleAgendas.forEach(g => {
                allEventsOnDay.push({
                    id: g.id,
                    title: g.judul,
                    desc: `${g.jam || 'Sepanjang Hari'}${g.catatan ? ' • ' + g.catatan : ''}`,
                    badgeText: "Google Calendar",
                    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
                    isGoogle: true,
                    link: g.link
                });
            });

            // c. Hari Besar Islam & Nasional
            if (info.holiday) {
                allEventsOnDay.push({
                    title: info.holiday.title,
                    desc: info.holiday.desc,
                    badgeText: "Hari Besar Islam",
                    badgeClass: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
                    isHoliday: true
                });
            }
            if (info.national) {
                allEventsOnDay.push({
                    title: info.national.title,
                    desc: info.national.desc,
                    badgeText: "Agenda Nasional",
                    badgeClass: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
                    isNational: true
                });
            }

            // d. Puasa Sunnah
            if (info.fastingInfo) {
                allEventsOnDay.push({
                    title: info.fastingInfo.name,
                    desc: `Jadwal Puasa ${info.fastingInfo.tag}`,
                    badgeText: "Puasa Sunnah",
                    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
                    isFasting: true
                });
            }

            if (allEventsOnDay.length > 0 && agendaList) {
                if (agendaEmpty) agendaEmpty.classList.add('hidden');
                agendaList.classList.remove('hidden');
                agendaList.innerHTML = `
                    <div class="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-100 dark:border-[#253447]">
                        <span class="text-xs font-bold text-slate-700 dark:text-slate-200">
                            Agenda ${hari} ${pasaran}, ${day} ${bulan} (${allEventsOnDay.length})
                        </span>
                        <div class="flex items-center gap-2">
                            <button type="button" onclick="openModalPengingatSelectedDate()" class="text-[11px] font-bold text-teal-600 dark:text-emerald-400 hover:underline flex items-center gap-1">
                                <i class="fa-solid fa-plus text-[10px]"></i> Tambah
                            </button>
                            <span class="text-slate-300 dark:text-slate-600">•</span>
                            <button type="button" onclick="syncFromGoogleCalendar()" class="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1">
                                <i class="fa-brands fa-google text-amber-500 text-[10px]"></i> Sync
                            </button>
                        </div>
                    </div>
                    <div class="space-y-2">
                        ${allEventsOnDay.map(ev => `
                            <div class="p-3 bg-slate-50 dark:bg-[#1c2836] rounded-2xl border border-slate-100 dark:border-[#253447] flex items-center justify-between space-x-3 transition hover:border-teal-500/30">
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100">${escapeHtml(ev.title)}</h4>
                                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-md ${ev.badgeClass}">${ev.badgeText}</span>
                                    </div>
                                    <p class="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">${escapeHtml(ev.desc || '')}</p>
                                </div>
                                <div class="flex items-center space-x-1 shrink-0">
                                    ${ev.isLocal ? `
                                        <button type="button" onclick="saveEventToPersonalCalendar('${escapeHtml(ev.title)}', '${escapeHtml(ev.desc || '')}', ${year}, ${month}, ${day})"
                                            class="p-1.5 rounded-xl bg-white dark:bg-[#253447] hover:bg-teal-50 text-slate-400 hover:text-teal-700 border border-slate-200/70 dark:border-slate-700 transition"
                                            title="Ekspor / Buka di Google Calendar">
                                            <i class="fa-brands fa-google text-xs text-amber-500"></i>
                                        </button>
                                        <button type="button" onclick="deleteMyLocalAgenda('${ev.id}')"
                                            class="p-1.5 rounded-xl bg-white dark:bg-[#253447] hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200/70 dark:border-slate-700 transition"
                                            title="Hapus agenda ini">
                                            <i class="fa-regular fa-trash-can text-xs"></i>
                                        </button>
                                    ` : ev.isGoogle ? `
                                        <a href="${ev.link || 'https://calendar.google.com'}" target="_blank" rel="noopener noreferrer"
                                            class="p-1.5 rounded-xl bg-white dark:bg-[#253447] hover:bg-amber-50 text-slate-400 hover:text-amber-600 border border-slate-200/70 dark:border-slate-700 transition flex items-center justify-center"
                                            title="Buka di Google Calendar">
                                            <i class="fa-solid fa-arrow-up-right-from-square text-xs text-amber-500"></i>
                                        </a>
                                    ` : `
                                        <button type="button" onclick="saveEventToPersonalCalendar('${escapeHtml(ev.title)}', '${escapeHtml(ev.desc || '')}', ${year}, ${month}, ${day})"
                                            class="p-1.5 rounded-xl bg-white dark:bg-[#253447] hover:bg-teal-50 text-slate-400 hover:text-teal-700 border border-slate-200/70 dark:border-slate-700 transition"
                                            title="Pasang Pengingat di Google Calendar">
                                            <i class="fa-solid fa-bell text-xs text-teal-600"></i>
                                        </button>
                                    `}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            } else {
                if (agendaEmpty) agendaEmpty.classList.remove('hidden');
                if (agendaList) agendaList.classList.add('hidden');
                if (emptyText) emptyText.innerText = `Belum ada agenda pada ${hari} ${pasaran}, ${day} ${bulan}`;
            }

            // Re-render visual highlight pada grid tanggal
            const gridContainer = document.getElementById('calendar-days-grid');
            if (gridContainer) {
                const cells = gridContainer.children;
                const firstDayIndex = new Date(year, month, 1).getDay();
                for (let i = 0; i < cells.length; i++) {
                    const cellDay = i - firstDayIndex + 1;
                    if (cellDay > 0 && cellDay <= new Date(year, month + 1, 0).getDate()) {
                        if (cellDay === selectedCalDay) {
                            cells[i].className = "p-1 min-h-[50px] sm:min-h-[56px] rounded-xl flex flex-col justify-between items-center cursor-pointer transition select-none border-2 border-teal-600 dark:border-teal-400 bg-teal-50/80 dark:bg-emerald-950/40 shadow-xs font-bold";
                            cells[i].style.borderColor = "#058864";
                            cells[i].style.borderWidth = "2px";
                            cells[i].style.backgroundColor = "rgba(5, 136, 100, 0.12)";
                        } else {
                            cells[i].className = "p-1 min-h-[50px] sm:min-h-[56px] rounded-xl flex flex-col justify-between items-center cursor-pointer transition select-none border border-slate-100 dark:border-[#253447] hover:border-teal-400/60 dark:hover:border-emerald-600/60 hover:bg-slate-50 dark:hover:bg-[#1c2836]";
                            cells[i].style.borderColor = "";
                            cells[i].style.borderWidth = "1px";
                            cells[i].style.backgroundColor = "";
                        }
                    }
                }
            }
        }

        // Buka Modal Tambah Agenda dengan tanggal yang sudah terisi otomatis
        function openModalPengingatSelectedDate() {
            const year = currentCalDate.getFullYear();
            const month = String(currentCalDate.getMonth() + 1).padStart(2, '0');
            const day = String(selectedCalDay).padStart(2, '0');
            const dateStr = `${year}-${month}-${day}`;

            if (typeof openModalPengingatPribadi === 'function') {
                openModalPengingatPribadi();
                setTimeout(() => {
                    const inputTanggal = document.getElementById('pengingat-tanggal');
                    if (inputTanggal) inputTanggal.value = dateStr;
                }, 100);
            }
        }

        // ==================== MODAL KOREKSI HIJRIYAH ====================
        function openModalKoreksiHijriyah() {
            const modal = document.getElementById('modal-koreksi-hijriyah');
            const content = document.getElementById('modal-koreksi-hijriyah-content');
            if (!modal) return;

            // Set radio button sesuai nilai saat ini
            const currentOffset = getHijriOffset();
            const radios = document.getElementsByName('hijri_offset_radio');
            for (const r of radios) {
                if (parseInt(r.value, 10) === currentOffset) {
                    r.checked = true;
                }
            }

            modal.classList.remove('hidden');
            setTimeout(() => {
                modal.classList.remove('opacity-0');
                if (content) content.classList.remove('scale-95', 'opacity-0');
            }, 20);
        }

        function closeModalKoreksiHijriyah() {
            const modal = document.getElementById('modal-koreksi-hijriyah');
            const content = document.getElementById('modal-koreksi-hijriyah-content');
            if (!modal) return;

            if (content) content.classList.add('scale-95', 'opacity-0');
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 200);
        }

        function simpanKoreksiHijriyah() {
            const radios = document.getElementsByName('hijri_offset_radio');
            let selectedVal = 0;
            for (const r of radios) {
                if (r.checked) {
                    selectedVal = parseInt(r.value, 10);
                    break;
                }
            }
            setHijriOffset(selectedVal);
            closeModalKoreksiHijriyah();
            if (typeof showToast === 'function') {
                showToast(`Koreksi kalender Hijriyah berhasil diterapkan (${selectedVal >= 0 ? '+' : ''}${selectedVal} Hari).`);
            }
        }

        // ==================== MODAL INFORMASI KALENDER ====================
        function openModalInfoKalender() {
            const modal = document.getElementById('modal-info-kalender');
            const content = document.getElementById('modal-info-kalender-content');
            if (!modal) return;

            modal.classList.remove('hidden');
            setTimeout(() => {
                modal.classList.remove('opacity-0');
                if (content) content.classList.remove('scale-95', 'opacity-0');
            }, 20);
        }

        function closeModalInfoKalender() {
            const modal = document.getElementById('modal-info-kalender');
            const content = document.getElementById('modal-info-kalender-content');
            if (!modal) return;

            if (content) content.classList.add('scale-95', 'opacity-0');
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 200);
        }

        // Expose ke global window
        window.toArabicNumeral = toArabicNumeral;
        window.getHijriOffset = getHijriOffset;
        window.setHijriOffset = setHijriOffset;
        window.switchCalTab = switchCalTab;
        window.changeCalMonth = changeCalMonth;
        window.selectCalDate = selectCalDate;
        window.openModalPengingatSelectedDate = openModalPengingatSelectedDate;
        window.openModalKoreksiHijriyah = openModalKoreksiHijriyah;
        window.closeModalKoreksiHijriyah = closeModalKoreksiHijriyah;
        window.simpanKoreksiHijriyah = simpanKoreksiHijriyah;
        window.openModalInfoKalender = openModalInfoKalender;
        window.closeModalInfoKalender = closeModalInfoKalender;
        window.renderCalendar = renderCalendar;

        // ==================== INTEGRASI GOOGLE CALENDAR & SYNC PERANGKAT ====================
        function getCalendarFeedUrl() {
            const isLocal = !window.location.origin || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
            const baseOrigin = isLocal ? 'https://asnawiyyah.or.id' : window.location.origin;
            return `${baseOrigin}/kalender.ics`;
        }

        function subscribeToGoogleCalendar() {
            const icsUrl = getCalendarFeedUrl();
            const gcalUrl = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(icsUrl)}`;
            window.open(gcalUrl, '_blank');
        }

        function subscribeToAppleCalendar() {
            const icsUrl = getCalendarFeedUrl();
            const webcalUrl = icsUrl.replace(/^https?:\/\//i, 'webcal://');
            window.location.href = webcalUrl;
        }

        function downloadIcalFile() {
            const icsUrl = getCalendarFeedUrl();
            const a = document.createElement('a');
            a.href = icsUrl;
            a.download = 'kalender-asnawiyyah.ics';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            if (typeof showToast === 'function') {
                showToast("📥 Berkas Kalender Asnawiyyah (.ics) sedang diunduh");
            }
        }

        function saveEventToPersonalCalendar(title, desc, year, month, day) {
            let startYear = new Date().getFullYear();
            let startMonth = new Date().getMonth();
            let startDay = new Date().getDate();

            if (typeof year === 'number' && typeof month === 'number' && typeof day === 'number') {
                startYear = year;
                startMonth = month;
                startDay = day;
            }

            const pad = n => String(n).padStart(2, '0');
            const startStr = `${startYear}${pad(startMonth + 1)}${pad(startDay)}`;
            const nextD = new Date(startYear, startMonth, startDay + 1);
            const endStr = `${nextD.getFullYear()}${pad(nextD.getMonth() + 1)}${pad(nextD.getDate())}`;

            const cleanTitle = (title || 'Agenda Pesantren').trim();
            let cleanDesc = (desc || 'Kegiatan resmi santri PPTQ Asnawiyyah Demak').trim();
            if (typeof year === 'string' && year) {
                cleanDesc = `[Waktu Pelaksanaan: ${year}]\n\n${cleanDesc}`;
            }
            const loc = "Pondok Pesantren Tahfidzul Qur'an Asnawiyyah, Pilangwetan, Kebonagung, Demak";

            const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(cleanTitle)}&dates=${startStr}/${endStr}&details=${encodeURIComponent(cleanDesc)}&location=${encodeURIComponent(loc)}`;
            window.open(gcalUrl, '_blank');
        }

        // ==================== MODAL PENGINGAT PRIBADI SANTRI / WALI ====================
        function openModalPengingatPribadi(defaultTitle = '', defaultDate = '') {
            const modal = document.getElementById('modal-pengingat-pribadi');
            const content = document.getElementById('modal-pengingat-pribadi-content');
            const judulInput = document.getElementById('pengingat-judul');
            const tglInput = document.getElementById('pengingat-tanggal');
            const jamInput = document.getElementById('pengingat-jam');
            const allDayCheck = document.getElementById('pengingat-allday');
            const catatanInput = document.getElementById('pengingat-catatan');

            if (!modal || !content) return;

            if (judulInput) judulInput.value = defaultTitle || '';
            if (tglInput) {
                if (defaultDate) {
                    tglInput.value = defaultDate;
                } else {
                    const today = new Date();
                    const pad = n => String(n).padStart(2, '0');
                    tglInput.value = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
                }
            }
            if (jamInput) jamInput.value = '08:00';
            if (allDayCheck) allDayCheck.checked = false;
            togglePengingatJamAllDay();
            if (catatanInput) catatanInput.value = '';

            modal.classList.remove('hidden');
            setTimeout(() => {
                content.classList.remove('scale-95', 'opacity-0');
                content.classList.add('scale-100', 'opacity-100');
            }, 30);
        }

        function closeModalPengingatPribadi() {
            const modal = document.getElementById('modal-pengingat-pribadi');
            const content = document.getElementById('modal-pengingat-pribadi-content');
            if (modal && content) {
                content.classList.remove('scale-100', 'opacity-100');
                content.classList.add('scale-95', 'opacity-0');
                setTimeout(() => {
                    modal.classList.add('hidden');
                }, 200);
            }
        }

        function pilihPresetPengingat(judul, catatan) {
            const judulInput = document.getElementById('pengingat-judul');
            const catatanInput = document.getElementById('pengingat-catatan');
            if (judulInput) judulInput.value = judul;
            if (catatanInput) catatanInput.value = catatan;
        }

        function togglePengingatJamAllDay() {
            const allDayCheck = document.getElementById('pengingat-allday');
            const jamContainer = document.getElementById('pengingat-jam-container');
            if (!jamContainer || !allDayCheck) return;
            if (allDayCheck.checked) {
                jamContainer.classList.add('opacity-40', 'pointer-events-none');
            } else {
                jamContainer.classList.remove('opacity-40', 'pointer-events-none');
            }
        }

        function submitPengingatPribadi(event, exportType = 'gcal') {
            if (event) event.preventDefault();

            const judul = (document.getElementById('pengingat-judul')?.value || '').trim();
            const tanggal = document.getElementById('pengingat-tanggal')?.value;
            const jam = document.getElementById('pengingat-jam')?.value || '08:00';
            const isAllDay = document.getElementById('pengingat-allday')?.checked || false;
            const alarmMins = Number(document.getElementById('pengingat-alarm')?.value) || 1440;
            const catatan = (document.getElementById('pengingat-catatan')?.value || '').trim();

            if (!judul || !tanggal) {
                if (typeof showToast === 'function') showToast("⚠️ Nama agenda dan tanggal wajib diisi!");
                return;
            }

            const pad = n => String(n).padStart(2, '0');
            const [y, m, d] = tanggal.split('-').map(Number);
            const loc = "Pondok Pesantren Tahfidzul Qur'an Asnawiyyah, Pilangwetan, Kebonagung, Demak";

            let alarmLabel = 'H-1 Hari Sebelumnya (07.00 WIB)';
            if (alarmMins === 60) alarmLabel = '1 Jam Sebelum';
            else if (alarmMins === 30) alarmLabel = '30 Menit Sebelum';
            else if (alarmMins === 15) alarmLabel = '15 Menit Sebelum';
            else if (alarmMins === 2880) alarmLabel = 'H-2 Hari Sebelumnya';
            else if (alarmMins === 0) alarmLabel = 'Tepat Waktu';

            let fullDesc = `Pengingat Pribadi Santri / Wali PPTQ Asnawiyyah Demak.\n\n`;
            if (catatan) fullDesc += `Catatan: ${catatan}\n\n`;
            fullDesc += `Waktu Alarm: ${alarmLabel}\nLokasi: ${loc}`;

            // Simpan otomatis ke penyimpanan lokal Asnawiyyah (Tab Agenda Saya)
            const newAgenda = {
                id: 'agenda_' + Date.now(),
                judul: judul,
                tanggal: tanggal,
                jam: isAllDay ? 'Sepanjang Hari' : jam,
                isAllDay: isAllDay,
                alarmMins: alarmMins,
                catatan: catatan,
                source: 'local',
                createdAt: new Date().toISOString()
            };
            saveMyLocalAgenda(newAgenda);

            if (exportType === 'gcal') {
                let startStr = '';
                let endStr = '';

                if (isAllDay) {
                    startStr = `${y}${pad(m)}${pad(d)}`;
                    const nextD = new Date(y, m - 1, d + 1);
                    endStr = `${nextD.getFullYear()}${pad(nextD.getMonth() + 1)}${pad(nextD.getDate())}`;
                } else {
                    const [h, min] = jam.split(':').map(Number);
                    const startD = new Date(y, m - 1, d, h, min);
                    const endD = new Date(y, m - 1, d, h + 1, min);
                    startStr = `${startD.getFullYear()}${pad(startD.getMonth() + 1)}${pad(startD.getDate())}T${pad(startD.getHours())}${pad(startD.getMinutes())}00`;
                    endStr = `${endD.getFullYear()}${pad(endD.getMonth() + 1)}${pad(endD.getDate())}T${pad(endD.getHours())}${pad(endD.getMinutes())}00`;
                }

                const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(judul)}&dates=${startStr}/${endStr}&details=${encodeURIComponent(fullDesc)}&location=${encodeURIComponent(loc)}`;
                window.open(gcalUrl, '_blank');
                closeModalPengingatPribadi();
                const targetDate = new Date(y, m - 1, d);
                selectCalDate(y, m - 1, d, getPasaranJawa(targetDate), targetDate.getDay());
                renderCalendar();
                if (typeof showToast === 'function') {
                    showToast("✅ Agenda tersimpan di web dan dibuka di Google Calendar!");
                }
            } else if (exportType === 'ics') {
                const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
                const uid = 'PRIBADI_' + Date.now() + '@asnawiyyah.or.id';
                let dtStartLine = '';
                let dtEndLine = '';

                if (isAllDay) {
                    const startVal = `${y}${pad(m)}${pad(d)}`;
                    const nextD = new Date(y, m - 1, d + 1);
                    const endVal = `${nextD.getFullYear()}${pad(nextD.getMonth() + 1)}${pad(nextD.getDate())}`;
                    dtStartLine = `DTSTART;VALUE=DATE:${startVal}`;
                    dtEndLine = `DTEND;VALUE=DATE:${endVal}`;
                } else {
                    const [h, min] = jam.split(':').map(Number);
                    const startVal = `${y}${pad(m)}${pad(d)}T${pad(h)}${pad(min)}00`;
                    const endVal = `${y}${pad(m)}${pad(d)}T${pad(h + 1)}${pad(min)}00`;
                    dtStartLine = `DTSTART:${startVal}`;
                    dtEndLine = `DTEND:${endVal}`;
                }

                const icsLines = [
                    'BEGIN:VCALENDAR',
                    'VERSION:2.0',
                    'PRODID:-//PPTQ Asnawiyyah//Pengingat Pribadi//ID',
                    'CALSCALE:GREGORIAN',
                    'METHOD:PUBLISH',
                    'BEGIN:VEVENT',
                    `UID:${uid}`,
                    `DTSTAMP:${nowStamp}`,
                    dtStartLine,
                    dtEndLine,
                    `SUMMARY:${judul.replace(/[,;\\]/g, ' ')}`,
                    `DESCRIPTION:${fullDesc.replace(/\n/g, '\\n').replace(/[,;\\]/g, ' ')}`,
                    `LOCATION:${loc.replace(/[,;\\]/g, ' ')}`
                ];

                if (alarmMins > 0) {
                    icsLines.push('BEGIN:VALARM');
                    icsLines.push('ACTION:DISPLAY');
                    icsLines.push(`DESCRIPTION:Pengingat: ${judul.replace(/[,;\\]/g, ' ')}`);
                    icsLines.push(`TRIGGER:-PT${alarmMins}M`);
                    icsLines.push('END:VALARM');
                }

                icsLines.push('END:VEVENT');
                icsLines.push('END:VCALENDAR');

                const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = `${judul.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'pengingat'}.ics`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(blobUrl);

                closeModalPengingatPribadi();
                if (typeof showToast === 'function') {
                    showToast("📥 Berkas pengingat (.ics) berhasil diunduh");
                }
            }
        }

        // ==================== FITUR HIDE / UNHIDE ACTION BAR SINKRONISASI ====================
        function toggleCalendarSyncBar() {
            const bar = document.getElementById('cal-sync-buttons-box');
            const pill = document.getElementById('cal-sync-collapsed-pill');
            if (!bar || !pill) return;

            const isCurrentlyHidden = bar.classList.contains('hidden');
            if (isCurrentlyHidden) {
                // Tampilkan kotak 4 tombol, sembunyikan pill
                bar.classList.remove('hidden');
                pill.classList.add('hidden');
                try {
                    localStorage.setItem('asn_cal_sync_collapsed', '0');
                } catch (e) {}
            } else {
                // Sembunyikan kotak 4 tombol, tampilkan pill
                bar.classList.add('hidden');
                pill.classList.remove('hidden');
                try {
                    localStorage.setItem('asn_cal_sync_collapsed', '1');
                } catch (e) {}
            }
        }

        function initCalendarSyncToggle() {
            try {
                const isCollapsed = localStorage.getItem('asn_cal_sync_collapsed') === '1';
                const bar = document.getElementById('cal-sync-buttons-box');
                const pill = document.getElementById('cal-sync-collapsed-pill');
                if (bar && pill && isCollapsed) {
                    bar.classList.add('hidden');
                    pill.classList.remove('hidden');
                }
            } catch (e) {}
        }

        window.renderCalendar = renderCalendar;
        window.changeCalMonth = changeCalMonth;
        window.selectCalDate = selectCalDate;
        window.getHijriDate = getHijriDate;
        window.getPasaranJawa = getPasaranJawa;
        window.getCalendarFeedUrl = getCalendarFeedUrl;
        window.subscribeToGoogleCalendar = subscribeToGoogleCalendar;
        window.subscribeToAppleCalendar = subscribeToAppleCalendar;
        window.downloadIcalFile = downloadIcalFile;
        window.saveEventToPersonalCalendar = saveEventToPersonalCalendar;
        window.openModalPengingatPribadi = openModalPengingatPribadi;
        window.closeModalPengingatPribadi = closeModalPengingatPribadi;
        window.pilihPresetPengingat = pilihPresetPengingat;
        window.togglePengingatJamAllDay = togglePengingatJamAllDay;
        window.submitPengingatPribadi = submitPengingatPribadi;
        window.toggleCalendarSyncBar = toggleCalendarSyncBar;
        window.initCalendarSyncToggle = initCalendarSyncToggle;
        window.getMyLocalAgendas = getMyLocalAgendas;
        window.saveMyLocalAgenda = saveMyLocalAgenda;
        window.deleteMyLocalAgenda = deleteMyLocalAgenda;
        window.getMyGoogleEvents = getMyGoogleEvents;
        window.syncFromGoogleCalendar = syncFromGoogleCalendar;

        // =====================================================================
        // MODUL 20: IZIN & PERPULANGAN SANTRI (API CLIENT ADAPTER)
        // Two-Tier Approval, Gate QR Check, & Fast-Read Dual-Sync
        // =====================================================================

        async function getIzinPerpulanganList(filters = {}) {
            try {
                let res = await fetchFromSupabase('getIzinPerpulanganList', filters);
                if (res && (res.success || res.status === 'success') && Array.isArray(res.data) && res.data.length > 0) {
                    return res;
                }
            } catch (err) {
                console.warn('[PERPULANGAN FAST-READ FAILOVER]', err);
            }
            return await apiPost('perpulangan.list', filters);
        }

        async function getIzinPerpulanganById(idIzin) {
            if (!idIzin) return { success: false, message: 'ID Izin wajib disertakan' };
            try {
                let res = await fetchFromSupabase('getIzinPerpulanganById', { idIzin });
                if (res && (res.success || res.status === 'success')) return res;
            } catch (err) {
                console.warn('[PERPULANGAN GET BY ID FAILOVER]', err);
            }
            return await apiPost('perpulangan.getById', { idIzin });
        }

        async function submitPermohonanIzin(data) {
            return await apiPost('perpulangan.submit', data);
        }

        async function approveIzinPengurus(idIzin, catatan = '', scheduleUpdates = {}) {
            const actor = (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.name) || 'Pengurus Keamanan';
            return await apiPost('perpulangan.approvePengurus', { idIzin, catatan, approvedBy: actor, ...scheduleUpdates });
        }

        async function approveIzinPengasuh(idIzin, catatan = '', scheduleUpdates = {}) {
            const actor = (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.name) || 'Dewan Pengasuh';
            return await apiPost('perpulangan.approvePengasuh', { idIzin, catatan, approvedBy: actor, ...scheduleUpdates });
        }

        async function rejectPermohonanIzin(idIzin, alasan = '') {
            return await apiPost('perpulangan.reject', { idIzin, alasan });
        }

        async function gateCheckIzin(idIzin, checkType = 'OUT', catatan = '', isLate = false, catatanKeterlambatan = '') {
            const petugas = (window.ASNIdentity && window.ASNIdentity.currentUser && window.ASNIdentity.currentUser.name) || 'Petugas Gerbang';
            return await apiPost('perpulangan.gateCheck', { 
                idIzin, 
                checkType, 
                tipeAksi: checkType, 
                mode: checkType, 
                catatan, 
                petugas, 
                isLate, 
                catatanKeterlambatan 
            });
        }

        async function deleteIzinPerpulangan(idIzin) {
            return await apiPost('perpulangan.delete', { idIzin });
        }

        window.getIzinPerpulanganList = getIzinPerpulanganList;
        window.getIzinPerpulanganById = getIzinPerpulanganById;
        window.submitPermohonanIzin = submitPermohonanIzin;
        window.approveIzinPengurus = approveIzinPengurus;
        window.approveIzinPengasuh = approveIzinPengasuh;
        window.rejectPermohonanIzin = rejectPermohonanIzin;
        window.gateCheckIzin = gateCheckIzin;
        window.deleteIzinPerpulangan = deleteIzinPerpulangan;

