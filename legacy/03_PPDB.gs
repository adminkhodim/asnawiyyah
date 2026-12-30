/**
 * ============================================================================
 * 03_PPDB.gs
 * PPTQ Asnawiyyah Backend Architecture - Penerimaan Peserta Didik Baru
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Pengecekan Status Pendaftaran Santri Baru (checkStatusPendaftar via NISN)
 *  - Form Submission Pendaftaran Baru (submitPendaftaran + replikasi Supabase)
 *  - Ambil Data Seluruh Pendaftar untuk Dashboard Admin (getPendaftarData)
 *  - Update Status Seleksi Pendaftar (updateStatusPendaftar + replikasi Supabase)
 * ============================================================================
 */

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

      foundStudent = {
        nama: data[i][1],
        nisn: data[i][2],
        wali: data[i][3],
        program: data[i][5],
        status: data[i][6] || "Pending",
        tanggalDaftar: formatDate(data[i][0])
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
    status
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
    message: "Pendaftaran berhasil disimpan"
  };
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
        status: String(data[i][6] || "Pending")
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
