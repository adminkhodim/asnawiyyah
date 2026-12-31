        // ==================== PPDB & PENDAFTARAN ====================
        const PPDB_PANITIA_WA = '628112787866';
        const PPDB_PUBLIC_URL = 'https://asnawiyyah.or.id/ppdb/';
        let currentPPDBReceipt = null;
        let currentActivePPDBWave = null;

        async function sharePPDBFormLink() {
            const waveName = (currentActivePPDBWave && currentActivePPDBWave.nama) || '';
            const title = waveName ? `Pendaftaran Santri Baru PPTQ Asnawiyyah — ${waveName}` : 'Pendaftaran Santri Baru PPTQ Asnawiyyah';
            const text = [
                `*Pendaftaran Santri Baru (PPDB)*`,
                `PPTQ Asnawiyyah Pilangwetan — Kebonagung — Demak`,
                waveName ? waveName : null,
                ``,
                `Daftar online & unggah berkas di:`,
                PPDB_PUBLIC_URL,
                ``,
                `Info Panitia (WA): 0811-2787-866`
            ].filter(v => v !== null).join('\n');

            if (navigator.share) {
                try {
                    await navigator.share({ title, text, url: PPDB_PUBLIC_URL });
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }
        window.sharePPDBFormLink = sharePPDBFormLink;

        function copyPPDBFormLink() {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(PPDB_PUBLIC_URL)
                    .then(() => showToast('✅ Link formulir PPDB berhasil disalin!'))
                    .catch(() => showToast(`Link: ${PPDB_PUBLIC_URL}`));
            } else {
                showToast(`Link: ${PPDB_PUBLIC_URL}`);
            }
        }
        window.copyPPDBFormLink = copyPPDBFormLink;

        function formatPPDBRegNo(rawId, waveCode = '') {
            const year = new Date().getFullYear() || 2026;
            const digits = String(rawId || '').replace(/\D/g, '');
            const tail = digits.length >= 4 ? digits.slice(-4) : String(Math.floor(1000 + Math.random() * 9000));
            const cleanCode = String(waveCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
            return cleanCode ? `PPDB-${year}-${cleanCode}-${tail}` : `PPDB-${year}-${tail}`;
        }

        function formatRupiahSimple(num) {
            const n = Number(num) || 0;
            if (n <= 0) return 'Gratis';
            return 'Rp ' + n.toLocaleString('id-ID');
        }

        async function loadActivePPDBWave() {
            if (!isApiConfigured()) return;
            const banner = document.getElementById('ppdb-wave-banner');
            const badge = document.getElementById('ppdb-wave-status-badge');
            const nameEl = document.getElementById('ppdb-wave-name');
            const metaEl = document.getElementById('ppdb-wave-meta');
            const quotaEl = document.getElementById('ppdb-wave-quota');
            const closedNotice = document.getElementById('ppdb-closed-notice');
            const closedReason = document.getElementById('ppdb-closed-reason');
            const form = document.getElementById('ppdbForm');
            const jalurSelect = document.getElementById('ppdb-jalur');

            try {
                const res = await apiGet('getPPDBWaves');
                if (!res || res.status !== 'success') return;

                const wave = res.activeWave || null;
                currentActivePPDBWave = wave;
                const isOpen = Boolean(res.isOpen && wave && wave.isOpen);

                if (banner && wave) {
                    banner.classList.remove('hidden');
                    if (nameEl) nameEl.innerText = wave.nama || 'Gelombang Pendaftaran';
                    const period = (wave.startDate || wave.endDate)
                        ? `${wave.startDate || '-'} s.d. ${wave.endDate || '-'}`
                        : 'Periode aktif';
                    if (metaEl) metaEl.innerText = `${period} • Biaya: ${formatRupiahSimple(wave.biaya)}`;
                    if (quotaEl) {
                        quotaEl.innerText = wave.quotaTotal > 0
                            ? `${wave.sisaKuota} / ${wave.quotaTotal}`
                            : 'Tidak Dibatasi';
                    }
                    if (isOpen) {
                        banner.className = 'rounded-2xl p-3.5 border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2';
                        if (badge) { badge.innerText = 'Dibuka'; badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-600 text-white'; }
                    } else {
                        banner.className = 'rounded-2xl p-3.5 border border-rose-200 bg-rose-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2';
                        if (badge) { badge.innerText = 'Ditutup'; badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-600 text-white'; }
                    }
                }

                if (isOpen) {
                    if (closedNotice) closedNotice.classList.add('hidden');
                    if (form) form.classList.remove('hidden');
                    if (jalurSelect && Array.isArray(wave.tracks) && wave.tracks.length > 0) {
                        jalurSelect.innerHTML = wave.tracks
                            .map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
                            .join('');
                    }
                } else {
                    if (closedNotice) closedNotice.classList.remove('hidden');
                    if (closedReason) {
                        closedReason.innerText = (wave && wave.closedReason) || 'Belum ada gelombang pendaftaran aktif saat ini.';
                    }
                    if (form) form.classList.add('hidden');
                }
            } catch (err) {
                console.warn('Gagal memuat gelombang PPDB:', err);
            }
        }
        window.loadActivePPDBWave = loadActivePPDBWave;

        document.addEventListener('DOMContentLoaded', () => {
            if (document.getElementById('ppdb-wave-banner')) {
                loadActivePPDBWave();
            }
        });

        function setPPDBStep(step) {
            const s1 = document.getElementById('ppdb-step-1');
            const s2 = document.getElementById('ppdb-step-2');
            const s3 = document.getElementById('ppdb-step-3');
            if (s1) s1.classList.toggle('hidden', step !== 1);
            if (s2) s2.classList.toggle('hidden', step !== 2);
            if (s3) s3.classList.toggle('hidden', step !== 3);

            [1, 2, 3].forEach(i => {
                const box = document.getElementById(`ppdb-stepper-${i}`);
                const title = document.getElementById(`ppdb-stepper-${i}-title`);
                const sub = document.getElementById(`ppdb-stepper-${i}-sub`);
                if (!box || !title || !sub) return;

                if (i < step) {
                    box.className = 'p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 transition';
                    title.className = 'block text-xs font-bold text-emerald-700';
                    title.innerHTML = `<i class="fa-solid fa-check mr-1"></i>Langkah ${i}`;
                    sub.className = 'text-[10px] text-emerald-600';
                } else if (i === step) {
                    box.className = 'p-2.5 rounded-xl bg-brand-50 border border-brand-200 transition shadow-sm';
                    title.className = 'block text-xs font-bold text-brand-800';
                    title.innerText = `Langkah ${i}`;
                    sub.className = 'text-[10px] text-brand-600 font-semibold';
                } else {
                    box.className = 'p-2.5 rounded-xl bg-slate-50 border border-transparent transition';
                    title.className = 'block text-xs font-bold text-slate-400';
                    title.innerText = `Langkah ${i}`;
                    sub.className = 'text-[10px] text-slate-400';
                }
            });

            const container = document.getElementById('ppdb-container-daftar');
            if (container) container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        window.setPPDBStep = setPPDBStep;

        function collectPPDBEmisPayload() {
            const val = id => (document.getElementById(id)?.value || '').trim();
            return {
                nik: val('ppdb-nik'),
                no_kk: val('ppdb-no-kk'),
                nisn: val('ppdb-nisn'),
                nama_lengkap: val('ppdb-nama'),
                jenis_kelamin: val('ppdb-jk'),
                tempat_lahir: val('ppdb-tempat-lahir'),
                tanggal_lahir: val('ppdb-tanggal-lahir'),
                agama: 'Islam',
                kewarganegaraan: 'WNI',
                anak_ke: val('ppdb-anak-ke'),
                jumlah_saudara: val('ppdb-jml-saudara'),
                alamat_jalan: val('ppdb-alamat'),
                rt: val('ppdb-rt'),
                rw: val('ppdb-rw'),
                desa: val('ppdb-desa'),
                kecamatan: val('ppdb-kecamatan'),
                kabupaten: val('ppdb-kabupaten'),
                provinsi: val('ppdb-provinsi'),
                kode_pos: val('ppdb-kode-pos'),
                nama_ayah: val('ppdb-nama-ayah'),
                nik_ayah: val('ppdb-nik-ayah'),
                pendidikan_ayah: val('ppdb-pend-ayah'),
                pekerjaan_ayah: val('ppdb-pek-ayah'),
                nama_ibu: val('ppdb-nama-ibu'),
                nik_ibu: val('ppdb-nik-ibu'),
                pendidikan_ibu: val('ppdb-pend-ibu'),
                pekerjaan_ibu: val('ppdb-pek-ibu'),
                nama_wali: val('ppdb-wali'),
                hubungan_wali: val('ppdb-hub-wali'),
                no_hp_ortu: val('ppdb-whatsapp'),
                sekolah_formal: val('ppdb-sekolah-formal'),
                alamat_sekolah_formal: val('ppdb-alamat-sekolah'),
                pendidikan_terakhir: val('ppdb-pendidikan-terakhir'),
                hafalan_juz: val('ppdb-hafalan'),
                metode_mengaji: val('ppdb-metode-mengaji'),
                no_kip: val('ppdb-kip'),
                penerima_bantuan: val('ppdb-penerima-bantuan') || 'Tidak',
                kebutuhan_khusus: val('ppdb-kebutuhan-khusus')
            };
        }

        function goToPPDBStep2() {
            const emis = collectPPDBEmisPayload();
            const program = (document.getElementById('ppdb-program')?.value || '').trim();
            const required = [
                ['Nama Lengkap', emis.nama_lengkap],
                ['NIK', emis.nik],
                ['Nomor KK', emis.no_kk],
                ['Jenis Kelamin', emis.jenis_kelamin],
                ['Tempat Lahir', emis.tempat_lahir],
                ['Tanggal Lahir', emis.tanggal_lahir],
                ['Alamat Jalan/Dusun', emis.alamat_jalan],
                ['Desa/Kelurahan', emis.desa],
                ['Kecamatan', emis.kecamatan],
                ['Kabupaten/Kota', emis.kabupaten],
                ['Provinsi', emis.provinsi],
                ['Nama Ayah', emis.nama_ayah],
                ['Nama Ibu', emis.nama_ibu],
                ['No. WhatsApp', emis.no_hp_ortu],
                ['Pendidikan Terakhir', emis.pendidikan_terakhir],
                ['Asal Sekolah', emis.sekolah_formal],
                ['Program Pendidikan', program]
            ];
            const missing = required.find(([, v]) => !v);
            if (missing) {
                showToast(`⚠️ Kolom wajib "${missing[0]}" belum diisi.`);
                return;
            }
            if (!/^\d{16}$/.test(emis.nik)) {
                showToast('⚠️ NIK Santri harus 16 digit angka.');
                return;
            }
            if (!/^\d{16}$/.test(emis.no_kk)) {
                showToast('⚠️ Nomor KK harus 16 digit angka.');
                return;
            }

            const summary = document.getElementById('ppdb-step2-summary');
            if (summary) summary.innerText = `${emis.nama_lengkap} • NIK ${emis.nik} • ${program}`;

            setPPDBStep(2);
        }
        window.goToPPDBStep2 = goToPPDBStep2;

        function togglePPDBSubPage(type) {
            const btnDaftar = document.getElementById('ppdb-sub-daftar');
            const btnCek = document.getElementById('ppdb-sub-cek');
            const containerDaftar = document.getElementById('ppdb-container-daftar');
            const containerCek = document.getElementById('ppdb-container-cek');

            if (type === 'daftar') {
                btnDaftar.className = "flex-1 text-center py-2 text-xs font-bold rounded-xl bg-white dark:bg-[#1c2836] text-brand-900 dark:text-emerald-400 shadow-sm transition";
                btnCek.className = "flex-1 text-center py-2 text-xs font-bold rounded-xl text-slate-500 dark:text-slate-400 hover:text-brand-900 dark:hover:text-emerald-400 transition";
                containerDaftar.classList.remove('hidden');
                containerCek.classList.add('hidden');
            } else {
                btnCek.className = "flex-1 text-center py-2 text-xs font-bold rounded-xl bg-white dark:bg-[#1c2836] text-brand-900 dark:text-emerald-400 shadow-sm transition";
                btnDaftar.className = "flex-1 text-center py-2 text-xs font-bold rounded-xl text-slate-500 dark:text-slate-400 hover:text-brand-900 dark:hover:text-emerald-400 transition";
                containerDaftar.classList.add('hidden');
                containerCek.classList.remove('hidden');
            }
        }

        function openRegisterModal() {
            switchTab('ppdb');
            togglePPDBSubPage('daftar');
            setPPDBStep(1);
            showToast("Silakan isi formulir registrasi yang tersedia.");
        }

        function previewPPDBFile(inputEl, labelId) {
            const label = document.getElementById(labelId);
            if (!label) return;
            const file = inputEl && inputEl.files && inputEl.files[0];
            if (!file) {
                label.innerText = "Belum ada berkas dipilih";
                label.className = "text-[10px] text-slate-400 mt-1 truncate";
                return;
            }
            const sizeKB = Math.max(1, Math.round(file.size / 1024));
            const sizeText = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(2)} MB` : `${sizeKB} KB`;
            if (file.type === 'application/pdf' && file.size > 2 * 1024 * 1024) {
                label.innerText = `⚠️ ${file.name} (${sizeText}) — Maks. PDF 2 MB`;
                label.className = "text-[10px] text-rose-600 font-semibold mt-1 truncate";
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                label.innerText = `⚠️ ${file.name} (${sizeText}) — Maks. 5 MB`;
                label.className = "text-[10px] text-rose-600 font-semibold mt-1 truncate";
                return;
            }
            label.innerText = `✓ ${file.name} (${sizeText})`;
            label.className = "text-[10px] text-emerald-700 font-semibold mt-1 truncate";
        }
        window.previewPPDBFile = previewPPDBFile;

        function encodePPDBFile(file, label) {
            return new Promise((resolve, reject) => {
                if (!file) return resolve(null);
                if (file.type === 'application/pdf') {
                    if (file.size > 2 * 1024 * 1024) {
                        return reject(new Error(`Ukuran PDF ${label} melebihi batas 2 MB.`));
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                        const res = String(reader.result || '');
                        const base64 = res.includes(',') ? res.split(',')[1] : res;
                        resolve({ name: file.name, mimeType: file.type, base64 });
                    };
                    reader.onerror = () => reject(new Error(`Gagal membaca berkas ${label}.`));
                    reader.readAsDataURL(file);
                    return;
                }

                if (file.type && file.type.startsWith('image/')) {
                    if (file.size > 5 * 1024 * 1024) {
                        return reject(new Error(`Ukuran gambar ${label} melebihi batas 5 MB.`));
                    }
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        const img = new Image();
                        img.onload = () => {
                            const maxDim = 1280;
                            let w = img.width;
                            let h = img.height;
                            if (w > maxDim || h > maxDim) {
                                if (w >= h) {
                                    h = Math.round((h * maxDim) / w);
                                    w = maxDim;
                                } else {
                                    w = Math.round((w * maxDim) / h);
                                    h = maxDim;
                                }
                            }
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);
                            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                            const base64 = dataUrl.split(',')[1];
                            const outName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
                            resolve({ name: outName, mimeType: 'image/jpeg', base64 });
                        };
                        img.onerror = () => reject(new Error(`Format gambar ${label} tidak dapat diproses.`));
                        img.src = e.target.result;
                    };
                    reader.onerror = () => reject(new Error(`Gagal membaca gambar ${label}.`));
                    reader.readAsDataURL(file);
                    return;
                }

                reject(new Error(`Format berkas ${label} tidak didukung. Gunakan JPG, PNG, atau PDF.`));
            });
        }

        function resetPPDBFileLabels() {
            [
                'ppdb-dok-kk-label',
                'ppdb-dok-akta-label',
                'ppdb-dok-foto-label',
                'ppdb-dok-ijazah-label'
            ].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.innerText = "Belum ada berkas dipilih";
                    el.className = "text-[10px] text-slate-400 mt-1 truncate";
                }
            });
        }

        function renderPPDBReceiptCard(receipt) {
            currentPPDBReceipt = receipt;
            const setText = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.innerText = val || '-';
            };
            setText('ppdb-card-regno', receipt.regNo);
            setText('ppdb-card-wave-badge', receipt.waveCode || receipt.waveName || 'PPDB ONLINE');
            setText('ppdb-card-nama', receipt.nama);
            setText('ppdb-card-nisn', receipt.nisn);
            setText('ppdb-card-wali', receipt.wali);
            setText('ppdb-card-program', receipt.program);
            setText('ppdb-card-tanggal', receipt.tanggal);

            const docsEl = document.getElementById('ppdb-card-docs');
            if (docsEl) {
                const d = receipt.hasDokumen || {};
                const pill = (label, ok) => ok
                    ? `<span class="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-50 font-semibold"><i class="fa-solid fa-check mr-1"></i>${label}</span>`
                    : `<span class="px-2 py-0.5 rounded-full bg-white/10 text-emerald-200/70">${label} (-)</span>`;
                docsEl.innerHTML = [
                    pill('KK', d.kk),
                    pill('Akta', d.akta),
                    pill('Pas Foto', d.foto),
                    pill('Ijazah/SKL', d.ijazah)
                ].join('');
            }

            const waConfirm = document.getElementById('ppdb-card-wa-confirm');
            if (waConfirm) {
                const msg = [
                    "Assalamu'alaikum Panitia PPDB PPTQ Asnawiyyah,",
                    "Saya telah menyelesaikan pendaftaran online dengan rincian:",
                    `• No. Pendaftaran: ${receipt.regNo}`,
                    `• Nama Santri: ${receipt.nama}`,
                    `• NISN: ${receipt.nisn}`,
                    `• Wali: ${receipt.wali}`,
                    `• Program: ${receipt.program}`,
                    "Mohon informasi selanjutnya untuk verifikasi berkas & jadwal seleksi. Terima kasih."
                ].join('\n');
                waConfirm.href = `https://wa.me/${PPDB_PANITIA_WA}?text=${encodeURIComponent(msg)}`;
            }

            setPPDBStep(3);
        }

        function copyPPDBRegNo() {
            const regNo = currentPPDBReceipt?.regNo || document.getElementById('ppdb-card-regno')?.innerText || '';
            if (!regNo) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(regNo).then(() => showToast(`✅ Nomor ${regNo} disalin!`)).catch(() => showToast(`Nomor: ${regNo}`));
            } else {
                showToast(`Nomor: ${regNo}`);
            }
        }
        window.copyPPDBRegNo = copyPPDBRegNo;

        function generatePPDBCardCanvas(receipt) {
            const canvas = document.createElement('canvas');
            canvas.width = 1000;
            canvas.height = 640;
            const ctx = canvas.getContext('2d');

            // Background emerald gradient
            const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            grad.addColorStop(0, '#064e3b');
            grad.addColorStop(0.55, '#047857');
            grad.addColorStop(1, '#065f46');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Outer gold border
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 8;
            ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

            // Header
            ctx.fillStyle = '#fcd34d';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillText('KARTU BUKTI PENDAFTARAN PPDB', 64, 88);

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 38px sans-serif';
            ctx.fillText('PPTQ ASNAWIYYAH', 64, 134);

            ctx.fillStyle = '#d1fae5';
            ctx.font = '20px sans-serif';
            ctx.fillText('Pilangwetan • Kebonagung • Demak', 64, 166);

            // Badge Wave / TA
            const badgeText = String(receipt.waveCode || 'PPDB').toUpperCase();
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(740, 68, 196, 52);
            ctx.fillStyle = '#064e3b';
            ctx.font = 'bold 22px sans-serif';
            ctx.fillText(badgeText, 762, 102);

            // Divider
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(64, 196);
            ctx.lineTo(936, 196);
            ctx.stroke();

            // Registration number box
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(64, 224, 872, 100);
            ctx.fillStyle = '#d1fae5';
            ctx.font = 'bold 18px sans-serif';
            ctx.fillText('NOMOR PENDAFTARAN', 92, 260);
            ctx.fillStyle = '#fcd34d';
            ctx.font = 'bold 46px monospace';
            ctx.fillText(receipt.regNo, 92, 306);

            // Details grid
            const drawField = (label, value, x, y) => {
                ctx.fillStyle = '#a7f3d0';
                ctx.font = 'bold 16px sans-serif';
                ctx.fillText(label.toUpperCase(), x, y);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 24px sans-serif';
                ctx.fillText(String(value || '-').slice(0, 28), x, y + 32);
            };
            drawField('Nama Calon Santri', receipt.nama, 64, 376);
            drawField('NISN', receipt.nisn, 540, 376);
            drawField('Wali Santri', receipt.wali, 64, 456);
            drawField('Program Pilihan', receipt.program, 540, 456);
            drawField('Tanggal Daftar', receipt.tanggal, 64, 536);
            drawField('Status Seleksi', 'Pending (Menunggu Verifikasi)', 540, 536);

            // Footer
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.font = '16px sans-serif';
            ctx.fillText('Cek status mandiri: https://asnawiyyah.or.id/ppdb/   •   Panitia: 0811-2787-866', 64, 598);

            return canvas;
        }

        function downloadPPDBCard() {
            if (!currentPPDBReceipt) {
                showToast('Belum ada kartu pendaftaran untuk disimpan.');
                return;
            }
            const canvas = generatePPDBCardCanvas(currentPPDBReceipt);
            const link = document.createElement('a');
            link.download = `${currentPPDBReceipt.regNo}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            showToast(`✅ Kartu ${currentPPDBReceipt.regNo}.png disimpan!`);
        }
        window.downloadPPDBCard = downloadPPDBCard;

        async function sharePPDBCardToWA() {
            if (!currentPPDBReceipt) {
                showToast('Belum ada kartu pendaftaran untuk dibagikan.');
                return;
            }
            const text = [
                `*Bukti Pendaftaran PPDB PPTQ Asnawiyyah*`,
                `No. Pendaftaran: *${currentPPDBReceipt.regNo}*`,
                `Nama: ${currentPPDBReceipt.nama}`,
                `NISN: ${currentPPDBReceipt.nisn}`,
                `Program: ${currentPPDBReceipt.program}`,
                `Status: Pending`,
                `Cek status: https://asnawiyyah.or.id/ppdb/`
            ].join('\n');

            try {
                const canvas = generatePPDBCardCanvas(currentPPDBReceipt);
                const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
                if (blob && navigator.canShare) {
                    const file = new File([blob], `${currentPPDBReceipt.regNo}.png`, { type: 'image/png' });
                    if (navigator.canShare({ files: [file] })) {
                        await navigator.share({ title: 'Kartu Pendaftaran PPDB', text, files: [file] });
                        return;
                    }
                }
            } catch (e) {
                if (e && e.name === 'AbortError') return;
                console.warn('Share file fallback ke WhatsApp:', e);
            }

            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }
        window.sharePPDBCardToWA = sharePPDBCardToWA;

        function goToPPDBCheckStatus() {
            const nisn = currentPPDBReceipt?.nisn || '';
            togglePPDBSubPage('cek');
            const input = document.getElementById('search-nisn-input');
            if (input && nisn) {
                input.value = nisn;
                handleStatusCheck();
            }
        }
        window.goToPPDBCheckStatus = goToPPDBCheckStatus;

        function resetPPDBWizardToHome() {
            currentPPDBReceipt = null;
            setPPDBStep(1);
            switchTab('beranda');
        }
        window.resetPPDBWizardToHome = resetPPDBWizardToHome;

        async function handlePPDBSubmit(event) {
            event.preventDefault();

            const emis = collectPPDBEmisPayload();
            const nama = emis.nama_lengkap;
            const nisn = emis.nisn;
            const nik = emis.nik;
            const wali = emis.nama_wali || emis.nama_ayah || emis.nama_ibu;
            const whatsapp = emis.no_hp_ortu;
            const program = document.getElementById('ppdb-program').value.trim();
            const jalur = (document.getElementById('ppdb-jalur')?.value || 'Reguler').trim();

            const fileKK = document.getElementById('ppdb-dok-kk')?.files?.[0] || null;
            const fileAkta = document.getElementById('ppdb-dok-akta')?.files?.[0] || null;
            const fileFoto = document.getElementById('ppdb-dok-foto')?.files?.[0] || null;
            const fileIjazah = document.getElementById('ppdb-dok-ijazah')?.files?.[0] || null;

            const btn = document.getElementById('submit-btn');
            const btnIcon = document.getElementById('submit-btn-icon');
            const btnText = document.getElementById('submit-btn-text');

            if (!isApiConfigured()) {
                showToast("Maaf, API pendaftaran belum terpasang (WEB_APP_URL kosong).");
                return;
            }

            if (!fileKK || !fileAkta || !fileFoto) {
                showToast("⚠️ Berkas wajib (KK, Akta Kelahiran, dan Pas Foto) harus diunggah.");
                return;
            }

            btn.disabled = true;
            btnIcon.className = "fa-solid fa-spinner animate-spin mr-2";
            btnText.innerText = "Mengompres & mengunggah berkas...";

            try {
                const [kkData, aktaData, fotoData, ijazahData] = await Promise.all([
                    encodePPDBFile(fileKK, 'KK'),
                    encodePPDBFile(fileAkta, 'Akta'),
                    encodePPDBFile(fileFoto, 'Pas Foto'),
                    encodePPDBFile(fileIjazah, 'Ijazah/SKL')
                ]);

                btnText.innerText = "Mengirim data & dokumen ke server...";

                const response = await apiPost("submitPPDB", {
                    nama,
                    nisn,
                    nik,
                    wali,
                    whatsapp,
                    program,
                    jalur,
                    emis,
                    files: {
                        kk: kkData,
                        akta: aktaData,
                        foto: fotoData,
                        ijazah: ijazahData
                    }
                });

                if (response && response.status === "success") {
                    const waveCode = response.waveCode || (currentActivePPDBWave && currentActivePPDBWave.kode) || '';
                    const regNo = formatPPDBRegNo(response.id, waveCode);
                    const tanggal = new Date().toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                    });
                    const receipt = {
                        rawId: response.id || '',
                        regNo,
                        waveCode: response.waveCode || (currentActivePPDBWave && currentActivePPDBWave.kode) || '',
                        waveName: response.waveName || (currentActivePPDBWave && currentActivePPDBWave.nama) || '',
                        nama,
                        nisn: nisn || nik,
                        wali,
                        program,
                        tanggal,
                        hasDokumen: response.hasDokumen || {
                            kk: Boolean(fileKK),
                            akta: Boolean(fileAkta),
                            foto: Boolean(fileFoto),
                            ijazah: Boolean(fileIjazah)
                        }
                    };
                    showToast(`Alhamdulillah! Terdaftar dengan No. ${regNo}`);
                    document.getElementById('ppdbForm').reset();
                    resetPPDBFileLabels();
                    renderPPDBReceiptCard(receipt);
                } else if (response && response.status === "closed") {
                    showToast("⚠️ " + (response.message || "Pendaftaran sedang ditutup."));
                    loadActivePPDBWave();
                } else if (response && response.status === "duplicate") {
                    showToast("⚠️ " + response.message);
                } else {
                    showToast("❌ " + (response ? response.message : "Pendaftaran gagal diproses."));
                }
            } catch (error) {
                console.error("Gagal submit pendaftaran:", error);
                showToast("❌ " + (error.message || "Terjadi kendala koneksi ke database. Silakan coba kembali."));
            } finally {
                btn.disabled = false;
                btnIcon.className = "fa-solid fa-circle-check";
                btnText.innerText = "Kirim Formulir & Berkas";
            }
        }

        function getPPDBStatusBadgeHTML(rawStatus) {
            const s = String(rawStatus || 'Pending').toLowerCase();
            if (s === 'pending') {
                return `<span class="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-bold">Sedang Ditinjau (Pending)</span>`;
            }
            if (s === 'berkas lengkap') {
                return `<span class="bg-sky-100 text-sky-800 text-xs px-2.5 py-1 rounded-full font-bold">Berkas Lengkap</span>`;
            }
            if (s === 'menunggu ujian') {
                return `<span class="bg-indigo-100 text-indigo-800 text-xs px-2.5 py-1 rounded-full font-bold">Menunggu Ujian Seleksi</span>`;
            }
            if (s === 'diterima' || s === 'lulus') {
                return `<span class="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-1 rounded-full font-bold">Selamat! Diterima</span>`;
            }
            if (s === 'ditolak' || s === 'gugur') {
                return `<span class="bg-rose-100 text-rose-800 text-xs px-2.5 py-1 rounded-full font-bold">Ditolak / Belum Lolos</span>`;
            }
            return `<span class="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-full font-bold">${escapeHtml(rawStatus || 'Pending')}</span>`;
        }

        async function handleStatusCheck() {
            const nisnInput = document.getElementById('search-nisn-input').value.trim();
            const resultBox = document.getElementById('status-result-box');
            const btnText = document.getElementById('search-btn-text');
            const spinner = document.getElementById('search-spinner');

            if (!nisnInput || nisnInput.length < 5) {
                showToast("Masukkan 10 digit NISN yang valid!");
                return;
            }

            if (!isApiConfigured()) {
                showToast("Maaf, API status kelulusan belum terpasang.");
                return;
            }

            spinner.classList.remove('hidden');
            btnText.innerText = "Mencari data...";

            try {
                const response = await apiGet("checkStatus", { nisn: nisnInput });
                resultBox.classList.remove('hidden');
                if (response.status === "success") {
                    const student = response.data;
                    const statusBadge = getPPDBStatusBadgeHTML(student.status);
                    const docs = student.hasDokumen || null;
                    const docBadge = (ok, opt = false) => ok
                        ? `<span class="text-emerald-700 font-bold"><i class="fa-solid fa-circle-check mr-1"></i>Diterima</span>`
                        : (opt
                            ? `<span class="text-slate-400">Opsional</span>`
                            : `<span class="text-amber-600 font-semibold">Belum Ada</span>`);

                    const docChecklistHTML = docs ? `
                        <div class="mt-3 pt-3 border-t border-slate-200/60 space-y-1.5 text-[11px]">
                            <span class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Kelengkapan Berkas</span>
                            <div class="flex justify-between"><span class="text-slate-500">Kartu Keluarga (KK)</span>${docBadge(docs.kk)}</div>
                            <div class="flex justify-between"><span class="text-slate-500">Akta Kelahiran</span>${docBadge(docs.akta)}</div>
                            <div class="flex justify-between"><span class="text-slate-500">Pas Foto</span>${docBadge(docs.foto)}</div>
                            <div class="flex justify-between"><span class="text-slate-500">Ijazah / SKL</span>${docBadge(docs.ijazah, true)}</div>
                        </div>
                    ` : '';

                    resultBox.innerHTML = `
                            <div class="text-center pb-3 border-b border-slate-200/60 mb-3">
                                <h4 class="font-bold text-slate-800 text-sm">Data Santri Ditemukan</h4>
                                <p class="text-[10px] text-slate-400">Terdaftar tanggal: ${escapeHtml(student.tanggalDaftar)}</p>
                            </div>
                            <div class="space-y-2 text-xs">
                                <div class="flex justify-between"><span class="text-slate-400">Nama Santri:</span><span class="font-bold text-slate-700">${escapeHtml(student.nama)}</span></div>
                                <div class="flex justify-between"><span class="text-slate-400">NISN:</span><span class="font-bold text-slate-700">${escapeHtml(student.nisn)}</span></div>
                                <div class="flex justify-between"><span class="text-slate-400">Wali Santri:</span><span class="font-bold text-slate-700">${escapeHtml(student.wali)}</span></div>
                                <div class="flex justify-between"><span class="text-slate-400">Program Studi:</span><span class="font-bold text-slate-700">${escapeHtml(student.program)}</span></div>
                                <div class="flex justify-between items-center pt-2 border-t border-slate-200/60"><span class="text-slate-400">Status Seleksi:</span>${statusBadge}</div>
                            </div>
                            ${docChecklistHTML}
                        `;
                } else if (response.status === "not_found") {
                    resultBox.innerHTML = `
                            <div class="text-center space-y-2 p-3">
                                <i class="fa-solid fa-user-slash text-rose-500 text-2xl"></i>
                                <h4 class="font-bold text-slate-800 text-xs">NISN Tidak Ditemukan</h4>
                                <p class="text-[11px] text-slate-500 leading-relaxed">Maaf, nomor NISN <strong>${escapeHtml(nisnInput)}</strong> belum terdaftar di sistem PPDB kami.</p>
                            </div>
                        `;
                } else {
                    showToast(response.message || "Gagal mengambil data.");
                }
            } catch (err) {
                console.error("Gagal verifikasi status santri:", err);
                showToast("Database tidak merespon. Mohon periksa kembali koneksi.");
            } finally {
                spinner.classList.add('hidden');
                btnText.innerText = "Cari Data Santri";
            }
        }
