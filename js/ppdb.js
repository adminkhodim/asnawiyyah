        // ==================== PPDB & PENDAFTARAN ====================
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

        async function handlePPDBSubmit(event) {
            event.preventDefault();

            const nama = document.getElementById('ppdb-nama').value;
            const nisn = document.getElementById('ppdb-nisn').value;
            const wali = document.getElementById('ppdb-wali').value;
            const whatsapp = document.getElementById('ppdb-whatsapp').value;
            const program = document.getElementById('ppdb-program').value;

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
                    wali,
                    whatsapp,
                    program,
                    files: {
                        kk: kkData,
                        akta: aktaData,
                        foto: fotoData,
                        ijazah: ijazahData
                    }
                });

                if (response && response.status === "success") {
                    showToast("Alhamdulillah! Pendaftaran & berkas Anda berhasil disimpan.");
                    document.getElementById('ppdbForm').reset();
                    resetPPDBFileLabels();
                    setTimeout(() => { switchTab('beranda'); }, 2500);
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
                btnText.innerText = "Kirim Formulir & Berkas Pendaftaran";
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
