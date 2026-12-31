/**
 * ============================================================================
 * 03_PPDB.gs
 * PPTQ Asnawiyyah Backend Architecture - Penerimaan Peserta Didik Baru
 * ============================================================================
 * Tanggung Jawab Domain:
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
 * Tidak memanggil setSharing(ANYONE_WITH_LINK) demi keamanan dokumen kependudukan (PII).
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
    // Sengaja PRIVAT — hanya akun panitia/admin yang memiliki akses folder
    return "https://drive.google.com/file/d/" + file.getId() + "/view";
  } catch (err) {
    Logger.log("[PPDB DRIVE UPLOAD ERROR] " + label + ": " + err.toString());
    throw new Error("Gagal mengunggah berkas " + label + ": " + err.message);
  }
}

/**
 * Pastikan header kolom H-K (Dok_KK, Dok_Akta, Dok_Foto, Dok_Ijazah) tersedia di sheet Pendaftar.
 */
function ensurePPDBDocHeaders_(sheet) {
  try {
    if (sheet.getLastColumn() < 11) {
      sheet.getRange(1, 8, 1, 4).setValues([["Dok_KK", "Dok_Akta", "Dok_Foto", "Dok_Ijazah"]]);
    } else {
      var h = sheet.getRange(1, 8, 1, 4).getValues()[0];
      if (!h[0]) sheet.getRange(1, 8).setValue("Dok_KK");
      if (!h[1]) sheet.getRange(1, 9).setValue("Dok_Akta");
      if (!h[2]) sheet.getRange(1, 10).setValue("Dok_Foto");
      if (!h[3]) sheet.getRange(1, 11).setValue("Dok_Ijazah");
    }
  } catch (e) {
    Logger.log("[PPDB HEADER WARN] " + e.toString());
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

  for (let i = 1; i < data.length; i++) {

    if (
      String(data[i][2]).trim() ===
      String(nisn).trim()
    ) {

      // Kembalikan boolean kelengkapan berkas (tanpa membuka URL dokumen sensitif ke publik)
      foundStudent = {
        nama: data[i][1],
        nisn: data[i][2],
        wali: data[i][3],
        program: data[i][5],
        status: data[i][6] || "Pending",
        tanggalDaftar: formatDate(data[i][0]),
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
    return {
      status: "success",
      data: foundStudent
    };
  }

  return {
    status: "not_found",
    message: "NISN tidak terdaftar"
  };
}


// ============================================================
// PUBLIC API: SUBMIT PENDAFTARAN PPDB
// ============================================================

function submitPendaftaran(payload) {
  try {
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

    ensurePPDBDocHeaders_(pendaftarSheet);

    const nama = payload.nama;
    const nisn = payload.nisn;
    const wali = payload.wali;
    const whatsapp = payload.whatsapp;
    const program = payload.program;
    const status = "Pending";
    const timestamp = new Date();

    if (!nama || !nisn || !whatsapp || !program) {
      return {
        status: "error",
        message: "Data pendaftaran tidak lengkap"
      };
    }

    const rawData =
      pendaftarSheet
        .getDataRange()
        .getValues();

    for (let i = 1; i < rawData.length; i++) {

      if (
        String(rawData[i][2]).trim() ===
        String(nisn).trim()
      ) {

        return {
          status: "duplicate",
          message:
            "NISN tersebut sudah terdaftar di sistem!"
        };
      }
    }

    // Upload berkas ke Google Drive privat jika dikirim
    const files = payload.files || {};
    const dokKK = files.kk ? savePPDBFileToDrive_(files.kk, "KK", nisn) : "";
    const dokAkta = files.akta ? savePPDBFileToDrive_(files.akta, "AKTA", nisn) : "";
    const dokFoto = files.foto ? savePPDBFileToDrive_(files.foto, "FOTO", nisn) : "";
    const dokIjazah = files.ijazah ? savePPDBFileToDrive_(files.ijazah, "IJAZAH", nisn) : "";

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
      dokIjazah
    ]);

    // Replikasi Server-Side Pendaftaran PPDB ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/pendaftar_ppdb?on_conflict=id", "POST", {
          id: newId,
          tanggal_daftar: formattedDate,
          nama: String(nama).trim(),
          nisn: String(nisn).trim(),
          wali: String(wali || "").trim(),
          whatsapp: String(whatsapp).trim(),
          no_wa: String(whatsapp).trim(),
          program: String(program).trim(),
          status: status,
          dok_kk: dokKK,
          dok_akta: dokAkta,
          dok_foto: dokFoto,
          dok_ijazah: dokIjazah,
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
      message: "Pendaftaran & berkas berhasil disimpan",
      hasDokumen: {
        kk: Boolean(dokKK),
        akta: Boolean(dokAkta),
        foto: Boolean(dokFoto),
        ijazah: Boolean(dokIjazah)
      }
    };
  } catch (err) {
    return {
      status: "error",
      message: err.message || err.toString()
    };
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

    // Replikasi Server-Side Update Status PPDB ke Supabase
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
      return {
        status: "success",
        data: []
      };
    }

    const data = pendaftarSheet.getDataRange().getValues();
    const listPendaftar = [];

    for (let i = 1; i < data.length; i++) {
      if (!data[i][1]) continue;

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
        dok_ijazah: String(data[i][10] || "")
      });
    }

    return {
      status: "success",
      data: listPendaftar
    };
  } catch (err) {
    return {
      status: "error",
      message: err.toString(),
      data: []
    };
  }
}
