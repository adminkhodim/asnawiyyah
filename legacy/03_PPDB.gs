/**
 * ============================================================================
 * 03_PPDB.gs
 * PPTQ Asnawiyyah Backend Architecture - Penerimaan Peserta Didik Baru
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Manajemen Gelombang Pendaftaran (Gelombang_PPDB sheet + psb_waves Supabase)
 *  - Pengecekan Status Pendaftaran Santri Baru (checkStatusPendaftar via NISN)
 *  - Form Submission Pendaftaran Baru + Upload Berkas Privat ke Google Drive
 *  - Ambil Data Seluruh Pendaftar + Link Berkas untuk Dashboard Admin (getPendaftarData)
 *  - Update Status Seleksi Pendaftar (updateStatusPendaftar + replikasi Supabase)
 *
 * Status Seleksi Resmi:
 *  - Pending | Berkas Lengkap | Menunggu Ujian | Diterima | Ditolak
 * ============================================================================
 */

var PPDB_ALLOWED_STATUSES = [
  "Pending",
  "Berkas Lengkap",
  "Menunggu Ujian",
  "Diterima",
  "Ditolak"
];

var PPDB_WAVES_SHEET_NAME = "Gelombang_PPDB";

/**
 * Pastikan folder privat PPDB_Berkas ada di bawah FOLDER_ID (tanpa sharing publik).
 */
function getOrCreatePPDBFolder_() {
  var rootFolder = DriveApp.getFolderById(FOLDER_ID);
  var it = rootFolder.getFoldersByName("PPDB_Berkas");
  if (it.hasNext()) {
    return it.next();
  }
  return rootFolder.createFolder("PPDB_Berkas");
}

/**
 * Simpan 1 berkas pendaftar (KK / Akta / Pas Foto / Ijazah) ke Google Drive secara PRIVAT.
 */
function savePPDBFileToDrive_(fileObj, label, nisn) {
  if (!fileObj || !fileObj.base64) return "";
  try {
    var folder = getOrCreatePPDBFolder_();
    var decoded = Utilities.base64Decode(fileObj.base64);
    var safeName = String(fileObj.name || "berkas").replace(/[^a-zA-Z0-9._-]/g, "_");
    var fileName = "PPDB_" + String(nisn).trim() + "_" + label + "_" + new Date().getTime() + "_" + safeName;
    var blob = Utilities.newBlob(
      decoded,
      fileObj.mimeType || "application/octet-stream",
      fileName
    );
    var file = folder.createFile(blob);
    return "https://drive.google.com/file/d/" + file.getId() + "/view";
  } catch (err) {
    Logger.log("[PPDB DRIVE UPLOAD ERROR] " + label + ": " + err.toString());
    throw new Error("Gagal mengunggah berkas " + label + ": " + err.message);
  }
}

/**
 * Pastikan header kolom H-O (Dok_KK..EMIS_JSON) tersedia di sheet Pendaftar.
 */
function ensurePPDBDocHeaders_(sheet) {
  try {
    var headers = ["Dok_KK", "Dok_Akta", "Dok_Foto", "Dok_Ijazah", "Wave_Code", "Wave_Name", "Jalur", "EMIS_JSON"];
    var existing = sheet.getRange(1, 8, 1, headers.length).getValues()[0];
    for (var i = 0; i < headers.length; i++) {
      if (!existing[i]) {
        sheet.getRange(1, 8 + i).setValue(headers[i]);
      }
    }
  } catch (e) {
    Logger.log("[PPDB HEADER WARN] " + e.toString());
  }
}

/**
 * Konversi Date atau string menjadi format YYYY-MM-DD aman untuk perbandingan tanggal.
 */
function toIsoDateOnly_(val) {
  if (!val) return "";
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, "Asia/Jakarta", "yyyy-MM-dd");
  }
  var s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  var d = new Date(s);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, "Asia/Jakarta", "yyyy-MM-dd");
  }
  return "";
}

/**
 * Pastikan sheet Gelombang_PPDB ada beserta 1 gelombang default awal.
 */
function getOrCreatePPDBWavesSheet_(ss) {
  var sheet = ss.getSheetByName(PPDB_WAVES_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(PPDB_WAVES_SHEET_NAME);
    sheet.appendRow([
      "ID", "Nama", "Kode", "Tanggal_Mulai", "Tanggal_Selesai",
      "Kuota_Total", "Jalur_List", "Biaya", "Status", "Updated_At"
    ]);
    sheet.appendRow([
      "WAV_2026_G1",
      "Gelombang 1 — TA 2026/2027",
      "G1",
      "2026-01-01",
      "2026-12-31",
      100,
      "Reguler,Tahfidz,Prestasi",
      0,
      "Aktif",
      new Date().toISOString()
    ]);
  }
  return sheet;
}

/**
 * Hitung jumlah pendaftar per wave_code (dan total tanpa wave_code untuk fallback).
 */
function countApplicantsByWave_(ss) {
  var counts = { __total: 0 };
  var pSheet = ss.getSheetByName("Pendaftar");
  if (!pSheet) return counts;
  var rows = pSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (!rows[i][1]) continue;
    counts.__total++;
    var code = String(rows[i][11] || "").trim().toUpperCase();
    if (code) {
      counts[code] = (counts[code] || 0) + 1;
    }
  }
  return counts;
}

// ============================================================
// PUBLIC & ADMIN API: GELOMBANG PPDB
// ============================================================

function getPPDBWavesData(onlyPublic) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = getOrCreatePPDBWavesSheet_(ss);
    var rows = sheet.getDataRange().getValues();
    var counts = countApplicantsByWave_(ss);
    var today = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
    var waves = [];

    for (var i = 1; i < rows.length; i++) {
      var id = String(rows[i][0] || "").trim();
      if (!id) continue;
      var nama = String(rows[i][1] || "").trim();
      var kode = String(rows[i][2] || "G1").trim().toUpperCase();
      var startDate = toIsoDateOnly_(rows[i][3]);
      var endDate = toIsoDateOnly_(rows[i][4]);
      var quotaTotal = Number(rows[i][5]) || 0;
      var jalurRaw = String(rows[i][6] || "Reguler").trim();
      var tracks = jalurRaw.split(",").map(function(t) { return t.trim(); }).filter(Boolean);
      if (tracks.length === 0) tracks = ["Reguler"];
      var biaya = Number(rows[i][7]) || 0;
      var status = String(rows[i][8] || "Nonaktif").trim();

      var terisi = counts[kode] || 0;
      var sisaKuota = quotaTotal > 0 ? Math.max(0, quotaTotal - terisi) : null;
      var isActive = status.toLowerCase() === "aktif";
      var inDateRange = (!startDate || today >= startDate) && (!endDate || today <= endDate);
      var hasQuota = quotaTotal <= 0 || terisi < quotaTotal;
      var isOpen = isActive && inDateRange && hasQuota;

      var closedReason = "";
      if (!isActive) closedReason = "Gelombang dinonaktifkan panitia.";
      else if (startDate && today < startDate) closedReason = "Pendaftaran belum dibuka.";
      else if (endDate && today > endDate) closedReason = "Periode pendaftaran telah berakhir.";
      else if (!hasQuota) closedReason = "Kuota pendaftaran sudah penuh.";

      waves.push({
        id: id,
        nama: nama,
        kode: kode,
        startDate: startDate,
        endDate: endDate,
        quotaTotal: quotaTotal,
        terisi: terisi,
        sisaKuota: sisaKuota,
        tracks: tracks,
        biaya: biaya,
        status: status,
        isOpen: isOpen,
        closedReason: closedReason
      });
    }

    if (onlyPublic) {
      var activeWave = null;
      for (var j = 0; j < waves.length; j++) {
        if (waves[j].isOpen) { activeWave = waves[j]; break; }
      }
      if (!activeWave) {
        for (var k = 0; k < waves.length; k++) {
          if (waves[k].status.toLowerCase() === "aktif") { activeWave = waves[k]; break; }
        }
      }
      return {
        status: "success",
        isOpen: Boolean(activeWave && activeWave.isOpen),
        activeWave: activeWave,
        waves: waves
      };
    }

    return { status: "success", data: waves };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

function savePPDBWave(payload) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = getOrCreatePPDBWavesSheet_(ss);
    var rows = sheet.getDataRange().getValues();

    var id = String((payload && payload.id) || "").trim();
    var nama = String((payload && payload.nama) || "").trim();
    var kode = String((payload && payload.kode) || "G1").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    var startDate = toIsoDateOnly_(payload && payload.startDate);
    var endDate = toIsoDateOnly_(payload && payload.endDate);
    var quotaTotal = Number(payload && payload.quotaTotal) || 0;
    var tracksInput = (payload && payload.tracks) || "Reguler";
    var tracksArr = Array.isArray(tracksInput)
      ? tracksInput.map(function(t) { return String(t).trim(); }).filter(Boolean)
      : String(tracksInput).split(",").map(function(t) { return t.trim(); }).filter(Boolean);
    if (tracksArr.length === 0) tracksArr = ["Reguler"];
    var jalurList = tracksArr.join(",");
    var biaya = Number(payload && payload.biaya) || 0;
    var status = String((payload && payload.status) || "Aktif").trim();
    var nowIso = new Date().toISOString();

    if (!nama || !kode) {
      return { status: "error", message: "Nama dan kode gelombang wajib diisi." };
    }

    var isEdit = false;
    var targetId = id;
    if (id) {
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === id) {
          sheet.getRange(i + 1, 2, 1, 9).setValues([[
            nama, kode, startDate, endDate, quotaTotal, jalurList, biaya, status, nowIso
          ]]);
          isEdit = true;
          break;
        }
      }
    }

    if (!isEdit) {
      targetId = "WAV_" + new Date().getTime();
      sheet.appendRow([
        targetId, nama, kode, startDate, endDate, quotaTotal, jalurList, biaya, status, nowIso
      ]);
    }

    // Replikasi server-side ke Supabase (tabel opsional psb_waves)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/psb_waves?on_conflict=id", "POST", {
          id: targetId,
          nama: nama,
          kode: kode,
          start_date: startDate || null,
          end_date: endDate || null,
          quota_total: quotaTotal,
          tracks: jalurList,
          registration_fee: biaya,
          status: status,
          updated_at: nowIso
        });
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE WAVE ERROR] " + sbErr.message);
    }

    return {
      status: "success",
      success: true,
      id: targetId,
      message: isEdit ? "Gelombang berhasil diperbarui!" : "Gelombang baru berhasil ditambahkan!"
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function deletePPDBWave(payload) {
  try {
    var id = String((payload && (payload.id || payload.waveId)) || "").trim();
    if (!id) return { status: "error", message: "ID gelombang wajib diisi." };

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = getOrCreatePPDBWavesSheet_(ss);
    var rows = sheet.getDataRange().getValues();

    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]).trim() === id) {
        sheet.deleteRow(i + 1);
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/psb_waves?id=eq." + encodeURIComponent(id), "DELETE");
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE DELETE WAVE ERROR] " + sbErr.message);
        }
        return { status: "success", success: true, message: "Gelombang berhasil dihapus!" };
      }
    }
    return { status: "not_found", message: "Gelombang tidak ditemukan." };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

// ============================================================
// PUBLIC API: CHECK STATUS PENDAFTAR
// ============================================================

function checkStatusPendaftar(nisn) {
  const pendaftarSheet =
    SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName("Pendaftar");

  if (!pendaftarSheet) {
    return {
      status: "error",
      message: "Sheet Pendaftar tidak ditemukan"
    };
  }

  const data =
    pendaftarSheet
      .getDataRange()
      .getValues();

  let foundStudent = null;

  var key = String(nisn || "").trim();
  for (let i = 1; i < data.length; i++) {
    var rowNisn = String(data[i][2] || "").trim();
    var rowEmis = {};
    if (data[i][14]) {
      try { rowEmis = JSON.parse(String(data[i][14])); } catch (e) { rowEmis = {}; }
    }
    var rowNik = String(rowEmis.nik || "").trim();
    if (key && (rowNisn === key || (rowNik && rowNik === key))) {
      foundStudent = {
        nama: data[i][1],
        nisn: data[i][2] || rowNik,
        wali: data[i][3],
        program: data[i][5],
        status: data[i][6] || "Pending",
        tanggalDaftar: formatDate(data[i][0]),
        waveCode: String(data[i][11] || ""),
        waveName: String(data[i][12] || ""),
        jalur: String(data[i][13] || "Reguler"),
        hasDokumen: {
          kk: Boolean(data[i][7]),
          akta: Boolean(data[i][8]),
          foto: Boolean(data[i][9]),
          ijazah: Boolean(data[i][10])
        }
      };
      break;
    }
  }

  if (foundStudent) {
    return { status: "success", data: foundStudent };
  }
  return { status: "not_found", message: "NISN tidak terdaftar" };
}


// ============================================================
// PUBLIC API: SUBMIT PENDAFTARAN PPDB
// ============================================================

function submitPendaftaran(payload) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const pendaftarSheet = ss.getSheetByName("Pendaftar");

    if (!pendaftarSheet) {
      return { status: "error", message: "Sheet Pendaftar tidak ditemukan" };
    }

    ensurePPDBDocHeaders_(pendaftarSheet);

    // Cek gelombang aktif & kuota (Tutup Otomatis)
    const waveInfo = getPPDBWavesData(true);
    const activeWave = waveInfo && waveInfo.activeWave ? waveInfo.activeWave : null;
    if (!waveInfo || !waveInfo.isOpen || !activeWave) {
      return {
        status: "closed",
        message: (activeWave && activeWave.closedReason) || "Pendaftaran saat ini sedang ditutup."
      };
    }

    const nama = String(payload.nama || "").trim();
    const nisn = String(payload.nisn || "").trim();
    const emisData = (payload.emis && typeof payload.emis === "object") ? payload.emis : {};
    const nik = String(payload.nik || emisData.nik || "").trim();
    const wali = String(payload.wali || emisData.nama_ayah || emisData.nama_wali || emisData.nama_ibu || "").trim();
    const whatsapp = String(payload.whatsapp || emisData.no_hp_ortu || "").trim();
    const program = String(payload.program || "").trim();
    const jalur = String(payload.jalur || (activeWave.tracks && activeWave.tracks[0]) || "Reguler").trim();
    const status = "Pending";
    const timestamp = new Date();

    if (!nama || !whatsapp || !program) {
      return { status: "error", message: "Data pendaftaran wajib (nama, WhatsApp, program) belum lengkap." };
    }
    if (!nik && !nisn) {
      return { status: "error", message: "NIK atau NISN wajib diisi." };
    }

    const rawData = pendaftarSheet.getDataRange().getValues();
    for (let i = 1; i < rawData.length; i++) {
      var existNisn = String(rawData[i][2] || "").trim();
      var existEmis = {};
      if (rawData[i][14]) {
        try { existEmis = JSON.parse(String(rawData[i][14])); } catch (e) { existEmis = {}; }
      }
      var existNik = String(existEmis.nik || "").trim();
      if (nik && existNik && existNik === nik) {
        return {
          status: "duplicate",
          message: "NIK tersebut sudah terdaftar di sistem!"
        };
      }
      if (nisn && existNisn && existNisn === nisn) {
        return {
          status: "duplicate",
          message: "NISN tersebut sudah terdaftar di sistem!"
        };
      }
    }

    // Lengkapi default EMIS
    emisData.nik = nik;
    emisData.nisn = nisn;
    emisData.nama_lengkap = nama;
    emisData.agama = emisData.agama || "Islam";
    emisData.kewarganegaraan = emisData.kewarganegaraan || "WNI";
    emisData.no_hp_ortu = whatsapp;
    const emisJsonStr = JSON.stringify(emisData);

    // Upload berkas ke Google Drive privat jika dikirim
    const files = payload.files || {};
    const dokKK = files.kk ? savePPDBFileToDrive_(files.kk, "KK", nik || nisn) : "";
    const dokAkta = files.akta ? savePPDBFileToDrive_(files.akta, "AKTA", nik || nisn) : "";
    const dokFoto = files.foto ? savePPDBFileToDrive_(files.foto, "FOTO", nik || nisn) : "";
    const dokIjazah = files.ijazah ? savePPDBFileToDrive_(files.ijazah, "IJAZAH", nik || nisn) : "";

    const newId = "PPDB_" + timestamp.getTime();
    const nowIso = timestamp.toISOString();
    const formattedDate = typeof formatDate === "function" ? formatDate(timestamp) : nowIso.split("T")[0];

    pendaftarSheet.appendRow([
      timestamp,
      nama,
      String(nisn),
      wali,
      String(whatsapp),
      program,
      status,
      dokKK,
      dokAkta,
      dokFoto,
      dokIjazah,
      activeWave.kode,
      activeWave.nama,
      jalur,
      emisJsonStr
    ]);

    // Replikasi Server-Side Pendaftaran PPDB ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/pendaftar_ppdb?on_conflict=id", "POST", {
          id: newId,
          tanggal_daftar: formattedDate,
          nama: nama,
          nisn: nisn || nik,
          wali: wali,
          whatsapp: whatsapp,
          no_wa: whatsapp,
          program: program,
          status: status,
          dok_kk: dokKK,
          dok_akta: dokAkta,
          dok_foto: dokFoto,
          dok_ijazah: dokIjazah,
          wave_code: activeWave.kode,
          wave_name: activeWave.nama,
          jalur: jalur,
          emis_data: emisData,
          created_at: nowIso,
          timestamp: nowIso
        });
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE PPDB ERROR] " + sbErr.message);
    }

    return {
      status: "success",
      id: newId,
      waveCode: activeWave.kode,
      waveName: activeWave.nama,
      jalur: jalur,
      message: "Pendaftaran & berkas berhasil disimpan",
      hasDokumen: {
        kk: Boolean(dokKK),
        akta: Boolean(dokAkta),
        foto: Boolean(dokFoto),
        ijazah: Boolean(dokIjazah)
      }
    };
  } catch (err) {
    return { status: "error", message: err.message || err.toString() };
  }
}


// ============================================================
// ADMIN API: UPDATE STATUS PENDAFTAR PPDB
// ============================================================

function updateStatusPendaftar(payload) {
  try {
    const nisn = String((payload && payload.nisn) || "").trim();
    const newStatus = String((payload && payload.status) || "").trim();

    if (!nisn || !newStatus) {
      return { status: "error", message: "NISN dan status wajib diisi" };
    }

    if (PPDB_ALLOWED_STATUSES.indexOf(newStatus) === -1) {
      return {
        status: "error",
        message: "Status tidak valid. Pilih: " + PPDB_ALLOWED_STATUSES.join(", ")
      };
    }

    const pendaftarSheet =
      SpreadsheetApp
        .getActiveSpreadsheet()
        .getSheetByName("Pendaftar");

    if (!pendaftarSheet) {
      return { status: "error", message: "Sheet Pendaftar tidak ditemukan" };
    }

    const data = pendaftarSheet.getDataRange().getValues();
    let updated = false;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][2]).trim() === nisn) {
        pendaftarSheet.getRange(i + 1, 7).setValue(newStatus);
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { status: "not_found", message: "NISN tidak ditemukan di sheet Pendaftar" };
    }

    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase(
          "/rest/v1/pendaftar_ppdb?nisn=eq." + encodeURIComponent(nisn),
          "PATCH",
          { status: newStatus }
        );
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE UPDATE PPDB ERROR] " + sbErr.message);
    }

    return {
      status: "success",
      success: true,
      message: "Status pendaftar berhasil diubah ke: " + newStatus
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}


// ============================================================
// ADMIN API: GET ALL PENDAFTAR PPDB
// ============================================================

function getPendaftarData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const pendaftarSheet = ss.getSheetByName("Pendaftar");
    if (!pendaftarSheet) {
      return { status: "success", data: [] };
    }

    const data = pendaftarSheet.getDataRange().getValues();
    const listPendaftar = [];

    for (let i = 1; i < data.length; i++) {
      if (!data[i][1]) continue;

      var emisObj = {};
      if (data[i][14]) {
        try { emisObj = JSON.parse(String(data[i][14])); } catch (e) { emisObj = {}; }
      }
      listPendaftar.push({
        tanggalDaftar: formatDate(data[i][0]),
        nama: String(data[i][1] || ""),
        nisn: String(data[i][2] || ""),
        wali: String(data[i][3] || ""),
        whatsapp: String(data[i][4] || ""),
        program: String(data[i][5] || ""),
        status: String(data[i][6] || "Pending"),
        dok_kk: String(data[i][7] || ""),
        dok_akta: String(data[i][8] || ""),
        dok_foto: String(data[i][9] || ""),
        dok_ijazah: String(data[i][10] || ""),
        wave_code: String(data[i][11] || ""),
        wave_name: String(data[i][12] || ""),
        jalur: String(data[i][13] || "Reguler"),
        emis: emisObj
      });
    }

    return { status: "success", data: listPendaftar };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}
