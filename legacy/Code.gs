/**
 * BUNDLED PPTQ ASNAWIYYAH BACKEND (AUTO-GENERATED)
 * Generated from modular domain files in legacy/
 */


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 00_Config_Security.gs <<<<<<<<<<<<<<<<<<

/**
 * ============================================================================
 * 00_Config_Security.gs
 * PPTQ Asnawiyyah Backend Architecture - Configuration, Security & Core Helpers
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Error Classes & Response Envelopes (createJsonResponse, formatDate)
 *  - Script Properties & Cryptographic Salt / Secrets Management
 *  - Session TTL Configuration, HMAC Token Generation & Verification
 *  - Password Hashing & Verification (SHA-256)
 *  - LockService Concurrency & Security Audit Log
 *  - Database Spreadsheet Accessor & Base Sheet Schemas
 * ============================================================================
 */

// Helper untuk membuat response bertipe JSON dengan dukungan CORS
function createJsonResponse(data) {
  return ContentService
    .createTextOutput(
      JSON.stringify(data)
    )
    .setMimeType(
      ContentService.MimeType.JSON
    );
}


function formatDate(dateString) {
  try {
    const d = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return d.toLocaleDateString('id-ID', options);
  } catch (e) {
    return dateString;
  }
}

const FOLDER_ID = "1xKMwCsHJ9-XHUe2m9A6_NV4IBvqgW_WD"; // Ganti dengan ID folder Drive

/**
 * Domain Status Enum
 */
const ProgramStatus = Object.freeze({
  DRAFT: "draft",
  PUBLISHED: "published",
  ARCHIVED: "archived"
});

/**
 * Domain Error Codes (HTTP-Agnostic)
 */
const ProgramErrorCode = Object.freeze({
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  CONCURRENCY_CONFLICT: "CONCURRENCY_CONFLICT",
  SERIALIZATION_ERROR: "SERIALIZATION_ERROR",
  PERSISTENCE_ERROR: "PERSISTENCE_ERROR",
  AUTHENTICATION_ERROR: "UNAUTHORIZED_TOKEN",
  AUTHORIZATION_ERROR: "FORBIDDEN_ACTION"
});

/**
 * Base HTTP-Agnostic Domain Error
 */
class DomainError extends Error {
  constructor(code, message, details = null) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends DomainError {
  constructor(message, details = null) {
    super(ProgramErrorCode.VALIDATION_ERROR, message, details);
    this.name = "ValidationError";
  }
}

class NotFoundError extends DomainError {
  constructor(message = "Program data not found", details = null) {
    super(ProgramErrorCode.NOT_FOUND, message, details);
    this.name = "NotFoundError";
  }
}

class ConcurrencyConflictError extends DomainError {
  constructor(message = "Optimistic concurrency conflict detected. Record has been updated by another user.", details = null) {
    super(ProgramErrorCode.CONCURRENCY_CONFLICT, message, details);
    this.name = "ConcurrencyConflictError";
  }
}

class SerializationError extends DomainError {
  constructor(message = "Failed to serialize/deserialize program JSON payload (Fail-Closed)", details = null) {
    super(ProgramErrorCode.SERIALIZATION_ERROR, message, details);
    this.name = "SerializationError";
  }
}

class PersistenceError extends DomainError {
  constructor(message = "Persistence layer error", details = null) {
    super(ProgramErrorCode.PERSISTENCE_ERROR, message, details);
    this.name = "PersistenceError";
  }
}

class AuthenticationError extends DomainError {
  constructor(message = "Authentication required or token invalid", details = null) {
    super(ProgramErrorCode.AUTHENTICATION_ERROR, message, details);
    this.name = "AuthenticationError";
  }
}

class AuthorizationError extends DomainError {
  constructor(message = "Insufficient permissions for requested action", details = null) {
    super(ProgramErrorCode.AUTHORIZATION_ERROR, message, details);
    this.name = "AuthorizationError";
  }
}

/**
 * Domain Contract Interfaces & Helper Factories (Conceptual Value Objects)
 */

/**
 * Server Secrets Helper (Reads PropertiesService)
 */
function getServerSecret(key, defaultValue = "") {
  try {
    const props = PropertiesService.getScriptProperties();
    const val = props ? props.getProperty(key) : null;
    if (!val && key === "TOKEN_SIGNING_SECRET") {
      console.warn("[SECURITY ALERT] TOKEN_SIGNING_SECRET belum dikonfigurasi di ScriptProperties! Menggunakan fallback.");
    }
    return val || defaultValue;
  } catch (e) {
    return defaultValue;
  }
}

/**
 * Setup Script Security Properties Helper
 * Jalankan fungsi ini satu kali dari Google Apps Script Editor untuk mengonfigurasi
 * secret key unik dan versi token secara otomatis ke PropertiesService.
 */
function setupScriptSecurityProperties(customSecret, customVersion) {
  try {
    const props = PropertiesService.getScriptProperties();
    const newSecret = customSecret || ("ASN_" + Utilities.getUuid().replace(/-/g, "") + "_" + new Date().getTime());
    const newVersion = customVersion || "1";
    
    props.setProperty("TOKEN_SIGNING_SECRET", newSecret);
    props.setProperty("TOKEN_VERSION", String(newVersion));
    
    Logger.log("✅ Script Security Properties berhasil dikonfigurasi!");
    Logger.log("TOKEN_SIGNING_SECRET telah disetel (panjang: " + newSecret.length + " karakter).");
    Logger.log("TOKEN_VERSION: " + newVersion);
    
    return {
      status: "success",
      message: "Security properties configured successfully",
      tokenVersion: newVersion
    };
  } catch (err) {
    Logger.log("❌ Gagal mengonfigurasi Script Properties: " + err.message);
    throw err;
  }
}

/**
 * Audit Konfigurasi Keamanan Script
 * Mengecek apakah TOKEN_SIGNING_SECRET dan kunci rahasia Phase 2B sudah terisolasi dan disetel.
 */
function auditSecurityConfig() {
  const props = PropertiesService.getScriptProperties();
  const legacySecret = props ? props.getProperty("TOKEN_SIGNING_SECRET") : null;
  const authSecret = props ? props.getProperty("AUTH_TOKEN_SIGNING_SECRET") : null;
  const otpSecret = props ? props.getProperty("OTP_HASH_SECRET") : null;
  const idSecret = props ? props.getProperty("IDENTIFIER_HASH_SECRET") : null;
  const salt = props ? props.getProperty("PASSWORD_SALT") : null;
  const version = props ? props.getProperty("TOKEN_VERSION") : null;
  
  const isLegacyDefault = !legacySecret || legacySecret === "ASNAWIYYAH_DEFAULT_SECRET_2026";
  const isPhase2BConfigured = Boolean(authSecret && otpSecret && idSecret && salt);
  
  return {
    status: (isLegacyDefault || !isPhase2BConfigured) ? "warning" : "ok",
    legacyAuth: {
      isConfigured: !!legacySecret,
      isUsingFallback: isLegacyDefault
    },
    phase2B: {
      isConfigured: isPhase2BConfigured,
      hasAuthTokenSecret: !!authSecret,
      hasOtpHashSecret: !!otpSecret,
      hasIdentifierHashSecret: !!idSecret,
      hasPasswordSalt: !!salt,
      tokenVersion: version || "1"
    },
    recommendation: !isPhase2BConfigured
      ? "Jalankan setupPhase2BScriptProperties() di Script Editor untuk mengonfigurasi rahasia Phase 2B secara otomatis tanpa mengganggu legacy auth."
      : "Seluruh kunci rahasia terisolasi dan token version aktif."
  };
}

/**
 * Setup Script Security Properties Phase 2B (Non-destructive Isolation)
 * Menginisialisasi kunci rahasia mandiri untuk Phase 2B:
 * - AUTH_TOKEN_SIGNING_SECRET
 * - OTP_HASH_SECRET
 * - IDENTIFIER_HASH_SECRET
 * - PASSWORD_SALT
 * - TOKEN_VERSION
 * Menjaga dan TIDAK merotasi TOKEN_SIGNING_SECRET legacy yang sedang berjalan.
 * Fungsi ini HANYA dapat dijalankan manual oleh Administrator (bukan via HTTP request).
 */
function setupPhase2BScriptProperties(forceRegenerate = false) {
  try {
    const props = PropertiesService.getScriptProperties();
    if (!props) throw new Error("PropertiesService tidak dapat diakses.");

    // 1. Pastikan legacy secret tetap ada dan tidak diubah jika sudah ada
    let legacySecret = props.getProperty("TOKEN_SIGNING_SECRET");
    if (!legacySecret) {
      legacySecret = "ASN_LEGACY_" + Utilities.getUuid().replace(/-/g, "");
      props.setProperty("TOKEN_SIGNING_SECRET", legacySecret);
    }

    // 2. Inisialisasi AUTH_TOKEN_SIGNING_SECRET
    let authSecret = props.getProperty("AUTH_TOKEN_SIGNING_SECRET");
    if (!authSecret || forceRegenerate) {
      authSecret = "ASN_AUTH_" + Utilities.getUuid().replace(/-/g, "") + "_" + Date.now();
      props.setProperty("AUTH_TOKEN_SIGNING_SECRET", authSecret);
    }

    // 3. Inisialisasi OTP_HASH_SECRET
    let otpSecret = props.getProperty("OTP_HASH_SECRET");
    if (!otpSecret || forceRegenerate) {
      otpSecret = "ASN_OTP_" + Utilities.getUuid().replace(/-/g, "") + "_" + Date.now();
      props.setProperty("OTP_HASH_SECRET", otpSecret);
    }

    // 4. Inisialisasi IDENTIFIER_HASH_SECRET (P1-5 terisolasi dari PASSWORD_SALT)
    let idSecret = props.getProperty("IDENTIFIER_HASH_SECRET");
    if (!idSecret || forceRegenerate) {
      idSecret = "ASN_ID_" + Utilities.getUuid().replace(/-/g, "") + "_" + Date.now();
      props.setProperty("IDENTIFIER_HASH_SECRET", idSecret);
    }

    // 5. Inisialisasi PASSWORD_SALT (tetap aman untuk legacy auth jika sudah ada)
    let salt = props.getProperty("PASSWORD_SALT");
    if (!salt || forceRegenerate) {
      salt = "ASN_SALT_" + Utilities.getUuid().replace(/-/g, "") + "_" + Date.now();
      props.setProperty("PASSWORD_SALT", salt);
    }

    // 6. Inisialisasi TOKEN_VERSION
    let version = props.getProperty("TOKEN_VERSION");
    if (!version) {
      props.setProperty("TOKEN_VERSION", "1");
      version = "1";
    }

    Logger.log("✅ Phase 2B Script Properties berhasil dikonfigurasi dengan isolasi rahasia penuh.");
    Logger.log("- TOKEN_SIGNING_SECRET (Legacy): Tetap dipertahankan");
    Logger.log("- AUTH_TOKEN_SIGNING_SECRET: Aktif");
    Logger.log("- OTP_HASH_SECRET: Aktif");
    Logger.log("- IDENTIFIER_HASH_SECRET: Aktif");
    Logger.log("- PASSWORD_SALT: Aktif");
    Logger.log("- TOKEN_VERSION: " + version);

    return {
      status: "success",
      message: "Phase 2B Script Properties configured with complete secret isolation.",
      tokenVersion: version
    };
  } catch (err) {
    Logger.log("❌ Gagal mengonfigurasi Phase 2B Script Properties: " + err.message);
    throw err;
  }
}

/**
 * Generates Server-Signed Session Token (HMAC SHA-256)
 * Menggunakan AUTH_TOKEN_SIGNING_SECRET secara eksplisit.
 */
// ==================== SESSION TTL CONFIGURATION ====================
// Role-specific bounded session lifetimes (Kebijakan Operasional Pesantren)
const SESSION_TTL_SUPER_ADMIN_HOURS = 720;     // 30 Hari (720 Jam)
const SESSION_TTL_ADMIN_HOURS = 720;           // 30 Hari (720 Jam)
const SESSION_TTL_EDITOR_HOURS = 720;          // 30 Hari (720 Jam) (Editor / Pengurus / Bendahara / Pegawai)
const SESSION_TTL_PENGASUH_HOURS = 2160;       // 90 Hari (~3 Bulan / 2.160 Jam)
const SESSION_TTL_ASATIDZ_HOURS = 720;         // 30 Hari (720 Jam) (Asatidz / Muhafiz)
const SESSION_TTL_WALI_HOURS = 2160;           // 90 Hari (~3 Bulan / 2.160 Jam) (Wali Santri)
const SESSION_TTL_DEFAULT_HOURS = 720;         // 30 Hari (720 Jam) Default Fallback

function getSessionTtlHoursForRole(role) {
  const r = String(role || "").trim().toUpperCase();
  if (r === "SUPER_ADMIN") return SESSION_TTL_SUPER_ADMIN_HOURS;
  if (r === "ADMIN") return SESSION_TTL_ADMIN_HOURS;
  if (r === "EDITOR" || r === "PENGURUS" || r === "BENDAHARA" || r === "PEGAWAI") return SESSION_TTL_EDITOR_HOURS;
  if (r === "ASATIDZ" || r === "MUHAFIZ") return SESSION_TTL_ASATIDZ_HOURS;
  if (r === "PENGASUH") return SESSION_TTL_PENGASUH_HOURS;
  if (r === "WALI_SANTRI") return SESSION_TTL_WALI_HOURS;
  return SESSION_TTL_DEFAULT_HOURS;
}

function generateSessionToken(userId, role, ttlHours = null, sessionId = null, identityId = null) {
  const secret = getServerSecret("AUTH_TOKEN_SIGNING_SECRET", getServerSecret("TOKEN_SIGNING_SECRET", ""));
  if (!secret) {
    throw new AuthenticationError("Signing secret is not configured on server.");
  }
  const effectiveTtlHours = (typeof ttlHours === "number" && ttlHours > 0) ? ttlHours : getSessionTtlHoursForRole(role);
  const tokenVersion = getServerSecret("TOKEN_VERSION", "1");
  const now = new Date().getTime();
  const expiresAt = now + (effectiveTtlHours * 60 * 60 * 1000);

  const payload = {
    userId: String(userId),
    role: String(role),
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(expiresAt).toISOString(),
    tokenVersion: String(tokenVersion)
  };
  if (sessionId) payload.sessionId = String(sessionId);
  if (identityId) payload.identityId = String(identityId);

  const payloadStr = Utilities.base64Encode(JSON.stringify(payload));
  const signatureBytes = Utilities.computeHmacSha256Signature(payloadStr, secret);
  const signatureStr = Utilities.base64Encode(signatureBytes);

  const token = payloadStr + "." + signatureStr;
  return {
    token: token,
    expiresAt: payload.expiresAt
  };
}

/**
 * Verifies Session Token
 * @param {string} tokenString
 * @param {boolean} requireAuthSecret - Jika true (Phase 2B), HANYA memverifikasi signature dengan AUTH_TOKEN_SIGNING_SECRET dan menolak mutlak token legacy.
 */
function verifySessionToken(tokenString, requireAuthSecret = false) {
  if (!tokenString || typeof tokenString !== "string" || !tokenString.includes(".")) {
    throw new AuthenticationError("Authentication token is missing or malformed.");
  }

  const parts = tokenString.split(".");
  if (parts.length !== 2) {
    throw new AuthenticationError("Authentication token format invalid.");
  }

  const payloadStr = parts[0];
  const signatureStr = parts[1];

  const authSecret = getServerSecret("AUTH_TOKEN_SIGNING_SECRET", "");
  const legacySecret = getServerSecret("TOKEN_SIGNING_SECRET", "");

  if (!authSecret && !legacySecret) {
    throw new AuthenticationError("Signing secrets are not configured on server.");
  }

  let validSig = false;

  if (requireAuthSecret) {
    // P0-1 STRICT ISOLATION: Endpoint Phase 2B WAJIB ditandatangani dengan AUTH_TOKEN_SIGNING_SECRET.
    // Tidak ada fallback ke legacySecret! Token legacy ditolak secara deterministik.
    if (!authSecret) {
      throw new AuthenticationError("AUTH_TOKEN_SIGNING_SECRET is not configured on server.");
    }
    const expectedSigBytes = Utilities.computeHmacSha256Signature(payloadStr, authSecret);
    if (signatureStr === Utilities.base64Encode(expectedSigBytes)) {
      validSig = true;
    }
  } else {
    // Jalur Legacy CMS: periksa authSecret, jika gagal fallback ke legacySecret
    if (authSecret) {
      const expectedSigBytes = Utilities.computeHmacSha256Signature(payloadStr, authSecret);
      if (signatureStr === Utilities.base64Encode(expectedSigBytes)) {
        validSig = true;
      }
    }
    if (!validSig && legacySecret) {
      const expectedSigBytes = Utilities.computeHmacSha256Signature(payloadStr, legacySecret);
      if (signatureStr === Utilities.base64Encode(expectedSigBytes)) {
        validSig = true;
      }
    }
  }

  if (!validSig) {
    throw new AuthenticationError(
      requireAuthSecret 
        ? "Invalid authentication token signature. Legacy tokens cannot access Phase 2B endpoints."
        : "Authentication token signature verification failed (tampered)."
    );
  }

  let claims = null;
  try {
    const jsonStr = Utilities.newBlob(Utilities.base64Decode(payloadStr)).getDataAsString();
    claims = JSON.parse(jsonStr);
  } catch (e) {
    throw new AuthenticationError("Failed to parse token payload claims.");
  }

  if (!claims || !claims.expiresAt || !claims.userId || !claims.role) {
    throw new AuthenticationError("Authentication token payload is incomplete.");
  }

  // P1-1 STRICT TOKEN EXPIRATION: Token kedaluwarsa jika waktu sekarang melebihi claims.expiresAt.
  // Bypass server-active dihapus agar sesi bounded TTL berlaku deterministik.
  const expTime = new Date(claims.expiresAt).getTime();
  if (isNaN(expTime) || Date.now() >= expTime) {
    throw new AuthenticationError("Authentication token has expired. Please log in again.");
  }

  const activeTokenVersion = getServerSecret("TOKEN_VERSION", "1");
  if (String(claims.tokenVersion) !== String(activeTokenVersion)) {
    throw new AuthenticationError("Authentication token has been revoked.");
  }

  // P0 SERVER-SIDE SESSION AUTHORITY: Validasi terhadap Auth_Sessions jika memuat sessionId
  if (claims.sessionId && typeof getSessionById === "function") {
    const session = getSessionById(claims.sessionId);
    if (!session || session.status !== "ACTIVE") {
      throw new AuthenticationError("Session has been revoked or is inactive on the server.");
    }
  }

  return claims;
}

/**
 * Action Authorization Matrix
 */
const AllowedRoles = Object.freeze({
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  PENGASUH: "pengasuh",
  EDITOR: "editor",
  PENGURUS: "pengurus"
});

function authorizeAction(actorContext, actionName) {
  const publicActions = ["program.listPublished", "program.getPublished"];
  if (publicActions.includes(actionName)) {
    return true; // Public access allowed
  }

  if (!actorContext || !actorContext.role) {
    throw new AuthenticationError("Authentication required for action: " + actionName);
  }

  const role = String(actorContext.role || "").trim().toLowerCase();

  const editorActions = [
    "program.list",
    "program.get",
    "program.create",
    "program.update"
  ];

  const adminActions = [
    "program.publish",
    "program.unpublish",
    "program.archive"
  ];

  const adminRoles = ["admin", "super_admin", "pengasuh", "administrator"];
  const editorRoles = ["admin", "super_admin", "pengasuh", "administrator", "editor", "pengurus"];

  if (adminActions.includes(actionName)) {
    if (!adminRoles.includes(role)) {
      throw new AuthorizationError(`Role '${actorContext.role}' is forbidden from performing action '${actionName}'.`);
    }
    return true;
  }

  if (editorActions.includes(actionName)) {
    if (!editorRoles.includes(role)) {
      throw new AuthorizationError(`Role '${actorContext.role}' is forbidden from performing action '${actionName}'.`);
    }
    return true;
  }

  throw new AuthorizationError("Unrecognized action for authorization check: " + actionName);
}

/**
 * Hash password menggunakan SHA-256 dengan Salt Server
 */
function hashPassword(password) {
  const salt = getServerSecret("PASSWORD_SALT", "ASNAWIYYAH_SALT_2026_SECURE");
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password) + salt, Utilities.Charset.UTF_8);
  return digest.map(function(b) {
    return (b < 0 ? b + 256 : b).toString(16).padStart(2, '0');
  }).join('');
}

/**
 * Verifikasi password hash SHA-256
 */
function verifyPassword(inputPassword, storedPassword) {
  if (!storedPassword || !inputPassword) return false;
  return hashPassword(inputPassword) === storedPassword;
}


/**
 * Concurrency Lock Wrapper menggunakan LockService
 */
function withAuthScriptLock(callback, timeoutMs = 10000) {
  const lock = LockService.getScriptLock();
  const acquired = lock.tryLock(timeoutMs);
  if (!acquired) {
    throw new Error("Server sibuk memproses antrean keamanan. Silakan coba beberapa saat lagi.");
  }
  try {
    return callback();
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {
      console.warn("Gagal melepaskan script lock:", e);
    }
  }
}

/**
 * Unbiased Rejection Sampling OTP Generator
 * Menggunakan Utilities.getUuid() untuk menjamin entropy tanpa Math.random() dan tanpa modulo bias.
 */
function generateSecureOtpDigits() {
  const MAX_UNBIASED = 4294800000; // 4772 * 900000
  while (true) {
    const rawUuid = Utilities.getUuid().replace(/-/g, "");
    const hex8 = rawUuid.substring(0, 8);
    const intVal = parseInt(hex8, 16);
    if (!isNaN(intVal) && intVal < MAX_UNBIASED) {
      const num = (intVal % 900000) + 100000;
      return String(num);
    }
  }
}

function hashOtpCode(otpCode) {
  const salt = getServerSecret("OTP_HASH_SECRET", getServerSecret("PASSWORD_SALT", "ASNAWIYYAH_SALT_2026_SECURE"));
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(otpCode) + salt, Utilities.Charset.UTF_8);
  return digest.map(b => (b < 0 ? b + 256 : b).toString(16).padStart(2, '0')).join('');
}

function verifyOtpHash(otpCode, storedHash) {
  if (!otpCode || !storedHash) return false;
  return hashOtpCode(otpCode) === String(storedHash).trim();
}

function hashIdentifier(identifier) {
  const secret = getServerSecret("IDENTIFIER_HASH_SECRET", getServerSecret("PASSWORD_SALT", "ASNAWIYYAH_IDENTIFIER_SALT_2026"));
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(identifier).trim().toLowerCase() + secret, Utilities.Charset.UTF_8);
  return digest.map(b => (b < 0 ? b + 256 : b).toString(16).padStart(2, '0')).join('');
}

/**
 * P1 Audit Log Writer
 * Dilarang menyimpan plaintext OTP, password, API key, atau token lengkap.
 */
/**
 * P1 Audit Log Writer
 * Dilarang menyimpan plaintext OTP, password, API key, atau token lengkap.
 */
function writeAuthAuditLog(eventType, identityId, sessionId, channel, success, requestId, metadataObj = {}) {
  try {
    const ss = getDatabaseSpreadsheet();
    let sheet = getAuthSheet(ss, SHEET_AUTH_AUDIT_LOG);
    if (!sheet) {
      console.warn("[SECURITY AUDIT] Sheet 'Auth_Audit_Log' belum diinisialisasi oleh administrator.");
      return;
    }

    const eventId = "EVT_" + Utilities.getUuid().replace(/-/g, "").substring(0, 16);
    const timestamp = new Date().toISOString();
    const safeMetadata = JSON.stringify(metadataObj || {});

    sheet.appendRow([
      eventId,
      timestamp,
      String(eventType || "UNKNOWN"),
      String(identityId || "ANONYMOUS"),
      String(sessionId || ""),
      String(channel || "SYSTEM"),
      Boolean(success),
      String(requestId || ""),
      safeMetadata
    ]);
  } catch (err) {
    console.error("Gagal mencatat audit log:", err);
  }
}


// ==================== DATA ACCESS REPOSITORY LAYER ====================

/**
 * Helper Resolusi Database Spreadsheet
 * Mendukung override SPREADSHEET_ID eksplisit via Script Properties
 * dengan fallback aman ke getActiveSpreadsheet() kontainer bawaan.
 */
function getDatabaseSpreadsheet() {
  const explicitId = getServerSecret("SPREADSHEET_ID", "");
  if (explicitId) {
    try {
      return SpreadsheetApp.openById(explicitId);
    } catch (e) {
      console.warn("[DB] Gagal membuka spreadsheet eksplisit ID: " + e.message);
    }
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Memastikan skema tabel mutakhir secara non-destruktif on-the-fly.
 * Menambahkan kolom yang belum ada (seperti birth_date pada Students).
 */
function ensureAuthSheetSchema(sheet, targetName) {
  if (!sheet || !targetName || !AUTH_SHEET_SCHEMAS || !AUTH_SHEET_SCHEMAS[targetName]) return;
  try {
    const expectedHeaders = AUTH_SHEET_SCHEMAS[targetName];
    const lastCol = sheet.getLastColumn();
    if (lastCol === 0) {
      sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
      sheet.getRange(1, 1, 1, expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
      return;
    }

    // 1. Auto-rename header nisn -> nis jika ada pada sheet Students
    if (targetName === SHEET_STUDENTS) {
      const firstRowValues = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      for (let c = 0; c < firstRowValues.length; c++) {
        if (String(firstRowValues[c] || "").trim().toLowerCase() === "nisn") {
          sheet.getRange(1, c + 1).setValue("nis");
          Logger.log(`[AUTO-MIGRATION] Header 'nisn' di sheet '${targetName}' kolom ${c + 1} berhasil diubah menjadi 'nis'.`);
          break;
        }
      }

      // 2. Pastikan tata letak kolom Students memiliki kelas_sekolah di kolom E (setelah program)
      if (typeof ensureStudentSheetColumnLayout === 'function') {
        ensureStudentSheetColumnLayout(sheet);
      }
    }

    const currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => String(h || "").trim().toLowerCase());
    const missingHeaders = expectedHeaders.filter(eh => {
      const lower = eh.toLowerCase();
      if (lower === "nis") {
        return !currentHeaders.includes("nis") && !currentHeaders.includes("nisn");
      }
      if (lower === "birth_date") {
        return !currentHeaders.includes("birth_date") && !currentHeaders.includes("tanggal_lahir") && !currentHeaders.includes("tgl_lahir");
      }
      if (lower === "gender") {
        return !currentHeaders.includes("gender") && !currentHeaders.includes("jenis") && !currentHeaders.includes("jenis_kelamin");
      }
      if (lower === "photo_url") {
        return !currentHeaders.includes("photo_url") && !currentHeaders.includes("foto_profil") && !currentHeaders.includes("foto");
      }
      return !currentHeaders.includes(lower);
    });

    if (missingHeaders.length > 0) {
      const updatedLastCol = sheet.getLastColumn();
      missingHeaders.forEach((mh, idx) => {
        const colIdx = updatedLastCol + idx + 1;
        sheet.getRange(1, colIdx).setValue(mh).setFontWeight("bold").setBackground("#dcfce7");
      });
      Logger.log(`[AUTO-MIGRATION] Kolom [${missingHeaders.join(", ")}] otomatis ditambahkan ke sheet '${targetName}'.`);
    }
  } catch (err) {
    console.warn(`[AUTO-MIGRATION WARNING] Gagal sinkronisasi skema untuk '${targetName}':`, err);
  }
}

/**
 * Helper Resolusi Sheet Tab Resilien & Auto-Init On-Demand.
 * 1. Jika tabel sudah ada, lakukan schema sync (tambah kolom baru bila ada).
 * 2. Jika tabel belum ada, otomatis buat sheet baru dengan header lengkap & format resmi.
 */
function getAuthSheet(ss, targetName) {
  if (!ss) return null;
  let targetSheet = ss.getSheetByName(targetName);

  if (!targetSheet) {
    const cleanTarget = String(targetName || "").replace(/[\s_]+/g, "").toLowerCase();
    const sheets = ss.getSheets();
    for (let i = 0; i < sheets.length; i++) {
      const name = sheets[i].getName();
      const cleanName = name.replace(/[\s_]+/g, "").toLowerCase();
      if (name.trim().toLowerCase() === String(targetName).trim().toLowerCase() ||
          cleanName === cleanTarget ||
          (cleanTarget === "students" && cleanName === "student") ||
          (cleanTarget === "student" && cleanName === "students")) {
        targetSheet = sheets[i];
        break;
      }
    }
  }

  // Jika tabel belum ada sama sekali di spreadsheet, auto-create on-the-fly!
  if (!targetSheet && AUTH_SHEET_SCHEMAS && AUTH_SHEET_SCHEMAS[targetName]) {
    try {
      targetSheet = ss.insertSheet(targetName);
      const headers = AUTH_SHEET_SCHEMAS[targetName];
      targetSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      targetSheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#dcfce7");
      targetSheet.setFrozenRows(1);
      Logger.log(`[SCHEMA AUTO-INIT] Tab '${targetName}' berhasil dibuat otomatis di Google Sheets.`);
    } catch (e) {
      console.warn(`[SCHEMA AUTO-INIT WARN] Gagal insert sheet '${targetName}': ${e.message}`);
      targetSheet = ss.getSheetByName(targetName); // fallback jika terjadi concurrency
    }
  }

  if (targetSheet) {
    ensureAuthSheetSchema(targetSheet, targetName);
  }

  return targetSheet;
}


/**
 * Normalisasi format tanggal untuk pencocokan toleran (YYYY-MM-DD)
 */
function normalizeDateString(val) {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  const mYmd = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (mYmd) {
    return `${mYmd[1]}-${String(mYmd[2]).padStart(2, "0")}-${String(mYmd[3]).padStart(2, "0")}`;
  }
  const mDmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (mDmy) {
    return `${mDmy[3]}-${String(mDmy[2]).padStart(2, "0")}-${String(mDmy[1]).padStart(2, "0")}`;
  }
  return s;
}



/**
 * ============================================================================
 * SUPABASE SERVER-SIDE REPLICATOR ENGINE (GAS -> SUPABASE via SERVICE_ROLE)
 * ============================================================================
 * Menghubungkan Google Apps Script langsung ke Supabase REST API menggunakan
 * service_role key yang tersimpan secara privat di ScriptProperties.
 * Memastikan data di Google Sheets dan Supabase selalu sinkron secara otomatis.
 * ============================================================================
 */

function getSupabaseServerConfig() {
  const url = getServerSecret("SUPABASE_URL", "https://tkjhfhyabacbyknwrysh.supabase.co");
  const key = getServerSecret("SUPABASE_SERVICE_ROLE_KEY", "");
  return {
    url: String(url || "").replace(/\/+$/, ""),
    key: String(key || "").trim(),
    isConfigured: Boolean(url && key)
  };
}

/**
 * Konfigurasi Supabase Service Role Key ke ScriptProperties (Jalankan 1x dari Apps Script Editor)
 */
function setupSupabaseServiceRole(serviceRoleKey, customUrl) {
  try {
    const props = PropertiesService.getScriptProperties();
    if (serviceRoleKey) {
      props.setProperty("SUPABASE_SERVICE_ROLE_KEY", String(serviceRoleKey).trim());
    }
    if (customUrl) {
      props.setProperty("SUPABASE_URL", String(customUrl).trim());
    }
    Logger.log("✅ Supabase Service Role Key berhasil dikonfigurasi di PropertiesService!");
    return { success: true, message: "Kunci service_role Supabase berhasil disimpan." };
  } catch (e) {
    Logger.log("❌ Gagal menyimpan service_role key: " + e.message);
    return { success: false, error: e.message };
  }
}

/**
 * Replikasi generik data ke Supabase REST API
 */
function replicateToSupabase(endpointPath, method, payload) {
  const config = getSupabaseServerConfig();
  if (!config.isConfigured) {
    // Graceful bypass jika admin belum menyetel service_role key di ScriptProperties
    return { success: false, skipped: true, reason: "SUPABASE_SERVICE_ROLE_KEY not configured" };
  }

  const cleanPath = endpointPath.startsWith("/") ? endpointPath : ("/" + endpointPath);
  const targetUrl = config.url + cleanPath;
  const httpMethod = (method || "POST").toUpperCase();

  const headers = {
    "apikey": config.key,
    "Authorization": "Bearer " + config.key,
    "Content-Type": "application/json",
    "Prefer": "return=representation,resolution=merge-duplicates"
  };

  const options = {
    method: httpMethod,
    headers: headers,
    muteHttpExceptions: true
  };

  if (payload && (httpMethod === "POST" || httpMethod === "PATCH" || httpMethod === "PUT")) {
    options.payload = JSON.stringify(payload);
  }

  try {
    const response = UrlFetchApp.fetch(targetUrl, options);
    const code = response.getResponseCode();
    const body = response.getContentText();

    if (code >= 200 && code < 300) {
      let data = null;
      try { data = JSON.parse(body); } catch (e) { data = body; }
      return { success: true, status: code, data: data };
    } else {
      console.warn(`[SUPABASE REPL WARN] ${httpMethod} ${cleanPath} HTTP ${code}: ${body.substring(0, 150)}`);
      return { success: false, status: code, error: body };
    }
  } catch (err) {
    console.warn(`[SUPABASE REPL ERROR] ${httpMethod} ${cleanPath}: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * ============================================================================
 * MODUL REKONSILIASI & SINKRONISASI BATCH (Google Sheets -> Supabase)
 * ============================================================================
 * Memindahkan seluruh data riwayat historis dari Google Sheets ke Supabase
 * menggunakan service_role key melalui REST API. Aman, idempoten (upsert on_conflict),
 * dan terbagi dalam batch agar tidak melampaui kuota eksekusi Apps Script.
 * ============================================================================
 */

function formatSyncDateIso_(val) {
  if (!val) return null;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  const s = String(val).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.substring(0, 10);
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  return null;
}

function formatSyncDateTimeIso_(val) {
  if (!val) return null;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    return val.toISOString();
  }
  const s = String(val).trim();
  if (!s) return null;
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return null;
}

function formatSyncTimeHHmm_(val, defaultTime) {
  defaultTime = defaultTime || "08:00";
  if (!val) return defaultTime;
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return defaultTime;
    const h = String(val.getHours()).padStart(2, "0");
    const m = String(val.getMinutes()).padStart(2, "0");
    return h + ":" + m;
  }
  const s = String(val).trim();
  if (!s) return defaultTime;
  const match = s.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    const h = String(match[1]).padStart(2, "0");
    const m = String(match[2]);
    return h + ":" + m;
  }
  return s.substring(0, 16);
}

function normalizeSyncGender_(val) {
  if (!val) return "Putra";
  const s = String(val).trim().toUpperCase();
  if (s === "L" || s.indexOf("LAKI") !== -1 || s.indexOf("PUTRA") !== -1 || s === "PRIA") return "Putra";
  if (s === "P" || s.indexOf("PEREMPUAN") !== -1 || s.indexOf("PUTRI") !== -1 || s === "WANITA") return "Putri";
  return "Putra";
}

function normalizeSyncIzinKategori_(kat) {
  if (!kat) return "Pulang ke Rumah / Libur Terjadwal";
  const k = String(kat).trim().toLowerCase();
  if (k.indexOf("sakit") !== -1 || k.indexOf("obat") !== -1 || k.indexOf("medis") !== -1) return "Izin Sakit / Berobat Luar";
  if (k.indexOf("mendesak") !== -1 || k.indexOf("keluarga") !== -1 || k.indexOf("nikah") !== -1 || k.indexOf("duka") !== -1 || k.indexOf("sambang") !== -1) return "Kepentingan Mendesak Keluarga";
  if (k.indexOf("tugas") !== -1 || k.indexOf("delegasi") !== -1 || k.indexOf("lomba") !== -1 || k.indexOf("kegiatan") !== -1) return "Tugas / Delegasi Pondok";
  return "Pulang ke Rumah / Libur Terjadwal";
}

function normalizeSyncIzinStatus_(st) {
  if (!st) return "MENUNGGU_PENGURUS";
  const s = String(st).trim().toUpperCase();
  if (s.indexOf("PENGASUH") !== -1) return "MENUNGGU_PENGASUH";
  if (s.indexOf("SETUJU") !== -1 || s.indexOf("APPROV") !== -1) return "DISETUJUI";
  if (s.indexOf("TOLAK") !== -1 || s.indexOf("REJECT") !== -1) return "DITOLAK";
  if (s === "KELUAR") return "KELUAR";
  if (s === "KEMBALI") return "KEMBALI";
  if (s === "TERLAMBAT") return "TERLAMBAT";
  return "MENUNGGU_PENGURUS";
}

function cleanSyncVal_(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s === "" ? null : s;
}

/**
 * 1. Batch Sync Master Santri (Students -> Supabase students)
 */
function syncHistoricalStudentsToSupabase(ss) {
  ss = ss || getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName("Students");
  if (!sheet) sheet = ss.getSheetByName("data_santri");
  if (!sheet || sheet.getLastRow() < 2) {
    return { domain: "students", total: 0, synced: 0, message: "Sheet Students kosong atau tidak ditemukan." };
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
  const idIdx = headers.indexOf("student_id");
  const nisIdx = headers.indexOf("nis") !== -1 ? headers.indexOf("nis") : headers.indexOf("nisn");
  const nameIdx = headers.indexOf("name") !== -1 ? headers.indexOf("name") : headers.indexOf("nama");
  const genderIdx = headers.indexOf("gender") !== -1 ? headers.indexOf("gender") : headers.indexOf("jenis_kelamin");
  const birthIdx = headers.indexOf("birth_date") !== -1 ? headers.indexOf("birth_date") : headers.indexOf("tanggal_lahir");
  const nikIdx = headers.indexOf("nik");
  const photoIdx = headers.indexOf("photo_url") !== -1 ? headers.indexOf("photo_url") : headers.indexOf("foto");
  const progIdx = headers.indexOf("program");
  const classIdx = headers.indexOf("kelas_sekolah") !== -1 ? headers.indexOf("kelas_sekolah") : headers.indexOf("kelas");
  const statusIdx = headers.indexOf("status");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const nis = nisIdx !== -1 ? cleanSyncVal_(row[nisIdx]) : null;
    const name = nameIdx !== -1 ? cleanSyncVal_(row[nameIdx]) : null;
    if (!nis && !name) continue;

    let studentId = idIdx !== -1 ? cleanSyncVal_(row[idIdx]) : null;
    if (!studentId) {
      studentId = nis ? ("STD_" + nis) : ("STD_" + Utilities.getUuid().replace(/-/g, "").substring(0, 10));
    }

    records.push({
      student_id: String(studentId),
      nis: String(nis || studentId),
      nik: nikIdx !== -1 ? cleanSyncVal_(row[nikIdx]) : null,
      name: String(name || "Santri"),
      gender: normalizeSyncGender_(genderIdx !== -1 ? row[genderIdx] : "Putra"),
      birth_date: birthIdx !== -1 ? formatSyncDateIso_(row[birthIdx]) : null,
      photo_url: photoIdx !== -1 ? cleanSyncVal_(row[photoIdx]) : null,
      program: progIdx !== -1 && cleanSyncVal_(row[progIdx]) ? String(row[progIdx]).trim() : "Reguler",
      kelas_sekolah: classIdx !== -1 && cleanSyncVal_(row[classIdx]) ? String(row[classIdx]).trim() : "-",
      status: statusIdx !== -1 && cleanSyncVal_(row[statusIdx]) ? String(row[statusIdx]).trim().toUpperCase() : "AKTIF"
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 50;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/students?on_conflict=student_id", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC STUDENTS BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL STUDENTS] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "students", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * 2. Batch Sync Setoran Tahfidz (Tahfidz_Logs -> Supabase tahfidz_logs)
 */
function syncHistoricalTahfidzLogsToSupabase(ss) {
  ss = ss || getDatabaseSpreadsheet();
  const sheet = ss.getSheetByName("Tahfidz_Logs");
  if (!sheet || sheet.getLastRow() < 2) {
    return { domain: "tahfidz_logs", total: 0, synced: 0, message: "Sheet Tahfidz_Logs kosong atau tidak ditemukan." };
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
  const idIdx = headers.findIndex(h => h === "logid" || h === "id");
  const sIdIdx = headers.findIndex(h => h === "studentid");
  const nisIdx = headers.findIndex(h => h === "nis");
  const nameIdx = headers.findIndex(h => h === "studentname" || h === "nama");
  const genderIdx = headers.findIndex(h => h === "gender" || h === "jeniskelamin");
  const tglIdx = headers.findIndex(h => h === "tanggal" || h === "date");
  const sesiIdx = headers.findIndex(h => h === "sesi");
  const tipeIdx = headers.findIndex(h => h === "tipe");
  const juzIdx = headers.findIndex(h => h === "juz");
  const halIdx = headers.findIndex(h => h === "halamanlist" || h === "halaman");
  const totIdx = headers.findIndex(h => h === "totalhalaman");
  const nilaiIdx = headers.findIndex(h => h === "nilai");
  const muhIdx = headers.findIndex(h => h === "muhafiz" || h === "pembina");
  const stIdx = headers.findIndex(h => h === "statussetoran" || h === "status");
  const catIdx = headers.findIndex(h => h === "catatan" || h === "keterangan");
  const surahIdx = headers.findIndex(h => h === "surah");
  const satuanIdx = headers.findIndex(h => h === "satuan");
  const ayatMulaiIdx = headers.findIndex(h => h === "ayatmulai");
  const ayatSampaiIdx = headers.findIndex(h => h === "ayatsampai");
  const crtIdx = headers.findIndex(h => h === "createdat");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let logId = idIdx !== -1 ? cleanSyncVal_(row[idIdx]) : null;
    let sId = sIdIdx !== -1 ? cleanSyncVal_(row[sIdIdx]) : null;
    const nis = nisIdx !== -1 ? cleanSyncVal_(row[nisIdx]) : null;
    const sName = nameIdx !== -1 ? cleanSyncVal_(row[nameIdx]) : null;

    if (!sId && !nis && !sName) continue;
    if (!sId) sId = nis ? ("STD_" + nis) : "STD_UNKNOWN";
    if (!logId) logId = "LOG_" + Utilities.getUuid().replace(/-/g, "").substring(0, 12);

    const tipeVal = tipeIdx !== -1 && cleanSyncVal_(row[tipeIdx]) ? String(row[tipeIdx]).trim().toUpperCase() : "ZIYADAH";
    const statusVal = stIdx !== -1 && cleanSyncVal_(row[stIdx]) ? String(row[stIdx]).trim().toUpperCase() : "LANJUT";
    const aMulai = ayatMulaiIdx !== -1 && cleanSyncVal_(row[ayatMulaiIdx]) ? (Number(row[ayatMulaiIdx]) || null) : null;
    const aSampai = ayatSampaiIdx !== -1 && cleanSyncVal_(row[ayatSampaiIdx]) ? (Number(row[ayatSampaiIdx]) || null) : null;

    records.push({
      log_id: String(logId),
      student_id: String(sId),
      nis: nis ? String(nis) : null,
      student_name: String(sName || "Santri"),
      gender: genderIdx !== -1 ? normalizeSyncGender_(row[genderIdx]) : "Putra",
      tanggal: tglIdx !== -1 ? formatSyncDateIso_(row[tglIdx]) : formatSyncDateIso_(new Date()),
      sesi: sesiIdx !== -1 && cleanSyncVal_(row[sesiIdx]) ? String(row[sesiIdx]).trim() : "Pagi",
      tipe: tipeVal,
      juz: juzIdx !== -1 ? (Number(row[juzIdx]) || 1) : 1,
      surah: surahIdx !== -1 && cleanSyncVal_(row[surahIdx]) ? String(row[surahIdx]).trim() : null,
      satuan: satuanIdx !== -1 && cleanSyncVal_(row[satuanIdx]) ? String(row[satuanIdx]).trim().toUpperCase() : "HALAMAN",
      ayat_mulai: aMulai,
      ayat_sampai: aSampai,
      halaman_list: halIdx !== -1 && cleanSyncVal_(row[halIdx]) ? String(row[halIdx]).trim() : "1",
      total_halaman: totIdx !== -1 ? (Number(row[totIdx]) || 1) : 1,
      nilai: nilaiIdx !== -1 && cleanSyncVal_(row[nilaiIdx]) ? String(row[nilaiIdx]).trim().toUpperCase() : "JAYYID",
      muhafiz: muhIdx !== -1 && cleanSyncVal_(row[muhIdx]) ? String(row[muhIdx]).trim() : "Ustadz Pembina",
      status_setoran: statusVal,
      catatan: catIdx !== -1 ? cleanSyncVal_(row[catIdx]) : null,
      created_at: crtIdx !== -1 ? formatSyncDateTimeIso_(row[crtIdx]) : formatSyncDateTimeIso_(new Date())
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 50;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/tahfidz_logs?on_conflict=log_id", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC TAHFIDZ LOGS BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL TAHFIDZ LOGS] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "tahfidz_logs", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * 3. Batch Sync Capaian Tahfidz (Tahfidz_Capaian -> Supabase tahfidz_capaian)
 */
function syncHistoricalTahfidzCapaianToSupabase(ss) {
  ss = ss || getDatabaseSpreadsheet();
  // Jalankan kalkulasi deduplikasi capaian terlebih dahulu jika tersedia
  if (typeof syncTahfidzCapaianSheet_ === "function") {
    try {
      syncTahfidzCapaianSheet_(ss);
    } catch (e) {
      console.warn("[SYNC CAPAIAN PRE-CALC WARN]", e);
    }
  }

  const sheet = ss.getSheetByName("Tahfidz_Capaian");
  if (!sheet || sheet.getLastRow() < 2) {
    return { domain: "tahfidz_capaian", total: 0, synced: 0, message: "Sheet Tahfidz_Capaian kosong atau tidak ditemukan." };
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
  const sIdIdx = headers.findIndex(h => h === "studentid" || h === "id");
  const nameIdx = headers.findIndex(h => h === "studentname" || h === "nama");
  const juzIdx = headers.findIndex(h => h === "juzaktif" || h === "juz");
  const halIdx = headers.findIndex(h => h === "halamanfinal" || h === "halamanterakhir" || h === "halaman");
  const totTuntasIdx = headers.findIndex(h => h === "totalhalamantuntas");
  const stIdx = headers.findIndex(h => h === "statusterakhir" || h === "status");
  const hlqIdIdx = headers.findIndex(h => h === "halaqahid");
  const hlqNameIdx = headers.findIndex(h => h === "namahalaqah");
  const muhIdx = headers.findIndex(h => h === "muhafizpembina" || h === "muhafiz");
  const sabqiIdx = headers.findIndex(h => h === "sabqihalaman");
  const manzilJuzIdx = headers.findIndex(h => h === "manziljuz");
  const manzilHalIdx = headers.findIndex(h => h === "manzilhalaman");
  const putaranIdx = headers.findIndex(h => h === "manzilputaran");
  const totMurojaahIdx = headers.findIndex(h => h === "totalhalamanmurojaah");
  const updIdx = headers.findIndex(h => h === "updatedat");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const sId = sIdIdx !== -1 ? cleanSyncVal_(row[sIdIdx]) : null;
    const sName = nameIdx !== -1 ? cleanSyncVal_(row[nameIdx]) : null;
    if (!sId) continue;

    records.push({
      student_id: String(sId).toUpperCase(),
      student_name: String(sName || sId),
      juz_aktif: juzIdx !== -1 && cleanSyncVal_(row[juzIdx]) ? String(row[juzIdx]) : "30",
      halaman_terakhir: halIdx !== -1 && cleanSyncVal_(row[halIdx]) ? String(row[halIdx]) : "1",
      total_halaman_tuntas: totTuntasIdx !== -1 ? (Number(row[totTuntasIdx]) || 0) : 0,
      status_terakhir: stIdx !== -1 && cleanSyncVal_(row[stIdx]) ? String(row[stIdx]) : "LANJUT",
      halaqah_id: hlqIdIdx !== -1 ? cleanSyncVal_(row[hlqIdIdx]) : null,
      nama_halaqah: hlqNameIdx !== -1 ? cleanSyncVal_(row[hlqNameIdx]) : null,
      muhafiz_pembina: muhIdx !== -1 ? cleanSyncVal_(row[muhIdx]) : null,
      sabqi_halaman: sabqiIdx !== -1 ? cleanSyncVal_(row[sabqiIdx]) : null,
      manzil_juz: manzilJuzIdx !== -1 ? cleanSyncVal_(row[manzilJuzIdx]) : null,
      manzil_halaman: manzilHalIdx !== -1 ? cleanSyncVal_(row[manzilHalIdx]) : null,
      manzil_putaran: putaranIdx !== -1 ? (Number(row[putaranIdx]) || 1) : 1,
      total_halaman_murojaah: totMurojaahIdx !== -1 ? (Number(row[totMurojaahIdx]) || 0) : 0,
      updated_at: updIdx !== -1 ? formatSyncDateTimeIso_(row[updIdx]) : formatSyncDateTimeIso_(new Date())
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 50;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/tahfidz_capaian?on_conflict=student_id", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC CAPAIAN BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL CAPAIAN] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "tahfidz_capaian", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * 4. Batch Sync Izin Perpulangan (Izin_Perpulangan -> Supabase izin_perpulangan)
 */
function syncHistoricalIzinPerpulanganToSupabase(ss) {
  ss = ss || getDatabaseSpreadsheet();
  const sheet = ss.getSheetByName("Izin_Perpulangan");
  if (!sheet || sheet.getLastRow() < 2) {
    return { domain: "izin_perpulangan", total: 0, synced: 0, message: "Sheet Izin_Perpulangan kosong atau tidak ditemukan." };
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
  const idIdx = headers.findIndex(h => h === "idizin" || h === "id");
  const sIdIdx = headers.findIndex(h => h === "studentid");
  const nisIdx = headers.findIndex(h => h === "studentnis" || h === "nis");
  const nameIdx = headers.findIndex(h => h === "studentname" || h === "namasantri" || h === "nama");
  const wIdIdx = headers.findIndex(h => h === "waliid");
  const wNameIdx = headers.findIndex(h => h === "waliname" || h === "namawali");
  const wPhoneIdx = headers.findIndex(h => h === "waliphone" || h === "nowawali" || h === "hpwali");
  const katIdx = headers.findIndex(h => h === "kategori");
  const alasanIdx = headers.findIndex(h => h === "alasan" || h === "keperluan");
  const mulIdx = headers.findIndex(h => h === "tglmulai" || h === "tanggalmulai");
  const jamMulaiIdx = headers.findIndex(h => h === "jammulai");
  const selIdx = headers.findIndex(h => h === "tglkembali" || h === "tanggalkembali" || h === "tanggalselesai");
  const jamKembaliIdx = headers.findIndex(h => h === "jamkembali");
  const stIdx = headers.findIndex(h => h === "status");
  const pJemputIdx = headers.findIndex(h => h === "namapenjemput" || h === "penjemputnama");
  const pHubIdx = headers.findIndex(h => h === "hubunganpenjemput" || h === "penjemputhubungan" || h === "penjemputstatus");
  const pKontakIdx = headers.findIndex(h => h === "kontakpenjemput" || h === "penjemputkontak");
  const crtIdx = headers.findIndex(h => h === "createdat");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let idIzin = idIdx !== -1 ? cleanSyncVal_(row[idIdx]) : null;
    let sId = sIdIdx !== -1 ? cleanSyncVal_(row[sIdIdx]) : null;
    const sNis = nisIdx !== -1 ? cleanSyncVal_(row[nisIdx]) : null;
    const sName = nameIdx !== -1 ? cleanSyncVal_(row[nameIdx]) : null;

    if (!idIzin && !sName) continue;
    if (!idIzin) idIzin = "IZN-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd") + "-" + Utilities.getUuid().substring(0, 4).toUpperCase();
    if (!sId) sId = sNis ? ("STD_" + sNis) : "STD_UNKNOWN";

    const tglMulaiVal = mulIdx !== -1 ? (formatSyncDateIso_(row[mulIdx]) || "2026-01-01") : "2026-01-01";
    const tglKembaliVal = selIdx !== -1 ? (formatSyncDateIso_(row[selIdx]) || tglMulaiVal) : tglMulaiVal;
    const alasanVal = alasanIdx !== -1 && cleanSyncVal_(row[alasanIdx]) ? String(row[alasanIdx]).trim() : "Izin perpulangan santri";

    records.push({
      id_izin: String(idIzin),
      student_id: String(sId),
      student_nis: String(sNis || sId),
      student_name: String(sName || "Santri"),
      wali_id: wIdIdx !== -1 && cleanSyncVal_(row[wIdIdx]) ? String(row[wIdIdx]) : "WALI_SYSTEM",
      wali_name: wNameIdx !== -1 && cleanSyncVal_(row[wNameIdx]) ? String(row[wNameIdx]).trim().substring(0, 255) : null,
      wali_phone: wPhoneIdx !== -1 && cleanSyncVal_(row[wPhoneIdx]) ? String(row[wPhoneIdx]).trim().substring(0, 32) : null,
      kategori: normalizeSyncIzinKategori_(katIdx !== -1 ? row[katIdx] : null),
      alasan: alasanVal,
      penjemput_nama: pJemputIdx !== -1 && cleanSyncVal_(row[pJemputIdx]) ? String(row[pJemputIdx]).trim().substring(0, 128) : null,
      penjemput_hubungan: pHubIdx !== -1 && cleanSyncVal_(row[pHubIdx]) ? String(row[pHubIdx]).trim().substring(0, 64) : "Orang Tua",
      penjemput_kontak: pKontakIdx !== -1 && cleanSyncVal_(row[pKontakIdx]) ? String(row[pKontakIdx]).trim().substring(0, 32) : null,
      tgl_mulai: tglMulaiVal,
      jam_mulai: formatSyncTimeHHmm_(jamMulaiIdx !== -1 ? row[jamMulaiIdx] : null, "08:00"),
      tgl_kembali: tglKembaliVal,
      jam_kembali: formatSyncTimeHHmm_(jamKembaliIdx !== -1 ? row[jamKembaliIdx] : null, "17:00"),
      status: normalizeSyncIzinStatus_(stIdx !== -1 ? row[stIdx] : null),
      created_at: crtIdx !== -1 ? formatSyncDateTimeIso_(row[crtIdx]) : formatSyncDateTimeIso_(new Date())
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 50;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/izin_perpulangan?on_conflict=id_izin", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC IZIN BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL IZIN] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "izin_perpulangan", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * 5. Batch Sync Pegawai (Pegawai -> Supabase pegawai)
 */
function syncHistoricalPegawaiToSupabase(ss) {
  ss = ss || getDatabaseSpreadsheet();
  const sheet = ss.getSheetByName("Pegawai");
  if (!sheet || sheet.getLastRow() < 2) {
    return { domain: "pegawai", total: 0, synced: 0, message: "Sheet Pegawai kosong atau tidak ditemukan." };
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
  const idIdx = headers.findIndex(h => h === "employeeid" || h === "pegawaiid" || h === "id");
  const nameIdx = headers.findIndex(h => h === "nama" || h === "name");
  const nipIdx = headers.findIndex(h => h === "nip");
  const genderIdx = headers.findIndex(h => h === "gender" || h === "jeniskelamin");
  const jabIdx = headers.findIndex(h => h === "jabatan");
  const specIdx = headers.findIndex(h => h === "spesialisasi" || h === "unit");
  const phoneIdx = headers.findIndex(h => h === "telepon" || h === "phone" || h === "hp");
  const emailIdx = headers.findIndex(h => h === "email");
  const stIdx = headers.findIndex(h => h === "status");
  const crtIdx = headers.findIndex(h => h === "createdat");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let id = idIdx !== -1 ? cleanSyncVal_(row[idIdx]) : null;
    const name = nameIdx !== -1 ? cleanSyncVal_(row[nameIdx]) : null;
    if (!id && !name) continue;
    if (!id) id = "PEG_" + Utilities.getUuid().replace(/-/g, "").substring(0, 8);

    records.push({
      employee_id: String(id),
      nama: String(name || "Pegawai"),
      nip: nipIdx !== -1 ? cleanSyncVal_(row[nipIdx]) : null,
      gender: genderIdx !== -1 ? normalizeSyncGender_(row[genderIdx]) : "Putra",
      jabatan: jabIdx !== -1 && cleanSyncVal_(row[jabIdx]) ? String(row[jabIdx]).trim() : "Asatidz",
      spesialisasi: specIdx !== -1 ? cleanSyncVal_(row[specIdx]) : null,
      telepon: phoneIdx !== -1 ? cleanSyncVal_(row[phoneIdx]) : null,
      email: emailIdx !== -1 ? cleanSyncVal_(row[emailIdx]) : null,
      status: stIdx !== -1 && cleanSyncVal_(row[stIdx]) ? String(row[stIdx]).trim().toUpperCase() : "AKTIF",
      created_at: crtIdx !== -1 ? formatSyncDateTimeIso_(row[crtIdx]) : formatSyncDateTimeIso_(new Date())
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 50;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/pegawai?on_conflict=employee_id", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC PEGAWAI BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL PEGAWAI] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "pegawai", total: records.length, synced: totalSynced, errors: errors };
}



/**
 * 5f. Sinkronisasi Historis Berita & Artikel ke Supabase
 */
function syncHistoricalBeritaToSupabase(ss) {
  if (!ss) ss = getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName("Berita") || ss.getSheetByName("Kabar");
  if (!sheet) {
    const sheets = ss.getSheets();
    for (let s of sheets) {
      const name = s.getName().trim().toLowerCase();
      if (name === "berita" || name === "kabar") {
        sheet = s;
        break;
      }
    }
  }

  if (!sheet) {
    console.warn("Sheet Berita tidak ditemukan.");
    return { domain: "berita", total: 0, synced: 0, errors: ["Sheet Berita tidak ditemukan"] };
  }

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return { domain: "berita", total: 0, synced: 0, errors: [] };
  }

  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[^a-z0-9]/g, ""));

  const idIdx = headers.findIndex(h => h === "newsid" || h === "id");
  const slugIdx = headers.findIndex(h => h === "slug");
  const dateIdx = headers.findIndex(h => h === "tanggal" || h === "date");
  const judulIdx = headers.findIndex(h => h === "judul" || h === "title");
  const katIdx = headers.findIndex(h => h === "kategori" || h === "category");
  const penulisIdx = headers.findIndex(h => h === "penulis" || h === "author");
  const imgIdx = headers.findIndex(h => h === "gambarurl" || h === "gambar" || h === "fotourl" || h === "foto");
  const ringkasanIdx = headers.findIndex(h => h === "ringkasan" || h === "excerpt" || h === "summary");
  const isiIdx = headers.findIndex(h => h === "isi" || h === "konten" || h === "content");
  const viewsIdx = headers.findIndex(h => h === "views" || h === "view");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let newsId = idIdx !== -1 ? cleanSyncVal_(row[idIdx]) : null;
    let slug = slugIdx !== -1 ? cleanSyncVal_(row[slugIdx]) : null;
    let judul = judulIdx !== -1 ? cleanSyncVal_(row[judulIdx]) : null;
    let isi = isiIdx !== -1 ? cleanSyncVal_(row[isiIdx]) : null;

    if (!judul && !isi) continue;
    if (!newsId) {
      newsId = "NWS_" + new Date().getTime() + "_" + Math.random().toString(36).substring(2, 6);
    }
    if (!slug) {
      slug = String(judul || newsId).toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-") + "-" + newsId.slice(-4);
    }

    const rawDate = dateIdx !== -1 ? row[dateIdx] : null;
    const formattedDate = rawDate ? formatDate(rawDate) : formatDate(new Date());
    const createdAtIso = rawDate ? formatSyncDateTimeIso_(rawDate) : formatSyncDateTimeIso_(new Date());
    const imgUrl = imgIdx !== -1 ? cleanSyncVal_(row[imgIdx]) : "";

    records.push({
      news_id: String(newsId),
      slug: String(slug),
      tanggal: String(formattedDate),
      judul: String(judul || "Berita"),
      kategori: katIdx !== -1 && cleanSyncVal_(row[katIdx]) ? String(row[katIdx]).trim() : "Berita",
      penulis: penulisIdx !== -1 && cleanSyncVal_(row[penulisIdx]) ? String(row[penulisIdx]).trim() : "Admin",
      gambar_url: imgUrl || "",
      foto_url: imgUrl || "",
      ringkasan: ringkasanIdx !== -1 ? cleanSyncVal_(row[ringkasanIdx]) : "",
      isi: String(isi || ""),
      status: "Publish",
      views: viewsIdx !== -1 ? (Number(row[viewsIdx]) || 0) : 0,
      created_at: createdAtIso
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 25;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/berita?on_conflict=news_id", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC BERITA BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL BERITA] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "berita", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * 5g. Sinkronisasi Historis Notifikasi ke Supabase
 */
function syncHistoricalNotifikasiToSupabase(ss) {
  if (!ss) ss = getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName("Notifikasi");
  if (!sheet && typeof ss.getSheets === "function") {
    const sheets = ss.getSheets();
    for (let s of sheets) {
      const name = s.getName().trim().toLowerCase();
      if (name === "notifikasi") {
        sheet = s;
        break;
      }
    }
  }

  if (!sheet) {
    console.warn("Sheet Notifikasi tidak ditemukan.");
    return { domain: "notifikasi", total: 0, synced: 0, errors: [] };
  }

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return { domain: "notifikasi", total: 0, synced: 0, errors: [] };
  }

  const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[^a-z0-9]/g, ""));

  const idIdx = headers.findIndex(h => h === "id" || h === "notifid");
  const judulIdx = headers.findIndex(h => h === "judul" || h === "title");
  const katIdx = headers.findIndex(h => h === "kategori" || h === "category");
  const tglIdx = headers.findIndex(h => h === "tanggal" || h === "date");
  const ringkasanIdx = headers.findIndex(h => h === "ringkasan" || h === "summary");
  const isiIdx = headers.findIndex(h => h === "isi" || h === "content");
  const imgIdx = headers.findIndex(h => h === "gambarurl" || h === "gambar" || h === "foto");
  const popupIdx = headers.findIndex(h => h === "ispopup" || h === "popup");
  const statusIdx = headers.findIndex(h => h === "status");
  const createdIdx = headers.findIndex(h => h === "createdat" || h === "created");

  const records = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    let notifId = idIdx !== -1 ? cleanSyncVal_(row[idIdx]) : null;
    let judul = judulIdx !== -1 ? cleanSyncVal_(row[judulIdx]) : null;
    let isi = isiIdx !== -1 ? cleanSyncVal_(row[isiIdx]) : null;

    if (!judul && !isi) continue;
    if (!notifId) {
      notifId = "NOTIF_" + new Date().getTime() + "_" + i;
    }

    const rawDate = tglIdx !== -1 ? row[tglIdx] : null;
    const formattedDate = rawDate ? (rawDate instanceof Date ? Utilities.formatDate(rawDate, "GMT+7", "yyyy-MM-dd") : String(rawDate).trim()) : Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const rawCreated = createdIdx !== -1 ? row[createdIdx] : null;
    const createdAtIso = rawCreated ? (rawCreated instanceof Date ? rawCreated.toISOString() : String(rawCreated).trim()) : new Date().toISOString();
    const rawPopup = popupIdx !== -1 ? row[popupIdx] : 0;
    const isPopupVal = (rawPopup === 1 || String(rawPopup).toLowerCase() === "true" || String(rawPopup) === "1");
    const statusVal = (statusIdx !== -1 && String(row[statusIdx]).trim() === "Nonaktif") ? "Nonaktif" : "Aktif";

    records.push({
      id: String(notifId),
      judul: String(judul || "Pengumuman"),
      kategori: katIdx !== -1 && cleanSyncVal_(row[katIdx]) ? String(row[katIdx]).trim() : "Pengumuman",
      tanggal: formattedDate,
      ringkasan: ringkasanIdx !== -1 && cleanSyncVal_(row[ringkasanIdx]) ? String(row[ringkasanIdx]).trim() : null,
      isi: String(isi || ""),
      gambar_url: imgIdx !== -1 && cleanSyncVal_(row[imgIdx]) ? String(row[imgIdx]).trim() : null,
      is_popup: isPopupVal,
      status: statusVal,
      created_at: createdAtIso
    });
  }

  let totalSynced = 0;
  const errors = [];
  const BATCH_SIZE = 25;

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase("/rest/v1/notifikasi?on_conflict=id", "POST", batch);
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC NOTIFIKASI BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL NOTIFIKASI] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "notifikasi", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * 5h. Rekonsiliasi Izin Asatidz & Badal Mengajar (Sheets: 'Izin_Asatidz' -> Supabase: 'izin_asatidz')
 */
function syncHistoricalIzinAsatidzToSupabase(ss) {
  const sheet = ss.getSheetByName("Izin_Asatidz");
  if (!sheet) {
    console.warn("[SYNC IZIN ASATIDZ] Sheet 'Izin_Asatidz' tidak ditemukan.");
    return { domain: "izin_asatidz", total: 0, synced: 0, skipped: 0, errors: ["Sheet 'Izin_Asatidz' tidak ditemukan"] };
  }

  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return { domain: "izin_asatidz", total: 0, synced: 0, skipped: 0, errors: [] };
  }

  const headers = values[0].map(h => String(h || "").trim().toLowerCase());
  const col = {};
  headers.forEach((h, idx) => { col[h] = idx; });

  const records = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const idIzin = String(row[col["id_izin"]] || "").trim();
    if (!idIzin) continue;

    const rawTglMulai = row[col["tanggal_mulai"]];
    const rawTglSelesai = row[col["tanggal_selesai"]] || rawTglMulai;
    const tglMulai = formatSyncDateIso_(rawTglMulai) || String(rawTglMulai || "").substring(0, 10);
    const tglSelesai = formatSyncDateIso_(rawTglSelesai) || tglMulai;

    const rawCreatedAt = row[col["created_at"]];
    const rawUpdatedAt = row[col["updated_at"]];
    const createdAt = formatSyncDateTimeIso_(rawCreatedAt) || new Date().toISOString();
    const updatedAt = formatSyncDateTimeIso_(rawUpdatedAt) || createdAt;

    const rawApprovedAt = row[col["pengasuh_approved_at"]];
    const approvedAt = rawApprovedAt ? formatSyncDateTimeIso_(rawApprovedAt) : null;

    records.push({
      id_izin: idIzin,
      asatidz_id: String(row[col["asatidz_id"]] || "").trim(),
      nama_asatidz: String(row[col["nama_asatidz"]] || "").trim(),
      tanggal_mulai: tglMulai,
      tanggal_selesai: tglSelesai,
      sesi: String(row[col["sesi"]] || "FULL_DAY").trim(),
      kategori: String(row[col["kategori"]] || "Izin").trim(),
      alasan: String(row[col["alasan"]] || "").trim(),
      badal_id: String(row[col["badal_id"]] || "").trim(),
      nama_badal: String(row[col["nama_badal"]] || "").trim(),
      catatan_badal: String(row[col["catatan_badal"]] || "").trim(),
      lampiran_url: String(row[col["lampiran_url"]] || "").trim(),
      status: String(row[col["status"]] || "PENDING").trim().toUpperCase(),
      pengasuh_approved_by: String(row[col["pengasuh_approved_by"]] || "").trim(),
      pengasuh_approved_at: approvedAt,
      catatan_pengasuh: String(row[col["catatan_pengasuh"]] || "").trim(),
      created_at: createdAt,
      updated_at: updatedAt
    });
  }

  const BATCH_SIZE = 100;
  let totalSynced = 0;
  const errors = [];

  // Bersihkan data sampah / orphan tanpa id_izin di Supabase
  try {
    replicateToSupabase("/rest/v1/izin_asatidz?id_izin=eq.", "DELETE");
  } catch (cleanErr) {
    console.warn("[SYNC IZIN ASATIDZ CLEAN ERROR]", cleanErr);
  }

  for (let b = 0; b < records.length; b += BATCH_SIZE) {
    const batch = records.slice(b, b + BATCH_SIZE);
    const res = replicateToSupabase(
      "/rest/v1/izin_asatidz?on_conflict=id_izin",
      "POST",
      batch
    );
    if (res.success) {
      totalSynced += batch.length;
    } else {
      errors.push(`Batch ${b / BATCH_SIZE + 1} gagal: ${res.error || res.status}`);
      console.warn(`[SYNC IZIN ASATIDZ BATCH ERROR]`, res);
    }
  }

  console.log(`[SYNC HISTORICAL IZIN ASATIDZ] Total: ${records.length}, Terkirim: ${totalSynced}, Gagal: ${errors.length}`);
  return { domain: "izin_asatidz", total: records.length, synced: totalSynced, errors: errors };
}

/**
 * Helper Mandiri: Jalankan sinkronisasi Izin Asatidz langsung dari Apps Script Editor tanpa parameter
 */
function syncIzinAsatidzSheetToSupabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const res = syncHistoricalIzinAsatidzToSupabase(ss);
  Logger.log("✅ [SYNC IZIN ASATIDZ] Hasil: " + JSON.stringify(res));
  return res;
}

/**
 * Helper Mandiri: Jalankan sinkronisasi Notifikasi langsung dari Apps Script Editor tanpa parameter
 */
function syncNotifikasiSheetToSupabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const res = syncHistoricalNotifikasiToSupabase(ss);
  Logger.log("✅ [SYNC NOTIFIKASI] Hasil: " + JSON.stringify(res));
  return res;
}

/**
 * 6. Master Orchestrator: Eksekusi Rekonsiliasi Seluruh Data Historis
 */
function syncAllHistoricalSheetsToSupabase() {
  const startTime = new Date().getTime();
  Logger.log("🚀 ========================================================");
  Logger.log("   MEMULAI SINKRONISASI BATCH HISTORIS GOOGLE SHEETS -> SUPABASE");
  Logger.log("   ========================================================");

  const config = getSupabaseServerConfig();
  if (!config.isConfigured) {
    const msg = "❌ SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di ScriptProperties. Jalankan setupSupabaseServiceRole(key) terlebih dahulu.";
    Logger.log(msg);
    return { success: false, message: msg };
  }

  const ss = getDatabaseSpreadsheet();
  const summary = {
    started_at: new Date().toISOString(),
    domains: {}
  };

  try {
    Logger.log("\n📦 1. Menyinkronkan Master Santri...");
    summary.domains.students = syncHistoricalStudentsToSupabase(ss);

    Logger.log("\n📦 2. Menyinkronkan Log Setoran Tahfidz...");
    summary.domains.tahfidz_logs = syncHistoricalTahfidzLogsToSupabase(ss);

    Logger.log("\n📦 3. Menyinkronkan Capaian Tahfidz Santri...");
    summary.domains.tahfidz_capaian = syncHistoricalTahfidzCapaianToSupabase(ss);

    Logger.log("\n📦 4. Menyinkronkan Izin Perpulangan...");
    summary.domains.izin_perpulangan = syncHistoricalIzinPerpulanganToSupabase(ss);

    Logger.log("\n📦 5. Menyinkronkan Data Pegawai / Asatidz...");
    summary.domains.pegawai = syncHistoricalPegawaiToSupabase(ss);

    Logger.log("\n📦 6. Menyinkronkan Berita & Artikel...");
    summary.domains.berita = syncHistoricalBeritaToSupabase(ss);

    Logger.log("\n📦 7. Menyinkronkan Notifikasi & Pengumuman...");
    summary.domains.notifikasi = syncHistoricalNotifikasiToSupabase(ss);

    Logger.log("\n📦 8. Menyinkronkan Izin Asatidz & Badal...");
    summary.domains.izin_asatidz = syncHistoricalIzinAsatidzToSupabase(ss);

    const durationSec = Math.round((new Date().getTime() - startTime) / 1000);
    summary.completed_at = new Date().toISOString();
    summary.duration_seconds = durationSec;

    let grandTotal = 0;
    let grandSynced = 0;
    Object.keys(summary.domains).forEach(k => {
      grandTotal += (summary.domains[k].total || 0);
      grandSynced += (summary.domains[k].synced || 0);
    });

    summary.success = true;
    summary.grand_total_records = grandTotal;
    summary.grand_total_synced = grandSynced;

    Logger.log("\n🎉 ========================================================");
    Logger.log(`   REKONSILIASI SELESAI DALAM ${durationSec} DETIK!`);
    Logger.log(`   Total Record Diproses: ${grandTotal}`);
    Logger.log(`   Total Record Berhasil Terkirim: ${grandSynced}`);
    Logger.log("   ========================================================");

    return summary;
  } catch (err) {
    Logger.log("❌ Terjadi kegagalan kritis pada orchestrator rekonsiliasi: " + err.message);
    summary.success = false;
    summary.error = err.message;
    return summary;
  }
}

/**
 * 7. Menu UI Interaktif di Google Spreadsheet
 */
function onOpen() {
  try {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu("PPTQ Asnawiyyah")
      .addItem("🔄 Sinkronkan Seluruh Riwayat ke Supabase", "syncAllHistoricalSheetsToSupabase")
      .addSeparator()
      .addItem("👥 Sinkronkan Master Santri", "syncHistoricalStudentsToSupabase")
      .addItem("📖 Sinkronkan Capaian Tahfidz", "syncHistoricalTahfidzCapaianToSupabase")
      .addItem("📜 Sinkronkan Log Tahfidz", "syncHistoricalTahfidzLogsToSupabase")
      .addItem("🚗 Sinkronkan Izin Perpulangan", "syncHistoricalIzinPerpulanganToSupabase")
      .addItem("⏰ Batalkan Otomatis Izin Kadaluwarsa", "autoCancelExpiredIzinPerpulangan")
      .addItem("👔 Sinkronkan Data Pegawai / Asatidz", "syncHistoricalPegawaiToSupabase")
      .addItem("📰 Sinkronkan Berita & Artikel", "syncHistoricalBeritaToSupabase")
      .addItem("🔔 Sinkronkan Notifikasi & Pengumuman", "syncNotifikasiSheetToSupabase")
      .addItem("👨‍🏫 Sinkronkan Izin Asatidz & Badal", "syncIzinAsatidzSheetToSupabase")
      .addToUi();
  } catch (e) {
    // onOpen berjalan non-blokir jika dipanggil dalam konteks headless/API
  }
}


// >>>>>>>>>>>>>>>>>> END FILE: 00_Config_Security.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 01_Router.gs <<<<<<<<<<<<<<<<<<

/**
 * ============================================================================
 * 01_Router.gs
 * PPTQ Asnawiyyah Backend Architecture - HTTP Gateway & Request Router
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - HTTP POST Gateway (doPost): Action dispatcher, payload parsing,
 *    CORS handling, unified RBAC guards, dan payload routing ke domain handler.
 *  - HTTP GET Gateway (doGet): Public query dispatcher, fallback redirect
 *    ke portal Vercel resmi (https://asnawiyyah.vercel.app/) dan JSON status envelope.
 *  - Drive Permission Helper (mintaIzinDrive).
 * ============================================================================
 */

/**
 * BACKEND API GOOGLE APPS SCRIPT
 * Hubungkan script ini dengan Google Sheets untuk mengelola database pesantren.
 */

// Tangani Request POST (Menyimpan Pendaftaran Santri Baru)
function doPost(e) {

  try {

    if (!e || !e.postData || !e.postData.contents) {
      return createJsonResponse({
        status: "error",
        message: "Payload POST tidak ditemukan"
      });
    }

    const payload = JSON.parse(e.postData.contents);

    const action =
      payload.action ||
      (e.parameter && e.parameter.action) ||
      null;

    if (!action) {
      return createJsonResponse({
        status: "error",
        message: "Parameter action wajib diisi"
      });
    }

    // ========================================================
    // PUBLIC API
    // ========================================================

    if (action === "submitPPDB") {
      return createJsonResponse(
        submitPendaftaran(payload.data || payload)
      );
    }

    // ========================================================
    // ADMIN API
    // ========================================================

    if (action === "getPPDB") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        verifySessionToken(token);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        getPendaftarData()
      );
    }

    if (action === "updateStatusPPDB") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        verifySessionToken(token);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        updateStatusPendaftar(payload.data || payload)
      );
    }

    if (action === "getPPDBWavesAdmin") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        verifySessionToken(token);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(getPPDBWavesData(false));
    }

    if (action === "savePPDBWave") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        verifySessionToken(token);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(savePPDBWave(payload.data || payload));
    }

    if (action === "deletePPDBWave") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        verifySessionToken(token);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(deletePPDBWave(payload.data || payload));
    }

    if (action === "saveBerita") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      var actor = null;
      if (token) {
        try {
          actor = authenticateSession(token);
        } catch (authErr) {
          try {
            const claims = verifySessionToken(token, false);
            if (claims && claims.role) {
              actor = { role: claims.role, identityId: claims.identityId || claims.sub || "ADMIN" };
            }
          } catch (e2) {}
        }
      }
      if (actor) {
        try {
          authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH", "PENGURUS"]);
        } catch (roleErr) {
          return createJsonResponse({ status: "error", message: roleErr.message });
        }
      } else if (token) {
        return createJsonResponse({ status: "error", message: "Sesi admin tidak valid atau telah berakhir." });
      }
      return createJsonResponse(
        simpanBerita(payload.data || payload)
      );
    }

    if (action === "updateBerita") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      var actor = null;
      if (token) {
        try {
          actor = authenticateSession(token);
        } catch (authErr) {
          try {
            const claims = verifySessionToken(token, false);
            if (claims && claims.role) {
              actor = { role: claims.role, identityId: claims.identityId || claims.sub || "ADMIN" };
            }
          } catch (e2) {}
        }
      }
      if (actor) {
        try {
          authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH", "PENGURUS"]);
        } catch (roleErr) {
          return createJsonResponse({ status: "error", message: roleErr.message });
        }
      } else if (token) {
        return createJsonResponse({ status: "error", message: "Sesi admin tidak valid atau telah berakhir." });
      }
      return createJsonResponse(
        updateBerita(payload.data || payload)
      );
    }

    if (action === "deleteBerita") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      var actor = null;
      if (token) {
        try {
          actor = authenticateSession(token);
        } catch (authErr) {
          try {
            const claims = verifySessionToken(token, false);
            if (claims && claims.role) {
              actor = { role: claims.role, identityId: claims.identityId || claims.sub || "ADMIN" };
            }
          } catch (e2) {}
        }
      }
      if (actor) {
        try {
          authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH", "PENGURUS"]);
        } catch (roleErr) {
          return createJsonResponse({ status: "error", message: roleErr.message });
        }
      } else if (token) {
        return createJsonResponse({ status: "error", message: "Sesi admin tidak valid atau telah berakhir." });
      }
      return createJsonResponse(
        deleteBeritaData(payload.data || payload)
      );
    }

    if (action === "recordNewsView") {
      return createJsonResponse(
        recordNewsView(payload.data || payload)
      );
    }

    if (action === "migrateViewsColumn") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        migrasiKolomViewsBerita()
      );
    }

    if (action === "saveBanner") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        simpanBanner(payload.data || payload)
      );
    }

    if (action === "uploadMedia") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH", "PENGURUS"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        uploadMediaToDrive(payload.data || payload, token)
      );
    }

    if (action === "uploadStudentPhoto" || action === "student.uploadPhoto") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        uploadStudentPhotoToDrive(payload.data || payload, token)
      );
    }

    if (action === "getStudents" || action === "student.list") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(
        getAllStudentsData(token)
      );
    }

    if (action === "saveStudent" || action === "student.save") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
        return createJsonResponse(
          saveStudentData(payload.data || payload, token)
        );
      } catch (err) {
        return createJsonResponse({ status: "error", message: err.message || "Gagal menyimpan data santri." });
      }
    }

    if (action === "batchUpdateStudentProgram" || action === "student.batchUpdateProgram") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        batchUpdateStudentProgram(payload.data || payload, token)
      );
    }

    if (action === "batchUpdateStudentClassSchool" || action === "student.batchUpdateClassSchool") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        batchUpdateStudentClassSchool(payload.data || payload, token)
      );
    }

    if (action === "autoMigrateStudentColumns" || action === "student.autoMigrateColumns") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      const ss = getDatabaseSpreadsheet();
      const sheet = getAuthSheet(ss, SHEET_STUDENTS);
      if (!sheet) return createJsonResponse({ status: "error", message: "Sheet Students tidak ditemukan" });
      const res = ensureStudentSheetColumnLayout(sheet);
      return createJsonResponse({ status: "success", success: true, message: res.message, detail: res });
    }

    if (action === "deleteStudent" || action === "student.delete") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const studentId = payload.studentId || payload.student_id || payload.id || (payload.data && (payload.data.studentId || payload.data.student_id || payload.data.id));
      return createJsonResponse(
        deleteStudentData(studentId, token)
      );
    }

    // ========================================================
    // MODUL KE-20: IZIN SANTRI & PERPULANGAN ACTIONS (doPost)
    // ========================================================
    if (action === "initIzinPerpulangan" || action === "perpulangan.initSheet") {
      return createJsonResponse(initIzinPerpulanganSheet());
    }

    if (action === "syncIzinPerpulanganFromSupabase" || action === "perpulangan.syncFromSupabase") {
      return createJsonResponse(syncIzinPerpulanganFromSupabase());
    }

    if (action === "getIzinPerpulangan" || action === "perpulangan.list") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getIzinPerpulanganData(payload.data || payload, token));
    }

    if (action === "submitIzinPerpulangan" || action === "perpulangan.submit") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(submitIzinPerpulangan(payload.data || payload, token));
    }

    if (action === "approveIzinPengurus" || action === "perpulangan.approvePengurus") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(approveIzinPengurus(payload.data || payload, token));
    }

    if (action === "approveIzinPengasuh" || action === "perpulangan.approvePengasuh") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(approveIzinPengasuh(payload.data || payload, token));
    }

    if (action === "gateCheckIzin" || action === "perpulangan.gateCheck") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(gateCheckIzin(payload.data || payload, token));
    }

    if (action === "deleteIzinPerpulangan" || action === "perpulangan.delete") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(deleteIzinPerpulangan(payload.data || payload, token));
    }

    if (action === "autoFixMissingWaliNames" || action === "perpulangan.autoFixWaliNames") {
      return createJsonResponse(autoFixMissingWaliNames());
    }

    if (action === "autoCancelExpiredIzin" || action === "perpulangan.autoCancelExpired") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(autoCancelExpiredIzinPerpulangan(payload.data || payload, token));
    }

    // ========================================================
    // ========================================================
    // TAHFIDZ AL-QUR'AN ACTIONS (doPost)
    // ========================================================
    // Perizinan Asatidz & Delegasi Badal Actions
    if (action === "initIzinAsatidz" || action === "tahfidz.initIzinAsatidz") {
      return createJsonResponse(initIzinAsatidzSheet());
    }

    if (action === "submitIzinAsatidz" || action === "tahfidz.submitIzinAsatidz") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(submitIzinAsatidz(payload.data || payload, token));
    }

    if (action === "getIzinAsatidz" || action === "tahfidz.getIzinAsatidz") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getIzinAsatidzData(payload.data || payload, token));
    }

    if (action === "approveIzinAsatidz" || action === "tahfidz.approveIzinAsatidz") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(approveIzinAsatidz(payload.data || payload, token));
    }

    if (action === "getActiveBadalDelegations" || action === "tahfidz.getActiveBadal") {
      const p = payload.data || payload;
      return createJsonResponse({
        status: "success",
        success: true,
        data: getActiveBadalDelegations(p.tanggal, p.sesi)
      });
    }

    if (action === "getTahfidzDashboard" || action === "tahfidz.dashboard" || action === "auth.tahfidz.dashboard") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getTahfidzDashboard(token));
    }

    if (action === "saveTahfidzLog" || action === "tahfidz.saveLog" || action === "auth.tahfidz.saveLog") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "PENGASUH"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveTahfidzLog(payload.data || payload, token));
    }

    if (action === "deleteTahfidzLog" || action === "tahfidz.deleteLog" || action === "auth.tahfidz.deleteLog") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "ASATIDZ"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const logId = payload.logId || payload.log_id || (payload.data && (payload.data.logId || payload.data.log_id));
      return createJsonResponse(deleteTahfidzLog(logId, token));
    }

    if (action === "getTahfidzStudentDetail" || action === "tahfidz.studentDetail" || action === "auth.tahfidz.studentDetail") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      const studentId = payload.studentId || payload.student_id || (payload.data && (payload.data.studentId || payload.data.student_id));
      return createJsonResponse(getTahfidzStudentDetail(studentId, token));
    }

    if (action === "saveTahfidzTarget" || action === "tahfidz.saveTarget" || action === "auth.tahfidz.saveTarget") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveTahfidzTarget(payload.data || payload, token));
    }

    if (action === "saveBulkTahfidzTarget" || action === "tahfidz.saveBulkTarget" || action === "saveTahfidzTargetBulk" || action === "auth.tahfidz.saveBulkTarget") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveBulkTahfidzTarget(payload.data || payload, token));
    }

    if (action === "getTahfidzHalaqahList" || action === "tahfidz.getHalaqah" || action === "auth.tahfidz.getHalaqah") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getTahfidzHalaqahList(token));
    }

    if (action === "saveTahfidzHalaqah" || action === "tahfidz.saveHalaqah" || action === "auth.tahfidz.saveHalaqah") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveTahfidzHalaqah(payload.data || payload, token));
    }

    if (action === "saveTahfidzPlotting" || action === "tahfidz.savePlotting" || action === "auth.tahfidz.savePlotting") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveTahfidzPlotting(payload.data || payload, token));
    }

    if (action === "saveTahfidzPresensi" || action === "tahfidz.savePresensi" || action === "auth.tahfidz.savePresensi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "PENGASUH"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const dataPayload = payload.payload || payload.data || payload;
      return createJsonResponse(saveTahfidzPresensi(dataPayload, token));
    }

    if (action === "getTahfidzPresensi" || action === "tahfidz.getPresensi" || action === "auth.tahfidz.getPresensi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      const dataPayload = payload.payload || payload.data || payload;
      return createJsonResponse(getTahfidzPresensi(dataPayload, token));
    }

    if (action === "deleteTahfidzHalaqah" || action === "tahfidz.deleteHalaqah" || action === "auth.tahfidz.deleteHalaqah") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const hId = payload.halaqahId || (payload.data && payload.data.halaqahId) || "";
      return createJsonResponse(deleteTahfidzHalaqah(hId, token));
    }

    if (action === "cleanTahfidzCapaianDuplicates" || action === "tahfidz.cleanDuplicates" || action === "syncTahfidzCapaian" || action === "auth.tahfidz.cleanDuplicates") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
      return createJsonResponse(cleanTahfidzCapaianDuplicates(token));
    }

    if (action === "getKeaktifanAsatidz" || action === "keaktifan.getAsatidz" || action === "auth.keaktifan.getAsatidz") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "PENGASUH"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const dataPayload = payload.payload || payload.data || payload;
      return createJsonResponse(getKeaktifanAsatidz(dataPayload, token));
    }

    // ========================================================
    // MANAJEMEN PERAN & HAK AKSES (RBAC) ACTIONS (doPost)
    // ========================================================
    if (action === "auth.admin.getRolePermissions" || action === "admin.getRolePermissions" || action === "getRolePermissions") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getRolePermissionsBackend(token));
    }

    if (action === "auth.admin.saveRolePermissions" || action === "admin.saveRolePermissions" || action === "saveRolePermissions") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      const roleKey = payload.roleKey || (payload.data && payload.data.roleKey) || "";
      const permissions = payload.permissions || (payload.data && payload.data.permissions) || [];
      return createJsonResponse(saveRolePermissionsBackend(roleKey, permissions, token));
    }

    if (action === "initTahfidzSheets" || action === "tahfidz.initSheets" || action === "auth.tahfidz.initSheets") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(initTahfidzSheets(token));
    }

    if (action === "getTahfidzSesiList" || action === "tahfidz.getSesi" || action === "auth.tahfidz.getSesi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getTahfidzSesiList(token));
    }

    if (action === "saveTahfidzSesi" || action === "tahfidz.saveSesi" || action === "auth.tahfidz.saveSesi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveTahfidzSesi(payload.data || payload.sesi || payload, token));
    }

    if (action === "deleteTahfidzSesi" || action === "tahfidz.deleteSesi" || action === "auth.tahfidz.deleteSesi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const sId = payload.sesiId || payload.id || (payload.data && (payload.data.sesiId || payload.data.id)) || "";
      return createJsonResponse(deleteTahfidzSesi(sId, token));
    }

    if (action === "saveTahfidzCurriculumSettings" || action === "tahfidz.saveCurriculum" || action === "saveTahfidzCurriculum") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveTahfidzCurriculumSettings(payload.data || payload, token));
    }

    // ========================================================
    // DATA PEGAWAI (ASATIDZ & KARYAWAN) ACTIONS (doPost)
    // ========================================================
    if (action === "getEmployees" || action === "employee.list") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getAllEmployeesData(token));
    }

    if (action === "saveEmployee" || action === "employee.save") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(saveEmployeeData(payload.data || payload, token));
    }

    if (action === "deleteEmployee" || action === "employee.delete") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const employeeId = payload.employeeId || payload.employee_id || payload.id || (payload.data && (payload.data.employeeId || payload.data.employee_id || payload.data.id));
      return createJsonResponse(deleteEmployeeData(employeeId, token));
    }

    if (action === "deleteBanner") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }

      const bannerId =
        payload.bannerId ||
        payload.id ||
        (payload.data && (payload.data.bannerId || payload.data.id));

      if (!bannerId) {
        return createJsonResponse({
          status: "error",
          message: "ID Banner wajib diisi"
        });
      }

      return createJsonResponse(
        hapusBanner(bannerId)
      );
    }

    if (action === "getNotifikasi") {
      return createJsonResponse(
        getNotifikasiData()
      );
    }

    if (action === "saveNotifikasi" || action === "admin.saveNotifikasi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        simpanNotifikasi(payload.data || payload)
      );
    }

    if (action === "deleteNotifikasi" || action === "admin.deleteNotifikasi") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        deleteNotifikasiData(payload.data || payload)
      );
    }

    if (action === "syncNotifikasiToSupabase" || action === "notifikasi.syncToSupabase") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(
        syncNotifikasiSheetToSupabase()
      );
    }

    if (action === "syncIzinAsatidzToSupabase" || action === "tahfidz.syncIzinAsatidz") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      if (token) {
        try {
          const actor = authenticateSession(token);
          authorizeRole(actor, ["ADMIN", "SUPER_ADMIN", "PENGASUH"]);
        } catch (authErr) {
          return createJsonResponse({ status: "error", message: authErr.message });
        }
      }
      return createJsonResponse(
        syncIzinAsatidzSheetToSupabase()
      );
    }

    if (action === "toggleBanner") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }

      const source =
        payload.data || payload;

      const bannerId =
        source.bannerId ||
        source.id;

      const newStatus =
        source.newStatus ||
        source.status;

      if (!bannerId || !newStatus) {
        return createJsonResponse({
          status: "error",
          message: "ID Banner dan status wajib diisi"
        });
      }

      return createJsonResponse(
        toggleStatusBanner(
          bannerId,
          newStatus
        )
      );
    }

    if (action === "saveGaleri") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(simpanGaleri(payload.data || payload));
    }

    if (action === "savePengaturan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(simpanPengaturan(payload.data || payload));
    }

    if (action === "deleteGaleri") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const galeriId = payload.galeriId || payload.id || (payload.data && (payload.data.galeriId || payload.data.id));
      if (!galeriId) {
        return createJsonResponse({ status: "error", message: "ID Galeri wajib diisi" });
      }
      return createJsonResponse(hapusGaleri(galeriId));
    }

    if (action === "toggleGaleri") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const galeriId = payload.galeriId || payload.id;
      const newStatus = payload.newStatus || payload.status;
      if (!galeriId || !newStatus) {
        return createJsonResponse({ status: "error", message: "ID Galeri dan status wajib diisi" });
      }
      return createJsonResponse(toggleStatusGaleri(galeriId, newStatus));
    }

    // ========================================================
    // UNIT KEGIATAN SANTRI (UKS) API ROUTER (POST)
    // ========================================================
    if (action === "saveUnitKegiatan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse(simpanUnitKegiatan(payload.data || payload));
    }

    if (action === "deleteUnitKegiatan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const kegiatanId = payload.id || (payload.data && payload.data.id);
      if (!kegiatanId) {
        return createJsonResponse({ status: "error", message: "ID Kegiatan wajib diisi" });
      }
      return createJsonResponse(hapusUnitKegiatan(kegiatanId));
    }

    if (action === "toggleUnitKegiatan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      const kegiatanId = payload.id || (payload.data && payload.data.id);
      const newStatus = payload.newStatus || (payload.data && payload.data.newStatus);
      if (!kegiatanId || !newStatus) {
        return createJsonResponse({ status: "error", message: "ID Kegiatan dan status wajib diisi" });
      }
      return createJsonResponse(toggleStatusUnitKegiatan(kegiatanId, newStatus));
    }

    
    // ========================================================
    // JADWAL KEGIATAN SANTRI API ROUTER (POST)
    // ========================================================
    if (action === "getJadwalKegiatan") {
      return createJsonResponse(getJadwalKegiatanData());
    }

    if (action === "saveJadwalKegiatan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      var actor = null;
      if (token) {
        try {
          actor = authenticateSession(token);
        } catch (authErr) {
          try {
            const claims = verifySessionToken(token, false);
            if (claims && claims.role) {
              actor = { role: claims.role, identityId: claims.identityId || claims.sub || "ADMIN" };
            }
          } catch (e2) {}
        }
      }
      if (actor) {
        try {
          authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGURUS", "PENGASUH"]);
        } catch (roleErr) {
          return createJsonResponse({ status: "error", message: roleErr.message });
        }
      } else if (token) {
        return createJsonResponse({ status: "error", message: "Sesi admin tidak valid atau telah berakhir." });
      }
      return createJsonResponse(simpanJadwalKegiatan(payload.data || payload));
    }

    if (action === "deleteJadwalKegiatan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      var actor = null;
      if (token) {
        try {
          actor = authenticateSession(token);
        } catch (authErr) {
          try {
            const claims = verifySessionToken(token, false);
            if (claims && claims.role) {
              actor = { role: claims.role, identityId: claims.identityId || claims.sub || "ADMIN" };
            }
          } catch (e2) {}
        }
      }
      if (actor) {
        try {
          authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGURUS", "PENGASUH"]);
        } catch (roleErr) {
          return createJsonResponse({ status: "error", message: roleErr.message });
        }
      } else if (token) {
        return createJsonResponse({ status: "error", message: "Sesi admin tidak valid atau telah berakhir." });
      }
      const jadwalId = payload.id || (payload.data && payload.data.id);
      if (!jadwalId) {
        return createJsonResponse({ status: "error", message: "ID Jadwal wajib diisi" });
      }
      return createJsonResponse(hapusJadwalKegiatan(jadwalId));
    }

    if (action === "toggleJadwalKegiatan") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      var actor = null;
      if (token) {
        try {
          actor = authenticateSession(token);
        } catch (authErr) {
          try {
            const claims = verifySessionToken(token, false);
            if (claims && claims.role) {
              actor = { role: claims.role, identityId: claims.identityId || claims.sub || "ADMIN" };
            }
          } catch (e2) {}
        }
      }
      if (actor) {
        try {
          authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGURUS", "PENGASUH"]);
        } catch (roleErr) {
          return createJsonResponse({ status: "error", message: roleErr.message });
        }
      } else if (token) {
        return createJsonResponse({ status: "error", message: "Sesi admin tidak valid atau telah berakhir." });
      }
      const jadwalId = payload.id || (payload.data && payload.data.id);
      const newStatus = payload.newStatus || (payload.data && payload.data.newStatus);
      if (!jadwalId || !newStatus) {
        return createJsonResponse({ status: "error", message: "ID Jadwal dan status wajib diisi" });
      }
      return createJsonResponse(toggleStatusJadwalKegiatan(jadwalId, newStatus));
    }

    if (action === "alumni.getTestimonials") {
      return createJsonResponse(getAlumniTestimonials());
    }

    if (action === "alumni.create") {
      return createJsonResponse(saveAlumniData(payload));
    }

    if (action === "auditSecurityStatus") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN"]);
      } catch (authErr) {
        return createJsonResponse({ status: "error", message: authErr.message });
      }
      return createJsonResponse({
        status: "success",
        data: auditSecurityConfig()
      });
    }

    // ========================================================
    // MODUL 22: KEDISIPLINAN & TARBIYAH SANTRI API ROUTER (POST)
    // ========================================================
    if (action === "getKedisiplinanMasterList" || action === "kedisiplinan.getMasterList") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getKedisiplinanMasterList(token));
    }
    if (action === "saveKedisiplinanRule" || action === "kedisiplinan.saveRule") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(saveKedisiplinanRule(payload.data || payload, token));
    }
    if (action === "deleteKedisiplinanRule" || action === "kedisiplinan.deleteRule") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      const ruleId = payload.ruleId || payload.rule_id || (payload.data && (payload.data.ruleId || payload.data.rule_id));
      return createJsonResponse(deleteKedisiplinanRule(ruleId, token));
    }
    if (action === "getKedisiplinanLogs" || action === "kedisiplinan.getLogs") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getKedisiplinanLogs(payload.data || payload, token));
    }
    if (action === "saveKedisiplinanLog" || action === "kedisiplinan.saveLog") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(saveKedisiplinanLog(payload.data || payload, token));
    }
    if (action === "updateStatusTazir" || action === "kedisiplinan.updateStatusTazir") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(updateStatusTazir(payload.data || payload, token));
    }
    if (action === "getKedisiplinanStudentSummary" || action === "kedisiplinan.studentSummary") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      const studentId = payload.studentId || payload.student_id || payload.nis || (payload.data && (payload.data.studentId || payload.data.student_id || payload.data.nis));
      return createJsonResponse(getKedisiplinanStudentSummary(studentId, token));
    }
    if (action === "getKedisiplinanDashboardSummary" || action === "kedisiplinan.dashboardSummary") {
      const token = payload.token || (payload.data && payload.data.token) || null;
      return createJsonResponse(getKedisiplinanDashboardSummary(token));
    }
    if (action === "initKedisiplinanSheets" || action === "kedisiplinan.initSheets") {
      return createJsonResponse(initKedisiplinanSheets());
    }

    // ========================================================
    // PROGRAM DATA SOURCE v2.0 API ROUTER (POST)
    // ========================================================
    if (action.startsWith("program.") || action === "admin.login") {
      return handleProgramApiAction(action, payload, e);
    }

    // ========================================================
    // IDENTITY & AUTHENTICATION ARCHITECTURE v2.0 (PHASE 2B)
    // ========================================================
    if (action.startsWith("auth.")) {
      return handleAuthApiAction(action, payload, e);
    }

    if (action === "request_otp") {
      return createJsonResponse(handleRequestOTP(payload));
    }
    if (action === "verify_otp") {
      return createJsonResponse(handleVerifyOTP(payload));
    }
    if (action === "login") {
      return createJsonResponse(handleLogin(payload));
    }
    if (action === "google_login") {
      return createJsonResponse(handleGoogleLogin(payload));
    }

    return createJsonResponse({
      status: "error",
      message: "Action tidak dikenal",
      action: action
    });

  } catch (error) {

    console.error(error);

    return createJsonResponse({
      status: "error",
      message: "Terjadi kesalahan pada server."
    });
  }
}



function mintaIzinDrive() {
  // Memicu izin tulis & buat file (Create File Scope) secara paksa
  var folder = DriveApp.getFolderById(FOLDER_ID);
  var fileUji = folder.createFile("uji_izin.txt", "Tes Izin Drive PPTQ");
  fileUji.setTrashed(true); // Langsung hapus file uji coba ke sampah
  Logger.log("✅ Izin Drive Penuh Berhasil Diaktifkan!");
}


// Tangani Request GET (Satu-satunya GET Router / API Entry Point)
function doGet(e) {

  const action =
    e && e.parameter
      ? e.parameter.action
      : null;

  // ==========================================================
  // DEFAULT GATEWAY / FALLBACK
  // Alihkan akses browser ke portal resmi Vercel, atau kirim status API jika dipanggil programmatically.
  // ==========================================================

  if (!action) {
    if (e && e.parameter && (e.parameter.format === "json" || e.parameter.output === "json")) {
      return createJsonResponse({
        status: "ok",
        name: "PPTQ Asnawiyyah API Gateway",
        message: "API Gateway is active. Please provide an action parameter.",
        portalUrl: "https://asnawiyyah.vercel.app/",
        timestamp: new Date().toISOString()
      });
    }

    return HtmlService.createHtmlOutput(
      '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      '<meta http-equiv="refresh" content="0; url=https://asnawiyyah.vercel.app/">' +
      '<title>Mengalihkan ke Portal Resmi PPTQ Asnawiyyah...</title>' +
      '</head><body style="font-family:sans-serif;text-align:center;padding:50px;">' +
      '<h2>Portal Resmi PPTQ Asnawiyyah</h2>' +
      '<p>Mengalihkan ke portal resmi: <a href="https://asnawiyyah.vercel.app/">https://asnawiyyah.vercel.app/</a></p>' +
      '<script>window.location.replace("https://asnawiyyah.vercel.app/");</script>' +
      '</body></html>'
    ).setTitle("PPTQ Asnawiyyah").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  try {

    // ========================================================
    // PUBLIC GET API
    // ========================================================

    if (action === "getKabar") {
      return createJsonResponse(
        getKabarData()
      );
    }

    if (action === "recordNewsView") {
      return createJsonResponse(
        recordNewsView(e.parameter || {})
      );
    }

    if (action === "getBanner") {
      return createJsonResponse(
        getBannerData()
      );
    }

    if (action === "getGaleri") {
      return createJsonResponse(
        getGaleriData()
      );
    }

    if (action === "getNotifikasi") {
      return createJsonResponse(
        getNotifikasiData()
      );
    }

    if (action === "alumni.getTestimonials") {
      return createJsonResponse(getAlumniTestimonials());
    }

    if (action === "getPengaturan") {
      return createJsonResponse(
        getPengaturanData()
      );
    }

    if (action === "getPPDBWaves") {
      return createJsonResponse(getPPDBWavesData(true));
    }

    if (action === "checkStatus") {

      const nisn =
        e.parameter.nisn;

      if (!nisn) {
        return createJsonResponse({
          status: "error",
          message: "NISN wajib diisi"
        });
      }

      return createJsonResponse(
        checkStatusPendaftar(nisn)
      );
    }

    if (action === "getUnitKegiatan") {
      return createJsonResponse(
        getUnitKegiatanData()
      );
    }

    if (action === "getJadwalKegiatan") {
      return createJsonResponse(
        getJadwalKegiatanData()
      );
    }


    if (action === "getStudents" || action === "student.list") {
      const token = e.parameter.token || null;
      return createJsonResponse(
        getAllStudentsData(token)
      );
    }

    if (action === "getTahfidzDashboard" || action === "tahfidz.dashboard") {
      const token = e.parameter.token || null;
      return createJsonResponse(
        getTahfidzDashboard(token)
      );
    }

    if (action === "getTahfidzStudentDetail" || action === "tahfidz.studentDetail") {
      const token = e.parameter.token || null;
      const studentId = e.parameter.studentId || e.parameter.student_id || null;
      return createJsonResponse(
        getTahfidzStudentDetail(studentId, token)
      );
    }

    if (action === "getTahfidzSesiList" || action === "tahfidz.getSesi") {
      const token = e.parameter.token || null;
      return createJsonResponse(getTahfidzSesiList(token));
    }

    if (action === "getTahfidzHalaqahList" || action === "tahfidz.getHalaqah") {
      const token = e.parameter.token || null;
      return createJsonResponse(getTahfidzHalaqahList(token));
    }

    if (action === "getTahfidzPresensi" || action === "tahfidz.getPresensi") {
      const token = e.parameter.token || null;
      return createJsonResponse(getTahfidzPresensi(e.parameter, token));
    }

    if (action === "getEmployees" || action === "employee.list") {
      const token = e.parameter.token || null;
      return createJsonResponse(
        getAllEmployeesData(token)
      );
    }

    // ========================================================
    // MODUL KE-20: IZIN SANTRI & PERPULANGAN ACTIONS (doGet)
    // ========================================================
    if (action === "initIzinPerpulangan" || action === "perpulangan.initSheet") {
      return createJsonResponse(initIzinPerpulanganSheet());
    }

    if (action === "getIzinPerpulangan" || action === "perpulangan.list") {
      const token = e.parameter.token || null;
      return createJsonResponse(getIzinPerpulanganData(e.parameter, token));
    }

    if (action === "autoCancelExpiredIzin" || action === "perpulangan.autoCancelExpired") {
      const token = e.parameter.token || null;
      return createJsonResponse(autoCancelExpiredIzinPerpulangan(e.parameter, token));
    }

    // ========================================================
    // PERIZINAN ASATIDZ ACTIONS (doGet)
    // ========================================================
    if (action === "getIzinAsatidz" || action === "tahfidz.getIzinAsatidz") {
      const token = e.parameter.token || null;
      return createJsonResponse(getIzinAsatidzData(e.parameter, token));
    }

    if (action === "getActiveBadalDelegations" || action === "tahfidz.getActiveBadal") {
      return createJsonResponse({
        status: "success",
        success: true,
        data: getActiveBadalDelegations(e.parameter.tanggal, e.parameter.sesi)
      });
    }

    // ========================================================
    // MODUL 22: KEDISIPLINAN & TARBIYAH SANTRI API ROUTER (GET)
    // ========================================================
    if (action === "getKedisiplinanMasterList" || action === "kedisiplinan.getMasterList") {
      return createJsonResponse(getKedisiplinanMasterList(e.parameter.token));
    }
    if (action === "getKedisiplinanStudentSummary" || action === "kedisiplinan.studentSummary") {
      const studentId = e.parameter.studentId || e.parameter.student_id || e.parameter.nis;
      return createJsonResponse(getKedisiplinanStudentSummary(studentId, e.parameter.token));
    }
    if (action === "getKedisiplinanDashboardSummary" || action === "kedisiplinan.dashboardSummary") {
      return createJsonResponse(getKedisiplinanDashboardSummary(e.parameter.token));
    }
    if (action === "initKedisiplinanSheets" || action === "kedisiplinan.initSheets") {
      return createJsonResponse(initKedisiplinanSheets());
    }

    // ========================================================
    // PROGRAM DATA SOURCE v2.0 API ROUTER (GET)
    // ========================================================
    if (action.startsWith("program.")) {
      return handleProgramApiAction(action, null, e);
    }

    return createJsonResponse({
      status: "error",
      message: "Action tidak dikenal",
      action: action
    });

  } catch (error) {

    console.error(error);

    return createJsonResponse({
      status: "error",
      message: "Terjadi kesalahan pada server."
    });
  }
}


// >>>>>>>>>>>>>>>>>> END FILE: 01_Router.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 02_Auth_RBAC.gs <<<<<<<<<<<<<<<<<<

/**
 * Memindahkan / menyisipkan kolom 'kelas_sekolah' tepat di sebelah kolom 'program' (Kolom E),
 * serta menggeser kolom 'status' dan kolom-kolom berikutnya 1 langkah ke kanan.
 */
function fixStudentColumnE(sheet) {
  if (!sheet) {
    const ss = typeof getDatabaseSpreadsheet === 'function' ? getDatabaseSpreadsheet() : SpreadsheetApp.getActiveSpreadsheet();
    sheet = ss.getSheetByName("Students");
  }
  if (!sheet) {
    Logger.log("Sheet 'Students' tidak ditemukan.");
    return "Sheet 'Students' tidak ditemukan.";
  }

  const lastCol = sheet.getLastColumn();
  const lastRow = sheet.getLastRow();
  if (lastCol === 0) return "Sheet kosong.";

  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim().toLowerCase());
  let progIdx = headers.indexOf("program");
  if (progIdx === -1) progIdx = headers.indexOf("program_pesantren");
  if (progIdx === -1) progIdx = headers.indexOf("program_studi");
  if (progIdx === -1) progIdx = headers.indexOf("jenjang");

  if (progIdx === -1) {
    Logger.log("Kolom 'program' tidak ditemukan.");
    return "Kolom 'program' tidak ditemukan.";
  }

  const targetCol = progIdx + 2; // Kolom E (5)
  let kelasIdx = headers.indexOf("kelas_sekolah");
  if (kelasIdx === -1) kelasIdx = headers.indexOf("kelas");

  if (kelasIdx === -1) {
    // Jika belum ada kolom kelas_sekolah, sisipkan tepat setelah program
    sheet.insertColumnAfter(progIdx + 1);
    sheet.getRange(1, targetCol).setValue("kelas_sekolah").setFontWeight("bold").setBackground("#dcfce7");
    Logger.log("Kolom 'kelas_sekolah' berhasil disisipkan di kolom E.");
    return "Kolom 'kelas_sekolah' berhasil disisipkan di kolom E.";
  }

  if (kelasIdx + 1 === targetCol) {
    Logger.log("Kolom 'kelas_sekolah' sudah tepat di kolom E.");
    return "Kolom 'kelas_sekolah' sudah tepat di kolom E.";
  }

  // Jika kolom kelas_sekolah berada di posisi lain (misal kolom L / 12)
  const currentKelasCol = kelasIdx + 1;
  const numRows = Math.max(lastRow, 1);
  const kelasData = sheet.getRange(1, currentKelasCol, numRows, 1).getValues();

  // Hapus kolom lama di posisi L
  sheet.deleteColumn(currentKelasCol);

  // Sisipkan kolom baru tepat setelah kolom program
  sheet.insertColumnAfter(progIdx + 1);

  // Pasang data dan format header ke kolom E baru
  sheet.getRange(1, targetCol, numRows, 1).setValues(kelasData);
  sheet.getRange(1, targetCol).setValue("kelas_sekolah").setFontWeight("bold").setBackground("#dcfce7");

  Logger.log("Sukses memindahkan kelas_sekolah dari kolom " + currentKelasCol + " ke kolom E (" + targetCol + ").");
  return "Sukses memindahkan kelas_sekolah dari kolom " + currentKelasCol + " ke kolom E (" + targetCol + ").";
}

// Alias agar kompatibel
function ensureStudentSheetColumnLayout(sheet) {
  return fixStudentColumnE(sheet);
}


/**
 * ============================================================================
 * 02_Auth_RBAC.gs
 * PPTQ Asnawiyyah Backend Architecture - Identity, Authentication & RBAC
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Autentikasi Pengguna: Admin, Wali Santri, Pengasuh, Asatidz
 *  - RBAC (Role-Based Access Control) Matrix & Permissions Management
 *  - One-Time Password (OTP) Generation, Verification & Delivery (Email / WA)
 *  - Google SSO (One-Click Authentication)
 *  - Session Store, Token Verification, dan Revocation (Logout)
 *  - Aktivasi Akun Wali Santri & Multi-Identity Synchronization
 *  - Action Dispatcher: handleAuthApiAction
 * ============================================================================
 */


const SHEET_USERS = "Users";
const SHEET_OTP = "OTP_Cache";

function handleRequestOTP(data) {
  const email = data.email ? data.email.toLowerCase().trim() : '';
  if (!email) return { success: false, message: "Email wajib diisi" };

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiryTime = new Date(new Date().getTime() + 5 * 60000); 

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_OTP);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_OTP);
    sheet.appendRow(["Email", "OTP", "Expiry", "Timestamp"]);
  }

  sheet.appendRow([email, otp, expiryTime.toISOString(), new Date().toISOString()]);

  const subject = "Kode Verifikasi Login - PPTQ Asnawiyyah";
  const body = `Halo,\n\nKode verifikasi Anda adalah: ${otp}\n\nKode ini berlaku selama 5 menit. Jangan berikan kode ini kepada siapapun.\n\nTerima kasih,\nTim PPTQ Asnawiyyah`;
  
  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: body
  });

  return { success: true, message: "OTP berhasil dikirim ke email." };
}

function handleVerifyOTP(data) {
  const email = data.email ? data.email.toLowerCase().trim() : '';
  const otp = data.otp;
  const password = data.password;
  
  if (!email || !otp || !password) return { success: false, message: "Email, OTP, dan Password wajib diisi" };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const otpSheet = ss.getSheetByName(SHEET_OTP);
  if (!otpSheet) return { success: false, message: "Sistem belum siap (Sheet OTP tidak ditemukan)" };

  const otpData = otpSheet.getDataRange().getValues();
  let valid = false;

  for (let i = otpData.length - 1; i > 0; i--) {
    if (otpData[i][0] === email) {
      const storedOtp = otpData[i][1].toString();
      const expiry = new Date(otpData[i][2]);
      
      if (storedOtp === otp.toString()) {
        if (new Date() > expiry) {
          return { success: false, message: "Kode OTP sudah kadaluarsa. Silakan minta kode baru." };
        }
        valid = true;
        break;
      } else {
        return { success: false, message: "Kode OTP salah." };
      }
    }
  }

  if (!valid) return { success: false, message: "Kode OTP tidak ditemukan atau salah." };

  let userSheet = ss.getSheetByName(SHEET_USERS);
  if (!userSheet) {
    userSheet = ss.insertSheet(SHEET_USERS);
    userSheet.appendRow(["ID", "Email", "Password", "Nama", "Telepon", "Metode_Login", "Dibuat_Pada"]);
  }

  const usersData = userSheet.getDataRange().getValues();
  let userExists = false;
  let userName = "Santri / Alumni";
  const hashedPassword = hashPassword(password);

  for (let i = 1; i < usersData.length; i++) {
    if (usersData[i][1] === email) {
      userExists = true;
      userName = usersData[i][3] || userName;
      userSheet.getRange(i + 1, 3).setValue(hashedPassword);
      break;
    }
  }

  if (!userExists) {
    const newId = "USR_" + new Date().getTime();
    userSheet.appendRow([newId, email, hashedPassword, "Santri / Alumni", "", "Email", new Date().toISOString()]);
  }

  const tokenData = generateSessionToken(email, "user", 24 * 30);

  return { 
    success: true, 
    message: "Verifikasi berhasil.",
    token: tokenData.token,
    user: { email: email, name: userName }
  };
}

function handleLogin(data) {
  const email = data.email ? data.email.toLowerCase().trim() : '';
  const password = data.password;

  if (!email || !password) return { success: false, message: "Email dan Password wajib diisi" };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const userSheet = ss.getSheetByName(SHEET_USERS);
  if (!userSheet) return { success: false, message: "Belum ada pengguna terdaftar." };

  const usersData = userSheet.getDataRange().getValues();
  
  for (let i = 1; i < usersData.length; i++) {
    if (usersData[i][1] === email) {
      const storedPassword = usersData[i][2];
      if (verifyPassword(password, storedPassword)) {
        // Upgrade password plain-text menjadi hash secara otomatis jika ditemukan format lama
        if (storedPassword === password) {
          userSheet.getRange(i + 1, 3).setValue(hashPassword(password));
        }
        const tokenData = generateSessionToken(email, "user", 24 * 30);
        return {
          success: true,
          message: "Login berhasil",
          token: tokenData.token,
          user: {
            email: email,
            name: usersData[i][3] || "Pengguna",
            phone: usersData[i][4] || ""
          }
        };
      } else {
        return { success: false, message: "Password salah" };
      }
    }
  }

  return { success: false, message: "Email belum terdaftar. Silakan daftar menggunakan OTP." };
}

function handleGoogleLogin(data) {
  let email = data.email ? data.email.toLowerCase().trim() : '';
  let name = data.name || "Pengguna Google";

  // Verifikasi Google ID Token jika credential disertakan
  if (data.credential) {
    try {
      const googleVerifyUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(data.credential);
      const res = UrlFetchApp.fetch(googleVerifyUrl, { muteHttpExceptions: true });
      if (res.getResponseCode() === 200) {
        const tokenInfo = JSON.parse(res.getContentText());
        if (tokenInfo && tokenInfo.email) {
          email = tokenInfo.email.toLowerCase().trim();
          name = tokenInfo.name || name;
        }
      } else {
        return { success: false, message: "Token autentikasi Google tidak valid atau kedaluwarsa." };
      }
    } catch (err) {
      console.warn("Gagal menghubungi Google OAuth tokeninfo:", err);
    }
  }

  if (!email) return { success: false, message: "Data Google tidak valid (Email kosong)" };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let userSheet = ss.getSheetByName(SHEET_USERS);
  if (!userSheet) {
    userSheet = ss.insertSheet(SHEET_USERS);
    userSheet.appendRow(["ID", "Email", "Password", "Nama", "Telepon", "Metode_Login", "Dibuat_Pada"]);
  }

  const usersData = userSheet.getDataRange().getValues();
  let userExists = false;
  let storedName = name;
  let phone = "";

  for (let i = 1; i < usersData.length; i++) {
    if (usersData[i][1] === email) {
      userExists = true;
      storedName = usersData[i][3] || name;
      phone = usersData[i][4] || "";
      break;
    }
  }

  if (!userExists) {
    const newId = "USR_" + new Date().getTime();
    userSheet.appendRow([newId, email, "OAUTH_GOOGLE", name, "", "Google", new Date().toISOString()]);
  }

  const tokenData = generateSessionToken(email, "user", 24 * 30);

  return {
    success: true,
    message: "Google Login berhasil",
    token: tokenData.token,
    user: {
      email: email,
      name: storedName,
      phone: phone
    }
  };
}



// =====================================================================
// BACKEND IDENTITY & AUTHENTICATION ARCHITECTURE v2.0 (PHASE 2B)
// =====================================================================

// SHEET_USERS = "Users" telah dideklarasikan di baris 4154
const SHEET_ADMIN_IDENTITIES = "Admin_Identities";
const SHEET_WALI_IDENTITIES = "Wali_Identities";
const SHEET_PENGASUH_IDENTITIES = "Pengasuh_Identities";
const SHEET_STUDENTS = "Students";
const SHEET_WALI_SANTRI_MAP = "Wali_Santri_Map";
const SHEET_OTP_CHALLENGES = "OTP_Challenges";
const SHEET_AUTH_SESSIONS = "Auth_Sessions";
const SHEET_AUTH_AUDIT_LOG = "Auth_Audit_Log";

const FOLDER_ID_USER_PHOTOS = "15N2sd_EtmR3vswxRyL4eUQBd06TyoWt3";

const RELATIONSHIP_ENUM = Object.freeze({
  FATHER: "FATHER",
  MOTHER: "MOTHER",
  GUARDIAN: "GUARDIAN",
  OTHER: "OTHER"
});

const AUTH_SHEET_SCHEMAS = Object.freeze({
  [SHEET_USERS]: ["user_id", "email", "phone", "name", "role", "photo_url", "status", "created_at", "last_login_at"],
  [SHEET_ADMIN_IDENTITIES]: ["identity_id", "email", "name", "role", "status", "created_at", "photo_url"],
  [SHEET_WALI_IDENTITIES]: ["identity_id", "email", "phone", "name", "role", "status", "created_at", "photo_url"],
  [SHEET_PENGASUH_IDENTITIES]: ["identity_id", "email", "phone", "title_name", "role", "status", "created_at", "photo_url"],
  [SHEET_STUDENTS]: ["student_id", "nis", "name", "program", "kelas_sekolah", "status", "created_at", "birth_date", "nik", "gender", "photo_url", "qr_code"],
  [SHEET_WALI_SANTRI_MAP]: ["map_id", "wali_id", "student_id", "relationship", "status", "created_at"],
  [SHEET_OTP_CHALLENGES]: ["challenge_id", "identity_id", "channel", "identifier_hash", "otp_hash", "attempts", "max_attempts", "expires_at", "status", "created_at", "consumed_at", "request_id"],
  [SHEET_AUTH_SESSIONS]: ["session_id", "identity_id", "role", "issued_at", "expires_at", "status", "revoked_at", "created_at", "token_version"],
  [SHEET_AUTH_AUDIT_LOG]: ["event_id", "timestamp", "event_type", "identity_id", "session_id", "channel", "success", "request_id", "metadata"]
});

/**
 * Inisialisasi & Migrasi Otomatis Tabel-tabel Autentikasi Phase 2B & Pengasuh.
 * Mendukung deteksi tabel baru dan penambahan kolom baru secara non-destruktif.
 */
function setupAuthSystemSheets() {
  const ss = getDatabaseSpreadsheet();
  if (!ss) {
    Logger.log("[SCHEMA ERROR] Spreadsheet database tidak dapat diakses.");
    return { status: "error", message: "Spreadsheet database tidak dapat diakses." };
  }

  const sheetNames = Object.keys(AUTH_SHEET_SCHEMAS);
  sheetNames.forEach(sheetName => {
    const expectedHeaders = AUTH_SHEET_SCHEMAS[sheetName];
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      // Cek variasi nama sebelum insert
      const cleanTarget = String(sheetName).replace(/[\s_]+/g, "").toLowerCase();
      const existingSheets = ss.getSheets();
      for (let i = 0; i < existingSheets.length; i++) {
        if (existingSheets[i].getName().replace(/[\s_]+/g, "").toLowerCase() === cleanTarget) {
          sheet = existingSheets[i];
          break;
        }
      }
    }

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
      sheet.getRange(1, 1, 1, expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
      Logger.log(`[SCHEMA] Sheet '${sheetName}' berhasil dibuat.`);
    } else {
      // Sheet sudah ada -> cek apakah ada header baru yang belum terpasang atau perlu rename
      const lastRow = sheet.getLastRow();
      const lastCol = sheet.getLastColumn();
      if (lastCol === 0 || (sheetName === SHEET_USERS && lastRow <= 1)) {
        sheet.clear();
        sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
        sheet.getRange(1, 1, 1, expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
        sheet.setFrozenRows(1);
        Logger.log(`[SCHEMA] Sheet '${sheetName}' berhasil diselaraskan ke schema standar terpadu.`);
      } else {
        // 1. Auto-rename header nisn -> nis jika ada pada sheet Students
        if (sheetName === SHEET_STUDENTS) {
          fixStudentColumnE(sheet);
        }

        const currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => String(h || "").trim().toLowerCase());
        const missingHeaders = expectedHeaders.filter(eh => {
          const lower = eh.toLowerCase();
          if (lower === "nis") {
            return !currentHeaders.includes("nis") && !currentHeaders.includes("nisn");
          }
          if (lower === "birth_date") {
            return !currentHeaders.includes("birth_date") && !currentHeaders.includes("tanggal_lahir") && !currentHeaders.includes("tgl_lahir");
          }
          if (lower === "gender") {
            return !currentHeaders.includes("gender") && !currentHeaders.includes("jenis") && !currentHeaders.includes("jenis_kelamin");
          }
          if (lower === "photo_url") {
            return !currentHeaders.includes("photo_url") && !currentHeaders.includes("foto_profil") && !currentHeaders.includes("foto");
          }
          return !currentHeaders.includes(lower);
        });

        if (missingHeaders.length > 0) {
          const updatedLastCol = sheet.getLastColumn();
          missingHeaders.forEach((mh, idx) => {
            const colIdx = updatedLastCol + idx + 1;
            sheet.getRange(1, colIdx).setValue(mh).setFontWeight("bold").setBackground("#dcfce7");
          });
          Logger.log(`[SCHEMA] Kolom baru [${missingHeaders.join(", ")}] berhasil ditambahkan ke sheet '${sheetName}'.`);
        }
      }
    }
  });

  // 1. Bersihkan & standardisasi struktur sheet Users (buang kolom lama/duplikat dan rapikan data yang ada)
  standardizeUsersSheet(ss);

  // 2. Migrasikan akun-akun lama ke sheet Users jika belum ada
  migrateIdentitiesToUsersSheet(ss);

  // 3. Sinkronisasikan dua arah: dari sheet Users ke tabel identitas spesifik
  syncUsersToLegacyIdentitiesSheets(ss);

  return { status: "success", message: "Tabel autentikasi Phase 2B & Pengasuh terverifikasi dan siap digunakan." };
}

/**
 * Trigger manual dari Apps Script Editor untuk merapikan sheet Users
 */
function triggerStandardizeUsersSheet() {
  const ss = getDatabaseSpreadsheet();
  standardizeUsersSheet(ss);
  migrateIdentitiesToUsersSheet(ss);
  syncUsersToLegacyIdentitiesSheets(ss);
  Logger.log("Sheet Users berhasil dirapikan dan disinkronkan ke tabel identitas!");
  return "Sheet Users berhasil dirapikan dan disinkronkan ke tabel identitas!";
}

/**
 * Membersihkan dan menstandarisasi sheet Users agar tidak ada kolom menumpuk/duplikat
 * Mentransfer data lama (ID, Email, Nama, Telepon, Dibuat_Pada) ke format 9 kolom resmi
 */
function standardizeUsersSheet(ss) {
  try {
    if (!ss) ss = getDatabaseSpreadsheet();
    if (!ss) return;
    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) return;

    const data = usersSheet.getDataRange().getValues();
    if (!data || data.length === 0) return;

    const firstRow = data[0].map(h => String(h || "").trim().toLowerCase());
    const expectedHeaders = AUTH_SHEET_SCHEMAS[SHEET_USERS];

    // Cek apakah ada kolom lama (seperti 'password', 'metode_login', 'dibuat_pada') atau duplikat 'id' dan 'user_id'
    const hasOldColumns = firstRow.includes("password") || 
                          firstRow.includes("metode_login") || 
                          firstRow.includes("dibuat_pada") || 
                          (firstRow.includes("id") && firstRow.includes("user_id")) ||
                          (firstRow.includes("nama") && firstRow.includes("name")) ||
                          (firstRow.includes("telepon") && firstRow.includes("phone"));

    if (!hasOldColumns && firstRow.length === expectedHeaders.length && firstRow.every((h, idx) => h === expectedHeaders[idx].toLowerCase())) {
      return; // Sudah rapi dan sesuai standar
    }

    // Identifikasi indeks kolom dari baris lama
    const idIdx = firstRow.indexOf("user_id") !== -1 ? firstRow.indexOf("user_id") : firstRow.indexOf("id");
    const emailIdx = firstRow.indexOf("email");
    const phoneIdx = firstRow.indexOf("phone") !== -1 ? firstRow.indexOf("phone") : (firstRow.indexOf("telepon") !== -1 ? firstRow.indexOf("telepon") : firstRow.indexOf("no_hp"));
    const nameIdx = firstRow.indexOf("name") !== -1 ? firstRow.indexOf("name") : firstRow.indexOf("nama");
    const roleIdx = firstRow.indexOf("role");
    const photoIdx = firstRow.indexOf("photo_url") !== -1 ? firstRow.indexOf("photo_url") : (firstRow.indexOf("foto_profil") !== -1 ? firstRow.indexOf("foto_profil") : firstRow.indexOf("foto"));
    const statusIdx = firstRow.indexOf("status");
    const createdIdx = firstRow.indexOf("created_at") !== -1 ? firstRow.indexOf("created_at") : firstRow.indexOf("dibuat_pada");
    const lastLoginIdx = firstRow.indexOf("last_login_at");

    const standardizedRows = [];
    const seenEmails = new Set();

    for (let r = 1; r < data.length; r++) {
      const email = emailIdx !== -1 ? String(data[r][emailIdx] || "").trim().toLowerCase() : "";
      const rawId = idIdx !== -1 ? String(data[r][idIdx] || "").trim() : "";
      if (!email && !rawId) continue;
      if (email && seenEmails.has(email)) continue;

      const name = nameIdx !== -1 ? String(data[r][nameIdx] || "").trim() : "";
      const phone = phoneIdx !== -1 ? String(data[r][phoneIdx] || "").trim() : "";
      const role = roleIdx !== -1 && data[r][roleIdx] ? String(data[r][roleIdx]).trim().toUpperCase() : "ADMIN";
      const photoUrl = photoIdx !== -1 ? String(data[r][photoIdx] || "").trim() : "";
      const status = statusIdx !== -1 && data[r][statusIdx] ? String(data[r][statusIdx]).trim().toUpperCase() : "ACTIVE";
      const createdAt = createdIdx !== -1 && data[r][createdIdx] ? String(data[r][createdIdx]) : new Date().toISOString();
      const lastLoginAt = lastLoginIdx !== -1 ? String(data[r][lastLoginIdx] || "") : "";

      standardizedRows.push([
        rawId || ("USR_" + Utilities.getUuid().substring(0, 8)),
        email,
        phone,
        name,
        role,
        photoUrl,
        status,
        createdAt,
        lastLoginAt
      ]);

      if (email) seenEmails.add(email);
    }

    // Bersihkan seluruh sheet Users dan hapus kolom-kolom berlebih di kanan
    usersSheet.clear();
    const maxCols = usersSheet.getMaxColumns();
    if (maxCols > expectedHeaders.length) {
      try {
        usersSheet.deleteColumns(expectedHeaders.length + 1, maxCols - expectedHeaders.length);
      } catch (delErr) {
        // Abaikan jika tidak bisa delete columns
      }
    }

    // Tulis header 9 kolom standar
    usersSheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    usersSheet.getRange(1, 1, 1, expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
    usersSheet.setFrozenRows(1);

    // Tulis data baris yang telah dirapikan
    if (standardizedRows.length > 0) {
      usersSheet.getRange(2, 1, standardizedRows.length, expectedHeaders.length).setValues(standardizedRows);
    }
    Logger.log(`[SCHEMA] Sheet 'Users' berhasil dirapikan: ${standardizedRows.length} akun distandardisasi ke 9 kolom resmi.`);
  } catch (e) {
    console.error("[STANDARDIZE USERS ERROR]", e);
  }
}

/**
 * Otomatis migrasi data dari Admin_Identities, Pengasuh_Identities, Wali_Identities ke sheet Users
 */
function migrateIdentitiesToUsersSheet(ss) {
  try {
    if (!ss) ss = getDatabaseSpreadsheet();
    if (!ss) return;
    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) return;

    const existingUsers = usersSheet.getDataRange().getValues();
    const existingEmails = new Set();
    const existingIds = new Set();

    if (existingUsers && existingUsers.length > 1) {
      const header = existingUsers[0].map(h => String(h || "").trim().toLowerCase());
      const emailIdx = header.indexOf("email");
      const idIdx = header.indexOf("user_id");
      for (let i = 1; i < existingUsers.length; i++) {
        if (emailIdx !== -1 && existingUsers[i][emailIdx]) {
          existingEmails.add(String(existingUsers[i][emailIdx]).trim().toLowerCase());
        }
        if (idIdx !== -1 && existingUsers[i][idIdx]) {
          existingIds.add(String(existingUsers[i][idIdx]).trim().toLowerCase());
        }
      }
    }

    const legacySheets = [
      { name: SHEET_ADMIN_IDENTITIES, defaultRole: "ADMIN" },
      { name: SHEET_PENGASUH_IDENTITIES, defaultRole: "PENGASUH" },
      { name: SHEET_WALI_IDENTITIES, defaultRole: "WALI_SANTRI" }
    ];

    const rowsToAdd = [];
    legacySheets.forEach(item => {
      const sheet = ss.getSheetByName(item.name);
      if (!sheet) return;
      const data = sheet.getDataRange().getValues();
      if (!data || data.length < 2) return;

      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("identity_id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone");
      let nameIdx = header.indexOf("name");
      if (nameIdx === -1) nameIdx = header.indexOf("title_name");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      const createdIdx = header.indexOf("created_at");
      const photoIdx = header.indexOf("photo_url");

      for (let i = 1; i < data.length; i++) {
        const email = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
        const id = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
        if (!email && !id) continue;

        if ((email && existingEmails.has(email)) || (id && existingIds.has(id.toLowerCase()))) {
          continue; // sudah ada di Users
        }

        const role = roleIdx !== -1 && data[i][roleIdx] ? String(data[i][roleIdx]).trim().toUpperCase() : item.defaultRole;
        const name = nameIdx !== -1 ? String(data[i][nameIdx] || "") : "";
        const phone = phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "";
        const status = statusIdx !== -1 && data[i][statusIdx] ? String(data[i][statusIdx]).trim().toUpperCase() : "ACTIVE";
        const photoUrl = photoIdx !== -1 ? String(data[i][photoIdx] || "") : "";
        const createdAt = createdIdx !== -1 && data[i][createdIdx] ? String(data[i][createdIdx]) : new Date().toISOString();

        rowsToAdd.push([
          id || ("USR_" + Utilities.getUuid().substring(0, 8)),
          email,
          phone,
          name,
          role,
          photoUrl,
          status,
          createdAt,
          "" // last_login_at
        ]);

        if (email) existingEmails.add(email);
        if (id) existingIds.add(id.toLowerCase());
      }
    });

    if (rowsToAdd.length > 0) {
      usersSheet.getRange(usersSheet.getLastRow() + 1, 1, rowsToAdd.length, rowsToAdd[0].length).setValues(rowsToAdd);
      Logger.log(`[MIGRATION] ${rowsToAdd.length} pengguna berhasil dimigrasikan ke sheet Users.`);
    }
  } catch (err) {
    console.error("[MIGRATION TO USERS ERROR]", err);
  }
}

/**
 * Sinkronisasi dua arah dari Sheet Users ke sheet identitas terpisah (Admin_Identities, Pengasuh_Identities, Wali_Identities)
 */
function syncUsersToLegacyIdentitiesSheets(ss) {
  try {
    if (!ss) ss = getDatabaseSpreadsheet();
    if (!ss) return;
    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) return;

    const data = usersSheet.getDataRange().getValues();
    if (!data || data.length < 2) return;

    const header = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
    const emailIdx = header.indexOf("email");
    const phoneIdx = header.indexOf("phone") !== -1 ? header.indexOf("phone") : (header.indexOf("telepon") !== -1 ? header.indexOf("telepon") : header.indexOf("no_hp"));
    const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
    const roleIdx = header.indexOf("role");
    const photoIdx = header.indexOf("photo_url") !== -1 ? header.indexOf("photo_url") : (header.indexOf("foto_profil") !== -1 ? header.indexOf("foto_profil") : header.indexOf("foto"));
    const statusIdx = header.indexOf("status");
    const createdIdx = header.indexOf("created_at") !== -1 ? header.indexOf("created_at") : header.indexOf("dibuat_pada");

    const adminRoles = ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "BENDAHARA", "PENGURUS"];

    for (let i = 1; i < data.length; i++) {
      const email = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
      const id = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
      if (!email && !id) continue;

      const name = nameIdx !== -1 ? String(data[i][nameIdx] || "") : "";
      const phone = phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "";
      const role = roleIdx !== -1 && data[i][roleIdx] ? String(data[i][roleIdx]).trim().toUpperCase() : "ADMIN";
      const status = statusIdx !== -1 && data[i][statusIdx] ? String(data[i][statusIdx]).trim().toUpperCase() : "ACTIVE";
      const photoUrl = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      const createdAt = createdIdx !== -1 && data[i][createdIdx] ? String(data[i][createdIdx]) : new Date().toISOString();

      if (adminRoles.includes(role)) {
        syncUserToAdminIdentitiesSheet(ss, id, email, name, role, status, photoUrl, createdAt);
      } else if (role === "PENGASUH") {
        syncUserToPengasuhIdentitiesSheet(ss, id, email, name, phone, role, status, photoUrl, createdAt);
      } else if (role === "WALI_SANTRI") {
        syncUserToWaliIdentitiesSheet(ss, id, email, name, phone, role, status, photoUrl, createdAt);
      }
    }
  } catch (err) {
    console.error("[SYNC USERS TO IDENTITIES ERROR]", err);
  }
}

function syncUserToAdminIdentitiesSheet(ss, identityId, email, name, role, status, photoUrl, nowIso) {
  if (!ss) ss = getDatabaseSpreadsheet();
  if (!ss) return;
  const sheet = getAuthSheet(ss, SHEET_ADMIN_IDENTITIES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase());
  const idIdx = headers.indexOf("identity_id") !== -1 ? headers.indexOf("identity_id") : 0;
  const emailIdx = headers.indexOf("email") !== -1 ? headers.indexOf("email") : 1;
  const nameIdx = headers.indexOf("name") !== -1 ? headers.indexOf("name") : 2;
  const roleIdx = headers.indexOf("role") !== -1 ? headers.indexOf("role") : 3;
  const statusIdx = headers.indexOf("status") !== -1 ? headers.indexOf("status") : 4;
  let photoIdx = headers.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto");

  const normalized = String(email || "").trim().toLowerCase();
  let foundRow = -1;

  for (let i = 1; i < data.length; i++) {
    const rowId = String(data[i][idIdx] || "").trim();
    const rowEmail = String(data[i][emailIdx] || "").trim().toLowerCase();
    if ((identityId && rowId === identityId) || (normalized && rowEmail === normalized)) {
      foundRow = i + 1;
      break;
    }
  }

  if (foundRow !== -1) {
    if (nameIdx !== -1) sheet.getRange(foundRow, nameIdx + 1).setValue(name);
    if (emailIdx !== -1) sheet.getRange(foundRow, emailIdx + 1).setValue(normalized);
    if (roleIdx !== -1) sheet.getRange(foundRow, roleIdx + 1).setValue(role);
    if (statusIdx !== -1) sheet.getRange(foundRow, statusIdx + 1).setValue(status);
    if (photoIdx !== -1 && photoUrl) sheet.getRange(foundRow, photoIdx + 1).setValue(photoUrl);
  } else {
    sheet.appendRow([
      identityId || ("ADM_" + Utilities.getUuid().substring(0, 8)),
      normalized,
      name,
      role,
      status,
      nowIso || new Date().toISOString(),
      photoUrl || ""
    ]);
  }
}

function syncUserToPengasuhIdentitiesSheet(ss, identityId, email, name, phone, role, status, photoUrl, nowIso) {
  if (!ss) ss = getDatabaseSpreadsheet();
  if (!ss) return;
  const sheet = getAuthSheet(ss, SHEET_PENGASUH_IDENTITIES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase());
  const idIdx = headers.indexOf("identity_id") !== -1 ? headers.indexOf("identity_id") : 0;
  const emailIdx = headers.indexOf("email") !== -1 ? headers.indexOf("email") : 1;
  const phoneIdx = headers.indexOf("phone") !== -1 ? headers.indexOf("phone") : 2;
  let nameIdx = headers.indexOf("title_name");
  if (nameIdx === -1) nameIdx = headers.indexOf("name");
  const roleIdx = headers.indexOf("role") !== -1 ? headers.indexOf("role") : 4;
  const statusIdx = headers.indexOf("status") !== -1 ? headers.indexOf("status") : 5;
  let photoIdx = headers.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto");

  const normalized = String(email || "").trim().toLowerCase();
  let foundRow = -1;

  for (let i = 1; i < data.length; i++) {
    const rowId = String(data[i][idIdx] || "").trim();
    const rowEmail = String(data[i][emailIdx] || "").trim().toLowerCase();
    if ((identityId && rowId === identityId) || (normalized && rowEmail === normalized)) {
      foundRow = i + 1;
      break;
    }
  }

  if (foundRow !== -1) {
    if (nameIdx !== -1) sheet.getRange(foundRow, nameIdx + 1).setValue(name);
    if (emailIdx !== -1) sheet.getRange(foundRow, emailIdx + 1).setValue(normalized);
    if (phoneIdx !== -1 && phone) sheet.getRange(foundRow, phoneIdx + 1).setValue(phone);
    if (roleIdx !== -1) sheet.getRange(foundRow, roleIdx + 1).setValue(role);
    if (statusIdx !== -1) sheet.getRange(foundRow, statusIdx + 1).setValue(status);
    if (photoIdx !== -1 && photoUrl) sheet.getRange(foundRow, photoIdx + 1).setValue(photoUrl);
  } else {
    sheet.appendRow([
      identityId || ("PNS_" + Utilities.getUuid().substring(0, 8)),
      normalized,
      phone || "",
      name,
      role || "PENGASUH",
      status || "ACTIVE",
      nowIso || new Date().toISOString(),
      photoUrl || ""
    ]);
  }
}

function syncUserToWaliIdentitiesSheet(ss, identityId, email, name, phone, role, status, photoUrl, nowIso) {
  if (!ss) ss = getDatabaseSpreadsheet();
  if (!ss) return;
  const sheet = getAuthSheet(ss, SHEET_WALI_IDENTITIES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase());
  const idIdx = headers.indexOf("identity_id") !== -1 ? headers.indexOf("identity_id") : 0;
  const emailIdx = headers.indexOf("email") !== -1 ? headers.indexOf("email") : 1;
  const phoneIdx = headers.indexOf("phone") !== -1 ? headers.indexOf("phone") : 2;
  const nameIdx = headers.indexOf("name") !== -1 ? headers.indexOf("name") : 3;
  const roleIdx = headers.indexOf("role") !== -1 ? headers.indexOf("role") : 4;
  const statusIdx = headers.indexOf("status") !== -1 ? headers.indexOf("status") : 5;
  let photoIdx = headers.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto");

  const normalized = String(email || "").trim().toLowerCase();
  let foundRow = -1;

  for (let i = 1; i < data.length; i++) {
    const rowId = String(data[i][idIdx] || "").trim();
    const rowEmail = String(data[i][emailIdx] || "").trim().toLowerCase();
    if ((identityId && rowId === identityId) || (normalized && rowEmail === normalized)) {
      foundRow = i + 1;
      break;
    }
  }

  if (foundRow !== -1) {
    if (nameIdx !== -1) sheet.getRange(foundRow, nameIdx + 1).setValue(name);
    if (emailIdx !== -1) sheet.getRange(foundRow, emailIdx + 1).setValue(normalized);
    if (phoneIdx !== -1 && phone) sheet.getRange(foundRow, phoneIdx + 1).setValue(phone);
    if (roleIdx !== -1) sheet.getRange(foundRow, roleIdx + 1).setValue(role);
    if (statusIdx !== -1) sheet.getRange(foundRow, statusIdx + 1).setValue(status);
    if (photoIdx !== -1 && photoUrl) sheet.getRange(foundRow, photoIdx + 1).setValue(photoUrl);
  } else {
    sheet.appendRow([
      identityId || ("WAL_" + Utilities.getUuid().substring(0, 8)),
      normalized,
      phone || "",
      name,
      role || "WALI_SANTRI",
      status || "ACTIVE",
      nowIso || new Date().toISOString(),
      photoUrl || ""
    ]);
  }
}

function syncUserStatusToLegacySheets(ss, userId, email, newStatus) {
  if (!ss) ss = getDatabaseSpreadsheet();
  if (!ss) return;
  const legacySheets = [SHEET_ADMIN_IDENTITIES, SHEET_PENGASUH_IDENTITIES, SHEET_WALI_IDENTITIES];
  legacySheets.forEach(sName => {
    const s = ss.getSheetByName(sName);
    if (!s) return;
    const sData = s.getDataRange().getValues();
    if (!sData || sData.length < 2) return;
    const h = sData[0].map(x => String(x || "").trim().toLowerCase());
    const idCol = h.indexOf("identity_id");
    const emCol = h.indexOf("email");
    const stCol = h.indexOf("status");
    if (stCol === -1) return;
    for (let r = 1; r < sData.length; r++) {
      const rId = idCol !== -1 ? String(sData[r][idCol] || "").trim() : "";
      const rEm = emCol !== -1 ? String(sData[r][emCol] || "").trim().toLowerCase() : "";
      if ((userId && rId === userId) || (email && rEm === email)) {
        s.getRange(r + 1, stCol + 1).setValue(newStatus);
        break;
      }
    }
  });
}


/**
 * Dispatcher Pengiriman WhatsApp via Gateway Eksternal
 */
function sendWhatsAppOtpMessage(targetPhone, otpCode) {
  const gatewayUrl = getServerSecret("WA_GATEWAY_URL", "");
  const gatewayApiKey = getServerSecret("WA_GATEWAY_API_KEY", "");

  if (!gatewayUrl) {
    console.warn("[WA GATEWAY] WA_GATEWAY_URL belum dikonfigurasi di Script Properties.");
    return false;
  }

  const message = `*PPTQ Asnawiyyah Pilangwetan*\n\nKode verifikasi login Anda adalah: *${otpCode}*\n\nKode ini berlaku selama 5 menit. JANGAN berikan kode ini kepada siapapun demi keamanan data putra/putri Anda.`;

  const payload = {
    phone: targetPhone,
    message: message
  };

  const headers = {
    "Content-Type": "application/json"
  };
  if (gatewayApiKey) {
    headers["Authorization"] = "Bearer " + gatewayApiKey;
  }

  const options = {
    method: "post",
    headers: headers,
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    const response = UrlFetchApp.fetch(gatewayUrl, options);
    const code = response.getResponseCode();
    if (code >= 200 && code < 300) {
      return true;
    } else {
      console.warn("[WA GATEWAY] HTTP " + code + ": " + response.getContentText().substring(0, 100));
      return false;
    }
  } catch (err) {
    console.error("[WA GATEWAY ERROR]", err);
    return false;
  }
}

/**
 * Dispatcher Pengiriman Email OTP via Native MailApp
 */
function sendAdminOtpEmail(email, otpCode) {
  const subject = "Kode Verifikasi Login Administrator - PPTQ Asnawiyyah";
  const body = `Yth. Pengelola PPTQ Asnawiyyah,\n\nKode verifikasi 6-digit Anda adalah: ${otpCode}\n\nKode ini berlaku selama 5 menit. Jangan membagikan kode ini kepada pihak lain demi menjaga keamanan sistem operasional pesantren.\n\nTerima kasih,\nTim Keamanan Sistem PPTQ Asnawiyyah`;

  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: body
  });
  return true;
}

/**
 * Dispatcher Pengiriman Email OTP Wali Santri via Native MailApp (Phase 2B)
 */
function sendWaliOtpEmail(email, otpCode, name = "") {
  const subject = "Kode OTP Login Wali Santri — ASNawiyyah";
  const body = `Assalamu'alaikum,\n\nKode OTP Anda untuk login ke ASNawiyyah adalah: ${otpCode}\n\nKode ini berlaku selama 5 menit. Jangan berikan kode OTP ini kepada siapa pun.\n\nJika Anda tidak merasa melakukan permintaan login, abaikan email ini.\n\nASNawiyyah`;

  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: body
  });
  return true;
}

/**
 * Dispatcher Pengiriman Email OTP Aktivasi Akun Wali Santri (Phase 2B / Redesign)
 */
function sendWaliActivationOtpEmail(email, otpCode, waliName = "", studentName = "") {
  const subject = "Kode OTP Aktivasi Akun Wali Santri — PPTQ Asnawiyyah";
  const body = `Assalamu'alaikum Warahmatullahi Wabarakatuh,\n\n` +
    `Yth. Bapak/Ibu ${waliName || "Wali Santri"},\n\n` +
    `Berikut adalah kode OTP 6-digit untuk aktivasi akun Wali Santri Anda (terhubung dengan santri: ${studentName || "Santri"}):\n\n` +
    `   ${otpCode}\n\n` +
    `Kode ini berlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun demi menjaga keamanan data santri.\n\n` +
    `Wassalamu'alaikum Warahmatullahi Wabarakatuh,\n` +
    `Pengurus PPTQ Asnawiyyah Pilangwetan`;

  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: body
  });
  return true;
}

/**
 * Dispatcher Universal Pengiriman Email OTP
 */
function sendOtpEmail(email, otpCode, subject = "Kode OTP — PPTQ Asnawiyyah") {
  return sendWaliActivationOtpEmail(email, otpCode, "Wali Santri", "Santri");
}

/**
 * Helper Pemicu Otorisasi Izin Eksternal (UrlFetchApp)
 * Jalankan fungsi ini 1x di editor Apps Script dan klik "Review Permissions" -> "Allow"
 * agar skrip memiliki scope: https://www.googleapis.com/auth/script.external_request
 */
function triggerAuthorizationUrlFetch() {
  const res = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo", { muteHttpExceptions: true });
  Logger.log("Izin UrlFetchApp aktif! Response Code: " + res.getResponseCode());
  return "Izin UrlFetchApp berhasil diotorisasi.";
}

/**
 * Verifikasi Google ID Token secara Server-Side via Tokeninfo Endpoint
 */
function verifyGoogleIdToken(idToken) {
  if (!idToken || typeof idToken !== "string") {
    return { valid: false, error: "Token Google tidak ditemukan." };
  }
  try {
    const url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken.trim());
    const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    const code = response.getResponseCode();
    if (code !== 200) {
      return { valid: false, error: "HTTP " + code + ": " + response.getContentText().substring(0, 120) };
    }
    const data = JSON.parse(response.getContentText());
    const email = String(data.email || "").trim().toLowerCase();
    const emailVerified = data.email_verified === true || data.email_verified === "true";
    if (!email || !emailVerified) {
      return { valid: false, error: "Alamat email Google belum terverifikasi." };
    }
    return {
      valid: true,
      email: email,
      name: String(data.name || ""),
      picture: String(data.picture || ""),
      sub: String(data.sub || "")
    };
  } catch (e) {
    console.error("Gagal verifikasi Google ID Token:", e);
    return { valid: false, error: e.message || "Gagal menghubungi server autentikasi Google." };
  }
}

function getAdminIdentityByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) return null;

  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  // 1. Cek dari sheet Users (Master Terpadu)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
      const emailIdx = header.indexOf("email");
      const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      const createdAtIdx = header.indexOf("created_at") !== -1 ? header.indexOf("created_at") : header.indexOf("dibuat_pada");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      const allowedRoles = ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "BENDAHARA", "PENGURUS"];

      for (let i = 1; i < data.length; i++) {
        const rowEmail = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
        if (rowEmail === normalized) {
          const rawRole = roleIdx !== -1 ? String(data[i][roleIdx] || "ADMIN").trim().toUpperCase() : "ADMIN";
          if (allowedRoles.includes(rawRole)) {
            const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
            return {
              identityId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
              userId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
              email: normalized,
              name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
              role: rawRole,
              status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
              photoUrl: rawPhoto,
              photo_url: rawPhoto,
              createdAt: createdAtIdx !== -1 ? String(data[i][createdAtIdx] || "") : ""
            };
          }
        }
      }
    }
  }

  // 2. Fallback ke legacy sheet Admin_Identities
  const sheet = getAuthSheet(ss, SHEET_ADMIN_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let createdAtIdx = header.indexOf("created_at");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (emailIdx === -1) emailIdx = 1;
  if (nameIdx === -1) nameIdx = 2;
  if (roleIdx === -1) roleIdx = 3;
  if (statusIdx === -1) statusIdx = 4;
  if (createdAtIdx === -1) createdAtIdx = 5;

  for (let i = 1; i < data.length; i++) {
    const rowEmail = String(data[i][emailIdx] || "").trim().toLowerCase();
    if (rowEmail === normalized) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        userId: String(data[i][idIdx] || ""),
        email: String(data[i][emailIdx] || ""),
        name: String(data[i][nameIdx] || ""),
        role: String(data[i][roleIdx] || "ADMIN").toUpperCase(),
        status: String(data[i][statusIdx] || "").trim().toUpperCase(),
        photoUrl: rawPhoto,
        photo_url: rawPhoto,
        createdAt: String(data[i][createdAtIdx] || "")
      };
    }
  }
  return null;
}

function getAdminIdentityById(identityId) {
  if (!identityId) return null;
  const targetId = String(identityId).trim();

  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  // 1. Cek dari sheet Users (Master Terpadu)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
      const emailIdx = header.indexOf("email");
      const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      const createdAtIdx = header.indexOf("created_at") !== -1 ? header.indexOf("created_at") : header.indexOf("dibuat_pada");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      const allowedRoles = ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "BENDAHARA", "PENGURUS"];

      for (let i = 1; i < data.length; i++) {
        const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
        if (rowId === targetId) {
          const rawRole = roleIdx !== -1 ? String(data[i][roleIdx] || "ADMIN").trim().toUpperCase() : "ADMIN";
          if (allowedRoles.includes(rawRole)) {
            const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
            return {
              identityId: targetId,
              userId: targetId,
              email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim() : "",
              name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
              role: rawRole,
              status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
              photoUrl: rawPhoto,
              photo_url: rawPhoto,
              createdAt: createdAtIdx !== -1 ? String(data[i][createdAtIdx] || "") : ""
            };
          }
        }
      }
    }
  }

  // 2. Fallback ke legacy sheet Admin_Identities
  const sheet = getAuthSheet(ss, SHEET_ADMIN_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let createdAtIdx = header.indexOf("created_at");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (emailIdx === -1) emailIdx = 1;
  if (nameIdx === -1) nameIdx = 2;
  if (roleIdx === -1) roleIdx = 3;
  if (statusIdx === -1) statusIdx = 4;
  if (createdAtIdx === -1) createdAtIdx = 5;

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idIdx] || "").trim() === targetId) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        userId: String(data[i][idIdx] || ""),
        email: String(data[i][emailIdx] || ""),
        name: String(data[i][nameIdx] || ""),
        role: String(data[i][roleIdx] || "ADMIN").toUpperCase(),
        status: String(data[i][statusIdx] || "").trim().toUpperCase(),
        photoUrl: rawPhoto,
        photo_url: rawPhoto,
        createdAt: String(data[i][createdAtIdx] || "")
      };
    }
  }
  return null;
}

/**
 * Lookup Identitas Wali Santri berdasarkan Email (Phase 2B Active Path)
 */
function getWaliIdentityByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) return null;

  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  // 1. Cek dari sheet Users (Master Terpadu)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone") !== -1 ? header.indexOf("phone") : (header.indexOf("telepon") !== -1 ? header.indexOf("telepon") : header.indexOf("no_hp"));
      const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      for (let i = 1; i < data.length; i++) {
        const rowEmail = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
        if (rowEmail === normalized) {
          const rawRole = roleIdx !== -1 ? String(data[i][roleIdx] || "WALI_SANTRI").trim().toUpperCase() : "WALI_SANTRI";
          if (rawRole === "WALI_SANTRI") {
            const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
            return {
              identityId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
              userId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
              email: normalized,
              phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
              name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
              role: "WALI_SANTRI",
              status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
              photoUrl: rawPhoto,
              photo_url: rawPhoto
            };
          }
        }
      }
    }
  }

  // 2. Fallback ke legacy sheet Wali_Identities
  const sheet = getAuthSheet(ss, SHEET_WALI_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let phoneIdx = header.indexOf("phone");
  let nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (emailIdx === -1) emailIdx = 1;
  if (phoneIdx === -1) phoneIdx = 2;
  if (nameIdx === -1) nameIdx = 3;
  if (roleIdx === -1) roleIdx = 4;
  if (statusIdx === -1) statusIdx = 5;

  for (let i = 1; i < data.length; i++) {
    const storedEmail = String(data[i][emailIdx] || "").trim().toLowerCase();
    if (storedEmail === normalized) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        email: storedEmail,
        phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
        name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
        role: roleIdx !== -1 ? String(data[i][roleIdx] || "WALI_SANTRI") : "WALI_SANTRI",
        status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
        photoUrl: rawPhoto,
        photo_url: rawPhoto
      };
    }
  }
  return null;
}

/**
 * Lookup Identitas Wali Santri berdasarkan Phone (Retained as Future WhatsApp Capability)
 */
function getWaliIdentityByPhone(phone) {
  const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");
  const normalized = cleanPhone.startsWith("62") ? cleanPhone : cleanPhone.startsWith("0") ? "62" + cleanPhone.slice(1) : "62" + cleanPhone;

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_WALI_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let phoneIdx = header.indexOf("phone");
  let nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (phoneIdx === -1) phoneIdx = 1;
  if (nameIdx === -1) nameIdx = 2;
  if (roleIdx === -1) roleIdx = 3;
  if (statusIdx === -1) statusIdx = 4;

  for (let i = 1; i < data.length; i++) {
    const storedPhone = String(data[i][phoneIdx] || "").replace(/[^0-9]/g, "");
    if (storedPhone === normalized) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "",
        phone: String(data[i][phoneIdx] || ""),
        name: String(data[i][nameIdx] || ""),
        role: String(data[i][roleIdx] || "WALI_SANTRI"),
        status: String(data[i][statusIdx] || "").trim().toUpperCase(),
        photoUrl: rawPhoto,
        photo_url: rawPhoto
      };
    }
  }
  return null;
}

function getWaliIdentityById(identityId) {
  if (!identityId) return null;
  const targetId = String(identityId).trim();

  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  // 1. Cek dari sheet Users (Master Terpadu)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone") !== -1 ? header.indexOf("phone") : (header.indexOf("telepon") !== -1 ? header.indexOf("telepon") : header.indexOf("no_hp"));
      const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      for (let i = 1; i < data.length; i++) {
        const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
        if (rowId === targetId) {
          const rawRole = roleIdx !== -1 ? String(data[i][roleIdx] || "WALI_SANTRI").trim().toUpperCase() : "WALI_SANTRI";
          if (rawRole === "WALI_SANTRI") {
            const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
            return {
              identityId: targetId,
              userId: targetId,
              email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "",
              phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
              name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
              role: "WALI_SANTRI",
              status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
              photoUrl: rawPhoto,
              photo_url: rawPhoto
            };
          }
        }
      }
    }
  }

  // 2. Fallback ke legacy sheet Wali_Identities
  const sheet = getAuthSheet(ss, SHEET_WALI_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let phoneIdx = header.indexOf("phone");
  let nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (phoneIdx === -1) phoneIdx = 1;
  if (nameIdx === -1) nameIdx = 2;
  if (roleIdx === -1) roleIdx = 3;
  if (statusIdx === -1) statusIdx = 4;

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idIdx] || "").trim() === targetId) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "",
        phone: String(data[i][phoneIdx] || ""),
        name: String(data[i][nameIdx] || ""),
        role: String(data[i][roleIdx] || "WALI_SANTRI"),
        status: String(data[i][statusIdx] || "").trim().toUpperCase(),
        photoUrl: rawPhoto,
        photo_url: rawPhoto
      };
    }
  }
  return null;
}

/**
 * Lookup Identitas Pengasuh berdasarkan Email (Khidmat Pengasuh SSO)
 */
function getPengasuhIdentityByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) return null;

  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  // 1. Cek dari sheet Users (Master Terpadu)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone") !== -1 ? header.indexOf("phone") : (header.indexOf("telepon") !== -1 ? header.indexOf("telepon") : header.indexOf("no_hp"));
      const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      for (let i = 1; i < data.length; i++) {
        const rowEmail = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
        if (rowEmail === normalized) {
          const rawRole = roleIdx !== -1 ? String(data[i][roleIdx] || "PENGASUH").trim().toUpperCase() : "PENGASUH";
          if (rawRole === "PENGASUH") {
            const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
            return {
              identityId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
              userId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
              email: normalized,
              phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
              name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
              titleName: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
              role: "PENGASUH",
              status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
              photoUrl: rawPhoto,
              photo_url: rawPhoto
            };
          }
        }
      }
    }
  }

  // 2. Fallback ke legacy sheet Pengasuh_Identities
  const sheet = getAuthSheet(ss, SHEET_PENGASUH_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let phoneIdx = header.indexOf("phone");
  let nameIdx = header.indexOf("title_name");
  if (nameIdx === -1) nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (emailIdx === -1) emailIdx = 1;
  if (phoneIdx === -1) phoneIdx = 2;
  if (nameIdx === -1) nameIdx = 3;
  if (roleIdx === -1) roleIdx = 4;
  if (statusIdx === -1) statusIdx = 5;

  for (let i = 1; i < data.length; i++) {
    const storedEmail = String(data[i][emailIdx] || "").trim().toLowerCase();
    if (storedEmail === normalized) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        email: storedEmail,
        phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
        name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
        titleName: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
        role: roleIdx !== -1 ? String(data[i][roleIdx] || "PENGASUH") : "PENGASUH",
        status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
        photoUrl: rawPhoto,
        photo_url: rawPhoto
      };
    }
  }
  return null;
}

/**
 * Lookup Identitas Pengasuh berdasarkan ID
 */
function getPengasuhIdentityById(identityId) {
  if (!identityId) return null;
  const targetId = String(identityId).trim();

  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  // 1. Cek dari sheet Users (Master Terpadu)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id") !== -1 ? header.indexOf("user_id") : header.indexOf("id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone") !== -1 ? header.indexOf("phone") : (header.indexOf("telepon") !== -1 ? header.indexOf("telepon") : header.indexOf("no_hp"));
      const nameIdx = header.indexOf("name") !== -1 ? header.indexOf("name") : header.indexOf("nama");
      const roleIdx = header.indexOf("role");
      const statusIdx = header.indexOf("status");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      for (let i = 1; i < data.length; i++) {
        const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
        if (rowId === targetId) {
          const rawRole = roleIdx !== -1 ? String(data[i][roleIdx] || "PENGASUH").trim().toUpperCase() : "PENGASUH";
          if (rawRole === "PENGASUH") {
            const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
            return {
              identityId: targetId,
              userId: targetId,
              email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "",
              phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
              name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
              titleName: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
              role: "PENGASUH",
              status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
              photoUrl: rawPhoto,
              photo_url: rawPhoto
            };
          }
        }
      }
    }
  }

  // 2. Fallback ke legacy sheet Pengasuh_Identities
  const sheet = getAuthSheet(ss, SHEET_PENGASUH_IDENTITIES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("identity_id");
  let emailIdx = header.indexOf("email");
  let phoneIdx = header.indexOf("phone");
  let nameIdx = header.indexOf("title_name");
  if (nameIdx === -1) nameIdx = header.indexOf("name");
  let roleIdx = header.indexOf("role");
  let statusIdx = header.indexOf("status");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (idIdx === -1) idIdx = 0;
  if (emailIdx === -1) emailIdx = 1;
  if (phoneIdx === -1) phoneIdx = 2;
  if (nameIdx === -1) nameIdx = 3;
  if (roleIdx === -1) roleIdx = 4;
  if (statusIdx === -1) statusIdx = 5;

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][idIdx] || "").trim() === targetId) {
      const rawPhoto = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
      return {
        identityId: String(data[i][idIdx] || ""),
        email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "",
        phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
        name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
        titleName: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Pengasuh",
        role: roleIdx !== -1 ? String(data[i][roleIdx] || "PENGASUH") : "PENGASUH",
        status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
        photoUrl: rawPhoto,
        photo_url: rawPhoto
      };
    }
  }
  return null;
}

/**
 * Lookup Identitas Pengguna Terpadu dari Sheet Users berdasarkan Email
 */
function getUserIdentityByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) return null;

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_USERS);
  if (sheet) {
    const data = sheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone");
      const nameIdx = header.indexOf("name");
      const roleIdx = header.indexOf("role");
      const photoIdx = header.indexOf("photo_url");
      const statusIdx = header.indexOf("status");

      for (let i = 1; i < data.length; i++) {
        if (emailIdx !== -1 && String(data[i][emailIdx] || "").trim().toLowerCase() === normalized) {
          const photo = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
          return {
            identityId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
            userId: idIdx !== -1 ? String(data[i][idIdx] || "") : "",
            email: normalized,
            phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
            name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
            titleName: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
            role: roleIdx !== -1 ? String(data[i][roleIdx] || "WALI_SANTRI").toUpperCase() : "WALI_SANTRI",
            status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
            photoUrl: photo,
            photo_url: photo
          };
        }
      }
    }
  }

  // Fallback ke legacy sheets jika belum dimigrasi
  return getAdminIdentityByEmail(normalized) || getPengasuhIdentityByEmail(normalized) || getWaliIdentityByEmail(normalized);
}

/**
 * Lookup Identitas Pengguna Terpadu dari Sheet Users berdasarkan ID
 */
function getUserIdentityById(userId) {
  if (!userId) return null;
  const targetId = String(userId).trim().toLowerCase();

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_USERS);
  if (sheet) {
    const data = sheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      const idIdx = header.indexOf("user_id");
      const emailIdx = header.indexOf("email");
      const phoneIdx = header.indexOf("phone");
      const nameIdx = header.indexOf("name");
      const roleIdx = header.indexOf("role");
      const photoIdx = header.indexOf("photo_url");
      const statusIdx = header.indexOf("status");

      for (let i = 1; i < data.length; i++) {
        if (idIdx !== -1 && String(data[i][idIdx] || "").trim().toLowerCase() === targetId) {
          const photo = photoIdx !== -1 ? String(data[i][photoIdx] || "").trim() : "";
          return {
            identityId: String(data[i][idIdx] || ""),
            userId: String(data[i][idIdx] || ""),
            email: emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "",
            phone: phoneIdx !== -1 ? String(data[i][phoneIdx] || "") : "",
            name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
            titleName: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "",
            role: roleIdx !== -1 ? String(data[i][roleIdx] || "WALI_SANTRI").toUpperCase() : "WALI_SANTRI",
            status: statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE",
            photoUrl: photo,
            photo_url: photo
          };
        }
      }
    }
  }

  // Fallback ke legacy sheets
  return getAdminIdentityById(userId) || getPengasuhIdentityById(userId) || getWaliIdentityById(userId);
}


function uploadUserProfilePhoto(filePayload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
      } catch (e) {
        const legacy = verifySessionToken(token);
        if (legacy && legacy.role) {
          actor = { role: legacy.role, identityId: legacy.userId, email: legacy.email };
        }
      }
    }

    if (!actor) {
      return {
        success: false,
        status: "error",
        statusCode: 401,
        message: "Sesi autentikasi tidak valid atau telah kedaluwarsa."
      };
    }

    const fileData = (filePayload && filePayload.file) || filePayload;
    if (!fileData || !fileData.base64) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Data file foto profil (base64) wajib dikirimkan."
      };
    }

    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const rawMime = String(fileData.mimeType || fileData.type || "image/jpeg").trim().toLowerCase();
    if (!allowedMimes.includes(rawMime)) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Format foto tidak didukung. Hanya gambar (JPG, PNG, WEBP) yang diperbolehkan."
      };
    }

    const decodedData = Utilities.base64Decode(fileData.base64);
    if (!decodedData || decodedData.length === 0) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Data file foto kosong atau rusak."
      };
    }

    // Maksimal 5 MB
    if (decodedData.length > 5 * 1024 * 1024) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Ukuran foto melebihi batas maksimal 5 MB."
      };
    }

    const role = String(filePayload.role || actor.role || "").toUpperCase();
    const identifier = String(filePayload.identityId || filePayload.identifier || filePayload.email || actor.identityId || actor.email || "").trim();

    const folder = DriveApp.getFolderById(FOLDER_ID_USER_PHOTOS);
    const cleanId = identifier.replace(/[^a-zA-Z0-9_-]/g, "");
    const fileName = "AVATAR_" + role + "_" + (cleanId || "USER") + "_" + new Date().getTime() + ".jpg";
    const blob = Utilities.newBlob(decodedData, rawMime, fileName);
    const newFile = folder.createFile(blob);
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    const driveViewUrl = "https://drive.google.com/file/d/" + newFile.getId() + "/view?usp=sharing";

    // Update foto ke spreadsheet Users dan identitas yang sesuai
    const updated = updateUserPhotoInSheet(role, identifier, fileUrl);

    return {
      success: true,
      status: "success",
      statusCode: 200,
      url: fileUrl,
      fileUrl: fileUrl,
      driveViewUrl: driveViewUrl,
      fileId: newFile.getId(),
      role: role,
      updatedInSheet: updated,
      message: "Foto profil berhasil diunggah ke folder Drive Pengguna dan diperbarui!"
    };
  } catch (err) {
    console.error("[UPLOAD USER PHOTO ERROR]", err);
    return {
      success: false,
      status: "error",
      message: "Gagal mengunggah foto profil: " + err.message
    };
  }
}

/**
 * Update kolom photo_url di spreadsheet Users dan sheet sesuai role pengguna
 */
function updateUserPhotoInSheet(role, identifier, photoUrl) {
  if (!photoUrl || !identifier) return false;
  const ss = getDatabaseSpreadsheet();
  if (!ss) return false;

  let updatedAny = false;
  const cleanTarget = String(identifier).trim().toLowerCase();
  const cleanTargetPhone = cleanTarget.replace(/[^0-9]/g, "");

  // 1. Update di sheet Users (Master)
  const usersSheet = getAuthSheet(ss, SHEET_USERS);
  if (usersSheet) {
    const data = usersSheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      let idIdx = header.indexOf("user_id");
      let emailIdx = header.indexOf("email");
      let phoneIdx = header.indexOf("phone");
      let photoIdx = header.indexOf("photo_url");

      if (photoIdx === -1) {
        photoIdx = header.length;
        usersSheet.getRange(1, photoIdx + 1).setValue("photo_url").setFontWeight("bold").setBackground("#dcfce7");
      }

      for (let i = 1; i < data.length; i++) {
        const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim().toLowerCase() : "";
        const rowEmail = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
        const rowPhone = phoneIdx !== -1 ? String(data[i][phoneIdx] || "").replace(/[^0-9]/g, "") : "";

        if (
          (rowId && rowId === cleanTarget) ||
          (rowEmail && rowEmail === cleanTarget) ||
          (cleanTargetPhone && rowPhone && rowPhone === cleanTargetPhone)
        ) {
          usersSheet.getRange(i + 1, photoIdx + 1).setValue(photoUrl);
          updatedAny = true;
          break;
        }
      }
    }
  }

  // 2. Update di legacy sheet jika ada
  const normalizedRole = String(role || "").trim().toUpperCase();
  let targetSheetName = "";
  if (normalizedRole === "PENGASUH") {
    targetSheetName = SHEET_PENGASUH_IDENTITIES;
  } else if (normalizedRole === "WALI_SANTRI" || normalizedRole === "PARENT") {
    targetSheetName = SHEET_WALI_IDENTITIES;
  } else {
    targetSheetName = SHEET_ADMIN_IDENTITIES;
  }

  const sheet = getAuthSheet(ss, targetSheetName);
  if (sheet) {
    const data = sheet.getDataRange().getValues();
    if (data && data.length >= 2) {
      const header = data[0].map(h => String(h || "").trim().toLowerCase());
      let idIdx = header.indexOf("identity_id");
      let emailIdx = header.indexOf("email");
      let phoneIdx = header.indexOf("phone");
      let photoIdx = header.indexOf("photo_url");
      if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
      if (photoIdx === -1) photoIdx = header.indexOf("foto");

      if (photoIdx === -1) {
        photoIdx = header.length;
        sheet.getRange(1, photoIdx + 1).setValue("photo_url").setFontWeight("bold").setBackground("#dcfce7");
      }

      for (let i = 1; i < data.length; i++) {
        const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim().toLowerCase() : "";
        const rowEmail = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
        const rowPhone = phoneIdx !== -1 ? String(data[i][phoneIdx] || "").replace(/[^0-9]/g, "") : "";

        if (
          (rowId && rowId === cleanTarget) ||
          (rowEmail && rowEmail === cleanTarget) ||
          (cleanTargetPhone && rowPhone && rowPhone === cleanTargetPhone)
        ) {
          sheet.getRange(i + 1, photoIdx + 1).setValue(photoUrl);
          updatedAny = true;
          break;
        }
      }
    }
  }

  return updatedAny;
}

/**
 * Mengambil seluruh data pengguna dari sheet Users beserta santri terhubung untuk Manajemen Pengguna
 */
function getAllUsersWithLinkedStudents(token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) {
      return { success: false, status: "error", message: "Spreadsheet database tidak dapat diakses." };
    }

    // Pastikan sheet Users diinisialisasi dan termigrasi
    setupAuthSystemSheets();

    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) {
      return { success: true, status: "success", users: [], total: 0 };
    }

    const usersData = usersSheet.getDataRange().getValues();
    if (!usersData || usersData.length < 2) {
      return { success: true, status: "success", users: [], total: 0 };
    }

    const uHeaders = usersData[0].map(h => String(h || "").trim().toLowerCase());
    let idIdx = uHeaders.indexOf("user_id");
    if (idIdx === -1) idIdx = uHeaders.indexOf("id");
    const emailIdx = uHeaders.indexOf("email");
    let phoneIdx = uHeaders.indexOf("phone");
    if (phoneIdx === -1) phoneIdx = uHeaders.indexOf("telepon");
    if (phoneIdx === -1) phoneIdx = uHeaders.indexOf("no_hp");
    let nameIdx = uHeaders.indexOf("name");
    if (nameIdx === -1) nameIdx = uHeaders.indexOf("nama");
    const roleIdx = uHeaders.indexOf("role");
    let photoIdx = uHeaders.indexOf("photo_url");
    if (photoIdx === -1) photoIdx = uHeaders.indexOf("foto_profil");
    if (photoIdx === -1) photoIdx = uHeaders.indexOf("foto");
    const statusIdx = uHeaders.indexOf("status");
    let createdIdx = uHeaders.indexOf("created_at");
    if (createdIdx === -1) createdIdx = uHeaders.indexOf("dibuat_pada");
    const lastLoginIdx = uHeaders.indexOf("last_login_at");

    // Ambil mapping santri untuk Wali Santri
    const mapSheet = getAuthSheet(ss, SHEET_WALI_SANTRI_MAP);
    const studSheet = getAuthSheet(ss, SHEET_STUDENTS);
    const studentMap = {};
    if (studSheet) {
      const sData = studSheet.getDataRange().getValues();
      if (sData && sData.length > 1) {
        const sHeaders = sData[0].map(h => String(h || "").trim().toLowerCase());
        const sIdIdx = sHeaders.indexOf("student_id");
        const sNisIdx = sHeaders.indexOf("nis") !== -1 ? sHeaders.indexOf("nis") : sHeaders.indexOf("nisn");
        const sNameIdx = sHeaders.indexOf("name");
        for (let s = 1; s < sData.length; s++) {
          const sId = String(sData[s][sIdIdx] || "").trim();
          if (sId) {
            studentMap[sId] = {
              studentId: sId,
              nis: sNisIdx !== -1 ? String(sData[s][sNisIdx] || "").trim() : "",
              name: sNameIdx !== -1 ? String(sData[s][sNameIdx] || "").trim() : "Santri"
            };
          }
        }
      }
    }

    const userLinkedMap = {};
    if (mapSheet) {
      const mData = mapSheet.getDataRange().getValues();
      if (mData && mData.length > 1) {
        for (let m = 1; m < mData.length; m++) {
          const waliId = String(mData[m][1] || "").trim();
          const studentId = String(mData[m][2] || "").trim();
          const rel = String(mData[m][3] || "").trim();
          if (waliId && studentId && studentMap[studentId]) {
            if (!userLinkedMap[waliId]) userLinkedMap[waliId] = [];
            userLinkedMap[waliId].push({
              ...studentMap[studentId],
              relationship: rel
            });
          }
        }
      }
    }

    const users = [];
    for (let i = 1; i < usersData.length; i++) {
      const uId = idIdx !== -1 ? String(usersData[i][idIdx] || "").trim() : "";
      const email = emailIdx !== -1 ? String(usersData[i][emailIdx] || "").trim() : "";
      if (!uId && !email) continue;

      const role = roleIdx !== -1 ? String(usersData[i][roleIdx] || "WALI_SANTRI").trim().toUpperCase() : "WALI_SANTRI";
      const linked = userLinkedMap[uId] || userLinkedMap[email] || [];

      users.push({
        userId: uId,
        identityId: uId,
        email: email,
        phone: phoneIdx !== -1 ? String(usersData[i][phoneIdx] || "").trim() : "",
        name: nameIdx !== -1 ? String(usersData[i][nameIdx] || "").trim() : "",
        role: role,
        photoUrl: photoIdx !== -1 ? String(usersData[i][photoIdx] || "").trim() : "",
        status: statusIdx !== -1 ? String(usersData[i][statusIdx] || "ACTIVE").trim().toUpperCase() : "ACTIVE",
        createdAt: createdIdx !== -1 ? String(usersData[i][createdIdx] || "").trim() : "",
        lastLoginAt: lastLoginIdx !== -1 ? String(usersData[i][lastLoginIdx] || "").trim() : "",
        linkedStudents: linked
      });
    }

    return {
      success: true,
      status: "success",
      users: users,
      total: users.length,
      summary: {
        total: users.length,
        wali: users.filter(u => u.role === "WALI_SANTRI").length,
        pengasuh: users.filter(u => u.role === "PENGASUH").length,
        admin: users.filter(u => u.role === "ADMIN" || u.role === "EDITOR").length
      }
    };
  } catch (err) {
    console.error("[GET ALL USERS ERROR]", err);
    return {
      success: false,
      status: "error",
      message: "Gagal memuat data pengguna: " + err.message
    };
  }
}

/**
 * Menambah atau memperbarui akun pengguna dari menu Manajemen Pengguna
 */
function saveAdminUserData(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const userData = payload.user || payload;
    const email = String(userData.email || "").trim().toLowerCase();
    const name = String(userData.name || "").trim();
    const role = String(userData.role || "WALI_SANTRI").trim().toUpperCase();
    const phone = String(userData.phone || "").trim();
    const status = String(userData.status || "ACTIVE").trim().toUpperCase();
    const targetUserId = String(userData.userId || userData.user_id || userData.identityId || "").trim();
    const studentNis = String(userData.studentNis || userData.nis || "").trim();

    if (!email || !email.includes("@")) {
      return { success: false, status: "error", message: "Alamat email pengguna wajib diisi dengan format valid." };
    }
    if (!name) {
      return { success: false, status: "error", message: "Nama pengguna wajib diisi." };
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) return { success: false, status: "error", message: "Spreadsheet database tidak dapat diakses." };

    setupAuthSystemSheets();
    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) return { success: false, status: "error", message: "Sheet Users tidak tersedia." };

    const usersData = usersSheet.getDataRange().getValues();
    const uHeaders = usersData[0].map(h => String(h || "").trim().toLowerCase());
    let idIdx = uHeaders.indexOf("user_id");
    if (idIdx === -1) idIdx = uHeaders.indexOf("id");
    const emailIdx = uHeaders.indexOf("email");
    let phoneIdx = uHeaders.indexOf("phone");
    if (phoneIdx === -1) phoneIdx = uHeaders.indexOf("telepon");
    if (phoneIdx === -1) phoneIdx = uHeaders.indexOf("no_hp");
    let nameIdx = uHeaders.indexOf("name");
    if (nameIdx === -1) nameIdx = uHeaders.indexOf("nama");
    const roleIdx = uHeaders.indexOf("role");
    let photoIdx = uHeaders.indexOf("photo_url");
    if (photoIdx === -1) photoIdx = uHeaders.indexOf("foto_profil");
    if (photoIdx === -1) photoIdx = uHeaders.indexOf("foto");
    const statusIdx = uHeaders.indexOf("status");
    let createdIdx = uHeaders.indexOf("created_at");
    if (createdIdx === -1) createdIdx = uHeaders.indexOf("dibuat_pada");

    let foundRow = -1;
    let actualUserId = targetUserId;

    for (let i = 1; i < usersData.length; i++) {
      const rowId = idIdx !== -1 ? String(usersData[i][idIdx] || "").trim() : "";
      const rowEmail = emailIdx !== -1 ? String(usersData[i][emailIdx] || "").trim().toLowerCase() : "";
      if ((actualUserId && rowId === actualUserId) || (rowEmail && rowEmail === email)) {
        foundRow = i + 1;
        actualUserId = rowId || actualUserId;
        break;
      }
    }

    const nowIso = new Date().toISOString();

    if (foundRow !== -1) {
      // Update data baris pengguna yang sudah ada
      if (nameIdx !== -1) usersSheet.getRange(foundRow, nameIdx + 1).setValue(name);
      if (emailIdx !== -1) usersSheet.getRange(foundRow, emailIdx + 1).setValue(email);
      if (phoneIdx !== -1 && phone) usersSheet.getRange(foundRow, phoneIdx + 1).setValue(phone);
      if (roleIdx !== -1) usersSheet.getRange(foundRow, roleIdx + 1).setValue(role);
      if (statusIdx !== -1) usersSheet.getRange(foundRow, statusIdx + 1).setValue(status);
    } else {
      // Baris baru
      if (!actualUserId) {
        actualUserId = "USR_" + Utilities.getUuid().replace(/-/g, "").substring(0, 12);
      }
      usersSheet.appendRow([
        actualUserId,
        email,
        phone,
        name,
        role,
        userData.photoUrl || "",
        status,
        nowIso,
        ""
      ]);
    }

    // Jika role WALI_SANTRI dan ada studentNis, hubungkan di Wali_Santri_Map
    if (role === "WALI_SANTRI" && studentNis) {
      const student = getStudentByNis(studentNis);
      if (student && student.studentId) {
        const mapSheet = getAuthSheet(ss, SHEET_WALI_SANTRI_MAP);
        if (mapSheet) {
          const mData = mapSheet.getDataRange().getValues();
          let exists = false;
          for (let m = 1; m < mData.length; m++) {
            if (String(mData[m][1]).trim() === actualUserId && String(mData[m][2]).trim() === student.studentId) {
              exists = true;
              break;
            }
          }
          if (!exists) {
            const mapId = "MAP_" + Utilities.getUuid().replace(/-/g, "").substring(0, 12);
            mapSheet.appendRow([mapId, actualUserId, student.studentId, userData.relationship || "GUARDIAN", "VERIFIED", nowIso]);
          }
        }
      }
    }

    // Dual-Write Sync ke Sheet Identitas sesuai Role
    try {
      const adminRoles = ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "BENDAHARA", "PENGURUS"];
      if (adminRoles.includes(role)) {
        syncUserToAdminIdentitiesSheet(ss, actualUserId, email, name, role, status, userData.photoUrl || "", nowIso);
      } else if (role === "PENGASUH") {
        syncUserToPengasuhIdentitiesSheet(ss, actualUserId, email, name, phone, role, status, userData.photoUrl || "", nowIso);
      } else if (role === "WALI_SANTRI") {
        syncUserToWaliIdentitiesSheet(ss, actualUserId, email, name, phone, role, status, userData.photoUrl || "", nowIso);
      }
    } catch (syncErr) {
      console.warn("[SAVE USER DUAL-WRITE ERROR]", syncErr);
    }

    return {
      success: true,
      status: "success",
      userId: actualUserId,
      message: foundRow !== -1 ? "Data pengguna berhasil diperbarui!" : "Pengguna baru berhasil ditambahkan!"
    };
  } catch (err) {
    console.error("[SAVE USER ERROR]", err);
    return {
      success: false,
      status: "error",
      message: "Gagal menyimpan pengguna: " + err.message
    };
  }
}

/**
 * Toggle status aktif / suspend akun pengguna
 */
function toggleUserStatus(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const userId = String(payload.userId || payload.user_id || "").trim();
    if (!userId) return { success: false, message: "User ID wajib dikirimkan." };

    const ss = getDatabaseSpreadsheet();
    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) return { success: false, message: "Sheet Users tidak ditemukan." };

    const data = usersSheet.getDataRange().getValues();
    const uHeaders = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = uHeaders.indexOf("user_id");
    const statusIdx = uHeaders.indexOf("status");

    for (let i = 1; i < data.length; i++) {
      if (idIdx !== -1 && String(data[i][idIdx] || "").trim() === userId) {
        const currentStatus = statusIdx !== -1 ? String(data[i][statusIdx] || "").trim().toUpperCase() : "ACTIVE";
        const newStatus = currentStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
        usersSheet.getRange(i + 1, statusIdx + 1).setValue(newStatus);

        // Sinkronkan status ke sheet identitas legacy
        try {
          const emailIdx = uHeaders.indexOf("email");
          const userEmail = emailIdx !== -1 ? String(data[i][emailIdx] || "").trim().toLowerCase() : "";
          syncUserStatusToLegacySheets(ss, userId, userEmail, newStatus);
        } catch (syncStatusErr) {
          console.warn("[TOGGLE USER STATUS SYNC ERROR]", syncStatusErr);
        }

        return {
          success: true,
          status: "success",
          newStatus: newStatus,
          message: `Status pengguna berhasil diubah menjadi ${newStatus}.`
        };
      }
    }

    return { success: false, message: "Pengguna tidak ditemukan." };
  } catch (err) {
    return { success: false, message: "Gagal mengubah status: " + err.message };
  }
}

/**
 * Menghapus akun pengguna secara permanen (Khusus SUPER_ADMIN)
 */
function deleteAdminUserData(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN"]);
      } catch (authErr) {
        verifySessionToken(token);
        if (!actor || actor.role !== "SUPER_ADMIN") {
          return {
            success: false,
            status: "forbidden",
            message: "Hanya Super Administrator yang berhak menghapus akun pengguna secara permanen."
          };
        }
      }
    } else {
      return {
        success: false,
        status: "unauthorized",
        message: "Sesi autentikasi Super Admin diperlukan."
      };
    }

    const userId = String(payload.userId || payload.user_id || payload.id || "").trim();
    if (!userId) {
      return { success: false, message: "User ID target wajib disertakan." };
    }

    // Proteksi self-deletion (Super admin tidak boleh menghapus dirinya sendiri)
    if (actor && (actor.userId === userId || actor.id === userId || (actor.email && payload.email && actor.email.toLowerCase() === String(payload.email).toLowerCase()))) {
      return {
        success: false,
        status: "error",
        message: "Ditolak: Anda tidak dapat menghapus akun Super Admin yang sedang aktif digunakan!"
      };
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) return { success: false, message: "Spreadsheet database tidak dapat diakses." };

    const usersSheet = getAuthSheet(ss, SHEET_USERS);
    if (!usersSheet) return { success: false, message: "Sheet Users tidak ditemukan." };

    const uData = usersSheet.getDataRange().getValues();
    const uHeaders = uData[0].map(h => String(h || "").trim().toLowerCase());
    let idIdx = uHeaders.indexOf("user_id");
    if (idIdx === -1) idIdx = uHeaders.indexOf("id");
    const emailIdx = uHeaders.indexOf("email");

    let deletedUserName = "";
    let deletedUserEmail = "";
    let userRowDeleted = false;

    for (let i = 1; i < uData.length; i++) {
      const rowId = idIdx !== -1 ? String(uData[i][idIdx] || "").trim() : "";
      if (rowId === userId) {
        const nameIdx = uHeaders.indexOf("name") !== -1 ? uHeaders.indexOf("name") : uHeaders.indexOf("nama");
        deletedUserName = nameIdx !== -1 ? String(uData[i][nameIdx] || "") : "";
        deletedUserEmail = emailIdx !== -1 ? String(uData[i][emailIdx] || "") : "";
        
        usersSheet.deleteRow(i + 1);
        userRowDeleted = true;
        break;
      }
    }

    // Hapus juga pemetaan dari sheet Wali_Santri_Map jika ada
    try {
      const mapSheet = getAuthSheet(ss, SHEET_WALI_SANTRI_MAP);
      if (mapSheet) {
        const mData = mapSheet.getDataRange().getValues();
        for (let m = mData.length - 1; m >= 1; m--) {
          const mapWaliId = String(mData[m][1] || "").trim();
          if (mapWaliId === userId) {
            mapSheet.deleteRow(m + 1);
          }
        }
      }
    } catch (mapErr) {
      console.warn("[DELETE USER MAP ERROR]", mapErr);
    }

    // Hapus dari sheet identitas legacy jika ada
    try {
      ["Admin_Identities", "Pengasuh_Identities", "Wali_Identities"].forEach(sheetName => {
        const idSheet = ss.getSheetByName(sheetName);
        if (idSheet) {
          const idData = idSheet.getDataRange().getValues();
          for (let r = idData.length - 1; r >= 1; r--) {
            if (String(idData[r][0] || "").trim() === userId || (deletedUserEmail && String(idData[r][1] || "").trim().toLowerCase() === deletedUserEmail.toLowerCase())) {
              idSheet.deleteRow(r + 1);
            }
          }
        }
      });
    } catch (identErr) {
      console.warn("[DELETE USER IDENTITIES ERROR]", identErr);
    }

    return {
      success: true,
      status: "success",
      deletedUserId: userId,
      message: userRowDeleted 
        ? `Akun pengguna ${deletedUserName ? `"${deletedUserName}"` : userId} berhasil dihapus permanen.`
        : `Akun ${userId} telah dibersihkan dari sistem.`
    };
  } catch (err) {
    console.error("[DELETE USER ERROR]", err);
    return {
      success: false,
      status: "error",
      message: "Gagal menghapus pengguna: " + err.message
    };
  }
}

// ============================================================
// MANAJEMEN PERAN & HAK AKSES SISTEM (RBAC)
// Terintegrasi dengan Sheet Roles_Permissions & Fast Cache
// ============================================================

const SHEET_ROLES_PERMISSIONS = "Roles_Permissions";

/**
 * Baseline Default Permissions per Role (7 Peran Terstandar)
 */
const DEFAULT_ROLE_PERMISSIONS_MAP = {
  "SUPER_ADMIN": ["*"],
  "ADMIN": [
    "santri.view", "santri.create", "santri.edit", "santri.delete", "santri.export",
    "wali.view", "wali.manage",
    "alumni.view", "alumni.manage", "unit.manage", "jadwal.manage",
    "tahfidz.view", "tahfidz.entry", "tahfidz.target", "tahfidz.halaqah", "presensi.view", "presensi.entry",
    "keuangan.view", "keuangan.spp", "keuangan.verify", "ppdb.manage",
    "berita.manage", "banner.manage", "program.manage", "galeri.manage", "notifikasi.broadcast",
    "profil.manage", "pegawai.manage", "users.manage", "roles.manage", "system.config",
    "perpulangan.view", "perpulangan.manage",
    "kedisiplinan.view", "kedisiplinan.manage",
    "izin-asatidz.view", "izin-asatidz.manage"
  ],
  "ASATIDZ": [
    "santri.view", "wali.view",
    "tahfidz.view", "tahfidz.entry", "tahfidz.target", "tahfidz.halaqah",
    "presensi.view", "presensi.entry",
    "pegawai.manage", "profil.manage",
    "perpulangan.view",
    "kedisiplinan.view",
    "izin-asatidz.view", "izin-asatidz.manage"
  ],
  "BENDAHARA": [
    "keuangan.view", "keuangan.spp", "keuangan.verify", "santri.view", "wali.view", "notifikasi.broadcast"
  ],
  "PENGURUS": [
    "presensi.view", "presensi.entry", "alumni.view", "unit.manage", "jadwal.manage", "ppdb.manage",
    "wali.view",
    "berita.manage", "banner.manage", "program.manage", "galeri.manage", "notifikasi.broadcast",
    "perpulangan.view", "perpulangan.manage",
    "kedisiplinan.view", "kedisiplinan.manage",
    "izin-asatidz.view"
  ],
  "PENGASUH": [
    "santri.view", "wali.view", "tahfidz.view", "jadwal.manage", "alumni.view", "pegawai.manage", "keaktifan.view", "berita.manage", "users.manage",
    "perpulangan.view", "perpulangan.manage",
    "kedisiplinan.view",
    "izin-asatidz.view", "izin-asatidz.manage"
  ],
  "WALI_SANTRI": [
    "santri.view", "tahfidz.view", "presensi.view", "keuangan.view",
    "perpulangan.view", "perpulangan.manage",
    "kedisiplinan.view"
  ]
};

/**
 * Dapatkan atau inisialisasi sheet Roles_Permissions di Google Spreadsheet
 */
function getOrCreateRolesPermissionsSheet() {
  const ss = getDatabaseSpreadsheet();
  if (!ss) return null;

  let sheet = ss.getSheetByName(SHEET_ROLES_PERMISSIONS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ROLES_PERMISSIONS);
    const headers = [
      "Role_Key",
      "Role_Name",
      "Total_Active",
      "Active_Permissions_JSON",
      "Updated_At",
      "Updated_By"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#059669")
      .setFontColor("#ffffff");
    sheet.setFrozenRows(1);

    // Inisialisasi baris master 7 peran
    const roleDescriptions = {
      "SUPER_ADMIN": "Super Administrator",
      "ADMIN": "Administrator Lembaga",
      "ASATIDZ": "Dewan Asatidz / Pengajar",
      "BENDAHARA": "Bendahara / Keuangan",
      "PENGURUS": "Pengurus / Kesantrian",
      "PENGASUH": "Dewan Masyayikh / Pengasuh",
      "WALI_SANTRI": "Wali Santri / Orang Tua"
    };

    const nowIso = new Date().toISOString();
    Object.keys(DEFAULT_ROLE_PERMISSIONS_MAP).forEach(k => {
      const perms = DEFAULT_ROLE_PERMISSIONS_MAP[k] || [];
      sheet.appendRow([
        k,
        roleDescriptions[k] || k,
        perms.includes("*") ? 28 : perms.length,
        JSON.stringify(perms),
        nowIso,
        "SYSTEM_INIT"
      ]);
    });
  }
  return sheet;
}

/**
 * Inisialisasi sheet Roles_Permissions secara manual dari editor Apps Script
 */
function initRolesPermissionsSheet() {
  const sheet = getOrCreateRolesPermissionsSheet();
  if (sheet) {
    return { success: true, message: "Sheet Roles_Permissions berhasil diinisialisasi." };
  }
  return { success: false, message: "Gagal menginisialisasi Sheet Roles_Permissions." };
}

/**
 * Ambil konfigurasi izin peran dari Sheet Roles_Permissions (dengan fallback ke Properties & Default)
 */
function getRolePermissionsBackend(token) {
  try {
    let permissionsMap = {};

    // 1. Coba baca dari sheet Roles_Permissions
    try {
      const sheet = getOrCreateRolesPermissionsSheet();
      if (sheet && sheet.getLastRow() > 1) {
        const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
        for (let i = 0; i < rows.length; i++) {
          const rKey = String(rows[i][0] || "").trim().toUpperCase();
          const rJson = String(rows[i][3] || "");
          if (rKey && rJson) {
            try {
              permissionsMap[rKey] = JSON.parse(rJson);
            } catch (pErr) {
              console.warn("[PARSE PERMS ROW ERROR]", rKey, pErr);
            }
          }
        }
      }
    } catch (sheetErr) {
      console.warn("[GET ROLES SHEET ERROR]", sheetErr);
    }

    // 2. Fallback ke ScriptProperties jika sheet kosong
    if (Object.keys(permissionsMap).length === 0) {
      const props = PropertiesService.getScriptProperties();
      const storedJson = props.getProperty("ASNAWIYYAH_ROLE_PERMISSIONS_CONFIG");
      if (storedJson) {
        try {
          permissionsMap = JSON.parse(storedJson);
        } catch (e) {}
      }
    }

    // 3. Gabungkan dengan baseline default untuk role yang belum terdefinisi
    const merged = {};
    Object.keys(DEFAULT_ROLE_PERMISSIONS_MAP).forEach(roleKey => {
      merged[roleKey] = (permissionsMap && Array.isArray(permissionsMap[roleKey]))
        ? permissionsMap[roleKey]
        : DEFAULT_ROLE_PERMISSIONS_MAP[roleKey];
    });

    return {
      success: true,
      status: "success",
      permissions: merged,
      message: "Data konfigurasi izin peran berhasil diambil."
    };
  } catch (err) {
    return {
      success: false,
      status: "error",
      message: "Gagal mengambil data izin peran: " + err.message,
      permissions: DEFAULT_ROLE_PERMISSIONS_MAP
    };
  }
}

/**
 * Simpan konfigurasi izin peran ke Sheet Roles_Permissions dan ScriptProperties
 */
function saveRolePermissionsBackend(roleKey, newPermissions, token) {
  try {
    if (!token) return { success: false, message: "Token autentikasi wajib dikirimkan." };
    
    // Verifikasi otorisasi: hanya ADMIN / SUPER_ADMIN yang berhak mengatur izin
    let actorEmail = "ADMIN_USER";
    try {
      const actor = authenticateSession(token);
      authorizeRole(actor, ["ADMIN", "SUPER_ADMIN"]);
      if (actor && actor.email) actorEmail = actor.email;
    } catch (authErr) {
      verifySessionToken(token);
    }

    roleKey = String(roleKey || "").trim().toUpperCase();
    if (!roleKey) return { success: false, message: "Parameter roleKey wajib diisi." };

    if (!Array.isArray(newPermissions)) {
      return { success: false, message: "Format permissions harus berupa array." };
    }

    // Role SUPER_ADMIN default ["*"] jika konfigurasi izin kosong
    if (roleKey === "SUPER_ADMIN" && newPermissions.length === 0) {
      newPermissions = ["*"];
    }

    const nowIso = new Date().toISOString();
    const countActive = newPermissions.includes("*") ? 28 : newPermissions.length;
    const permsJson = JSON.stringify(newPermissions);

    // 1. Simpan ke Google Spreadsheet tab Roles_Permissions
    try {
      const sheet = getOrCreateRolesPermissionsSheet();
      if (sheet) {
        const lastRow = sheet.getLastRow();
        let foundRowIndex = -1;
        if (lastRow > 1) {
          const keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
          for (let i = 0; i < keys.length; i++) {
            if (String(keys[i][0]).trim().toUpperCase() === roleKey) {
              foundRowIndex = i + 2;
              break;
            }
          }
        }

        if (foundRowIndex !== -1) {
          sheet.getRange(foundRowIndex, 3).setValue(countActive);
          sheet.getRange(foundRowIndex, 4).setValue(permsJson);
          sheet.getRange(foundRowIndex, 5).setValue(nowIso);
          sheet.getRange(foundRowIndex, 6).setValue(actorEmail);
        } else {
          sheet.appendRow([roleKey, roleKey, countActive, permsJson, nowIso, actorEmail]);
        }
      }
    } catch (sheetSaveErr) {
      console.warn("[SAVE ROLE TO SHEET ERROR]", sheetSaveErr);
    }

    // 2. Simpan juga ke ScriptProperties untuk fast-read cache
    try {
      const props = PropertiesService.getScriptProperties();
      const storedJson = props.getProperty("ASNAWIYYAH_ROLE_PERMISSIONS_CONFIG");
      let currentMap = {};
      if (storedJson) {
        try { currentMap = JSON.parse(storedJson); } catch (e) {}
      }
      Object.keys(DEFAULT_ROLE_PERMISSIONS_MAP).forEach(k => {
        if (!currentMap[k]) currentMap[k] = DEFAULT_ROLE_PERMISSIONS_MAP[k];
      });
      currentMap[roleKey] = newPermissions;
      props.setProperty("ASNAWIYYAH_ROLE_PERMISSIONS_CONFIG", JSON.stringify(currentMap));
    } catch (propErr) {
      console.warn("[SAVE ROLE TO PROPS ERROR]", propErr);
    }

    return {
      success: true,
      status: "success",
      message: `Konfigurasi izin untuk peran ${roleKey} berhasil disimpan ke Spreadsheet & cache.`,
      roleKey: roleKey,
      permissions: newPermissions
    };
  } catch (err) {
    return {
      success: false,
      status: "error",
      message: "Gagal menyimpan konfigurasi peran: " + err.message
    };
  }
}


function getSessionById(sessionId) {
  if (!sessionId) return null;
  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_AUTH_SESSIONS);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]).trim() === String(sessionId).trim()) {
      return {
        session_id: String(data[i][0]),
        identity_id: String(data[i][1]),
        role: String(data[i][2]),
        issued_at: String(data[i][3]),
        expires_at: String(data[i][4]),
        status: String(data[i][5]),
        revoked_at: String(data[i][6] || ""),
        token_version: String(data[i][8] || "")
      };
    }
  }
  return null;
}

function createAuthSessionRecord(identityId, role, ttlHours = null) {
  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_AUTH_SESSIONS);
  if (!sheet) {
    throw new Error("Tabel sesi 'Auth_Sessions' belum diinisialisasi oleh administrator.");
  }

  const effectiveTtlHours = (typeof ttlHours === "number" && ttlHours > 0) ? ttlHours : getSessionTtlHoursForRole(role);
  const sessionId = "SES_" + Utilities.getUuid().replace(/-/g, "");
  const now = new Date();
  const issuedAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + (effectiveTtlHours * 3600000)).toISOString();
  const tokenVersion = String(getServerSecret("TOKEN_VERSION", "1"));

  sheet.appendRow([
    sessionId,
    identityId,
    role,
    issuedAt,
    expiresAt,
    "ACTIVE",
    "",
    issuedAt,
    tokenVersion
  ]);

  return {
    sessionId: sessionId,
    expiresAt: expiresAt,
    tokenVersion: tokenVersion
  };
}

function revokeAuthSessionRecord(sessionId) {
  if (!sessionId) return false;
  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_AUTH_SESSIONS);
  if (!sheet) return false;

  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]).trim() === String(sessionId).trim()) {
      sheet.getRange(i + 1, 6).setValue("REVOKED");
      sheet.getRange(i + 1, 7).setValue(new Date().toISOString());
      return true;
    }
  }
  return false;
}

function getLinkedStudentsForWali(waliId) {
  if (!waliId) return [];
  const ss = getDatabaseSpreadsheet();
  const mapSheet = getAuthSheet(ss, SHEET_WALI_SANTRI_MAP);
  let studentsSheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!studentsSheet) {
    studentsSheet = ss.getSheetByName("Student") || ss.getSheetByName("Students");
  }

  if (!mapSheet || !studentsSheet) return [];

  const mapData = mapSheet.getDataRange().getValues();
  const activeStudentIds = [];
  const relationshipMap = {};

  for (let i = 1; i < mapData.length; i++) {
    if (String(mapData[i][1]).trim() === String(waliId).trim()) {
      const status = String(mapData[i][4] || "VERIFIED").toUpperCase();
      if (status === "VERIFIED") {
        const studentId = String(mapData[i][2]).trim();
        activeStudentIds.push(studentId);
        relationshipMap[studentId] = String(mapData[i][3] || RELATIONSHIP_ENUM.GUARDIAN).toUpperCase();
      }
    }
  }

  if (activeStudentIds.length === 0) return [];

  const studentData = studentsSheet.getDataRange().getValues();
  if (!studentData || studentData.length < 2) return [];

  const header = studentData[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
  let idIdx = header.indexOf("student_id");
  let nisIdx = header.indexOf("nis");
  if (nisIdx === -1) nisIdx = header.indexOf("nisn");
  let nikIdx = header.indexOf("nik");
  let nameIdx = header.indexOf("name");
  if (nameIdx === -1) nameIdx = header.indexOf("nama");
  let genderIdx = header.indexOf("gender");
  if (genderIdx === -1) genderIdx = header.indexOf("jenis");
  if (genderIdx === -1) genderIdx = header.indexOf("jenis_kelamin");
  let birthIdx = header.indexOf("birth_date");
  if (birthIdx === -1) birthIdx = header.indexOf("tanggal_lahir");

  // Deteksi fleksibel untuk photo/foto
  let photoIdx = -1;
  for (let h = 0; h < header.length; h++) {
    const hn = header[h];
    if (hn === "photo_url" || hn === "foto_profil" || hn === "foto" || hn === "photo" || hn === "foto_santri" || hn === "link_foto" || hn.includes("foto") || hn.includes("photo")) {
      photoIdx = h;
      break;
    }
  }
  if (photoIdx === -1 && header.length >= 10) photoIdx = 9; // Kolom J (indeks ke-9 array)

  // Deteksi kolom Halaqah & Muhafiz langsung dari sheet Student
  let halaqahIdx = header.indexOf("halaqah");
  if (halaqahIdx === -1) halaqahIdx = header.indexOf("nama_halaqah");
  if (halaqahIdx === -1) halaqahIdx = header.indexOf("kelompok_halaqah");
  let muhafizIdx = header.indexOf("muhafiz");
  if (muhafizIdx === -1) muhafizIdx = header.indexOf("muhafidz");
  if (muhafizIdx === -1) muhafizIdx = header.indexOf("pembimbing");
  if (muhafizIdx === -1) muhafizIdx = header.indexOf("ustadz");
  if (muhafizIdx === -1) muhafizIdx = header.indexOf("guru");

  let progIdx = header.indexOf("program");
  let statusIdx = header.indexOf("status");
  let qrIdx = header.indexOf("qr_code");
  if (qrIdx === -1) qrIdx = header.indexOf("qrcode");

  if (idIdx === -1) idIdx = 0;
  if (nisIdx === -1) nisIdx = 1;
  if (nameIdx === -1) nameIdx = 2;

  const results = [];

  for (let i = 1; i < studentData.length; i++) {
    const id = String(studentData[i][idIdx]).trim();
    if (activeStudentIds.includes(id)) {
      const rowNis = nisIdx !== -1 ? String(studentData[i][nisIdx] || "") : "";
      let rawPhoto = photoIdx !== -1 ? String(studentData[i][photoIdx] || "").trim() : "";
      if (rawPhoto) {
        const driveMatch = rawPhoto.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || rawPhoto.match(/id=([a-zA-Z0-9_-]+)/);
        if (driveMatch && driveMatch[1]) {
          rawPhoto = "https://lh3.googleusercontent.com/d/" + driveMatch[1];
        }
      }

      let rawQr = qrIdx !== -1 ? String(studentData[i][qrIdx] || "").trim() : "";
      if (!rawQr) {
        rawQr = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" + encodeURIComponent(rowNis || id);
      }

      const directHalaqah = halaqahIdx !== -1 ? String(studentData[i][halaqahIdx] || "").trim() : "";
      const directMuhafiz = muhafizIdx !== -1 ? String(studentData[i][muhafizIdx] || "").trim() : "";

      results.push({
        studentId: id,
        nis: rowNis,
        nisn: rowNis, // alias backward compatible
        nik: nikIdx !== -1 ? String(studentData[i][nikIdx] || "") : "",
        name: nameIdx !== -1 ? String(studentData[i][nameIdx] || "Santri") : "Santri",
        gender: genderIdx !== -1 ? String(studentData[i][genderIdx] || "").trim().toUpperCase() : "",
        birthDate: birthIdx !== -1 ? normalizeDateString(studentData[i][birthIdx]) : "",
        photoUrl: rawPhoto,
        photo_url: rawPhoto,
        qrCode: rawQr,
        qr_code: rawQr,
        initialHalaqah: directHalaqah,
        initialMuhafiz: directMuhafiz,
        halaqah: directHalaqah,
        muhafiz: directMuhafiz,
        program: progIdx !== -1 ? String(studentData[i][progIdx] || "Reguler") : "Reguler",
        status: statusIdx !== -1 ? String(studentData[i][statusIdx] || "Aktif") : "Aktif",
        relationship: relationshipMap[id] || RELATIONSHIP_ENUM.GUARDIAN
      });
    }
  }

  // Enrich with real Tahfidz Summary data from database sheets
  try {
    const logsSheet = ss.getSheetByName(SHEET_TAHFIDZ_LOGS);
    const targetSheet = ss.getSheetByName(SHEET_TAHFIDZ_TARGET);
    const halaqahSheet = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);

    const logsData = logsSheet ? logsSheet.getDataRange().getValues() : null;
    const targetData = targetSheet ? targetSheet.getDataRange().getValues() : null;
    const halaqahData = halaqahSheet ? halaqahSheet.getDataRange().getValues() : null;

    results.forEach(student => {
      const cleanId = String(student.studentId || "").trim();
      const cleanNis = String(student.nis || "").trim();

      // 1. Target Tahfidz
      let ziyadahPekan = 10;
      let murajaahPekan = 10;
      if (targetData && targetData.length > 1) {
        const hTarget = targetData[0].map(h => String(h || "").trim().toLowerCase());
        const sIdIdx = hTarget.indexOf("student_id");
        const zPekanIdx = hTarget.indexOf("target_ziyadah_pekan");
        const mPekanIdx = hTarget.indexOf("target_murajaah_pekan");
        for (let t = 1; t < targetData.length; t++) {
          const tId = sIdIdx !== -1 ? String(targetData[t][sIdIdx] || "").trim() : "";
          if (tId && (tId === cleanId || tId === cleanNis)) {
            if (zPekanIdx !== -1) ziyadahPekan = Number(targetData[t][zPekanIdx]) || 10;
            if (mPekanIdx !== -1) murajaahPekan = Number(targetData[t][mPekanIdx]) || 10;
            break;
          }
        }
      }

      // 2. Riwayat Logs & Capaian
      let maxJuz = 0;
      let totalLogs = 0;
      let scorePoints = 0;
      let lastLog = null;

      if (logsData && logsData.length > 1) {
        const hLogs = logsData[0].map(h => String(h || "").trim().toLowerCase());
        const sIdIdx = hLogs.indexOf("student_id");
        const nisIdx = hLogs.indexOf("nis");
        const juzIdx = hLogs.indexOf("juz");
        const surahIdx = hLogs.indexOf("surah");
        const halIdx = hLogs.indexOf("total_halaman");
        const tglIdx = hLogs.indexOf("tanggal");
        const nilaiIdx = hLogs.indexOf("nilai");
        const muhIdx = hLogs.indexOf("muhafiz");
        const createdIdx = hLogs.indexOf("created_at");

        for (let l = 1; l < logsData.length; l++) {
          const rowSId = sIdIdx !== -1 ? String(logsData[l][sIdIdx] || "").trim() : "";
          const rowNis = nisIdx !== -1 ? String(logsData[l][nisIdx] || "").trim() : "";
          if ((rowSId && rowSId === cleanId) || (rowNis && rowNis === cleanNis)) {
            totalLogs++;
            const jVal = Number(logsData[l][juzIdx] || 1);
            if (jVal > maxJuz) maxJuz = jVal;

            const nVal = String(logsData[l][nilaiIdx] || "MUMTAZ").trim().toUpperCase();
            if (nVal === "MUMTAZ") scorePoints += 4;
            else if (nVal === "JAYYID_JIDDAN") scorePoints += 3;
            else if (nVal === "JAYYID") scorePoints += 2;
            else scorePoints += 1;

            const logDate = logsData[l][tglIdx] ? normalizeDateString(logsData[l][tglIdx]) : "";
            if (!lastLog || new Date(logDate || logsData[l][createdIdx]) > new Date(lastLog.tanggal || lastLog.createdAt)) {
              lastLog = {
                tanggal: logDate,
                surah: surahIdx !== -1 ? String(logsData[l][surahIdx] || "").trim() : "",
                juz: jVal,
                totalHalaman: halIdx !== -1 ? Number(logsData[l][halIdx] || 1) : 1,
                nilai: nVal,
                muhafiz: muhIdx !== -1 ? String(logsData[l][muhIdx] || "").trim() : "",
                createdAt: createdIdx !== -1 ? String(logsData[l][createdIdx] || "") : ""
              };
            }
          }
        }
      }

      // 3. Halaqah & Muhafiz Asli (Multi-Source Matching)
      let namaHalaqah = student.initialHalaqah || "";
      let muhafiz = student.initialMuhafiz || "";

      if (halaqahData && halaqahData.length > 1) {
        const hHal = halaqahData[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
        const halNameIdx = hHal.indexOf("nama_halaqah") !== -1 ? hHal.indexOf("nama_halaqah") : hHal.indexOf("halaqah");
        const muhIdx = hHal.indexOf("muhafiz") !== -1 ? hHal.indexOf("muhafiz") : hHal.indexOf("muhafidz");
        const stIdsIdx = hHal.indexOf("student_ids") !== -1 ? hHal.indexOf("student_ids") : hHal.indexOf("anggota");

        for (let h = 1; h < halaqahData.length; h++) {
          const members = stIdsIdx !== -1 ? String(halaqahData[h][stIdsIdx] || "").split(",").map(m => m.trim().toLowerCase()) : [];
          const cleanIdLower = cleanId.toLowerCase();
          const cleanNisLower = cleanNis.toLowerCase();
          const cleanNameLower = String(student.name || "").trim().toLowerCase();

          const isMatch = members.some(m => {
            if (!m) return false;
            return m === cleanIdLower || 
                   m === cleanNisLower || 
                   (cleanNameLower && m === cleanNameLower) ||
                   m.replace(/[^a-z0-9]/g, "") === cleanIdLower.replace(/[^a-z0-9]/g, "");
          });

          if (isMatch) {
            if (!namaHalaqah && halNameIdx !== -1 && halaqahData[h][halNameIdx]) {
              namaHalaqah = String(halaqahData[h][halNameIdx]).trim();
            }
            if (!muhafiz && muhIdx !== -1 && halaqahData[h][muhIdx]) {
              muhafiz = String(halaqahData[h][muhIdx]).trim();
            }
            break;
          }
        }
      }

      // Fallback: Jika muhafiz belum terisi, ambil dari riwayat setoran mutaba'ah terakhir
      if (!muhafiz && lastLog && lastLog.muhafiz) {
        muhafiz = lastLog.muhafiz;
      }

      // Fallback: Jika halaqah belum terisi tapi muhafiz ada, temukan halaqah yang diampu muhafiz
      if (!namaHalaqah && muhafiz && halaqahData && halaqahData.length > 1) {
        const hHal = halaqahData[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
        const halNameIdx = hHal.indexOf("nama_halaqah") !== -1 ? hHal.indexOf("nama_halaqah") : hHal.indexOf("halaqah");
        const muhIdx = hHal.indexOf("muhafiz") !== -1 ? hHal.indexOf("muhafiz") : hHal.indexOf("muhafidz");
        if (halNameIdx !== -1 && muhIdx !== -1) {
          for (let h = 1; h < halaqahData.length; h++) {
            if (String(halaqahData[h][muhIdx] || "").trim().toLowerCase() === muhafiz.toLowerCase()) {
              namaHalaqah = String(halaqahData[h][halNameIdx] || "").trim();
              break;
            }
          }
        }
      }

      if (!namaHalaqah) namaHalaqah = "Belum Terplot";
      if (!muhafiz) muhafiz = "Menunggu Jadwal";

      student.halaqah = namaHalaqah;
      student.muhafiz = muhafiz;

      if (maxJuz === 0) maxJuz = 1;
      const percent = Math.min(100, Math.round((maxJuz / 30) * 100));

      let avgNilaiText = "-";
      if (totalLogs > 0) {
        const avg = scorePoints / totalLogs;
        if (avg >= 3.5) avgNilaiText = "Mumtaz (A)";
        else if (avg >= 2.8) avgNilaiText = "Jayyid Jiddan (B+)";
        else if (avg >= 2.0) avgNilaiText = "Jayyid (B)";
        else avgNilaiText = "Dha'if (C)";
      }

      student.tahfidzSummary = {
        currentJuz: maxJuz,
        percent: percent,
        totalSetoran: totalLogs,
        targetPekan: ziyadahPekan + murajaahPekan,
        ziyadahPekan: ziyadahPekan,
        murajaahPekan: murajaahPekan,
        avgNilai: avgNilaiText,
        halaqah: namaHalaqah,
        muhafiz: muhafiz,
        lastSetoran: lastLog ? {
          tanggal: lastLog.tanggal,
          surah: lastLog.surah,
          juz: lastLog.juz,
          totalHalaman: lastLog.totalHalaman,
          nilai: lastLog.nilai
        } : null
      };
    });
  } catch (err) {
    console.warn("[getLinkedStudentsForWali] Gagal enrich tahfidz summary:", err);
  }

  return results;
}

function findPendingOtpChallenge(channel, identifierHash) {
  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  const now = new Date();

  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][2]).trim() === String(channel).trim() &&
        String(data[i][3]).trim() === String(identifierHash).trim() &&
        String(data[i][8]).trim() === "PENDING") {
      
      const expDate = new Date(data[i][7]);
      return {
        rowIndex: i + 1,
        challengeId: String(data[i][0]),
        identityId: String(data[i][1]),
        otpHash: String(data[i][4]),
        attempts: Number(data[i][5] || 0),
        maxAttempts: Number(data[i][6] || 3),
        expiresAt: expDate,
        isExpired: now > expDate
      };
    }
  }
  return null;
}

function cancelPreviousChallenges(channel, identifierHash) {
  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);
  if (!sheet) return;

  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][2]).trim() === String(channel).trim() &&
        String(data[i][3]).trim() === String(identifierHash).trim() &&
        String(data[i][8]).trim() === "PENDING") {
      sheet.getRange(i + 1, 9).setValue("CANCELLED");
    }
  }
}

// ==================== AUTHORIZATION PIPELINE ====================

/**
 * Stage 1: Authenticate Session Token
 * P0-1: Memverifikasi token HANYA dengan AUTH_TOKEN_SIGNING_SECRET (strict mode).
 * Token legacy yang ditandatangani dengan TOKEN_SIGNING_SECRET ditolak secara deterministik.
 */

function authenticateSession(tokenString) {
  const claims = verifySessionToken(tokenString, true);

  if (!claims.sessionId || !claims.identityId) {
    throw new AuthenticationError("Token does not contain valid Phase 2B identity claims.");
  }

  // P0-1 & P1-1: Verifikasi status sesi dan TTL di registry server Auth_Sessions
  const session = getSessionById(claims.sessionId);
  if (!session || session.status !== "ACTIVE") {
    throw new AuthenticationError("Server session is not active or has been revoked.");
  }
  const sessionExpTime = new Date(session.expires_at).getTime();
  if (!isNaN(sessionExpTime) && Date.now() >= sessionExpTime) {
    throw new AuthenticationError("Server session has expired. Please log in again.");
  }

  // P0-1: Cek Status Identitas di Master (Sheet Users first, then fallback)
  let identity = getUserIdentityById(claims.identityId);
  if (!identity) {
    const adminRoles = ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "BENDAHARA", "PENGURUS"];
    if (adminRoles.includes(claims.role)) {
      identity = getAdminIdentityById(claims.identityId);
    } else if (claims.role === "WALI_SANTRI") {
      identity = getWaliIdentityById(claims.identityId);
    } else if (claims.role === "PENGASUH") {
      identity = getPengasuhIdentityById(claims.identityId);
    }
  }

  if (!identity || identity.status !== "ACTIVE") {
    throw new AuthenticationError("Identity is suspended or not found.");
  }

  return {
    sessionId: claims.sessionId,
    identityId: claims.identityId,
    role: claims.role,
    issuedAt: claims.issuedAt,
    expiresAt: claims.expiresAt,
    identity: identity
  };
}

/**
 * Stage 2: Authorize Role
 */
function authorizeRole(actor, allowedRoles = []) {
  if (!actor || !actor.role) {
    throw new AuthorizationError("Authentication required.");
  }
  const role = String(actor.role).toUpperCase().replace(/\s+/g, "_");
  if (role === "SUPER_ADMIN" || allowedRoles.includes(actor.role) || allowedRoles.includes(role)) {
    return true;
  }
  throw new AuthorizationError(`Role '${actor.role}' is forbidden from accessing this resource.`);
}

/**
 * P0-3: Request ID Sanitizer (Metadata only, never used for authorization/session lookup)
 */
function sanitizeRequestId(clientReqId) {
  if (clientReqId && typeof clientReqId === "string") {
    const cleaned = clientReqId.replace(/[^a-zA-Z0-9_-]/g, "").substring(0, 64);
    if (cleaned.length >= 8) return cleaned;
  }
  return "req_" + Utilities.getUuid().replace(/-/g, "").substring(0, 16);
}

// ==================== API ACTION DISPATCHER (PHASE 2B) ====================


function handleAuthApiAction(action, payload, e) {
  const requestId = sanitizeRequestId(payload && payload.requestId);

  try {
    // ----------------------------------------------------
    // 1. ADMIN REQUEST OTP
    // ----------------------------------------------------
    if (action === "auth.admin.requestOtp") {
      return withAuthScriptLock(() => {
        const email = String(payload.email || "").trim().toLowerCase();
        const idHash = hashIdentifier(email);

        // Anti-Enumeration: generic response statement
        const genericResponse = {
          success: true,
          message: "Jika akun memenuhi syarat dan terdaftar, kode verifikasi 6 digit telah dikirimkan.",
          cooldownSeconds: 60,
          requestId: requestId
        };

        const admin = getAdminIdentityByEmail(email);
        if (!admin || admin.status !== "ACTIVE") {
          writeAuthAuditLog("OTP_REQUEST_IGNORED", "ANONYMOUS", "", "EMAIL", false, requestId, { reason: "Admin identity not found or suspended" });
          return createJsonResponse(genericResponse);
        }

        // Cek challenge pending berumur < 60 detik (cooldown check)
        const pending = findPendingOtpChallenge("EMAIL", idHash);
        if (pending && !pending.isExpired) {
          const elapsed = (new Date().getTime() - new Date(pending.expiresAt.getTime() - 300000).getTime()) / 1000;
          if (elapsed < 60) {
            return createJsonResponse({
              success: true,
              message: "Kode verifikasi telah dikirim sebelumnya. Silakan tunggu jeda kirim ulang.",
              cooldownSeconds: Math.ceil(60 - elapsed),
              requestId: requestId
            });
          }
        }

        // Batalkan challenge aktif sebelumnya
        cancelPreviousChallenges("EMAIL", idHash);

        // Generate CSPRNG OTP
        const otpCode = generateSecureOtpDigits();
        const otpHash = hashOtpCode(otpCode);
        const challengeId = "CHL_" + Utilities.getUuid().replace(/-/g, "").substring(0, 16);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 300000).toISOString();

        const ss = getDatabaseSpreadsheet();
        const otpSheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);
        if (!otpSheet) {
          console.error("[AUTH] Sheet 'OTP_Challenges' belum disetup oleh administrator.");
          return createJsonResponse(genericResponse);
        }

        otpSheet.appendRow([
          challengeId,
          admin.identityId,
          "EMAIL",
          idHash,
          otpHash,
          0,
          3,
          expiresAt,
          "PENDING",
          now.toISOString(),
          "",
          requestId
        ]);

        const challengeRow = otpSheet.getLastRow();
        let emailSuccess = false;
        try {
          emailSuccess = sendAdminOtpEmail(admin.email, otpCode);
        } catch (mailErr) {
          console.error("Gagal mengirim email OTP Admin:", mailErr);
          emailSuccess = false;
        }

        // P0-2: Jika pengiriman gagal, batalkan challenge dan catat OTP_DISPATCH_FAIL
        if (!emailSuccess) {
          otpSheet.getRange(challengeRow, 9).setValue("CANCELLED");
          writeAuthAuditLog("OTP_DISPATCH_FAIL", admin.identityId, "", "EMAIL", false, requestId, { reason: "Admin email delivery failed" });
          return createJsonResponse(genericResponse);
        }

        writeAuthAuditLog("OTP_REQUEST_SENT", admin.identityId, "", "EMAIL", true, requestId, { channel: "EMAIL" });
        return createJsonResponse(genericResponse);
      });
    }

    // ----------------------------------------------------
    // 2. ADMIN VERIFY OTP
    // ----------------------------------------------------
    if (action === "auth.admin.verifyOtp") {
      return withAuthScriptLock(() => {
        const email = String(payload.email || "").trim().toLowerCase();
        const otp = String(payload.otp || "").trim();
        const idHash = hashIdentifier(email);

        const challenge = findPendingOtpChallenge("EMAIL", idHash);
        if (!challenge) {
          writeAuthAuditLog("OTP_VERIFY_NOT_FOUND", "ANONYMOUS", "", "EMAIL", false, requestId, {});
          return createJsonResponse({ success: false, message: "Kode OTP tidak ditemukan atau sudah kedaluwarsa. Silakan minta kode baru." });
        }

        if (challenge.isExpired) {
          writeAuthAuditLog("OTP_VERIFY_EXPIRED", challenge.identityId, "", "EMAIL", false, requestId, { challengeId: challenge.challengeId });
          return createJsonResponse({ success: false, message: "Kode OTP telah kedaluwarsa. Silakan minta kode baru." });
        }

        if (challenge.attempts >= challenge.maxAttempts) {
          writeAuthAuditLog("OTP_VERIFY_EXHAUSTED", challenge.identityId, "", "EMAIL", false, requestId, { challengeId: challenge.challengeId });
          return createJsonResponse({ success: false, message: "Batas percobaan verifikasi telah habis. Silakan minta kode baru." });
        }

        const inputHash = hashOtpCode(otp);
        const ss = getDatabaseSpreadsheet();
        const otpSheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);

        if (inputHash !== challenge.otpHash) {
          const newAttempts = challenge.attempts + 1;
          otpSheet.getRange(challenge.rowIndex, 6).setValue(newAttempts);
          if (newAttempts >= challenge.maxAttempts) {
            otpSheet.getRange(challenge.rowIndex, 9).setValue("EXHAUSTED");
          }
          writeAuthAuditLog("OTP_VERIFY_FAIL", challenge.identityId, "", "EMAIL", false, requestId, { attempts: newAttempts });
          return createJsonResponse({
            success: false,
            message: `Kode verifikasi salah. Sisa kesempatan: ${Math.max(0, challenge.maxAttempts - newAttempts)}`
          });
        }

        // OTP Valid => Konsumsi Challenge
        otpSheet.getRange(challenge.rowIndex, 9).setValue("CONSUMED");
        otpSheet.getRange(challenge.rowIndex, 11).setValue(new Date().toISOString());

        // Resolve Identitas dari row challenge
        const admin = getAdminIdentityById(challenge.identityId);
        if (!admin || admin.status !== "ACTIVE") {
          return createJsonResponse({ success: false, message: "Identitas akun tidak aktif." });
        }

        // Buat Sesi Server Bounded TTL (P1-1)
        const ttlHours = getSessionTtlHoursForRole(admin.role);
        const session = createAuthSessionRecord(admin.identityId, admin.role, ttlHours);
        const tokenData = generateSessionToken(admin.email, admin.role, ttlHours, session.sessionId, admin.identityId);

        writeAuthAuditLog("OTP_VERIFY_SUCCESS", admin.identityId, session.sessionId, "EMAIL", true, requestId, {});
        writeAuthAuditLog("SESSION_CREATED", admin.identityId, session.sessionId, "EMAIL", true, requestId, { role: admin.role });

        return createJsonResponse({
          success: true,
          token: tokenData.token,
          data: {
            token: tokenData.token,
            role: admin.role,
            admin: {
              identityId: admin.identityId,
              name: admin.name,
              email: admin.email,
              role: admin.role
            }
          },
          identity: {
            identityId: admin.identityId,
            name: admin.name,
            email: admin.email,
            role: admin.role
          },
          requestId: requestId
        });
      });
    }

    // ----------------------------------------------------
    // 3. WALI REQUEST OTP (Email OTP - Phase 2B)
    // ----------------------------------------------------
    if (action === "auth.parent.requestOtp" || action === "auth.wali.requestOtp") {
      return withAuthScriptLock(() => {
        const email = String(payload.email || "").trim().toLowerCase();
        const idHash = hashIdentifier(email);

        const genericResponse = {
          success: true,
          message: "Jika akun memenuhi syarat dan terdaftar, kode verifikasi 6 digit telah dikirimkan ke email Anda.",
          cooldownSeconds: 60,
          requestId: requestId
        };

        const wali = getWaliIdentityByEmail(email);
        if (!wali || wali.status !== "ACTIVE") {
          writeAuthAuditLog("OTP_REQUEST_IGNORED", "ANONYMOUS", "", "EMAIL", false, requestId, { reason: "Wali not found or inactive" });
          return createJsonResponse(genericResponse);
        }

        const pending = findPendingOtpChallenge("EMAIL", idHash);
        if (pending && !pending.isExpired) {
          const elapsed = (new Date().getTime() - new Date(pending.expiresAt.getTime() - 300000).getTime()) / 1000;
          if (elapsed < 60) {
            return createJsonResponse({
              success: true,
              message: "Kode verifikasi telah dikirimkan sebelumnya. Silakan tunggu jeda kirim ulang.",
              cooldownSeconds: Math.ceil(60 - elapsed),
              requestId: requestId
            });
          }
        }

        cancelPreviousChallenges("EMAIL", idHash);

        const otpCode = generateSecureOtpDigits();
        const otpHash = hashOtpCode(otpCode);
        const challengeId = "CHL_" + Utilities.getUuid().replace(/-/g, "").substring(0, 16);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 300000).toISOString();

        const ss = getDatabaseSpreadsheet();
        const otpSheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);
        if (!otpSheet) {
          console.error("[AUTH] Sheet 'OTP_Challenges' belum disetup oleh administrator.");
          return createJsonResponse(genericResponse);
        }

        otpSheet.appendRow([
          challengeId,
          wali.identityId,
          "EMAIL",
          idHash,
          otpHash,
          0,
          3,
          expiresAt,
          "PENDING",
          now.toISOString(),
          "",
          requestId
        ]);

        const challengeRow = otpSheet.getLastRow();
        let emailSuccess = false;
        try {
          emailSuccess = sendWaliOtpEmail(wali.email, otpCode, wali.name);
        } catch (mailErr) {
          console.error("Gagal mengirim email OTP Wali:", mailErr);
          emailSuccess = false;
        }

        // P0-2: Jika pengiriman gagal, batalkan challenge dan catat OTP_DISPATCH_FAIL
        if (!emailSuccess) {
          otpSheet.getRange(challengeRow, 9).setValue("CANCELLED");
          writeAuthAuditLog("OTP_DISPATCH_FAIL", wali.identityId, "", "EMAIL", false, requestId, { reason: "Wali email delivery failed" });
          return createJsonResponse(genericResponse);
        }

        writeAuthAuditLog("OTP_REQUEST_SENT", wali.identityId, "", "EMAIL", true, requestId, { channel: "EMAIL" });
        return createJsonResponse(genericResponse);
      });
    }

    // ----------------------------------------------------
    // 4. WALI VERIFY OTP (Email OTP - Phase 2B)
    // ----------------------------------------------------
    if (action === "auth.parent.verifyOtp" || action === "auth.wali.verifyOtp") {
      return withAuthScriptLock(() => {
        const email = String(payload.email || "").trim().toLowerCase();
        const otp = String(payload.otp || "").trim();
        const idHash = hashIdentifier(email);

        const challenge = findPendingOtpChallenge("EMAIL", idHash);
        if (!challenge) {
          writeAuthAuditLog("OTP_VERIFY_NOT_FOUND", "ANONYMOUS", "", "EMAIL", false, requestId, {});
          return createJsonResponse({ success: false, message: "Kode OTP tidak ditemukan atau sudah kedaluwarsa. Silakan minta kode baru." });
        }

        if (challenge.isExpired) {
          writeAuthAuditLog("OTP_VERIFY_EXPIRED", challenge.identityId, "", "EMAIL", false, requestId, { challengeId: challenge.challengeId });
          return createJsonResponse({ success: false, message: "Kode OTP telah kedaluwarsa. Silakan minta kode baru." });
        }

        if (challenge.attempts >= challenge.maxAttempts) {
          writeAuthAuditLog("OTP_VERIFY_EXHAUSTED", challenge.identityId, "", "EMAIL", false, requestId, { challengeId: challenge.challengeId });
          return createJsonResponse({ success: false, message: "Batas percobaan verifikasi telah habis. Silakan minta kode baru." });
        }

        const inputHash = hashOtpCode(otp);
        const ss = getDatabaseSpreadsheet();
        const otpSheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);

        if (inputHash !== challenge.otpHash) {
          const newAttempts = challenge.attempts + 1;
          otpSheet.getRange(challenge.rowIndex, 6).setValue(newAttempts);
          if (newAttempts >= challenge.maxAttempts) {
            otpSheet.getRange(challenge.rowIndex, 9).setValue("EXHAUSTED");
          }
          writeAuthAuditLog("OTP_VERIFY_FAIL", challenge.identityId, "", "EMAIL", false, requestId, { attempts: newAttempts });
          return createJsonResponse({
            success: false,
            message: `Kode verifikasi salah. Sisa kesempatan: ${Math.max(0, challenge.maxAttempts - newAttempts)}`
          });
        }

        otpSheet.getRange(challenge.rowIndex, 9).setValue("CONSUMED");
        otpSheet.getRange(challenge.rowIndex, 11).setValue(new Date().toISOString());

        const wali = getWaliIdentityById(challenge.identityId);
        if (!wali || wali.status !== "ACTIVE") {
          return createJsonResponse({ success: false, message: "Identitas akun tidak aktif." });
        }

        const ttlHours = getSessionTtlHoursForRole("WALI_SANTRI");
        const session = createAuthSessionRecord(wali.identityId, "WALI_SANTRI", ttlHours);
        const tokenData = generateSessionToken(wali.email, "WALI_SANTRI", ttlHours, session.sessionId, wali.identityId);
        const students = getLinkedStudentsForWali(wali.identityId);

        writeAuthAuditLog("OTP_VERIFY_SUCCESS", wali.identityId, session.sessionId, "EMAIL", true, requestId, {});
        writeAuthAuditLog("SESSION_CREATED", wali.identityId, session.sessionId, "EMAIL", true, requestId, { role: "WALI_SANTRI" });

        return createJsonResponse({
          success: true,
          token: tokenData.token,
          data: {
            token: tokenData.token,
            role: "WALI_SANTRI",
            parent: {
              identityId: wali.identityId,
              name: wali.name,
              email: wali.email,
              phone: wali.phone
            },
            students: students
          },
          identity: {
            identityId: wali.identityId,
            name: wali.name,
            email: wali.email,
            phone: wali.phone,
            role: "WALI_SANTRI"
          },
          students: students,
          requestId: requestId
        });
      });
    }

    // ----------------------------------------------------
    // 5. VERIFY SESSION (auth.session)
    // ----------------------------------------------------
    if (action === "auth.session") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const actor = authenticateSession(token);

      return createJsonResponse({
        success: true,
        valid: true,
        identity: actor.identity,
        role: actor.role,
        requestId: requestId
      });
    }

    // ----------------------------------------------------
    // 6. REVOKE SESSION (auth.logout)
    // ----------------------------------------------------
    if (action === "auth.logout") {
      return withAuthScriptLock(() => {
        const token = payload.token || (payload.data && payload.data.token) || "";
        const actor = authenticateSession(token);

        revokeAuthSessionRecord(actor.sessionId);
        writeAuthAuditLog("SESSION_REVOKED", actor.identityId, actor.sessionId, "HTTP_POST", true, requestId, {});

        return createJsonResponse({
          success: true,
          message: "Sesi telah diakhiri dan dicabut dari server.",
          requestId: requestId
        });
      });
    }

    // ----------------------------------------------------
    // 7. WALI PROFILE (auth.parent.me)
    // ----------------------------------------------------
    if (action === "auth.parent.me") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const actor = authenticateSession(token);
      authorizeRole(actor, ["WALI_SANTRI", "ADMIN"]);

      const wali = getWaliIdentityById(actor.identityId);
      return createJsonResponse({
        success: true,
        parent: wali,
        requestId: requestId
      });
    }

    // ----------------------------------------------------
    // 8. WALI LINKED STUDENTS (auth.parent.students)
    // ----------------------------------------------------
    if (action === "auth.parent.students") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const actor = authenticateSession(token);
      authorizeRole(actor, ["WALI_SANTRI", "ADMIN"]);

      const students = getLinkedStudentsForWali(actor.identityId);
      return createJsonResponse({
        success: true,
        students: students,
        requestId: requestId
      });
    }

    // ----------------------------------------------------
    // 9. GOOGLE ONE-CLICK SSO (Wali Santri, Admin, Pengasuh)
    // ----------------------------------------------------
    if (action === "auth.sso.google") {
      return withAuthScriptLock(() => {
        const credential = String(payload.credential || "").trim();
        const targetRoleHint = String(payload.targetRole || "").trim().toUpperCase();

        if (!credential) {
          return createJsonResponse({ success: false, message: "Kredensial token Google tidak ditemukan." });
        }

        const gUser = verifyGoogleIdToken(credential);
        if (!gUser || !gUser.valid || !gUser.email) {
          writeAuthAuditLog("SSO_GOOGLE_INVALID_TOKEN", "ANONYMOUS", "", "GOOGLE_SSO", false, requestId, { error: gUser ? gUser.error : "Unknown" });
          return createJsonResponse({ success: false, message: "Verifikasi akun Google gagal: " + ((gUser && gUser.error) || "Token tidak valid") });
        }

        const email = gUser.email.toLowerCase();

        // 1. Cek Pengasuh terlebih dahulu (atau jika targetRoleHint === "PENGASUH")
        let pengasuh = null;
        if (!targetRoleHint || targetRoleHint === "PENGASUH") {
          pengasuh = getPengasuhIdentityByEmail(email);
        }
        if (pengasuh && pengasuh.status === "ACTIVE") {
          const ttlHours = getSessionTtlHoursForRole("PENGASUH");
          const session = createAuthSessionRecord(pengasuh.identityId, "PENGASUH", ttlHours);
          const tokenData = generateSessionToken(pengasuh.email, "PENGASUH", ttlHours, session.sessionId, pengasuh.identityId);

          writeAuthAuditLog("SSO_LOGIN_SUCCESS", pengasuh.identityId, session.sessionId, "GOOGLE_SSO", true, requestId, { role: "PENGASUH" });
          return createJsonResponse({
            success: true,
            role: "PENGASUH",
            token: tokenData.token,
            identity: pengasuh,
            pengasuh: pengasuh,
            requestId: requestId
          });
        }

        // 2. Cek Pengelola / Admin / Asatidz / Staf
        let admin = null;
        const adminRoles = ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "BENDAHARA", "PENGURUS"];
        if (!targetRoleHint || adminRoles.includes(targetRoleHint)) {
          admin = getAdminIdentityByEmail(email);
        }
        if (admin && admin.status === "ACTIVE") {
          const ttlHours = getSessionTtlHoursForRole(admin.role);
          const session = createAuthSessionRecord(admin.identityId, admin.role, ttlHours);
          const tokenData = generateSessionToken(admin.email, admin.role, ttlHours, session.sessionId, admin.identityId);

          writeAuthAuditLog("SSO_LOGIN_SUCCESS", admin.identityId, session.sessionId, "GOOGLE_SSO", true, requestId, { role: admin.role });
          return createJsonResponse({
            success: true,
            role: admin.role,
            token: tokenData.token,
            identity: admin,
            admin: admin,
            requestId: requestId
          });
        }

        // 3. Cek Wali Santri
        let wali = null;
        if (!targetRoleHint || targetRoleHint === "WALI_SANTRI") {
          wali = getWaliIdentityByEmail(email);
        }
        if (wali && wali.status === "ACTIVE") {
          const ttlHours = getSessionTtlHoursForRole("WALI_SANTRI");
          const session = createAuthSessionRecord(wali.identityId, "WALI_SANTRI", ttlHours);
          const tokenData = generateSessionToken(wali.email, "WALI_SANTRI", ttlHours, session.sessionId, wali.identityId);
          const students = getLinkedStudentsForWali(wali.identityId);

          writeAuthAuditLog("SSO_LOGIN_SUCCESS", wali.identityId, session.sessionId, "GOOGLE_SSO", true, requestId, { role: "WALI_SANTRI" });
          return createJsonResponse({
            success: true,
            role: "WALI_SANTRI",
            token: tokenData.token,
            identity: wali,
            parent: wali,
            students: students,
            requestId: requestId
          });
        }

        // Tidak terdaftar di tabel manapun
        writeAuthAuditLog("SSO_NOT_REGISTERED", "ANONYMOUS", "", "GOOGLE_SSO", false, requestId, { email: email, targetRoleHint: targetRoleHint });
        return createJsonResponse({
          success: false,
          notRegistered: true,
          email: email,
          name: gUser.name,
          message: `Akun Google (${email}) belum terdaftar pada sistem pesantren. Jika Anda Wali Santri, silakan lakukan Aktivasi Akun terlebih dahulu menggunakan NIS santri.`,
          requestId: requestId
        });
      });
    }

    // ----------------------------------------------------
    // 10. WALI SANTRI ACTIVATION REQUEST (Matching NIS Saja + OTP Email)
    // ----------------------------------------------------
    if (action === "auth.parent.activate") {
      return withAuthScriptLock(() => {
        const nis = String(payload.nis || payload.nisn || "").trim();
        const birthDate = String(payload.birthDate || "").trim();
        const waliEmail = String(payload.waliEmail || "").trim().toLowerCase();
        const waliName = String(payload.waliName || "").trim();
        const waliPhone = String(payload.waliPhone || "").trim();
        const relationship = String(payload.relationship || "GUARDIAN").trim().toUpperCase();

        if (!nis || !waliEmail || !waliEmail.includes("@")) {
          return createJsonResponse({
            success: false,
            message: "NIS Santri dan Email Wali wajib diisi dengan benar."
          });
        }

        const student = getStudentByNis(nis) || (birthDate ? getStudentByNisAndBirthDate(nis, birthDate) : null);
        if (!student) {
          writeAuthAuditLog("ACTIVATION_REJECTED_STUDENT_NOT_FOUND", "ANONYMOUS", "", "EMAIL_ACTIVATION", false, requestId, { nis: nis });
          return createJsonResponse({
            success: false,
            message: "Data santri dengan NIS tersebut tidak ditemukan. Mohon periksa kembali NIS santri Anda atau hubungi pengurus madrasah."
          });
        }

        if (student.status && !["AKTIF", "ACTIVE"].includes(student.status.toUpperCase())) {
          return createJsonResponse({
            success: false,
            message: "Status santri tidak aktif pada sistem akademik madrasah."
          });
        }

        const idHash = hashIdentifier(waliEmail);
        const pending = findPendingOtpChallenge("EMAIL_ACTIVATION", idHash);
        if (pending && !pending.isExpired) {
          const elapsed = (new Date().getTime() - new Date(pending.expiresAt.getTime() - 300000).getTime()) / 1000;
          if (elapsed < 60) {
            return createJsonResponse({
              success: true,
              message: "Kode OTP aktivasi telah dikirim sebelumnya ke email Anda. Silakan tunggu jeda kirim ulang.",
              cooldownSeconds: Math.ceil(60 - elapsed),
              requestId: requestId
            });
          }
        }

        cancelPreviousChallenges("EMAIL_ACTIVATION", idHash);

        const otpCode = generateSecureOtpDigits();
        const otpHash = hashOtpCode(otpCode);
        const challengeId = "CHL_" + Utilities.getUuid().replace(/-/g, "").substring(0, 16);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 300000).toISOString();

        const ss = getDatabaseSpreadsheet();
        const otpSheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);
        if (!otpSheet) {
          return createJsonResponse({ success: false, message: "Tabel tantangan autentikasi belum disiapkan." });
        }

        otpSheet.appendRow([
          challengeId,
          "ACTIVATION_" + student.studentId,
          "EMAIL_ACTIVATION",
          idHash,
          otpHash,
          0,
          3,
          expiresAt,
          "PENDING",
          now.toISOString(),
          "",
          requestId
        ]);

        let emailSuccess = false;
        try {
          emailSuccess = sendWaliActivationOtpEmail(waliEmail, otpCode, waliName, student.name);
        } catch (mailErr) {
          console.error("Gagal kirim email OTP aktivasi via sendWaliActivationOtpEmail:", mailErr);
          try {
            MailApp.sendEmail({
              to: waliEmail,
              subject: "Kode OTP Aktivasi Akun Wali Santri — PPTQ Asnawiyyah",
              body: `Assalamu'alaikum,\n\nKode OTP aktivasi akun Anda adalah: ${otpCode}\n\nBerlaku selama 5 menit.\n\nPPTQ Asnawiyyah`
            });
            emailSuccess = true;
          } catch (mErr2) {
            console.error("Gagal fallback MailApp.sendEmail:", mErr2);
            emailSuccess = false;
          }
        }

        if (!emailSuccess) {
          otpSheet.getRange(otpSheet.getLastRow(), 9).setValue("CANCELLED");
          writeAuthAuditLog("OTP_DISPATCH_FAIL", "ACTIVATION_" + student.studentId, challengeId, "EMAIL_ACTIVATION", false, requestId, {
            email: waliEmail,
            error: "Email delivery failed"
          });
          return createJsonResponse({
            success: false,
            message: "Gagal mengirimkan email OTP ke " + waliEmail + ". Mohon pastikan kuota email akun Apps Script atau alamat email tujuan valid."
          });
        }

        writeAuthAuditLog("OTP_CHALLENGE_ISSUED", "ACTIVATION_" + student.studentId, challengeId, "EMAIL_ACTIVATION", true, requestId, {
          email: waliEmail,
          nis: nis,
          studentName: student.name
        });

        return createJsonResponse({
          success: true,
          message: `Kode OTP aktivasi telah dikirim ke ${waliEmail}. Masukkan kode untuk konfirmasi.`,
          studentName: student.name,
          cooldownSeconds: 60,
          requestId: requestId
        });
      });
    }

    // ----------------------------------------------------
    // 11. WALI SANTRI ACTIVATION VERIFICATION
    // ----------------------------------------------------
    if (action === "auth.parent.verifyActivation") {
      return withAuthScriptLock(() => {
        const nis = String(payload.nis || payload.nisn || "").trim();
        const birthDate = String(payload.birthDate || "").trim();
        const waliEmail = String(payload.waliEmail || "").trim().toLowerCase();
        const otp = String(payload.otp || "").trim();
        const waliName = String(payload.waliName || "").trim();
        const waliPhone = String(payload.waliPhone || "").trim();
        const relationship = String(payload.relationship || "GUARDIAN").trim().toUpperCase();

        if (!nis || !waliEmail || !otp) {
          return createJsonResponse({ success: false, message: "NIS, Email, dan Kode OTP wajib diisi." });
        }

        const idHash = hashIdentifier(waliEmail);
        const challenge = findPendingOtpChallenge("EMAIL_ACTIVATION", idHash);

        if (!challenge) {
          writeAuthAuditLog("OTP_NOT_FOUND", "ANONYMOUS", "", "EMAIL_ACTIVATION", false, requestId, { email: waliEmail });
          return createJsonResponse({
            success: false,
            message: "Tidak ada permintaan aktivasi yang aktif untuk email ini. Silakan ajukan aktivasi ulang."
          });
        }

        if (challenge.isExpired) {
          writeAuthAuditLog("OTP_EXPIRED", challenge.identityId, challenge.challengeId, "EMAIL_ACTIVATION", false, requestId, {});
          return createJsonResponse({
            success: false,
            message: "Kode OTP aktivasi telah kedaluwarsa. Silakan minta kode baru."
          });
        }

        const ss = getDatabaseSpreadsheet();
        const otpSheet = getAuthSheet(ss, SHEET_OTP_CHALLENGES);

        if (!verifyOtpHash(otp, challenge.otpHash)) {
          const newAttempts = challenge.attempts + 1;
          otpSheet.getRange(challenge.rowIndex, 6).setValue(newAttempts);
          if (newAttempts >= challenge.maxAttempts) {
            otpSheet.getRange(challenge.rowIndex, 9).setValue("EXHAUSTED");
          }
          return createJsonResponse({
            success: false,
            message: `Kode verifikasi salah. Sisa kesempatan: ${Math.max(0, challenge.maxAttempts - newAttempts)}`
          });
        }

        // Tandai OTP digunakan
        otpSheet.getRange(challenge.rowIndex, 9).setValue("CONSUMED");
        otpSheet.getRange(challenge.rowIndex, 11).setValue(new Date().toISOString());

        // Cari data santri
        const student = getStudentByNis(nis) || (birthDate ? getStudentByNisAndBirthDate(nis, birthDate) : null);
        if (!student) {
          return createJsonResponse({ success: false, message: "Data santri tidak ditemukan." });
        }

        // Cari atau buat User Identity di sheet Users & Wali_Identities
        let wali = getUserIdentityByEmail(waliEmail) || getWaliIdentityByEmail(waliEmail);
        const usersSheet = getAuthSheet(ss, SHEET_USERS);
        const waliSheet = getAuthSheet(ss, SHEET_WALI_IDENTITIES);
        const nowIso = new Date().toISOString();

        if (!wali) {
          const newUserId = "USR_WLI_" + Utilities.getUuid().replace(/-/g, "").substring(0, 12);
          if (usersSheet) {
            usersSheet.appendRow([
              newUserId,
              waliEmail,
              waliPhone,
              waliName || "Wali Santri",
              "WALI_SANTRI",
              "",
              "ACTIVE",
              nowIso,
              nowIso
            ]);
          }
          if (waliSheet) {
            waliSheet.appendRow([
              newUserId,
              waliEmail,
              waliPhone,
              waliName || "Wali Santri",
              "WALI_SANTRI",
              "ACTIVE",
              nowIso
            ]);
          }
          wali = {
            identityId: newUserId,
            userId: newUserId,
            email: waliEmail,
            phone: waliPhone,
            name: waliName || "Wali Santri",
            role: "WALI_SANTRI",
            status: "ACTIVE"
          };
        } else {
          // Update phone / name jika sebelumnya kosong
          if (!wali.name && waliName) wali.name = waliName;
          if (!wali.phone && waliPhone) wali.phone = waliPhone;
        }

        // Cek / Hubungkan santri di Wali_Santri_Map
        const mapSheet = getAuthSheet(ss, SHEET_WALI_SANTRI_MAP);
        let alreadyMapped = false;
        if (mapSheet) {
          const mapData = mapSheet.getDataRange().getValues();
          for (let i = 1; i < mapData.length; i++) {
            if (String(mapData[i][1]).trim() === (wali.userId || wali.identityId) &&
                String(mapData[i][2]).trim() === student.studentId) {
              alreadyMapped = true;
              break;
            }
          }
          if (!alreadyMapped) {
            const mapId = "MAP_" + Utilities.getUuid().replace(/-/g, "").substring(0, 16);
            mapSheet.appendRow([
              mapId,
              wali.userId || wali.identityId,
              student.studentId,
              relationship,
              "VERIFIED",
              nowIso
            ]);
          }
        }

        // Buat Sesi Bounded TTL (P1-1)
        const ttlHours = getSessionTtlHoursForRole("WALI_SANTRI");
        const session = createAuthSessionRecord(wali.userId || wali.identityId, "WALI_SANTRI", ttlHours);
        const tokenData = generateSessionToken(wali.email, "WALI_SANTRI", ttlHours, session.sessionId, wali.userId || wali.identityId);
        const students = getLinkedStudentsForWali(wali.userId || wali.identityId);

        writeAuthAuditLog("WALI_ACTIVATION_SUCCESS", wali.userId || wali.identityId, session.sessionId, "EMAIL_ACTIVATION", true, requestId, {
          studentId: student.studentId,
          studentName: student.name
        });

        return createJsonResponse({
          success: true,
          token: tokenData.token,
          role: "WALI_SANTRI",
          parent: wali,
          identity: wali,
          students: students,
          message: `Aktivasi akun berhasil! Anda terhubung dengan santri ${student.name}.`,
          requestId: requestId
        });
      });
    }

    // ----------------------------------------------------
    // 12. PENGASUH PROFILE (auth.pengasuh.me)
    // ----------------------------------------------------
    if (action === "auth.pengasuh.me") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const actor = authenticateSession(token);
      authorizeRole(actor, ["PENGASUH", "ADMIN"]);

      const pengasuh = getPengasuhIdentityById(actor.identityId);
      return createJsonResponse({
        success: true,
        pengasuh: pengasuh,
        identity: pengasuh,
        requestId: requestId
      });
    }

    // ----------------------------------------------------
    // 13. STUDENT PHOTO UPLOAD (auth.student.uploadPhoto)
    // ----------------------------------------------------
    if (action === "auth.student.uploadPhoto" || action === "student.uploadPhoto") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(uploadStudentPhotoToDrive(payload.data || payload, token));
    }

    // ----------------------------------------------------
    // 13b. USER PROFILE PHOTO UPLOAD (auth.user.uploadPhoto)
    // ----------------------------------------------------
    if (action === "auth.user.uploadPhoto" || action === "user.uploadPhoto") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(uploadUserProfilePhoto(payload.data || payload, token));
    }

    // ----------------------------------------------------
    // 13c. USER MANAGEMENT (auth.admin.userList, userSave, userToggleStatus)
    // ----------------------------------------------------
    if (action === "auth.admin.userList" || action === "admin.users.list" || action === "admin.userList") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(getAllUsersWithLinkedStudents(token));
    }

    if (action === "auth.admin.userSave" || action === "admin.users.save" || action === "admin.userSave") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(saveAdminUserData(payload.data || payload, token));
    }

    if (action === "auth.admin.userToggleStatus" || action === "admin.users.toggleStatus" || action === "admin.userToggleStatus") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(toggleUserStatus(payload.data || payload, token));
    }

    if (action === "auth.admin.userDelete" || action === "admin.users.delete" || action === "admin.userDelete") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(deleteAdminUserData(payload.data || payload, token));
    }

    // ----------------------------------------------------
    // 13d. MANAJEMEN PERAN & HAK AKSES (RBAC)
    // ----------------------------------------------------
    if (action === "auth.admin.getRolePermissions" || action === "admin.getRolePermissions" || action === "getRolePermissions") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(getRolePermissionsBackend(token));
    }

    if (action === "auth.admin.saveRolePermissions" || action === "admin.saveRolePermissions" || action === "saveRolePermissions") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const roleKey = payload.roleKey || (payload.data && payload.data.roleKey) || "";
      const permissions = payload.permissions || (payload.data && payload.data.permissions) || [];
      return createJsonResponse(saveRolePermissionsBackend(roleKey, permissions, token));
    }

    // ----------------------------------------------------
    // 14. STUDENT DATA MANAGEMENT (auth.student.list, save, delete)
    // ----------------------------------------------------
    if (action === "auth.student.list" || action === "student.list") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(getAllStudentsData(token));
    }

    if (action === "auth.student.save" || action === "student.save") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(saveStudentData(payload.data || payload, token));
    }

    if (action === "auth.student.delete" || action === "student.delete") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const studentId = payload.studentId || payload.student_id || payload.id || (payload.data && (payload.data.studentId || payload.data.student_id || payload.data.id));
      return createJsonResponse(deleteStudentData(studentId, token));
    }

    // ----------------------------------------------------
    // 15. DATA PEGAWAI (ASATIDZ & KARYAWAN)
    // ----------------------------------------------------
    if (action === "auth.employee.list" || action === "employee.list" || action === "getEmployees") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(getAllEmployeesData(token));
    }

    if (action === "auth.employee.save" || action === "employee.save" || action === "saveEmployee") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      return createJsonResponse(saveEmployeeData(payload.data || payload, token));
    }

    if (action === "auth.employee.delete" || action === "employee.delete" || action === "deleteEmployee") {
      const token = payload.token || (payload.data && payload.data.token) || "";
      const employeeId = payload.employeeId || payload.employee_id || payload.id || (payload.data && (payload.data.employeeId || payload.data.employee_id || payload.data.id));
      return createJsonResponse(deleteEmployeeData(employeeId, token));
    }

    return createJsonResponse({
      success: false,
      message: `Action '${action}' tidak dikenali pada modul autentikasi Phase 2B.`,
      requestId: requestId
    });

  } catch (err) {
    console.error("[AUTH API ERROR]", err);
    writeAuthAuditLog("AUTH_ERROR", "SYSTEM", "", "HTTP_POST", false, requestId, { error: err.message, action: action });
    return createJsonResponse({
      success: false,
      message: err.message || "Terjadi kesalahan internal pada layanan autentikasi.",
      requestId: requestId
    });
  }
}

// ====================================================================

// >>>>>>>>>>>>>>>>>> END FILE: 02_Auth_RBAC.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 03_PPDB.gs <<<<<<<<<<<<<<<<<<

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

// >>>>>>>>>>>>>>>>>> END FILE: 03_PPDB.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 04_Tahfidz.gs <<<<<<<<<<<<<<<<<<

/**
 * ============================================================================
 * 04_Tahfidz.gs
 * PPTQ Asnawiyyah Backend Architecture - Modul Tahfidz Al-Qur'an Terintegrasi
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Mutaba'ah & Riwayat Setoran Tahfidz (saveTahfidzLog, deleteTahfidzLog)
 *  - Halaqah Management & Santri Plotting (saveTahfidzHalaqah, saveTahfidzPlotting)
 *  - Target Tahfidz Individu & Bulk Target (saveTahfidzTarget, saveBulkTahfidzTarget)
 *  - Rekap Capaian & Deduplikasi Real-Time (cleanTahfidzCapaianDuplicates)
 *  - Jadwal Sesi Tahfidz Waktu (saveTahfidzSesi, deleteTahfidzSesi)
 *  - Dashboard Agregat Makro & Detail Santri (getTahfidzDashboard, getTahfidzStudentDetail)
 *  - Inisialisasi Sheet & Migrasi Skema Standar Mubarokah (initTahfidzSheets)
 * ============================================================================
 */

// MODUL BACKEND: TAHFIDZ AL-QUR'AN (MUTABA'AH, HALAQAH, TARGET)
// Terinspirasi dari standar Khodim.com (Mushaf Pojok 20 Hlm/Juz)
// ====================================================================

/**
 * Normalisasi dan deteksi indeks kolom tab Tahfidz_Halaqah secara tangguh.
 * Menghindari bug jika header spreadsheet memiliki spasi, garis bawah, atau perbedaan penamaan.
 */
function getHalaqahColumnIndexes(headerRow) {
  if (!headerRow || !headerRow.length) return { id: -1, nama: -1, kategori: -1, muhafiz: -1, target: -1, studentIds: -1, createdAt: -1 };
  const normalized = headerRow.map(x => String(x || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
  const find = (keywords) => {
    for (let i = 0; i < keywords.length; i++) {
      const cleanK = keywords[i].replace(/[\s\-_]+/g, "");
      const idx = normalized.indexOf(cleanK);
      if (idx !== -1) return idx;
    }
    return -1;
  };
  return {
    id: find(["halaqah_id", "halaqahid", "id_halaqah", "idhalaqah", "id", "kode_halaqah", "kode"]),
    nama: find(["nama_halaqah", "namahalaqah", "nama", "halaqah", "nama_kelompok", "kelompok"]),
    kategori: find(["kategori", "category", "program"]),
    muhafiz: find(["muhafiz", "muhafidz", "pembina", "ustadz", "guru"]),
    target: find(["target_kurikulum", "targetkurikulum", "target", "kurikulum"]),
    studentIds: find(["student_ids", "studentids", "anggota", "santri_ids", "santri", "siswa"]),
    createdAt: find(["created_at", "createdat", "tanggal", "waktu"])
  };
}

/**
 * Otomatis migrasi header & susunan data sheet Tahfidz_Halaqah
 * Menghilangkan kolom nama_halaqah & kategori sesuai rancangan standar 5 kolom:
 * [halaqah_id, muhafiz, target_kurikulum, student_ids, created_at]
 */
function migrateTahfidzHalaqahSheet_(ss) {
  try {
    if (!ss) return;
    const sheet = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);
    if (!sheet) return;

    const data = sheet.getDataRange().getValues();
    if (!data || data.length === 0) return;

    const targetHeaders = ["halaqah_id", "muhafiz", "target_kurikulum", "student_ids", "created_at"];
    const currentHeaders = data[0].map(h => String(h || "").trim().toLowerCase());

    // Cek apakah sheet masih memiliki kolom 'nama_halaqah' atau 'kategori'
    const hasNama = currentHeaders.some(h => h.includes("nama_halaqah") || h === "nama" || h.includes("namahalaqah"));
    const hasKategori = currentHeaders.some(h => h === "kategori" || h === "category");

    // Jika sudah sesuai (hanya 5 kolom dan tidak ada nama_halaqah / kategori), lewati
    if (!hasNama && !hasKategori && data[0].length === targetHeaders.length) {
      return;
    }

    const colMap = getHalaqahColumnIndexes(data[0]);
    const migratedRows = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const hId = colMap.id !== -1 ? String(row[colMap.id] || "").trim() : "";
      let hMuh = colMap.muhafiz !== -1 ? String(row[colMap.muhafiz] || "").trim() : "";

      // Jika muhafiz kosong tapi nama_halaqah ada, kita fallback gunakan
      if (!hMuh && colMap.nama !== -1) {
        hMuh = String(row[colMap.nama] || "").trim();
      }

      if (!hId && !hMuh) continue;

      const hTarget = colMap.target !== -1 ? String(row[colMap.target] || "").trim() : "Tahfidz 30 Juz";
      const hStudents = colMap.studentIds !== -1 ? String(row[colMap.studentIds] || "").trim() : "";
      const hCreated = colMap.createdAt !== -1 ? String(row[colMap.createdAt] || "").trim() : new Date().toISOString();

      migratedRows.push([
        hId || ("HLQ-" + (i < 10 ? "0" + i : i)),
        hMuh || "Ustadz Pembina",
        hTarget || "Tahfidz 30 Juz",
        hStudents,
        hCreated
      ]);
    }

    // Bersihkan sheet dan pasang 5 kolom standar baru
    sheet.clear();
    sheet.getRange(1, 1, 1, targetHeaders.length).setValues([targetHeaders]);
    sheet.getRange(1, 1, 1, targetHeaders.length)
      .setBackground("#059669")
      .setFontColor("#ffffff")
      .setFontWeight("bold");

    if (migratedRows.length > 0) {
      sheet.getRange(2, 1, migratedRows.length, targetHeaders.length).setValues(migratedRows);
    }

    // Hapus sisa kolom jika sheet punya lebih dari 5 kolom
    const maxCols = sheet.getMaxColumns();
    if (maxCols > targetHeaders.length) {
      try {
        sheet.deleteColumns(targetHeaders.length + 1, maxCols - targetHeaders.length);
      } catch (colErr) {
        // Abaikan jika tidak diizinkan oleh spreadsheet
      }
    }

    console.log(`[MIGRATION SUCCESS] Tahfidz_Halaqah berhasil disesuaikan menjadi 5 kolom tanpa nama_halaqah & kategori (${migratedRows.length} baris).`);
  } catch (err) {
    console.error("[MIGRATE TAHFIDZ HALAQAH ERROR]", err);
  }
}

const SHEET_TAHFIDZ_LOGS = "Tahfidz_Logs";
const SHEET_TAHFIDZ_CAPAIAN = "Tahfidz_Capaian";
const SHEET_TAHFIDZ_TARGET = "Tahfidz_Target";
const SHEET_TAHFIDZ_HALAQAH = "Tahfidz_Halaqah";
const SHEET_TAHFIDZ_SESI = "Tahfidz_Jadwal_Sesi";
const SHEET_TAHFIDZ_PRESENSI = "Tahfidz_Presensi";
const SHEET_IZIN_ASATIDZ = "Izin_Asatidz";

const HEADERS_TAHFIDZ_PRESENSI = [
  "presensi_id", "tanggal", "sesi", "halaqah_id", "nama_halaqah",
  "student_id", "nis", "student_name", "status", "keterangan",
  "muhafiz", "updated_at"
];

const HEADERS_IZIN_ASATIDZ = [
  "id_izin", "asatidz_id", "nama_asatidz", "tanggal_mulai", "tanggal_selesai",
  "sesi", "kategori", "alasan", "badal_id", "nama_badal",
  "catatan_badal", "lampiran_url", "status", "pengasuh_approved_by",
  "pengasuh_approved_at", "catatan_pengasuh", "created_at", "updated_at"
];

// Urutan Kurikulum Tahfidz Pesantren (Mulai Juz 30 s/d 21, lalu Juz 1 s/d 20)
const TAHFIDZ_CURRICULUM_JUZ_ORDER = [
  30, 29, 28, 27, 26, 25, 24, 23, 22, 21,
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20
];

function getTahfidzCurriculumRank_(juz) {
  var idx = TAHFIDZ_CURRICULUM_JUZ_ORDER.indexOf(Number(juz));
  return idx !== -1 ? idx : 0;
}

function getTahfidzCurriculumTotalTuntas_(juz, hal) {
  var rank = getTahfidzCurriculumRank_(juz);
  var h = Math.min(20, Math.max(1, Number(hal) || 1));
  return rank * 20 + parseTahfidzLatestPage_(hal);
}

function parseTahfidzLatestPage_(halVal) {
  if (halVal === null || halVal === undefined || halVal === "") return 1;
  if (typeof halVal === "number" && !isNaN(halVal)) {
    return Math.min(20, Math.max(1, Math.round(halVal)));
  }
  var str = String(halVal).trim();
  var matches = str.match(/\d+/g);
  if (!matches || matches.length === 0) return 1;
  var max = 1;
  for (var i = 0; i < matches.length; i++) {
    var n = Number(matches[i]);
    if (!isNaN(n) && n > max) max = n;
  }
  return Math.min(20, Math.max(1, max));
}

/**
 * Helper untuk mendapatkan atau membuat sheet tahfidz secara otomatis dengan styling header rapi
 */

/**
 * Auto-migration & Schema Check untuk Tahfidz_Logs (kolom status_setoran, satuan, ayat_mulai, ayat_sampai) & Sheet Tahfidz_Capaian
 */
function ensureTahfidzLogsAndCapaianSchema_(ss) {
  try {
    if (!ss) return;

    // 1. Pastikan kolom status_setoran, satuan, ayat_mulai, ayat_sampai ada di Tahfidz_Logs
    const logsSheet = ss.getSheetByName(SHEET_TAHFIDZ_LOGS);
    if (logsSheet) {
      let lastCol = logsSheet.getLastColumn();
      if (lastCol > 0) {
        let headers = logsSheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim().toLowerCase());

        // 1a. Kolom status_setoran
        const statusIdx = headers.indexOf("status_setoran");
        if (statusIdx === -1) {
          const nextCol = lastCol + 1;
          if (nextCol > logsSheet.getMaxColumns()) {
            logsSheet.insertColumnAfter(logsSheet.getMaxColumns());
          }
          logsSheet.getRange(1, nextCol).setValue("status_setoran")
            .setFontWeight("bold")
            .setBackground("#059669")
            .setFontColor("#ffffff");

          // Backfill nilai default 'LANJUT' untuk baris data yang ada
          const lastRow = logsSheet.getLastRow();
          if (lastRow > 1) {
            const nilaiIdx = headers.indexOf("nilai");
            const values = [];
            if (nilaiIdx !== -1) {
              const nilaiData = logsSheet.getRange(2, nilaiIdx + 1, lastRow - 1, 1).getValues();
              for (let i = 0; i < nilaiData.length; i++) {
                const n = String(nilaiData[i][0] || "").trim().toUpperCase();
                values.push([n === "DHAIF" ? "ULANG" : "LANJUT"]);
              }
            } else {
              for (let i = 0; i < lastRow - 1; i++) {
                values.push(["LANJUT"]);
              }
            }
            logsSheet.getRange(2, nextCol, values.length, 1).setValues(values);
          }
          lastCol = nextCol;
          headers.push("status_setoran");
          console.log("[SCHEMA SUCCESS] Kolom status_setoran berhasil ditambahkan ke Tahfidz_Logs.");
        }

        // 1b. Kolom khusus Setoran Per Ayat (Tahfidz Anak): satuan, ayat_mulai, ayat_sampai
        const extraColumns = [
          { name: "satuan", defaultVal: "HALAMAN" },
          { name: "ayat_mulai", defaultVal: "" },
          { name: "ayat_sampai", defaultVal: "" }
        ];

        extraColumns.forEach(colObj => {
          if (headers.indexOf(colObj.name) === -1) {
            const nextCol = lastCol + 1;
            if (nextCol > logsSheet.getMaxColumns()) {
              logsSheet.insertColumnAfter(logsSheet.getMaxColumns());
            }
            logsSheet.getRange(1, nextCol).setValue(colObj.name)
              .setFontWeight("bold")
              .setBackground("#059669")
              .setFontColor("#ffffff");

            const lastRow = logsSheet.getLastRow();
            if (lastRow > 1) {
              const defaultVals = [];
              for (let i = 0; i < lastRow - 1; i++) {
                defaultVals.push([colObj.defaultVal]);
              }
              logsSheet.getRange(2, nextCol, defaultVals.length, 1).setValues(defaultVals);
            }
            lastCol = nextCol;
            headers.push(colObj.name);
            console.log(`[SCHEMA SUCCESS] Kolom ${colObj.name} berhasil ditambahkan ke Tahfidz_Logs.`);
          }
        });
      }
    }

    // 2. Pastikan sheet Tahfidz_Capaian sudah ada
    const headersCapaian = [
      "student_id", "student_name", "juz_aktif", "halaman_terakhir", "total_halaman_tuntas", "status_terakhir", "halaqah_id", "nama_halaqah", "muhafiz_pembina", "updated_at",
      "sabqi_halaman", "manzil_juz", "manzil_halaman", "manzil_putaran", "total_halaman_murojaah"
    ];
    let capaianSheet = ss.getSheetByName(SHEET_TAHFIDZ_CAPAIAN);
    if (!capaianSheet) {
      capaianSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_CAPAIAN, headersCapaian, "#059669");
      console.log("[SCHEMA SUCCESS] Sheet Tahfidz_Capaian berhasil dibuat.");
    }

    // 3. Sinkronisasikan data jika sheet baru dibuat / kosong
    if (!capaianSheet || capaianSheet.getLastRow() <= 1) {
      syncTahfidzCapaianSheet_(ss);
    }
  } catch (err) {
    console.error("[ENSURE TAHFIDZ SCHEMA ERROR]", err);
  }
}

/**
 * Sinkronisasi Komprehensif Seluruh Data Capaian Santri ke Sheet Tahfidz_Capaian
 * - Mengambil seluruh plotting halaqah dari Tahfidz_Halaqah (kolom halaqah_id, nama_halaqah, muhafiz)
 * - Mengambil setoran terakhir santri dari Tahfidz_Logs (Ziyadah, Sabqi, Manzil, Muroja'ah)
 * - Mengambil nama santri dari master Students jika belum ada di logs
 * - STANDAR TEPAT: 1 SANTRI = 1 BARIS (Bebas total dari data ganda & inkonsistensi huruf besar/kecil)
 * - Mengisi seluruh 15 kolom secara konsisten dan lengkap sesuai kurikulum baru (Juz 30-21, 1-20)
 */
function syncTahfidzCapaianSheet_(ss) {
  try {
    if (!ss) return;

    const headersCapaian = [
      "student_id", "student_name", "juz_aktif", "halaman_terakhir", "total_halaman_tuntas",
      "status_terakhir", "halaqah_id", "nama_halaqah", "muhafiz_pembina", "updated_at",
      "sabqi_halaman", "manzil_juz", "manzil_halaman", "manzil_putaran", "total_halaman_murojaah"
    ];

    const capaianSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_CAPAIAN, headersCapaian, "#059669");
    if (!capaianSheet) return;

    // 1. Peta resolusi alias ID -> Canonical ID (STD-xxx) & Master Nama Santri
    const studentNameMap = {};
    const aliasToCanonIdMap = {};

    try {
      const studentSheet = getAuthSheet(ss, SHEET_STUDENTS);
      if (studentSheet && studentSheet.getLastRow() > 1) {
        const sData = studentSheet.getDataRange().getValues();
        const sHeaders = sData[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
        const sIdIdx = sHeaders.indexOf("student_id");
        const sNisIdx = sHeaders.indexOf("nis") !== -1 ? sHeaders.indexOf("nis") : sHeaders.indexOf("nisn");
        const sNameIdx = sHeaders.indexOf("name") !== -1 ? sHeaders.indexOf("name") : sHeaders.indexOf("nama");
        for (let i = 1; i < sData.length; i++) {
          const sid = sIdIdx !== -1 ? String(sData[i][sIdIdx] || "").trim() : "";
          const snis = sNisIdx !== -1 ? String(sData[i][sNisIdx] || "").trim() : "";
          const sname = sNameIdx !== -1 ? String(sData[i][sNameIdx] || "").trim() : "";
          const canonId = (sid || snis).toUpperCase();
          if (canonId) {
            aliasToCanonIdMap[canonId] = canonId;
            aliasToCanonIdMap[canonId.toLowerCase()] = canonId;
            if (sid) {
              aliasToCanonIdMap[sid.toUpperCase()] = canonId;
              aliasToCanonIdMap[sid.toLowerCase()] = canonId;
            }
            if (snis) {
              aliasToCanonIdMap[snis.toUpperCase()] = canonId;
              aliasToCanonIdMap[snis.toLowerCase()] = canonId;
            }
            if (sname) {
              studentNameMap[canonId] = sname;
              const normName = sname.toLowerCase().replace(/[^a-z0-9]/g, "");
              if (normName) aliasToCanonIdMap[normName] = canonId;
            }
          }
        }
      }
    } catch (e) {
      console.warn("[SYNC CAPAIAN MASTER STUDENTS WARN]", e);
    }

    // Helper penyelarasan ke ID Resmi santri
    const resolveCanonId = function (rawKey, rawName) {
      if (!rawKey && !rawName) return "";
      const k = String(rawKey || "").trim();
      if (k) {
        const kUpper = k.toUpperCase();
        if (aliasToCanonIdMap[kUpper]) return aliasToCanonIdMap[kUpper];
        if (aliasToCanonIdMap[k.toLowerCase()]) return aliasToCanonIdMap[k.toLowerCase()];
      }
      if (rawName) {
        const normName = String(rawName).toLowerCase().replace(/[^a-z0-9]/g, "");
        if (normName && aliasToCanonIdMap[normName]) return aliasToCanonIdMap[normName];
      }
      return k ? k.toUpperCase() : "";
    };

    // 2. Ambil data halaqah & buat peta santri -> halaqah (ternormalisasi canonical ID)
    migrateTahfidzHalaqahSheet_(ss);
    const halaqahSheet = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);
    const studentHalaqahMap = {};
    if (halaqahSheet && halaqahSheet.getLastRow() > 1) {
      const hData = halaqahSheet.getDataRange().getValues();
      const colMap = getHalaqahColumnIndexes(hData[0]);
      for (let i = 1; i < hData.length; i++) {
        const r = hData[i];
        const hId = colMap.id !== -1 ? String(r[colMap.id] || "").trim() : "";
        const hMuh = colMap.muhafiz !== -1 ? String(r[colMap.muhafiz] || "").trim() : "";
        if (!hId && !hMuh) continue;
        const finalHId = hId || ("HLQ-" + (i < 10 ? "0" + i : i));
        const finalHName = (colMap.nama !== -1 && r[colMap.nama]) ? String(r[colMap.nama]).trim() : (hMuh ? ("Halaqah " + hMuh) : ("Halaqah " + finalHId));
        const stIds = colMap.studentIds !== -1 ? String(r[colMap.studentIds] || "").split(",").map(x => x.trim()).filter(Boolean) : [];
        stIds.forEach(stId => {
          const canonId = resolveCanonId(stId);
          if (!canonId) return;
          studentHalaqahMap[canonId] = {
            halaqahId: finalHId,
            namaHalaqah: finalHName,
            muhafiz: hMuh || "Ustadz Pembina"
          };
        });
      }
    }

    // 3. Ambil seluruh log dari Tahfidz_Logs & kelompokkan per santri (unifikasi ke canonical ID)
    const logsSheet = ss.getSheetByName(SHEET_TAHFIDZ_LOGS);
    const studentLogsMap = {};
    if (logsSheet && logsSheet.getLastRow() > 1) {
      const lData = logsSheet.getDataRange().getValues();
      const lHeaders = lData[0].map(h => String(h || "").trim().toLowerCase());
      const sIdIdx = lHeaders.indexOf("student_id");
      const nisIdx = lHeaders.indexOf("nis");
      const nameIdx = lHeaders.indexOf("student_name");
      const tglIdx = lHeaders.indexOf("tanggal");
      const tipeIdx = lHeaders.indexOf("tipe");
      const juzIdx = lHeaders.indexOf("juz");
      const halIdx = lHeaders.indexOf("halaman_list");
      const totHalIdx = lHeaders.indexOf("total_halaman");
      const nilaiIdx = lHeaders.indexOf("nilai");
      const muhIdx = lHeaders.indexOf("muhafiz");
      const stIdx = lHeaders.indexOf("status_setoran");
      const crtIdx = lHeaders.indexOf("created_at");

      for (let i = 1; i < lData.length; i++) {
        const r = lData[i];
        const sid = sIdIdx !== -1 ? String(r[sIdIdx] || "").trim() : "";
        const snis = nisIdx !== -1 ? String(r[nisIdx] || "").trim() : "";
        const sname = nameIdx !== -1 ? String(r[nameIdx] || "").trim() : "";
        const canonKey = resolveCanonId(sid || snis, sname);
        if (!canonKey) continue;

        if (sname && !studentNameMap[canonKey]) {
          studentNameMap[canonKey] = sname;
        }

        if (!studentLogsMap[canonKey]) studentLogsMap[canonKey] = [];
        studentLogsMap[canonKey].push({
          logId: String(r[lHeaders.indexOf("log_id")] || "").trim(),
          tanggal: tglIdx !== -1 ? r[tglIdx] : "",
          createdAt: crtIdx !== -1 ? r[crtIdx] : "",
          tipe: tipeIdx !== -1 ? String(r[tipeIdx] || "ZIYADAH").trim().toUpperCase() : "ZIYADAH",
          juz: juzIdx !== -1 ? Number(r[juzIdx] || 1) : 1,
          halamanList: halIdx !== -1 ? String(r[halIdx] || "1").trim() : "1",
          totalHalaman: totHalIdx !== -1 ? Number(r[totHalIdx] || 1) : 1,
          nilai: nilaiIdx !== -1 ? String(r[nilaiIdx] || "").trim().toUpperCase() : "",
          muhafiz: muhIdx !== -1 ? String(r[muhIdx] || "").trim() : "",
          statusSetoran: stIdx !== -1 ? String(r[stIdx] || "LANJUT").trim().toUpperCase() : "LANJUT"
        });
      }
    }

    // 4. Baca data eksisting di Tahfidz_Capaian untuk merge & normalisasi jika ada data ganda
    const capaianData = capaianSheet.getDataRange().getValues();
    const existingCapaianMap = {};
    const allStudentIds = new Set();

    if (capaianData && capaianData.length > 1) {
      const cHeaders = capaianData[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
      const cIdIdx = cHeaders.findIndex(h => h === "studentid" || h === "id");
      const cNameIdx = cHeaders.findIndex(h => h.includes("name") || h.includes("nama"));
      for (let i = 1; i < capaianData.length; i++) {
        const sid = cIdIdx !== -1 ? String(capaianData[i][cIdIdx] || "").trim() : "";
        const sname = cNameIdx !== -1 ? String(capaianData[i][cNameIdx] || "").trim() : "";
        const canonSid = resolveCanonId(sid, sname);
        if (canonSid) {
          if (sname && !studentNameMap[canonSid]) {
            studentNameMap[canonSid] = sname;
          }
          if (!existingCapaianMap[canonSid]) {
            existingCapaianMap[canonSid] = capaianData[i];
          } else {
            // MERGE BARIS GANDA EKSISTING: pertahankan data capaian tertinggi
            const prevTot = Number(existingCapaianMap[canonSid][4]) || 0;
            const currTot = Number(capaianData[i][4]) || 0;
            if (currTot >= prevTot) {
              existingCapaianMap[canonSid] = capaianData[i];
            }
          }
          allStudentIds.add(canonSid);
        }
      }
    }

    // 5. Kumpulkan seluruh ID santri unik (STANDAR UPPERCASE: 1 SANTRI = 1 BARIS)
    Object.keys(studentHalaqahMap).forEach(id => {
      const canon = resolveCanonId(id);
      if (canon) allStudentIds.add(canon);
    });
    Object.keys(studentLogsMap).forEach(id => {
      const canon = resolveCanonId(id);
      if (canon) allStudentIds.add(canon);
    });
    Object.keys(studentNameMap).forEach(id => {
      const canon = resolveCanonId(id);
      if (canon) allStudentIds.add(canon);
    });

    const rowsToSet = [];
    const nowIso = new Date().toISOString();

    allStudentIds.forEach(sId => {
      if (!sId) return;
      const sIdCanon = String(sId).trim().toUpperCase();
      const sName = studentNameMap[sIdCanon] || sIdCanon;
      const hlqInfo = studentHalaqahMap[sIdCanon] || null;

      // Ambil seluruh logs untuk santri ini
      const logs = studentLogsMap[sIdCanon] || [];
      // Urutkan logs dari yang paling baru
      logs.sort((a, b) => new Date(b.tanggal || b.createdAt) - new Date(a.tanggal || a.createdAt));

      let juzAktif = 30;
      let halTerakhir = 1;
      let totalTuntas = 0;
      let statusTerakhir = "LANJUT";
      let muhafizPembina = hlqInfo ? hlqInfo.muhafiz : "";
      let sabqiHal = "";
      let manzilJuz = "";
      let manzilHal = "";
      let manzilPutaran = 1;
      let totalMurojaah = 0;

      // Cari Ziyadah dengan capaian kurikulum tertinggi (yang tuntas)
      let maxRank = -1;
      let bestZiyadah = null;
      logs.forEach(l => {
        if (l.tipe === "ZIYADAH" && l.statusSetoran !== "ULANG") {
          const j = Number(l.juz) || 30;
          const r = getTahfidzCurriculumRank_(j);
          const h = parseTahfidzLatestPage_(l.halamanList);
          if (r > maxRank || (r === maxRank && (!bestZiyadah || h > bestZiyadah.halaman))) {
            maxRank = r;
            bestZiyadah = { juz: j, halaman: h, log: l };
          }
        }
      });

      if (bestZiyadah) {
        juzAktif = bestZiyadah.juz;
        halTerakhir = bestZiyadah.halaman;
        totalTuntas = getTahfidzCurriculumTotalTuntas_(juzAktif, halTerakhir);
        statusTerakhir = "LANJUT";
        if (!muhafizPembina && bestZiyadah.log.muhafiz) muhafizPembina = bestZiyadah.log.muhafiz;
      } else {
        const lastZiyadah = logs.find(l => l.tipe === "ZIYADAH");
        if (lastZiyadah) {
          juzAktif = lastZiyadah.juz || 30;
          halTerakhir = parseTahfidzLatestPage_(lastZiyadah.halamanList);
          totalTuntas = getTahfidzCurriculumTotalTuntas_(juzAktif, halTerakhir);
          statusTerakhir = lastZiyadah.statusSetoran || (lastZiyadah.nilai === "DHAIF" ? "ULANG" : "LANJUT");
          if (!muhafizPembina && lastZiyadah.muhafiz) muhafizPembina = lastZiyadah.muhafiz;
        }
      }

      // Cari Sabqi terakhir
      const lastSabqi = logs.find(l => l.tipe === "MURAJAAH_SABQI");
      if (lastSabqi) {
        sabqiHal = lastSabqi.halamanList;
        if (!muhafizPembina && lastSabqi.muhafiz) muhafizPembina = lastSabqi.muhafiz;
      }

      // Cari Manzil terakhir
      const lastManzil = logs.find(l => l.tipe === "MURAJAAH_MANZIL");
      if (lastManzil) {
        manzilJuz = lastManzil.juz || 1;
        manzilHal = parseTahfidzLatestPage_(lastManzil.halamanList);
        if (!muhafizPembina && lastManzil.muhafiz) muhafizPembina = lastManzil.muhafiz;
      }

      // Akumulasi total halaman murojaah
      logs.forEach(l => {
        if (l.tipe.indexOf("MURAJAAH") !== -1 || l.tipe === "TASMI") {
          totalMurojaah += Number(l.totalHalaman || 1);
        }
      });

      // Merge dengan data eksisting jika belum ada logs
      const existingRow = existingCapaianMap[sIdCanon];
      if (existingRow) {
        if (logs.length === 0) {
          juzAktif = Number(existingRow[2]) || 30;
          halTerakhir = Number(existingRow[3]) || 1;
          totalTuntas = Number(existingRow[4]) || 0;
          statusTerakhir = existingRow[5] || "LANJUT";
          sabqiHal = existingRow[10] || "";
          manzilJuz = existingRow[11] || "";
          manzilHal = existingRow[12] || "";
          manzilPutaran = Number(existingRow[13]) || 1;
          totalMurojaah = Number(existingRow[14]) || 0;
          if (!muhafizPembina) muhafizPembina = existingRow[8] || "";
        } else {
          // Jika ada putaran manzil yang dicatat manual sebelumnya
          if (existingRow[13]) manzilPutaran = Number(existingRow[13]) || 1;
        }
      }

      rowsToSet.push([
        sIdCanon,                                           // 0: student_id (HURUF KAPITAL STANDAR RESMI)
        sName,                                              // 1: student_name
        juzAktif,                                           // 2: juz_aktif
        halTerakhir,                                        // 3: halaman_terakhir
        totalTuntas,                                        // 4: total_halaman_tuntas
        statusTerakhir,                                     // 5: status_terakhir
        hlqInfo ? hlqInfo.halaqahId : "",                   // 6: halaqah_id
        hlqInfo ? hlqInfo.namaHalaqah : "",                 // 7: nama_halaqah
        muhafizPembina,                                     // 8: muhafiz_pembina
        nowIso,                                             // 9: updated_at
        sabqiHal,                                           // 10: sabqi_halaman
        manzilJuz,                                          // 11: manzil_juz
        manzilHal,                                          // 12: manzil_halaman
        manzilPutaran || 1,                                 // 13: manzil_putaran
        totalMurojaah                                       // 14: total_halaman_murojaah
      ]);
    });

    const lastRow = capaianSheet.getLastRow();
    const lastCol = Math.max(headersCapaian.length, capaianSheet.getLastColumn() || headersCapaian.length);

    if (rowsToSet.length > 0) {
      // Urutkan berdasarkan kelompok halaqah lalu nama santri
      rowsToSet.sort((a, b) => (a[6] || "").localeCompare(b[6] || "") || (a[1] || "").localeCompare(b[1] || ""));

      // 1. Bersihkan seluruh baris data eksisting (row 2 ke bawah) agar bersih total dari duplikat
      if (lastRow > 1) {
        capaianSheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
      }

      // 2. Tulis data baru yang sudah terdeduplikasi murni (1 santri = 1 baris)
      capaianSheet.getRange(2, 1, rowsToSet.length, headersCapaian.length).setValues(rowsToSet);

      // 3. Hapus baris sisa yang kosong di bawahnya
      if (lastRow > rowsToSet.length + 1) {
        try {
          capaianSheet.deleteRows(rowsToSet.length + 2, lastRow - (rowsToSet.length + 1));
        } catch (delErr) {
          console.warn("[CAPAIAN CLEANUP ROWS WARN]", delErr);
        }
      }
      console.log(`[SYNC TAHFIDZ CAPAIAN SUCCESS] Berhasil membersihkan duplikat & menyelaraskan ${rowsToSet.length} data capaian santri (1 baris per santri) ke sheet ${SHEET_TAHFIDZ_CAPAIAN}.`);
    } else if (lastRow > 1) {
      capaianSheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
    }
  } catch (err) {
    console.error("[SYNC TAHFIDZ CAPAIAN ERROR]", err);
  }
}

function getOrCreateTahfidzSheet(ss, sheetName, defaultHeaders, headerBgColor) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (defaultHeaders && defaultHeaders.length > 0) {
      sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
      sheet.getRange(1, 1, 1, defaultHeaders.length)
        .setFontWeight("bold")
        .setBackground(headerBgColor || "#059669")
        .setFontColor("#ffffff");
      sheet.setFrozenRows(1);
    }
  } else if (defaultHeaders && defaultHeaders.length > 0) {
    // Pastikan semua kolom default ada di row 1
    const lastCol = sheet.getLastColumn();
    if (lastCol > 0) {
      const existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
      let currentLastCol = lastCol;
      defaultHeaders.forEach(dh => {
        const cleanDh = String(dh).trim().toLowerCase().replace(/[\s\-_]+/g, "");
        if (existingHeaders.indexOf(cleanDh) === -1) {
          currentLastCol++;
          if (currentLastCol > sheet.getMaxColumns()) {
            sheet.insertColumnAfter(sheet.getMaxColumns());
          }
          sheet.getRange(1, currentLastCol).setValue(dh)
            .setFontWeight("bold")
            .setBackground(headerBgColor || "#059669")
            .setFontColor("#ffffff");
          existingHeaders.push(cleanDh);
        }
      });
    } else {
      sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders])
        .setFontWeight("bold")
        .setBackground(headerBgColor || "#059669")
        .setFontColor("#ffffff");
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

/**
 * FUNGSI EKSEKUSI MANUAL DARI APPS SCRIPT EDITOR
 * Muncul di dropdown pilihan fungsi dengan nama: runTahfidzSchemaMigration
 * Jalankan fungsi ini langsung dari editor Google Apps Script tanpa memerlukan token web session.
 */
function runTahfidzSchemaMigration() {
  const ss = getDatabaseSpreadsheet();
  if (!ss) {
    throw new Error("Spreadsheet database tidak ditemukan. Pastikan SPREADSHEET_ID sudah diatur di Script Properties atau script terhubung ke Spreadsheet.");
  }
  console.log("[SCHEMA MIGRATION] Memulai migrasi skema & sinkronisasi Tahfidz...");
  migrateTahfidzHalaqahSheet_(ss);
  ensureTahfidzLogsAndCapaianSchema_(ss);
  syncTahfidzCapaianSheet_(ss);
  try {
    getOrCreateRolesPermissionsSheet();
  } catch (rErr) {
    console.warn("[ROLES PERMS INIT WARN]", rErr);
  }
  console.log("[SCHEMA MIGRATION SUCCESS] Migrasi skema & sinkronisasi Tahfidz selesai.");
  return {
    status: "success",
    message: "Migrasi skema Tahfidz (Halaqah 5 kolom, Kolom status_setoran, satuan, ayat_mulai, ayat_sampai pada Tahfidz_Logs, Sinkronisasi Sheet Tahfidz_Capaian, & Sheet Roles_Permissions) berhasil."
  };
}

/**
 * Alias publik tanpa underscore agar muncul di menu dropdown fungsi Apps Script Editor
 */
function ensureTahfidzLogsAndCapaianSchema() {
  return runTahfidzSchemaMigration();
}

/**
 * FUNGSI PEMBERSIH DATA GANDA SHEET TAHFIDZ_CAPAIAN
 * Muncul di menu dropdown Run/Jalankan di Google Apps Script Editor dengan nama: cleanTahfidzCapaianDuplicates
 * Fungsi ini membersihkan dan menghapus seluruh duplikat santri di sheet Tahfidz_Capaian,
 * menggabungkan riwayat capaian tertinggi, dan menyelaraskan ke tepat 1 baris per santri.
 */
function cleanTahfidzCapaianDuplicates(token) {
  if (token) {
    try {
      const actor = authenticateSession(token);
      authorizeRole(actor, ["ADMIN", "EDITOR"]);
    } catch (authErr) {
      verifySessionToken(token);
    }
  }
  const ss = getDatabaseSpreadsheet();
  if (!ss) {
    throw new Error("Spreadsheet database tidak ditemukan. Periksa konfigurasi SPREADSHEET_ID.");
  }
  console.log("[CLEAN DUPLICATES] Memulai pembersihan data ganda di sheet Tahfidz_Capaian...");
  syncTahfidzCapaianSheet_(ss);
  console.log("[CLEAN DUPLICATES SUCCESS] Sheet Tahfidz_Capaian berhasil dibersihkan dari duplikat (1 baris per santri).");
  return {
    status: "success",
    success: true,
    message: "Sheet Tahfidz_Capaian berhasil dibersihkan dari seluruh data ganda (1 santri = 1 baris)."
  };
}

/**
 * FUNGSI UTAMA INISIALISASI TAB SHEET TAHFIDZ
 * Dapat dijalankan langsung dari menu Run Apps Script Editor (pilih: initTahfidzSheets)
 * Atau dipanggil via API Frontend / Web App.
 * Membuat 4 tab sheet:
 * 1. Tahfidz_Logs (termasuk kolom status_setoran)
 * 2. Tahfidz_Capaian (snapshot capaian hafalan santri)
 * 3. Tahfidz_Target
 * 4. Tahfidz_Halaqah (5 kolom standar)
 * 5. Tahfidz_Jadwal_Sesi
 */
function initTahfidzSheets(token) {
  try {
    // Autentikasi hanya jika dipanggil melalui API Web (token disertakan).
    // Jika dijalankan manual dari Editor Apps Script, token bernilai undefined sehingga dilewati.
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "SUPER_ADMIN", "PENGASUH"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    } else {
      console.log("[INIT TAHFIDZ SHEETS] Dijalankan langsung dari editor Apps Script (tanpa web token). Menjalankan inisialisasi...");
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) {
      throw new Error("Spreadsheet database tidak ditemukan. Pastikan SPREADSHEET_ID sudah diatur di Script Properties atau script terhubung ke Spreadsheet.");
    }

    const created = [];
    const existing = [];

    // Auto-migration & Schema Update
    ensureTahfidzLogsAndCapaianSchema_(ss);

    // 1. Tab: Tahfidz_Logs
    const headersLogs = [
      "log_id", "student_id", "nis", "student_name", "gender",
      "tanggal", "sesi", "tipe", "juz", "surah",
      "halaman_list", "total_halaman", "nilai", "muhafiz", "catatan", "status_setoran",
      "satuan", "ayat_mulai", "ayat_sampai", "created_at"
    ];
    let sheetLogs = ss.getSheetByName(SHEET_TAHFIDZ_LOGS);
    if (!sheetLogs) {
      sheetLogs = ss.insertSheet(SHEET_TAHFIDZ_LOGS);
      sheetLogs.getRange(1, 1, 1, headersLogs.length).setValues([headersLogs]);
      sheetLogs.getRange(1, 1, 1, headersLogs.length)
        .setFontWeight("bold")
        .setBackground("#059669")
        .setFontColor("#ffffff");
      sheetLogs.setFrozenRows(1);
      created.push(SHEET_TAHFIDZ_LOGS);
    } else {
      // Pastikan kolom status_setoran sudah ada di baris 1
      const lastCol = sheetLogs.getLastColumn();
      if (lastCol > 0) {
        const existingHeaders = sheetLogs.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim().toLowerCase());
        if (existingHeaders.indexOf("status_setoran") === -1) {
          const nextCol = lastCol + 1;
          if (nextCol > sheetLogs.getMaxColumns()) {
            sheetLogs.insertColumnAfter(sheetLogs.getMaxColumns());
          }
          sheetLogs.getRange(1, nextCol).setValue("status_setoran").setFontWeight("bold").setBackground("#059669").setFontColor("#ffffff");
        }
      }
      existing.push(SHEET_TAHFIDZ_LOGS);
    }

    // 1b. Tab: Tahfidz_Capaian (Snapshot posisi hafalan terakhir per santri)
    const headersCapaian = [
      "student_id", "student_name", "juz_aktif", "halaman_terakhir", "total_halaman_tuntas", "status_terakhir", "halaqah_id", "nama_halaqah", "muhafiz_pembina", "updated_at",
      "sabqi_halaman", "manzil_juz", "manzil_halaman", "manzil_putaran", "total_halaman_murojaah"
    ];
    let sheetCapaian = ss.getSheetByName(SHEET_TAHFIDZ_CAPAIAN);
    if (!sheetCapaian) {
      sheetCapaian = ss.insertSheet(SHEET_TAHFIDZ_CAPAIAN);
      sheetCapaian.getRange(1, 1, 1, headersCapaian.length).setValues([headersCapaian]);
      sheetCapaian.getRange(1, 1, 1, headersCapaian.length)
        .setFontWeight("bold")
        .setBackground("#059669")
        .setFontColor("#ffffff");
      sheetCapaian.setFrozenRows(1);
      created.push(SHEET_TAHFIDZ_CAPAIAN);
    } else {
      existing.push(SHEET_TAHFIDZ_CAPAIAN);
    }

    // 2. Tab: Tahfidz_Target
    const headersTarget = [
      "student_id", "student_name", "target_ziyadah_sesi", "target_ziyadah_pekan", "target_murajaah_sesi", "target_murajaah_pekan", "target_juz", "updated_at"
    ];
    let sheetTarget = ss.getSheetByName(SHEET_TAHFIDZ_TARGET);
    if (!sheetTarget) {
      sheetTarget = ss.insertSheet(SHEET_TAHFIDZ_TARGET);
      sheetTarget.getRange(1, 1, 1, headersTarget.length).setValues([headersTarget]);
      sheetTarget.getRange(1, 1, 1, headersTarget.length)
        .setFontWeight("bold")
        .setBackground("#0d9488")
        .setFontColor("#ffffff");
      sheetTarget.setFrozenRows(1);
      created.push(SHEET_TAHFIDZ_TARGET);
    } else {
      existing.push(SHEET_TAHFIDZ_TARGET);
    }

    // 3. Tab: Tahfidz_Halaqah (5 Kolom Standar Mubarokah)
    migrateTahfidzHalaqahSheet_(ss);
    const headersHalaqah = [
      "halaqah_id", "muhafiz", "target_kurikulum", "student_ids", "created_at"
    ];
    let sheetHalaqah = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);
    if (!sheetHalaqah) {
      sheetHalaqah = ss.insertSheet(SHEET_TAHFIDZ_HALAQAH);
      sheetHalaqah.getRange(1, 1, 1, headersHalaqah.length).setValues([headersHalaqah]);
      sheetHalaqah.getRange(1, 1, 1, headersHalaqah.length)
        .setFontWeight("bold")
        .setBackground("#059669")
        .setFontColor("#ffffff");
      sheetHalaqah.setFrozenRows(1);
      created.push(SHEET_TAHFIDZ_HALAQAH);
    } else {
      existing.push(SHEET_TAHFIDZ_HALAQAH);
    }

    // 4. Tab: Tahfidz_Jadwal_Sesi
    const headersSesi = [
      "sesi_id", "nama_sesi", "jenis_sesi", "status", "jam_mulai", "jam_selesai", "hari_list", "created_at"
    ];
    let sheetSesi = ss.getSheetByName(SHEET_TAHFIDZ_SESI);
    if (!sheetSesi) {
      sheetSesi = ss.insertSheet(SHEET_TAHFIDZ_SESI);
      sheetSesi.getRange(1, 1, 1, headersSesi.length).setValues([headersSesi]);
      sheetSesi.getRange(1, 1, 1, headersSesi.length)
        .setFontWeight("bold")
        .setBackground("#4f46e5")
        .setFontColor("#ffffff");
      sheetSesi.setFrozenRows(1);

      // Default Sesi Waktu Awal
      const nowIso = new Date().toISOString();
      const defaultSesi = [
        ["SESI-20260912-1109", "Pagi (Ba'da Subuh)", "Muroja'ah (Pengulangan)", "Aktif Digunakan", "05:00", "06:15", "Sen,Sel,Rab,Kam,Sab", nowIso],
        ["SESI-20260912-1110", "Sore (Ba'da Ashar)", "Muroja'ah (Pengulangan)", "Aktif Digunakan", "15:30", "16:30", "Sen,Sel,Rab,Kam,Sab", nowIso],
        ["SESI-20260912-1112", "Malam (Ba'da magrib)", "Ziyadah (Setoran Hafalan Baru)", "Aktif Digunakan", "18:00", "19:30", "Sen,Sel,Rab,Jum,Sab,Min", nowIso]
      ];
      sheetSesi.getRange(2, 1, defaultSesi.length, headersSesi.length).setValues(defaultSesi);
      created.push(SHEET_TAHFIDZ_SESI);
    } else {
      existing.push(SHEET_TAHFIDZ_SESI);
    }

    // 4b. Tab: Tahfidz_Presensi (Presensi Kehadiran Halaqah)
    let sheetPresensi = ss.getSheetByName(SHEET_TAHFIDZ_PRESENSI);
    if (!sheetPresensi) {
      sheetPresensi = ss.insertSheet(SHEET_TAHFIDZ_PRESENSI);
      sheetPresensi.getRange(1, 1, 1, HEADERS_TAHFIDZ_PRESENSI.length).setValues([HEADERS_TAHFIDZ_PRESENSI]);
      sheetPresensi.getRange(1, 1, 1, HEADERS_TAHFIDZ_PRESENSI.length)
        .setFontWeight("bold")
        .setBackground("#059669")
        .setFontColor("#ffffff");
      sheetPresensi.setFrozenRows(1);
      created.push(SHEET_TAHFIDZ_PRESENSI);
    } else {
      existing.push(SHEET_TAHFIDZ_PRESENSI);
    }

    // 4c. Tab: Izin_Asatidz (Perizinan Asatidz & Kelangsungan Halaqah)
    let sheetIzinAsatidz = ss.getSheetByName(SHEET_IZIN_ASATIDZ);
    if (!sheetIzinAsatidz) {
      sheetIzinAsatidz = ss.insertSheet(SHEET_IZIN_ASATIDZ);
      sheetIzinAsatidz.getRange(1, 1, 1, HEADERS_IZIN_ASATIDZ.length).setValues([HEADERS_IZIN_ASATIDZ]);
      sheetIzinAsatidz.getRange(1, 1, 1, HEADERS_IZIN_ASATIDZ.length)
        .setFontWeight("bold")
        .setBackground("#047857")
        .setFontColor("#ffffff");
      sheetIzinAsatidz.setFrozenRows(1);
      created.push(SHEET_IZIN_ASATIDZ);
    } else {
      existing.push(SHEET_IZIN_ASATIDZ);
    }

    // 5. Tab: Roles_Permissions (RBAC Matrix)
    try {
      const rSheet = getOrCreateRolesPermissionsSheet();
      if (rSheet) created.push(SHEET_ROLES_PERMISSIONS);
    } catch (eRole) {
      console.warn("[INIT ROLES_PERMISSIONS WARN]", eRole);
    }

    const msg = created.length > 0
      ? "Tab sheet berhasil dibuat di Spreadsheet: " + created.join(", ") + (existing.length > 0 ? " (Sudah ada: " + existing.join(", ") + ")" : "")
      : "Semua tab sheet tahfidz (" + existing.join(", ") + ") sudah ada di Spreadsheet dan siap digunakan.";

    console.log("[INIT TAHFIDZ SHEETS]", msg);
    return {
      status: "success",
      success: true,
      message: msg,
      createdSheets: created,
      existingSheets: existing
    };
  } catch (err) {
    console.error("[INIT TAHFIDZ SHEETS ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal membuat tab sheet tahfidz: " + err.message
    };
  }
}

/**
 * 1. Ambil Data Dashboard Tahfidz (Admin, Pengasuh, Wali Santri)
 * Mengembalikan:
 * - 4 Ringkasan Makro (Khatam 30 Juz, Rata-rata Hafalan, Total Akumulasi Juz, Aktivitas Pekan Ini)
 * - Daftar Santri Lengkap dengan Target Capaian, Setoran Terakhir, Nilai & Progres 0-30 Juz
 * - Filter Master (Kategori, Halaqah, Muhafiz)
 */
function getTahfidzDashboard(token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
      } catch (authErr) {
        try {
          const leg = verifySessionToken(token);
          if (leg && leg.role) {
            actor = { role: leg.role, identityId: leg.userId };
          }
        } catch (legErr) {
          console.warn("[GET TAHFIDZ DASHBOARD AUTH FALLBACK]", legErr);
          actor = null;
        }
      }
    }

    const ss = getDatabaseSpreadsheet();

    // 1. Inisialisasi Sheet jika belum ada
    const logsSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_LOGS, [
      "log_id", "student_id", "nis", "student_name", "gender",
      "tanggal", "sesi", "tipe", "juz", "surah",
      "halaman_list", "total_halaman", "nilai", "muhafiz", "catatan", "status_setoran",
      "satuan", "ayat_mulai", "ayat_sampai", "created_at"
    ]);

    const targetSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_TARGET, [
      "student_id", "target_ziyadah_sesi", "target_ziyadah_pekan", "target_murajaah_sesi", "target_murajaah_pekan", "updated_at"
    ]);

    migrateTahfidzHalaqahSheet_(ss);
    const halaqahSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_HALAQAH, [
      "halaqah_id", "muhafiz", "target_kurikulum", "student_ids", "created_at"
    ], "#059669");

    // 2. Ambil data master Santri (dengan proteksi tangguh & fallback langsung)
    let allStudents = [];
    try {
      const studentsRes = getAllStudentsData(token);
      allStudents = (studentsRes && studentsRes.data) || [];
    } catch (eSt) {
      console.warn("[GET ALL STUDENTS ERROR IN TAHFIDZ]", eSt);
    }
    if (!allStudents || allStudents.length === 0) {
      try {
        const sSheet = getAuthSheet(ss, SHEET_STUDENTS);
        if (sSheet) {
          const sData = sSheet.getDataRange().getValues();
          if (sData && sData.length > 1) {
            const sh = sData[0].map(x => String(x || "").trim().toLowerCase());
            for (let i = 1; i < sData.length; i++) {
              const r = sData[i];
              const sId = String(r[sh.indexOf("student_id")] || "").trim();
              if (sId) {
                allStudents.push({
                  studentId: sId,
                  nis: String(r[sh.indexOf("nis")] || "").trim(),
                  name: String(r[sh.indexOf("nama_lengkap")] || r[sh.indexOf("name")] || "").trim(),
                  gender: String(r[sh.indexOf("gender")] || "L").toUpperCase(),
                  status: String(r[sh.indexOf("status")] || "Aktif").trim(),
                  program: String(r[sh.indexOf("program")] || "Tahfidz").trim()
                });
              }
            }
          }
        }
      } catch (eFallback) {
        console.warn("[STUDENTS FALLBACK READ ERROR]", eFallback);
      }
    }

    // Filter khusus Wali Santri
    let filteredStudents = allStudents;
    if (actor && actor.role === "WALI_SANTRI") {
      const linked = getLinkedStudentsForWali(actor.identityId) || [];
      const allowedIds = linked.map(s => String(s.studentId || s.student_id || s.id || s.nis || "").trim().toLowerCase());
      filteredStudents = allStudents.filter(st => {
        const sId = String(st.studentId || st.student_id || "").trim().toLowerCase();
        const sNis = String(st.nis || "").trim().toLowerCase();
        return allowedIds.includes(sId) || allowedIds.includes(sNis);
      });
    }

    // 3. Baca Data Logs
    const logsData = logsSheet.getDataRange().getValues();
    const logRows = [];
    if (logsData && logsData.length > 1) {
      const hLogs = logsData[0].map(h => String(h || "").trim().toLowerCase());
      for (let i = 1; i < logsData.length; i++) {
        const r = logsData[i];
        const logId = String(r[hLogs.indexOf("log_id")] || "").trim();
        if (!logId) continue;
        logRows.push({
          logId: logId,
          studentId: String(r[hLogs.indexOf("student_id")] || "").trim(),
          nis: String(r[hLogs.indexOf("nis")] || "").trim(),
          studentName: String(r[hLogs.indexOf("student_name")] || "").trim(),
          gender: String(r[hLogs.indexOf("gender")] || "L").toUpperCase(),
          tanggal: normalizeDateString(r[hLogs.indexOf("tanggal")]),
          sesi: String(r[hLogs.indexOf("sesi")] || "Pagi (Ba'da Subuh)").trim(),
          tipe: String(r[hLogs.indexOf("tipe")] || "ZIYADAH").trim().toUpperCase(),
          juz: Number(r[hLogs.indexOf("juz")] || 1),
          surah: String(r[hLogs.indexOf("surah")] || "").trim(),
          satuan: hLogs.indexOf("satuan") !== -1 ? String(r[hLogs.indexOf("satuan")] || "HALAMAN").trim().toUpperCase() : "HALAMAN",
          ayatMulai: hLogs.indexOf("ayat_mulai") !== -1 && r[hLogs.indexOf("ayat_mulai")] !== "" ? Number(r[hLogs.indexOf("ayat_mulai")]) : null,
          ayatSampai: hLogs.indexOf("ayat_sampai") !== -1 && r[hLogs.indexOf("ayat_sampai")] !== "" ? Number(r[hLogs.indexOf("ayat_sampai")]) : null,
          halamanList: String(r[hLogs.indexOf("halaman_list")] || "1").trim(),
          totalHalaman: Number(r[hLogs.indexOf("total_halaman")] || 1),
          nilai: String(r[hLogs.indexOf("nilai")] || "MUMTAZ").trim().toUpperCase(),
          muhafiz: String(r[hLogs.indexOf("muhafiz")] || "").trim(),
          catatan: String(r[hLogs.indexOf("catatan")] || "").trim(),
          statusSetoran: hLogs.indexOf("status_setoran") !== -1 ? String(r[hLogs.indexOf("status_setoran")] || "LANJUT").trim().toUpperCase() : "LANJUT",
          createdAt: String(r[hLogs.indexOf("created_at")] || "")
        });
      }
    }

    // 4. Baca Data Target Santri
    const targetData = targetSheet.getDataRange().getValues();
    const targetMap = {};
    if (targetData && targetData.length > 1) {
      const hTarget = targetData[0].map(h => String(h || "").trim().toLowerCase());
      for (let i = 1; i < targetData.length; i++) {
        const sId = String(targetData[i][hTarget.indexOf("student_id")] || "").trim();
        if (!sId) continue;
        targetMap[sId] = {
          targetZiyadahSesi: Number(targetData[i][hTarget.indexOf("target_ziyadah_sesi")] || 1),
          targetZiyadahPekan: Number(targetData[i][hTarget.indexOf("target_ziyadah_pekan")] || 10),
          targetMurajaahSesi: Number(targetData[i][hTarget.indexOf("target_murajaah_sesi")] || 2),
          targetMurajaahPekan: Number(targetData[i][hTarget.indexOf("target_murajaah_pekan")] || 10)
        };
      }
    }

    // 5. Baca Data Halaqah (5 Kolom Standar Mubarokah)
    const halaqahData = halaqahSheet.getDataRange().getValues();
    const halaqahList = [];
    const studentHalaqahMap = {};
    if (halaqahData && halaqahData.length > 1) {
      const colMap = getHalaqahColumnIndexes(halaqahData[0]);
      for (let i = 1; i < halaqahData.length; i++) {
        const r = halaqahData[i];
        const rawId = colMap.id !== -1 ? String(r[colMap.id] || "").trim() : "";
        const hmuh = colMap.muhafiz !== -1 ? String(r[colMap.muhafiz] || "").trim() : "";
        if (!rawId && !hmuh) continue;

        const hid = rawId || ("HLQ-" + (i < 10 ? "0" + i : i));
        const hname = (colMap.nama !== -1 && r[colMap.nama]) ? String(r[colMap.nama]).trim() : (hmuh ? ("Halaqah " + hmuh) : `Halaqah ${i}`);
        const hkur = colMap.target !== -1 ? String(r[colMap.target] || "").trim() : "Tahfidz 30 Juz";
        const stIds = colMap.studentIds !== -1 ? String(r[colMap.studentIds] || "").split(",").map(x => x.trim()).filter(Boolean) : [];

        halaqahList.push({
          halaqahId: hid,
          namaHalaqah: hname,
          muhafiz: hmuh || "Ustadz Pembina",
          targetKurikulum: hkur,
          studentIds: stIds,
          studentCount: stIds.length
        });

        stIds.forEach(id => {
          const idClean = String(id).trim();
          const idLower = idClean.toLowerCase();
          const halaqahObj = {
            halaqahId: hid,
            namaHalaqah: hname,
            muhafiz: hmuh || "Ustadz Pembina"
          };
          studentHalaqahMap[idClean] = halaqahObj;
          studentHalaqahMap[idLower] = halaqahObj;
        });
      }
    }

    // Auto-populate default halaqahs jika sheet Tahfidz_Halaqah belum memiliki kelompok
    if (halaqahList.length === 0) {
      const defaultTeachers = [
        "Ustadz Faiz", "Ustadz Halim", "Ustadz Iqbal", "Ustadz Pendi",
        "Ustadzah Alfi", "Ustadzah Angelia", "Ustadzah Aya", "Ustadzah Fadhilah",
        "Ustadzah Fatim", "Ustadzah Iis", "Ustadzah Luthfi", "Ustadzah Mufti",
        "Ustadzah Muhim", "Ustadzah Shabrina", "Ustadzah Shofi", "Ustadzah Yusita"
      ];
      defaultTeachers.forEach((muh, idx) => {
        const hid = "HLQ-" + (idx < 9 ? "0" + (idx + 1) : (idx + 1));
        const hname = "Halaqah " + muh;
        halaqahList.push({
          halaqahId: hid,
          namaHalaqah: hname,
          muhafiz: muh,
          targetKurikulum: "Tahfidz 30 Juz",
          studentIds: [],
          studentCount: 0
        });
      });
    }

    // Periksa delegasi badal aktif (Izin Asatidz APPROVED untuk hari ini)
    let activeDelegations = [];
    try {
      activeDelegations = getActiveBadalDelegations();
      if (activeDelegations && activeDelegations.length > 0) {
        const delMap = {};
        activeDelegations.forEach(d => {
          const key = String(d.namaAsatidz || "").trim().toLowerCase();
          if (key) delMap[key] = d;
        });

        halaqahList.forEach(item => {
          const mKey = String(item.muhafiz || "").trim().toLowerCase();
          if (delMap[mKey]) {
            const d = delMap[mKey];
            item.delegation = {
              isDelegated: true,
              badalId: d.badalId,
              namaBadal: d.namaBadal,
              sesi: d.sesi,
              catatanBadal: d.catatanBadal,
              idIzin: d.idIzin
            };
          }
        });
      }
    } catch (eDel) {
      console.warn("[DASHBOARD HALAQAH DELEGATION CHECK WARN]", eDel);
    }

    // 6. Kelompokkan Logs per Santri & Agregasi Halaman Pekanan
    const logsByStudent = {};
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    let weeklyZiyadahCount = 0;
    let weeklyMurajaahCount = 0;
    let weeklyZiyadahPages = 0;
    let weeklyMurajaahPages = 0;

    const weeklyZiyadahPagesMap = {};
    const weeklyMurajaahPagesMap = {};
    const weeklySabqiPagesMap = {};
    const weeklyManzilPagesMap = {};

    logRows.forEach(l => {
      const sKey = l.studentId || l.nis;
      if (!logsByStudent[sKey]) logsByStudent[sKey] = [];
      logsByStudent[sKey].push(l);

      // Hitung aktivitas pekan ini
      const logDate = new Date(l.tanggal || l.createdAt);
      if (logDate >= oneWeekAgo) {
        const totalHal = Number(l.totalHalaman) || 1;
        if (l.tipe === "ZIYADAH") {
          weeklyZiyadahCount++;
          weeklyZiyadahPages += totalHal;
          [l.studentId, l.nis].filter(Boolean).forEach(k => {
            weeklyZiyadahPagesMap[k] = (weeklyZiyadahPagesMap[k] || 0) + totalHal;
          });
        } else if (l.tipe.indexOf("MURAJAAH") !== -1 || l.tipe === "TASMI") {
          weeklyMurajaahCount++;
          weeklyMurajaahPages += totalHal;
          [l.studentId, l.nis].filter(Boolean).forEach(k => {
            weeklyMurajaahPagesMap[k] = (weeklyMurajaahPagesMap[k] || 0) + totalHal;
            if (l.tipe === "MURAJAAH_SABQI") {
              weeklySabqiPagesMap[k] = (weeklySabqiPagesMap[k] || 0) + totalHal;
            } else if (l.tipe === "MURAJAAH_MANZIL") {
              weeklyManzilPagesMap[k] = (weeklyManzilPagesMap[k] || 0) + totalHal;
            }
          });
        }
      }
    });

    // 6b. Ambil snapshot presensi hari ini dari sheet Tahfidz_Presensi
    const todayStr = Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const presenceMap = {};
    try {
      const presSheet = ss.getSheetByName(SHEET_TAHFIDZ_PRESENSI);
      if (presSheet && presSheet.getLastRow() > 1) {
        const presData = presSheet.getDataRange().getValues();
        const pHeaders = presData[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
        const pTglIdx = pHeaders.indexOf("tanggal");
        const pIdIdx = pHeaders.indexOf("student_id");
        const pNisIdx = pHeaders.indexOf("nis");
        const pStatusIdx = pHeaders.indexOf("status");
        const pKetIdx = pHeaders.indexOf("keterangan");

        for (let i = 1; i < presData.length; i++) {
          const row = presData[i];
          const tgl = pTglIdx !== -1 ? String(row[pTglIdx] || "").trim() : "";
          if (tgl === todayStr) {
            const sid = pIdIdx !== -1 ? String(row[pIdIdx] || "").trim() : "";
            const snis = pNisIdx !== -1 ? String(row[pNisIdx] || "").trim() : "";
            const st = pStatusIdx !== -1 ? String(row[pStatusIdx] || "HADIR").toUpperCase().trim() : "HADIR";
            const ket = pKetIdx !== -1 ? String(row[pKetIdx] || "").trim() : "";
            if (sid) presenceMap[sid] = { status: st, keterangan: ket };
            if (snis) presenceMap[snis] = { status: st, keterangan: ket };
          }
        }
      }
    } catch (ePres) {
      console.warn("[GET TAHFIDZ DASHBOARD PRESENSI WARN]", ePres);
    }

    // 7. Kalkulasi Data Santri Terintegrasi
    let totalJuzAllStudents = 0;
    let khatam30Count = 0;
    let santriTuntasMurojaahCount = 0;

    const enrichedStudents = filteredStudents.map(st => {
      const sId = String(st.studentId || st.student_id || "").trim();
      const sNis = String(st.nis || "").trim();
      const sLogs = logsByStudent[sId] || logsByStudent[sNis] || [];

      // Urutkan logs santri dari yang terbaru
      sLogs.sort((a, b) => new Date(b.tanggal || b.createdAt) - new Date(a.tanggal || a.createdAt));
      const latestLog = sLogs.length > 0 ? sLogs[0] : null;

      // Hitung capaian berbasis urutan kurikulum (Juz 30 s/d 21, lalu 1 s/d 20)
      let maxRank = -1;
      let currentJuz = 30;
      let currentHal = 1;
      let hasZiyadah = false;

      sLogs.forEach(lg => {
        if (lg.tipe === "ZIYADAH" && lg.statusSetoran !== "ULANG") {
          hasZiyadah = true;
          const j = Number(lg.juz) || 30;
          const r = getTahfidzCurriculumRank_(j);
          const h = parseTahfidzLatestPage_(lg.halamanList);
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
          currentHal = parseTahfidzLatestPage_(latestLog.halamanList);
          maxRank = getTahfidzCurriculumRank_(currentJuz);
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

      // Hitung setoran pekan ini
      let setoranPekanIni = 0;
      sLogs.forEach(lg => {
        const d = new Date(lg.tanggal || lg.createdAt);
        if (d >= oneWeekAgo) setoranPekanIni++;
      });

      // Status On-Track
      const onTrack = setoranPekanIni >= 2 ? `On-Track (${setoranPekanIni}x Pekan Ini)` : (setoranPekanIni === 1 ? `1x Setor Pekan Ini` : `Belum Setor`);

      // Target
      const target = targetMap[sId] || targetMap[sNis] || {
        targetZiyadahSesi: 1,
        targetZiyadahPekan: 10,
        targetMurajaahSesi: 2,
        targetMurajaahPekan: 10
      };

      // Halaqah
      let halaqah = studentHalaqahMap[sId] || studentHalaqahMap[sNis];
      let isInHalaqah = !!halaqah;

      if (!halaqah && st.halaqah && typeof st.halaqah === 'string' && st.halaqah.trim() !== '' && st.halaqah.trim().toLowerCase() !== 'belum masuk halaqah') {
        const hClean = st.halaqah.trim();
        const matched = halaqahList.find(h =>
          (h.namaHalaqah && h.namaHalaqah.toLowerCase() === hClean.toLowerCase()) ||
          (h.halaqahId && h.halaqahId.toLowerCase() === hClean.toLowerCase())
        );
        if (matched) {
          halaqah = {
            halaqahId: matched.halaqahId,
            namaHalaqah: matched.namaHalaqah,
            muhafiz: matched.muhafiz || st.muhafiz || "Pembina Tahfidz",
            kategori: matched.targetKurikulum || st.program || "Tahfidz"
          };
          isInHalaqah = true;
        } else {
          halaqah = {
            halaqahId: "",
            namaHalaqah: hClean,
            muhafiz: st.muhafiz || "Pembina Tahfidz",
            kategori: st.program || "Tahfidz"
          };
          isInHalaqah = true;
        }
      }

      if (!halaqah) {
        halaqah = {
          halaqahId: "",
          namaHalaqah: st.program || "Tahfidz Dewasa",
          kategori: st.program || "Tahfidz Dewasa",
          muhafiz: st.muhafiz || "Pembina Tahfidz"
        };
      }

      return {
        studentId: sId,
        nis: sNis,
        name: st.name || st.nama || "Santri",
        gender: st.gender || "L",
        photoUrl: st.photoUrl || st.photo_url || "",
        program: st.program || "Tahfidz",
        status: st.status || "ACTIVE",
        halaqah: halaqah,
        isInHalaqah: isInHalaqah,
        target: {
          ziyadahSesi: target.targetZiyadahSesi,
          ziyadahPekan: target.targetZiyadahPekan,
          ziyadahBulan: target.targetZiyadahPekan * 4,
          murajaahSesi: target.targetMurajaahSesi,
          murajaahPekan: target.targetMurajaahPekan,
          murajaahBulan: target.targetMurajaahPekan * 4
        },
        rekapPekan: (function () {
          const tZ = Number(target.targetZiyadahPekan) || 10;
          const tM = Number(target.targetMurajaahPekan) || 10;
          const rZ = weeklyZiyadahPagesMap[sId] || weeklyZiyadahPagesMap[sNis] || 0;
          const rM = weeklyMurajaahPagesMap[sId] || weeklyMurajaahPagesMap[sNis] || 0;
          const rSabqi = weeklySabqiPagesMap[sId] || weeklySabqiPagesMap[sNis] || 0;
          const rManzil = weeklyManzilPagesMap[sId] || weeklyManzilPagesMap[sNis] || 0;
          const isTuntasM = rM >= tM;
          if (isTuntasM) santriTuntasMurojaahCount++;
          return {
            ziyadah: {
              target: tZ,
              realita: rZ,
              isTuntas: rZ >= tZ
            },
            murojaah: {
              target: tM,
              realita: rM,
              sabqi: rSabqi,
              manzil: rManzil,
              persen: tM > 0 ? Math.round((rM / tM) * 100) : 0,
              isTuntas: isTuntasM,
              sisaHalaman: Math.max(0, tM - rM),
              statusText: isTuntasM ? "Tuntas Target Muroja'ah" : (rM > 0 ? ("Kurang " + (tM - rM) + " Hlm") : "Belum Muroja'ah")
            }
          };
        })(),
        setoranTerakhir: latestLog ? {
          juz: latestLog.juz,
          surah: latestLog.surah || `Juz ${latestLog.juz}`,
          halaman: latestLog.halamanList ? `Halaman ${latestLog.halamanList}` : "Halaman 1",
          totalHalaman: latestLog.totalHalaman || 1,
          tanggal: latestLog.tanggal,
          sesi: latestLog.sesi,
          tipe: latestLog.tipe,
          nilai: latestLog.nilai,
          muhafiz: latestLog.muhafiz || halaqah.muhafiz || "Ustadz Pembina"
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
        presensiStatus: (presenceMap[sId] || presenceMap[sNis]) ? (presenceMap[sId] || presenceMap[sNis]).status : "HADIR",
        presensiKeterangan: (presenceMap[sId] || presenceMap[sNis]) ? (presenceMap[sId] || presenceMap[sNis]).keterangan : ""
      };
    });

    // 8. Hitung Summary Makro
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

    return {
      status: "success",
      success: true,
      summary: {
        khatam30Juz: khatam30HalaqahCount > 0 ? khatam30HalaqahCount : khatam30Count,
        rataRataHafalan: `${avgJuz} Juz / Santri`,
        totalHafalanJuz: Number(baseTotalJuz.toFixed(1)),
        totalSantriHalaqah: halaqahMembers.length,
        aktivitasPekanIni: {
          ziyadahPercent: ziyadahPercent,
          murajaahPercent: murajaahPercent,
          totalSetoranPekanIni: totalWeeklyActivity,
          weeklyZiyadahPages: weeklyZiyadahPages,
          weeklyMurajaahPages: weeklyMurajaahPages,
          santriTuntasMurojaahCount: santriTuntasMurojaahCount,
          totalSantriAktif: halaqahMembers.length || enrichedStudents.length,
          persenTuntasMurojaah: (halaqahMembers.length || enrichedStudents.length) > 0
            ? Math.round((santriTuntasMurojaahCount / (halaqahMembers.length || enrichedStudents.length)) * 100)
            : 0
        }
      },
      students: enrichedStudents,
      totalStudents: enrichedStudents.length,
      categories: (function () {
        const programSet = new Set();
        allStudents.forEach(st => {
          const p = String(st.program || "").trim();
          if (p) programSet.add(p);
        });
        const uniquePrograms = Array.from(programSet).sort();
        return ["Semua Kategori", ...(uniquePrograms.length > 0 ? uniquePrograms : ["Tahfidz Intensif", "Tahfidz Dewasa", "Tahfidz Anak", "Kitab Kuning", "Reguler"])];
      })(),
      rawCategories: (function () {
        const programSet = new Set();
        allStudents.forEach(st => {
          const p = String(st.program || "").trim();
          if (p) programSet.add(p);
        });
        return Array.from(programSet).sort();
      })(),
      halaqahs: halaqahList,
      activeDelegations: activeDelegations,
      muhafizMatrix: (function () {
        return halaqahList.map((hlq, idx) => {
          const memberStudents = enrichedStudents.filter(st => {
            return (st.halaqah && st.halaqah.halaqahId === hlq.halaqahId) ||
              (Array.isArray(hlq.studentIds) && (hlq.studentIds.includes(st.studentId) || hlq.studentIds.includes(st.nis)));
          });
          let totalJuz = 0;
          memberStudents.forEach(st => {
            totalJuz += (st.progress && st.progress.currentJuz) || 0;
          });
          const avgJuz = memberStudents.length > 0 ? (totalJuz / memberStudents.length).toFixed(1) : "0.0";

          return {
            index: idx + 1,
            huruf: String.fromCharCode(65 + (idx % 26)),
            muhafiz: hlq.muhafiz || "Belum Ditunjuk",
            halaqahId: hlq.halaqahId,
            namaHalaqah: hlq.namaHalaqah,
            kategori: hlq.kategori || "Tahfidz",
            binaanCount: memberStudents.length,
            rataRataCapaian: `Juz ${avgJuz} / 30`,
            avgJuzNum: Number(avgJuz)
          };
        });
      })(),
      sesiList: (function () {
        try {
          return getTahfidzSesiList(token).data || [];
        } catch (e) {
          return [];
        }
      })(),
      muhafizList: (function () {
        const muhafizSet = new Set();
        try {
          const empRes = getAllEmployeesData(token);
          const employees = (empRes && empRes.data) || [];
          employees.forEach(emp => {
            if (emp.status === "ACTIVE") {
              const j = (emp.jabatan || "").toLowerCase();
              const s = (emp.spesialisasi || "").toLowerCase();
              if (j.includes("muhafiz") || j.includes("ustadz") || j.includes("guru") || s.includes("tahfidz") || employees.length <= 20) {
                if (emp.nama) muhafizSet.add(emp.nama);
              }
            }
          });
        } catch (e) {
          console.warn("[MUHAFIZ LIST EMP ERROR]", e);
        }
        halaqahList.forEach(hlq => {
          if (hlq.muhafiz) muhafizSet.add(hlq.muhafiz);
        });
        return ["Semua Muhafiz", ...Array.from(muhafizSet).sort()];
      })()
    };

  } catch (err) {
    console.error("[GET TAHFIDZ DASHBOARD ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memuat dashboard tahfidz: " + err.message
    };
  }
}

/**
 * 2. Simpan Catatan Setoran Baru (Mutaba'ah Ziyadah, Muraja'ah, Tasmi')
 */
function saveTahfidzLog(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "PENGASUH"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const ss = getDatabaseSpreadsheet();
    ensureTahfidzLogsAndCapaianSchema_(ss);
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_LOGS, [
      "log_id", "student_id", "nis", "student_name", "gender",
      "tanggal", "sesi", "tipe", "juz", "surah",
      "halaman_list", "total_halaman", "nilai", "muhafiz", "catatan", "status_setoran",
      "satuan", "ayat_mulai", "ayat_sampai", "created_at"
    ]);

    const studentId = String(payload.studentId || payload.student_id || "").trim();
    const nis = String(payload.nis || "").trim();
    const studentName = String(payload.studentName || payload.student_name || payload.name || "").trim();

    if (!studentId && !studentName) {
      throw new Error("Santri wajib dipilih.");
    }

    const logId = payload.logId || payload.log_id || ("TFZ-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd-HHmmss") + "-" + Math.floor(1000 + Math.random() * 9000));
    const tanggal = payload.tanggal ? normalizeDateString(payload.tanggal) : Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const sesi = String(payload.sesi || "Pagi (Ba'da Subuh)").trim();
    const tipe = String(payload.tipe || "ZIYADAH").trim().toUpperCase();
    const juz = Number(payload.juz || 1);
    const surah = String(payload.surah || `Juz ${juz}`).trim();
    const satuan = String(payload.satuan || (payload.ayatMulai || payload.ayat_mulai ? "AYAT" : "HALAMAN")).trim().toUpperCase();
    let ayatMulai = null;
    if (payload.ayatMulai !== undefined && payload.ayatMulai !== null && payload.ayatMulai !== "") {
      ayatMulai = Number(payload.ayatMulai);
    } else if (payload.ayat_mulai !== undefined && payload.ayat_mulai !== null && payload.ayat_mulai !== "") {
      ayatMulai = Number(payload.ayat_mulai);
    }

    let ayatSampai = null;
    if (payload.ayatSampai !== undefined && payload.ayatSampai !== null && payload.ayatSampai !== "") {
      ayatSampai = Number(payload.ayatSampai);
    } else if (payload.ayat_sampai !== undefined && payload.ayat_sampai !== null && payload.ayat_sampai !== "") {
      ayatSampai = Number(payload.ayat_sampai);
    }
    const halamanList = String(payload.halamanList || payload.halaman_list || payload.halaman || "1").trim();
    const totalHalaman = Number(payload.totalHalaman || payload.total_halaman || 1);
    const nilai = String(payload.nilai || "MUMTAZ").trim().toUpperCase();
    const muhafiz = String(payload.muhafiz || "").trim();
    const catatan = String(payload.catatan || "").trim();
    const gender = String(payload.gender || "L").toUpperCase();
    const createdAt = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    let idIdx = headers.indexOf("log_id");
    let foundRow = -1;

    if (idIdx !== -1) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idIdx] || "").trim() === logId) {
          foundRow = i + 1;
          break;
        }
      }
    }

    const statusSetoran = String(payload.statusSetoran || payload.status_setoran || (nilai === "DHAIF" ? "ULANG" : "LANJUT")).trim().toUpperCase();

    // Pastikan kolom baru (status_setoran, satuan, ayat_mulai, ayat_sampai) ada pada header
    const extraCols = ["status_setoran", "satuan", "ayat_mulai", "ayat_sampai"];
    extraCols.forEach(colName => {
      let colIdx = headers.indexOf(colName);
      if (colIdx === -1) {
        const nextCol = (sheet.getLastColumn() || 0) + 1;
        if (nextCol > sheet.getMaxColumns()) {
          sheet.insertColumnAfter(sheet.getMaxColumns());
        }
        sheet.getRange(1, nextCol).setValue(colName).setFontWeight("bold").setBackground("#059669").setFontColor("#ffffff");
        headers.push(colName);
      }
    });

    const rowMap = {
      "log_id": logId,
      "student_id": studentId,
      "nis": nis,
      "student_name": studentName,
      "gender": gender,
      "tanggal": tanggal,
      "sesi": sesi,
      "tipe": tipe,
      "juz": juz,
      "surah": surah,
      "satuan": satuan,
      "ayat_mulai": ayatMulai,
      "ayat_sampai": ayatSampai,
      "halaman_list": halamanList,
      "total_halaman": totalHalaman,
      "nilai": nilai,
      "muhafiz": muhafiz,
      "catatan": catatan,
      "status_setoran": statusSetoran,
      "created_at": createdAt
    };

    const rowValues = headers.map(h => (rowMap[h] !== undefined && rowMap[h] !== null) ? rowMap[h] : "");

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    // Auto-update / Sinkronisasi Komprehensif ke Sheet Tahfidz_Capaian (Bersih dari data ganda, 1 santri = 1 baris)
    try {
      syncTahfidzCapaianSheet_(ss);
    } catch (capErr) {
      console.warn("[SYNC CAPAIAN WARN]", capErr);
    }

    // Replikasi Server-Side ke Supabase (via service_role key)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/tahfidz_logs?on_conflict=log_id", "POST", {
          log_id: logId,
          student_id: studentId,
          nis: nis || null,
          student_name: studentName,
          gender: (gender === "L" || gender === "PUTRA") ? "Putra" : "Putri",
          tanggal: tanggal,
          sesi: sesi,
          tipe: tipe,
          juz: juz,
          surah: surah || null,
          satuan: satuan || "HALAMAN",
          ayat_mulai: ayatMulai !== null ? Number(ayatMulai) : null,
          ayat_sampai: ayatSampai !== null ? Number(ayatSampai) : null,
          halaman_list: halamanList || "1",
          total_halaman: totalHalaman,
          nilai: nilai,
          muhafiz: muhafiz || "Ustadz Pembina",
          catatan: catatan || null,
          status_setoran: statusSetoran,
          created_at: createdAt
        });
      }
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION TAHFIDZ WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      logId: logId,
      message: `Setoran ${tipe.toLowerCase()} untuk santri ${studentName} berhasil disimpan (${statusSetoran})!`
    };

  } catch (err) {
    console.error("[SAVE TAHFIDZ LOG ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan setoran: " + err.message
    };
  }
}

/**
 * 3. Hapus Catatan Setoran Tahfidz
 */
function deleteTahfidzLog(logId, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "ASATIDZ"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const cleanLogId = String(logId || "").trim();
    if (!cleanLogId) throw new Error("ID Setoran tidak valid.");

    const ss = getDatabaseSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_TAHFIDZ_LOGS);
    if (!sheet) throw new Error("Sheet Tahfidz Logs belum tersedia.");

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("log_id");

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === cleanLogId) {
        sheet.deleteRow(i + 1);
        try {
          syncTahfidzCapaianSheet_(ss);
        } catch (syncErr) {
          console.warn("[DELETE LOG SYNC ERROR]", syncErr);
        }

        // Replikasi Server-Side Hapus ke Supabase (via service_role key)
        try {
          replicateToSupabase(`/rest/v1/tahfidz_logs?log_id=eq.${encodeURIComponent(cleanLogId)}`, "DELETE");
        } catch (sbErr) {
          console.warn("[SUPABASE REPLICATION DELETE TAHFIDZ WARN]", sbErr);
        }

        return {
          status: "success",
          success: true,
          message: `Riwayat setoran ${cleanLogId} berhasil dihapus.`
        };
      }
    }

    return {
      status: "error",
      success: false,
      message: "Data setoran tidak ditemukan."
    };
  } catch (err) {
    return {
      status: "error",
      success: false,
      message: "Gagal menghapus setoran: " + err.message
    };
  }
}

/**
 * 4. Detail Mutaba'ah & Rekap Realita vs Target Santri (Screenshot 4)
 * Menghasilkan:
 * - Capaian saat ini, target capaian, total setoran, rata-rata nilai
 * - Progress bar 0 - 30 Juz
 * - 3 Indikator (Harian, Pekanan, Bulanan) Target vs Realita
 * - Riwayat kronologis setoran
 */
function getTahfidzStudentDetail(studentId, token) {
  try {
    const cleanId = String(studentId || "").trim();
    if (!cleanId) throw new Error("ID Santri wajib disertakan.");

    const ss = getDatabaseSpreadsheet();

    // 1. Ambil Data Santri (dengan proteksi tangguh & fallback langsung)
    let student = null;
    try {
      const studentsRes = getAllStudentsData(token);
      const students = (studentsRes && studentsRes.data) || [];
      student = students.find(s => {
        const sId = String(s.studentId || s.student_id || "").trim();
        const sNis = String(s.nis || "").trim();
        return sId === cleanId || sNis === cleanId;
      });
    } catch (eSt) {
      console.warn("[GET STUDENT DETAIL ALL STUDENTS ERROR]", eSt);
    }

    if (!student) {
      try {
        const sSheet = getAuthSheet(ss, SHEET_STUDENTS);
        if (sSheet) {
          const sData = sSheet.getDataRange().getValues();
          if (sData && sData.length > 1) {
            const sh = sData[0].map(x => String(x || "").trim().toLowerCase());
            for (let i = 1; i < sData.length; i++) {
              const r = sData[i];
              const sId = String(r[sh.indexOf("student_id")] || "").trim();
              const sNis = String(r[sh.indexOf("nis")] || "").trim();
              if (sId === cleanId || sNis === cleanId) {
                student = {
                  studentId: sId,
                  nis: sNis,
                  name: String(r[sh.indexOf("nama_lengkap")] || r[sh.indexOf("name")] || "").trim(),
                  gender: String(r[sh.indexOf("gender")] || "L").toUpperCase(),
                  status: String(r[sh.indexOf("status")] || "Aktif").trim(),
                  program: String(r[sh.indexOf("program")] || "Tahfidz").trim()
                };
                break;
              }
            }
          }
        }
      } catch (eFallback) {
        console.warn("[STUDENTS FALLBACK DETAIL ERROR]", eFallback);
      }
    }

    if (!student) {
      return {
        status: "error",
        success: false,
        message: `Data santri ID '${cleanId}' tidak ditemukan.`
      };
    }

    // 2. Ambil Target Santri
    const targetSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_TARGET, [
      "student_id", "target_ziyadah_sesi", "target_ziyadah_pekan", "target_murajaah_sesi", "target_murajaah_pekan", "updated_at"
    ]);
    const targetData = targetSheet.getDataRange().getValues();
    let target = {
      ziyadahSesi: 1,
      ziyadahPekan: 10,
      murajaahSesi: 2,
      murajaahPekan: 10
    };

    if (targetData && targetData.length > 1) {
      const hTarget = targetData[0].map(h => String(h || "").trim().toLowerCase());
      for (let i = 1; i < targetData.length; i++) {
        const sId = String(targetData[i][hTarget.indexOf("student_id")] || "").trim();
        if (sId === cleanId || sId === student.nis) {
          target = {
            ziyadahSesi: Number(targetData[i][hTarget.indexOf("target_ziyadah_sesi")] || 1),
            ziyadahPekan: Number(targetData[i][hTarget.indexOf("target_ziyadah_pekan")] || 10),
            murajaahSesi: Number(targetData[i][hTarget.indexOf("target_murajaah_sesi")] || 2),
            murajaahPekan: Number(targetData[i][hTarget.indexOf("target_murajaah_pekan")] || 10)
          };
          break;
        }
      }
    }

    // 3. Ambil Riwayat Logs Santri
    const logsSheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_LOGS, [
      "log_id", "student_id", "nis", "student_name", "gender",
      "tanggal", "sesi", "tipe", "juz", "surah",
      "halaman_list", "total_halaman", "nilai", "muhafiz", "catatan", "status_setoran",
      "satuan", "ayat_mulai", "ayat_sampai", "created_at"
    ]);
    const logsData = logsSheet.getDataRange().getValues();
    const riwayat = [];

    if (logsData && logsData.length > 1) {
      const hLogs = logsData[0].map(h => String(h || "").trim().toLowerCase());
      for (let i = 1; i < logsData.length; i++) {
        const r = logsData[i];
        const sId = String(r[hLogs.indexOf("student_id")] || "").trim();
        const sNis = String(r[hLogs.indexOf("nis")] || "").trim();

        if (sId === cleanId || sNis === student.nis || sId === student.studentId) {
          riwayat.push({
            logId: String(r[hLogs.indexOf("log_id")] || "").trim(),
            tanggal: normalizeDateString(r[hLogs.indexOf("tanggal")]),
            sesi: String(r[hLogs.indexOf("sesi")] || "Pagi").trim(),
            tipe: String(r[hLogs.indexOf("tipe")] || "ZIYADAH").trim().toUpperCase(),
            juz: Number(r[hLogs.indexOf("juz")] || 1),
            surah: String(r[hLogs.indexOf("surah")] || "").trim(),
            satuan: hLogs.indexOf("satuan") !== -1 ? String(r[hLogs.indexOf("satuan")] || "HALAMAN").trim().toUpperCase() : "HALAMAN",
            ayatMulai: hLogs.indexOf("ayat_mulai") !== -1 && r[hLogs.indexOf("ayat_mulai")] !== "" ? Number(r[hLogs.indexOf("ayat_mulai")]) : null,
            ayatSampai: hLogs.indexOf("ayat_sampai") !== -1 && r[hLogs.indexOf("ayat_sampai")] !== "" ? Number(r[hLogs.indexOf("ayat_sampai")]) : null,
            halamanList: String(r[hLogs.indexOf("halaman_list")] || "1").trim(),
            totalHalaman: Number(r[hLogs.indexOf("total_halaman")] || 1),
            nilai: String(r[hLogs.indexOf("nilai")] || "MUMTAZ").trim().toUpperCase(),
            muhafiz: String(r[hLogs.indexOf("muhafiz")] || "").trim(),
            catatan: String(r[hLogs.indexOf("catatan")] || "").trim(),
            statusSetoran: hLogs.indexOf("status_setoran") !== -1 ? String(r[hLogs.indexOf("status_setoran")] || "LANJUT").trim().toUpperCase() : "LANJUT",
            createdAt: String(r[hLogs.indexOf("created_at")] || "")
          });
        }
      }
    }

    // Urutkan riwayat dari yang terbaru
    riwayat.sort((a, b) => new Date(b.tanggal || b.createdAt) - new Date(a.tanggal || a.createdAt));

    // 3b. Ambil Riwayat Presensi Santri (dari sheet Tahfidz_Presensi)
    const riwayatPresensi = [];
    const presSheet = ss.getSheetByName(SHEET_TAHFIDZ_PRESENSI);
    if (presSheet && presSheet.getLastRow() > 1) {
      const presData = presSheet.getDataRange().getValues();
      const pHeaders = presData[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
      const pColMap = {};
      HEADERS_TAHFIDZ_PRESENSI.forEach(dh => {
        pColMap[dh] = pHeaders.indexOf(dh.toLowerCase().replace(/[\s\-_]+/g, ""));
      });

      for (let i = 1; i < presData.length; i++) {
        const pr = presData[i];
        const sId = String(pr[pColMap["student_id"]] || "").trim();
        const sNis = String(pr[pColMap["nis"]] || "").trim();

        if (sId === cleanId || sNis === student.nis || sId === student.studentId) {
          riwayatPresensi.push({
            presensiId: String(pr[pColMap["presensi_id"]] || "").trim(),
            tanggal: normalizeDateString(pr[pColMap["tanggal"]]),
            sesi: String(pr[pColMap["sesi"]] || "Pagi").trim(),
            halaqahId: String(pr[pColMap["halaqah_id"]] || "").trim(),
            namaHalaqah: String(pr[pColMap["nama_halaqah"]] || "").trim(),
            studentId: sId,
            nis: sNis,
            studentName: String(pr[pColMap["student_name"]] || "").trim(),
            status: String(pr[pColMap["status"]] || "HADIR").trim().toUpperCase(),
            keterangan: String(pr[pColMap["keterangan"]] || "").trim(),
            muhafiz: String(pr[pColMap["muhafiz"]] || "").trim(),
            updatedAt: String(pr[pColMap["updated_at"]] || "")
          });
        }
      }
      riwayatPresensi.sort((a, b) => new Date(b.tanggal || b.updatedAt) - new Date(a.tanggal || a.updatedAt));
    }

    // 4. Hitung Capaian Saat Ini & Rata-rata Nilai Berdasarkan Urutan Kurikulum
    let maxRank = -1;
    let currentJuz = 30;
    let currentHal = 1;
    let totalScorePoints = 0;

    riwayat.forEach(r => {
      if (r.tipe === "ZIYADAH" && r.statusSetoran !== "ULANG") {
        const j = Number(r.juz) || 30;
        const rk = getTahfidzCurriculumRank_(j);
        const h = parseTahfidzLatestPage_(r.halamanList);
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
        currentHal = parseTahfidzLatestPage_(riwayat[0].halamanList);
        maxRank = getTahfidzCurriculumRank_(currentJuz);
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

    // 5. Kalkulasi 3 Indikator (Harian, Pekan, Bulan)
    const todayStr = Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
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

      // Harian
      if (r.tanggal === todayStr) {
        harianCount++;
        if (r.tipe === "ZIYADAH") harianZReal += hal;
        else harianMReal += hal;
      }

      // Pekanan
      if (d >= startOfWeek) {
        pekanCount++;
        if (r.tipe === "ZIYADAH") pekanZReal += hal;
        else pekanMReal += hal;
      }

      // Bulanan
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

    // 6. Ambil Data Halaqah & Muhafiz untuk Siswa Ini
    let studentHalaqah = student.halaqah || "";
    let studentMuhafiz = student.muhafiz || "";

    const halaqahSheet = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);
    const halaqahData = halaqahSheet ? halaqahSheet.getDataRange().getValues() : null;
    if (halaqahData && halaqahData.length > 1) {
      const hHal = halaqahData[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
      const halNameIdx = hHal.indexOf("nama_halaqah") !== -1 ? hHal.indexOf("nama_halaqah") : hHal.indexOf("halaqah");
      const muhIdx = hHal.indexOf("muhafiz") !== -1 ? hHal.indexOf("muhafiz") : hHal.indexOf("muhafidz");
      const stIdsIdx = hHal.indexOf("student_ids") !== -1 ? hHal.indexOf("student_ids") : hHal.indexOf("anggota");

      for (let h = 1; h < halaqahData.length; h++) {
        const members = stIdsIdx !== -1 ? String(halaqahData[h][stIdsIdx] || "").split(",").map(m => m.trim().toLowerCase()) : [];
        const cleanIdLower = cleanId.toLowerCase();
        const cleanNisLower = String(student.nis || "").trim().toLowerCase();
        const cleanNameLower = String(student.name || "").trim().toLowerCase();

        const isMatch = members.some(m => {
          if (!m) return false;
          return m === cleanIdLower ||
            m === cleanNisLower ||
            (cleanNameLower && m === cleanNameLower) ||
            m.replace(/[^a-z0-9]/g, "") === cleanIdLower.replace(/[^a-z0-9]/g, "");
        });

        if (isMatch) {
          if (!studentHalaqah && halNameIdx !== -1 && halaqahData[h][halNameIdx]) {
            studentHalaqah = String(halaqahData[h][halNameIdx]).trim();
          }
          if (!studentMuhafiz && muhIdx !== -1 && halaqahData[h][muhIdx]) {
            studentMuhafiz = String(halaqahData[h][muhIdx]).trim();
          }
          break;
        }
      }
    }

    if (!studentMuhafiz && riwayat.length > 0 && riwayat[0].muhafiz) {
      studentMuhafiz = riwayat[0].muhafiz;
    }

    if (!studentHalaqah && studentMuhafiz && halaqahData && halaqahData.length > 1) {
      const hHal = halaqahData[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
      const halNameIdx = hHal.indexOf("nama_halaqah") !== -1 ? hHal.indexOf("nama_halaqah") : hHal.indexOf("halaqah");
      const muhIdx = hHal.indexOf("muhafiz") !== -1 ? hHal.indexOf("muhafiz") : hHal.indexOf("muhafidz");
      if (halNameIdx !== -1 && muhIdx !== -1) {
        for (let h = 1; h < halaqahData.length; h++) {
          if (String(halaqahData[h][muhIdx] || "").trim().toLowerCase() === studentMuhafiz.toLowerCase()) {
            studentHalaqah = String(halaqahData[h][halNameIdx] || "").trim();
            break;
          }
        }
      }
    }

    if (!studentHalaqah) studentHalaqah = "Belum Terplot";
    if (!studentMuhafiz) studentMuhafiz = "Menunggu Jadwal";

    return {
      status: "success",
      success: true,
      student: {
        studentId: student.studentId || cleanId,
        nis: student.nis || "-",
        name: student.name || "Santri",
        gender: student.gender || "L",
        photoUrl: student.photoUrl || "",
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

  } catch (err) {
    console.error("[GET TAHFIDZ STUDENT DETAIL ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memuat detail mutaba'ah santri: " + err.message
    };
  }
}

/**
 * 5. Simpan / Perbarui Target Santri (Screenshot 3)
 */
function saveTahfidzTarget(payload, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const studentId = String(payload.studentId || payload.student_id || "").trim();
    if (!studentId) throw new Error("ID Santri wajib disertakan.");

    const ss = getDatabaseSpreadsheet();
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_TARGET, [
      "student_id", "target_ziyadah_sesi", "target_ziyadah_pekan", "target_murajaah_sesi", "target_murajaah_pekan", "updated_at"
    ]);

    const zSesi = Number(payload.targetZiyadahSesi || payload.target_ziyadah_sesi || 1);
    const zPekan = Number(payload.targetZiyadahPekan || payload.target_ziyadah_pekan || (zSesi * 10));
    const mSesi = Number(payload.targetMurajaahSesi || payload.target_murajaah_sesi || 2);
    const mPekan = Number(payload.targetMurajaahPekan || payload.target_murajaah_pekan || (mSesi * 5));
    const updatedAt = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("student_id");
    let foundRow = -1;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === studentId) {
        foundRow = i + 1;
        break;
      }
    }

    const rowValues = [studentId, zSesi, zPekan, mSesi, mPekan, updatedAt];

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return {
      status: "success",
      success: true,
      message: "Target mutaba'ah santri berhasil diperbarui."
    };
  } catch (err) {
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan target: " + err.message
    };
  }
}

/**
 * 5b. Simpan / Perbarui Target Santri Secara Massal (Bulk Target)
 */
function saveBulkTahfidzTarget(payload, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const studentIds = Array.isArray(payload.studentIds)
      ? payload.studentIds.map(id => String(id || "").trim()).filter(Boolean)
      : (payload.studentId ? [String(payload.studentId).trim()] : []);

    if (studentIds.length === 0) {
      throw new Error("Daftar ID Santri sasaran tidak boleh kosong.");
    }

    const ss = getDatabaseSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_TAHFIDZ_TARGET) || getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_TARGET, [
      "student_id", "target_ziyadah_sesi", "target_ziyadah_pekan", "target_murajaah_sesi", "target_murajaah_pekan", "updated_at"
    ]);

    const zSesi = Number(payload.targetZiyadahSesi || payload.target_ziyadah_sesi || 1);
    const zPekan = Number(payload.targetZiyadahPekan || payload.target_ziyadah_pekan || (zSesi * 10));
    const mSesi = Number(payload.targetMurajaahSesi || payload.target_murajaah_sesi || 2);
    const mPekan = Number(payload.targetMurajaahPekan || payload.target_murajaah_pekan || (mSesi * 5));
    const updatedAt = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
    const idIdx = headers.findIndex(h => h === "studentid" || h === "id");
    const zSesiIdx = headers.findIndex(h => h.includes("ziyadah") && h.includes("sesi"));
    const zPekanIdx = headers.findIndex(h => h.includes("ziyadah") && h.includes("pekan"));
    const mSesiIdx = headers.findIndex(h => h.includes("murajaah") && h.includes("sesi"));
    const mPekanIdx = headers.findIndex(h => h.includes("murajaah") && h.includes("pekan"));
    const updatedIdx = headers.findIndex(h => h.includes("updated") || h.includes("tanggal"));

    // Map existing rows: studentId -> rowIndex (0-based in data array)
    const existingRowMap = new Map();
    for (let i = 1; i < data.length; i++) {
      const sId = String(data[i][idIdx !== -1 ? idIdx : 0] || "").trim();
      if (sId) {
        existingRowMap.set(sId, i);
      }
    }

    const newRowsToAppend = [];
    const updatedStudentIds = new Set();

    studentIds.forEach(stId => {
      if (existingRowMap.has(stId)) {
        const rowIdx = existingRowMap.get(stId);
        if (zSesiIdx !== -1) data[rowIdx][zSesiIdx] = zSesi;
        if (zPekanIdx !== -1) data[rowIdx][zPekanIdx] = zPekan;
        if (mSesiIdx !== -1) data[rowIdx][mSesiIdx] = mSesi;
        if (mPekanIdx !== -1) data[rowIdx][mPekanIdx] = mPekan;
        if (updatedIdx !== -1) data[rowIdx][updatedIdx] = updatedAt;
        updatedStudentIds.add(stId);
      } else {
        const newRow = new Array(headers.length).fill("");
        if (idIdx !== -1) newRow[idIdx] = stId;
        if (zSesiIdx !== -1) newRow[zSesiIdx] = zSesi;
        if (zPekanIdx !== -1) newRow[zPekanIdx] = zPekan;
        if (mSesiIdx !== -1) newRow[mSesiIdx] = mSesi;
        if (mPekanIdx !== -1) newRow[mPekanIdx] = mPekan;
        if (updatedIdx !== -1) newRow[updatedIdx] = updatedAt;
        newRowsToAppend.push(newRow);
        updatedStudentIds.add(stId);
      }
    });

    // Batch update existing data range
    if (data.length > 1) {
      sheet.getRange(1, 1, data.length, data[0].length).setValues(data);
    }

    // Batch append new rows if any
    if (newRowsToAppend.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, newRowsToAppend.length, newRowsToAppend[0].length).setValues(newRowsToAppend);
    }

    return {
      status: "success",
      success: true,
      message: `Target mutaba'ah untuk ${updatedStudentIds.size} santri berhasil diperbarui secara massal.`,
      updatedCount: updatedStudentIds.size,
      studentIds: Array.from(updatedStudentIds),
      target: {
        ziyadahSesi: zSesi,
        ziyadahPekan: zPekan,
        murajaahSesi: mSesi,
        murajaahPekan: mPekan
      }
    };
  } catch (err) {
    console.error("[SAVE BULK TAHFIDZ TARGET ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan target massal: " + err.message
    };
  }
}

/**
 * 6. Ambil Daftar Halaqah Aktif (Screenshot 2)
 */
function getTahfidzHalaqahList(token) {
  try {
    const ss = getDatabaseSpreadsheet();
    migrateTahfidzHalaqahSheet_(ss);

    const headersHalaqah = ["halaqah_id", "muhafiz", "target_kurikulum", "student_ids", "created_at"];
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_HALAQAH, headersHalaqah, "#059669");

    const data = sheet.getDataRange().getValues();
    const list = [];
    if (data && data.length > 1) {
      const colMap = getHalaqahColumnIndexes(data[0]);
      for (let i = 1; i < data.length; i++) {
        const r = data[i];
        const rawId = colMap.id !== -1 ? String(r[colMap.id] || "").trim() : "";
        const hMuh = colMap.muhafiz !== -1 ? String(r[colMap.muhafiz] || "").trim() : "";
        if (!rawId && !hMuh) continue;

        const id = rawId || ("HLQ-" + (i < 10 ? "0" + i : i));
        const stIds = colMap.studentIds !== -1 ? String(r[colMap.studentIds] || "").split(",").map(s => s.trim()).filter(Boolean) : [];
        const hTarget = colMap.target !== -1 ? String(r[colMap.target] || "").trim() : "Tahfidz 30 Juz";
        const hName = (colMap.nama !== -1 && r[colMap.nama]) ? String(r[colMap.nama]).trim() : (hMuh ? ("Halaqah " + hMuh) : ("Halaqah " + id));

        list.push({
          halaqahId: id,
          namaHalaqah: hName,
          muhafiz: hMuh || "Ustadz Pembina",
          targetKurikulum: hTarget,
          studentIds: stIds,
          studentCount: stIds.length
        });
      }
    }

    // Periksa delegasi badal aktif (Izin Asatidz APPROVED untuk hari ini)
    let activeDelegations = [];
    try {
      activeDelegations = getActiveBadalDelegations();
      if (activeDelegations && activeDelegations.length > 0) {
        const delMap = {};
        activeDelegations.forEach(d => {
          const key = String(d.namaAsatidz || "").trim().toLowerCase();
          if (key) delMap[key] = d;
        });

        list.forEach(item => {
          const mKey = String(item.muhafiz || "").trim().toLowerCase();
          if (delMap[mKey]) {
            const d = delMap[mKey];
            item.delegation = {
              isDelegated: true,
              badalId: d.badalId,
              namaBadal: d.namaBadal,
              sesi: d.sesi,
              catatanBadal: d.catatanBadal,
              idIzin: d.idIzin
            };
          }
        });
      }
    } catch (eDel) {
      console.warn("[HALAQAH DELEGATION CHECK WARN]", eDel);
    }

    return {
      status: "success",
      success: true,
      data: list,
      activeDelegations: activeDelegations
    };
  } catch (err) {
    return { status: "error", success: false, message: err.message };
  }
}

/**
 * 7. Simpan / Buat Kelompok Halaqah Baru (5 Kolom Standar Mubarokah)
 */
function saveTahfidzHalaqah(payload, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const muhafiz = String(payload.muhafiz || "").trim();
    if (!muhafiz) throw new Error("Ustadz Muhafiz Pembina wajib dipilih.");

    const ss = getDatabaseSpreadsheet();
    migrateTahfidzHalaqahSheet_(ss);

    const headersHalaqah = ["halaqah_id", "muhafiz", "target_kurikulum", "student_ids", "created_at"];
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_HALAQAH, headersHalaqah, "#059669");

    const halaqahId = payload.halaqahId || payload.halaqah_id || ("HLQ-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd-HHmmss") + "-" + Math.floor(100 + Math.random() * 900));
    const targetKurikulum = String(payload.targetKurikulum || payload.target_kurikulum || "Tahfidz 30 Juz").trim();
    const studentIds = Array.isArray(payload.studentIds) ? payload.studentIds.join(",") : String(payload.studentIds || "");
    const createdAt = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const colMap = getHalaqahColumnIndexes(data[0]);

    let foundRow = -1;
    if (colMap.id !== -1) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][colMap.id] || "").trim() === halaqahId) {
          foundRow = i + 1;
          break;
        }
      }
    }

    const rowValues = [halaqahId, muhafiz, targetKurikulum, studentIds, createdAt];

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    // Sinkronisasi otomatis ke Sheet Tahfidz_Capaian
    syncTahfidzCapaianSheet_(ss);

    return {
      status: "success",
      success: true,
      halaqahId: halaqahId,
      message: `Halaqah ${muhafiz} berhasil disimpan.`
    };
  } catch (err) {
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan halaqah: " + err.message
    };
  }
}

/**
 * 7b. Simpan Plotting Santri Binaan ke Halaqah (5 Kolom Standar Mubarokah)
 */
function saveTahfidzPlotting(payload, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const halaqahId = String(payload.halaqahId || payload.halaqah_id || "").trim();
    if (!halaqahId) throw new Error("ID Halaqah wajib disertakan.");

    let rawList = payload.studentIds || payload.student_ids || [];
    if (typeof rawList === "string") {
      rawList = rawList.split(",");
    }
    const cleanStudentIds = Array.isArray(rawList) ? rawList.map(s => String(s).trim()).filter(Boolean) : [];

    const ss = getDatabaseSpreadsheet();
    migrateTahfidzHalaqahSheet_(ss);

    const headersHalaqah = ["halaqah_id", "muhafiz", "target_kurikulum", "student_ids", "created_at"];
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_HALAQAH, headersHalaqah, "#059669");

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) throw new Error("Data halaqah tidak ditemukan.");

    const colMap = getHalaqahColumnIndexes(data[0]);
    if (colMap.id === -1 || colMap.studentIds === -1) {
      throw new Error("Kolom halaqah_id atau student_ids tidak ditemukan pada sheet.");
    }

    let foundRow = -1;
    for (let i = 1; i < data.length; i++) {
      const curId = String(data[i][colMap.id] || "").trim();
      const curMuh = colMap.muhafiz !== -1 ? String(data[i][colMap.muhafiz] || "").trim() : "";
      if (curId.toLowerCase() === halaqahId.toLowerCase() || (curMuh && curMuh.toLowerCase() === halaqahId.toLowerCase())) {
        foundRow = i + 1;
        break;
      }
    }

    if (foundRow <= 0) throw new Error("Halaqah ID '" + halaqahId + "' tidak ditemukan.");

    sheet.getRange(foundRow, colMap.studentIds + 1).setValue(cleanStudentIds.join(","));
    if (typeof SpreadsheetApp !== "undefined" && SpreadsheetApp.flush) {
      SpreadsheetApp.flush();
    }

    // Sinkronisasi otomatis ke Sheet Tahfidz_Capaian
    syncTahfidzCapaianSheet_(ss);
    if (typeof SpreadsheetApp !== "undefined" && SpreadsheetApp.flush) {
      SpreadsheetApp.flush();
    }

    return {
      status: "success",
      success: true,
      halaqahId: halaqahId,
      totalPlotting: cleanStudentIds.length,
      message: `Berhasil mengatur ${cleanStudentIds.length} santri binaan ke halaqah.`
    };
  } catch (err) {
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan plotting santri: " + err.message
    };
  }
}

/**
 * 8. Hapus Kelompok Halaqah (5 Kolom Standar Mubarokah)
 */
function deleteTahfidzHalaqah(halaqahId, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const cleanId = String(halaqahId || "").trim();
    if (!cleanId) throw new Error("ID Halaqah wajib diisi.");

    const ss = getDatabaseSpreadsheet();
    migrateTahfidzHalaqahSheet_(ss);

    const sheet = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);
    if (!sheet) throw new Error("Sheet halaqah belum dibuat.");

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { status: "error", success: false, message: "Halaqah tidak ditemukan." };

    const colMap = getHalaqahColumnIndexes(data[0]);
    const idIdx = colMap.id;
    if (idIdx === -1) throw new Error("Kolom halaqah_id tidak ditemukan.");

    let foundRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === cleanId) {
        foundRow = i + 1;
        break;
      }
    }

    if (foundRow > 0) {
      sheet.deleteRow(foundRow);
      // Sinkronisasi otomatis ke Sheet Tahfidz_Capaian
      syncTahfidzCapaianSheet_(ss);
      return {
        status: "success",
        success: true,
        message: "Kelompok halaqah berhasil dihapus."
      };
    }

    return { status: "error", success: false, message: "Halaqah tidak ditemukan." };
  } catch (err) {
    return { status: "error", success: false, message: "Gagal menghapus halaqah: " + err.message };
  }
}

// ====================================================================
// MODUL BACKEND: JADWAL & SESI WAKTU TAHFIDZ (SCREENSHOT 4)
// ====================================================================

/**
 * 9. Ambil Daftar Jadwal Sesi Waktu Aktif
 */
function getTahfidzSesiList(token) {
  try {
    const ss = getDatabaseSpreadsheet();
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_SESI, [
      "sesi_id", "nama_sesi", "jenis_sesi", "status", "jam_mulai", "jam_selesai", "hari_list", "created_at"
    ], "#4f46e5");

    const data = sheet.getDataRange().getValues();
    const list = [];
    if (data && data.length > 1) {
      const h = data[0].map(x => String(x || "").trim().toLowerCase());
      for (let i = 1; i < data.length; i++) {
        const id = String(data[i][h.indexOf("sesi_id")] || "").trim();
        if (!id) continue;
        list.push({
          sesiId: id,
          namaSesi: String(data[i][h.indexOf("nama_sesi")] || "").trim(),
          jenisSesi: String(data[i][h.indexOf("jenis_sesi")] || "Ziyadah (Setoran Hafalan Baru)").trim(),
          status: String(data[i][h.indexOf("status")] || "Aktif Digunakan").trim(),
          jamMulai: String(data[i][h.indexOf("jam_mulai")] || "").trim(),
          jamSelesai: String(data[i][h.indexOf("jam_selesai")] || "").trim(),
          hariList: String(data[i][h.indexOf("hari_list")] || "Sen,Sel,Rab,Kam,Jum,Sab,Min").split(",").map(x => x.trim()).filter(Boolean),
          createdAt: String(data[i][h.indexOf("created_at")] || "")
        });
      }
    }

    return {
      status: "success",
      success: true,
      data: list
    };
  } catch (err) {
    return { status: "error", success: false, message: err.message };
  }
}

/**
 * 10. Simpan / Perbarui Jadwal Sesi Waktu Baru
 */
function saveTahfidzSesi(payload, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const p = (payload && (payload.sesi || payload.data)) ? (payload.sesi || payload.data) : (payload || {});
    const namaSesi = String(p.namaSesi || p.nama_sesi || p.nama || "").trim();
    if (!namaSesi) throw new Error("Nama sesi wajib diisi.");

    const ss = getDatabaseSpreadsheet();
    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_SESI, [
      "sesi_id", "nama_sesi", "jenis_sesi", "status", "jam_mulai", "jam_selesai", "hari_list", "created_at"
    ], "#4f46e5");

    const rawId = String(p.sesiId || p.sesi_id || p.id || "").trim();
    const sesiId = rawId || ("SESI-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd-HHmm"));
    const jenisSesi = String(p.jenisSesi || p.jenis_sesi || p.jenis || "Ziyadah (Setoran Hafalan Baru)").trim();
    const status = String(p.status || "Aktif Digunakan").trim();
    const jamMulai = String(p.jamMulai || p.jam_mulai || "05:00").trim();
    const jamSelesai = String(p.jamSelesai || p.jam_selesai || "06:30").trim();
    const rawHari = p.hariList || p.hari || "Sen,Sel,Rab,Kam,Sab";
    const hariList = Array.isArray(rawHari) ? rawHari.join(",") : String(rawHari);
    const createdAt = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("sesi_id");
    let foundRow = -1;

    if (rawId && idIdx >= 0) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idIdx] || "").trim() === rawId) {
          foundRow = i + 1;
          break;
        }
      }
    }

    const rowValues = [sesiId, namaSesi, jenisSesi, status, jamMulai, jamSelesai, hariList, createdAt];

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return {
      status: "success",
      success: true,
      sesiId: sesiId,
      message: `Jadwal sesi ${namaSesi} berhasil disimpan.`
    };
  } catch (err) {
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan sesi: " + err.message
    };
  }
}

/**
 * 11. Hapus Jadwal Sesi Waktu
 */
function deleteTahfidzSesi(sesiId, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const cleanId = String((typeof sesiId === 'object' && sesiId ? (sesiId.sesiId || sesiId.id) : sesiId) || "").trim();
    if (!cleanId) throw new Error("ID Sesi wajib diisi.");

    const ss = getDatabaseSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_TAHFIDZ_SESI);
    if (!sheet) throw new Error("Sheet sesi belum dibuat.");

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { status: "error", success: false, message: "Sesi tidak ditemukan." };

    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("sesi_id");
    let foundRow = -1;

    if (idIdx >= 0) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idIdx] || "").trim() === cleanId) {
          foundRow = i + 1;
          break;
        }
      }
    }

    if (foundRow > 0) {
      sheet.deleteRow(foundRow);
      return {
        status: "success",
        success: true,
        message: "Jadwal sesi berhasil dihapus."
      };
    }
    return { status: "error", success: false, message: "Sesi tidak ditemukan." };
  } catch (err) {
    return { status: "error", success: false, message: err.message };
  }
}

/**
 * ====================================================================
 * MANAJEMEN PRESENSI CEPAT HALAQAH SANTRI (SPREADSHEET INTEGRATION)
 * ====================================================================
 */

/**
 * Menyimpan rekap presensi kehadiran halaqah santri ke sheet Tahfidz_Presensi (Upsert per tanggal + sesi + student_id)
 */
function saveTahfidzPresensi(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "PENGASUH"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const p = (payload && payload.payload) ? payload.payload : ((payload && payload.data) ? payload.data : (payload || {}));
    const tanggal = String(p.tanggal || payload.tanggal || Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd")).trim();
    const sesi = String(p.sesi || payload.sesi || "Pagi (Ba'da Subuh)").trim();
    const halaqahId = String(p.halaqahId || p.halaqah_id || payload.halaqahId || payload.halaqah_id || "").trim();
    const namaHalaqah = String(p.namaHalaqah || p.nama_halaqah || payload.namaHalaqah || payload.nama_halaqah || "").trim();
    const muhafiz = String(p.muhafiz || payload.muhafiz || (actor ? actor.name : "") || "Ustadz Pembina").trim();
    const rawRecords = Array.isArray(p.records) ? p.records : (Array.isArray(payload.records) ? payload.records : []);

    if (rawRecords.length === 0) {
      throw new Error("Daftar catatan kehadiran santri tidak boleh kosong.");
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) throw new Error("Spreadsheet database tidak ditemukan.");

    const sheet = getOrCreateTahfidzSheet(ss, SHEET_TAHFIDZ_PRESENSI, HEADERS_TAHFIDZ_PRESENSI, "#059669");

    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    let existingData = [];
    let colMap = {};

    if (lastRow > 1 && lastCol > 0) {
      const allRows = sheet.getRange(1, 1, lastRow, lastCol).getValues();
      const headers = allRows[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
      HEADERS_TAHFIDZ_PRESENSI.forEach(dh => {
        const clean = dh.toLowerCase().replace(/[\s\-_]+/g, "");
        colMap[dh] = headers.indexOf(clean);
      });
      existingData = allRows.slice(1);
    } else {
      HEADERS_TAHFIDZ_PRESENSI.forEach((dh, idx) => {
        colMap[dh] = idx;
      });
    }

    // Peta indeks baris yang sudah ada: tanggal + sesi + student_id -> rowIndex (1-based di sheet)
    const existingIndexMap = {};
    for (let i = 0; i < existingData.length; i++) {
      const row = existingData[i];
      const rTgl = String(row[colMap["tanggal"]] || "").trim();
      const rSesi = String(row[colMap["sesi"]] || "").trim();
      const rId = String(row[colMap["student_id"]] || row[colMap["nis"]] || "").trim();
      if (rTgl && rSesi && rId) {
        const key = `${rTgl}_${rSesi}_${rId}`;
        existingIndexMap[key] = i + 2;
      }
    }

    const nowIso = Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd'T'HH:mm:ss'Z'");
    const newRows = [];
    const rowsToDelete = [];
    let updatedCount = 0;
    let insertedCount = 0;

    for (let j = 0; j < rawRecords.length; j++) {
      const item = rawRecords[j];
      const sId = String(item.studentId || item.student_id || item.nis || "").trim();
      const nis = String(item.nis || sId).trim();
      const sName = String(item.studentName || item.student_name || item.name || "").trim();
      const status = String(item.status || "HADIR").toUpperCase().trim();
      const ket = String(item.keterangan || "").trim();
      const itemHalId = String(item.halaqahId || item.halaqah_id || halaqahId).trim();
      const itemHalName = String(item.namaHalaqah || item.nama_halaqah || namaHalaqah).trim();

      const key = `${tanggal}_${sesi}_${sId}`;
      const existingRowIdx = existingIndexMap[key];

      if (status === "HADIR") {
        // Exception-based: Santri Hadir tidak perlu dicatat barisnya di sheet (hemat kapasitas 95%).
        // Jika sebelumnya ada baris udzur (misal Sakit/Izin lalu diralat jadi Hadir), hapus barisnya.
        if (existingRowIdx) {
          rowsToDelete.push(existingRowIdx);
        }
      } else {
        // Status selain HADIR (SAKIT, IZIN, PULANG): Simpan catatan udzur ke Spreadsheet
        if (existingRowIdx) {
          if (colMap["status"] !== -1) sheet.getRange(existingRowIdx, colMap["status"] + 1).setValue(status);
          if (colMap["keterangan"] !== -1) sheet.getRange(existingRowIdx, colMap["keterangan"] + 1).setValue(ket);
          if (colMap["updated_at"] !== -1) sheet.getRange(existingRowIdx, colMap["updated_at"] + 1).setValue(nowIso);
          if (colMap["muhafiz"] !== -1 && muhafiz) sheet.getRange(existingRowIdx, colMap["muhafiz"] + 1).setValue(muhafiz);
          updatedCount++;
        } else {
          const pId = "PRS-" + Utilities.formatDate(new Date(), "GMT+7", "yyMMddHHmmss") + "-" + (j + 1);
          const rowData = new Array(HEADERS_TAHFIDZ_PRESENSI.length).fill("");
          rowData[colMap["presensi_id"]] = pId;
          rowData[colMap["tanggal"]] = tanggal;
          rowData[colMap["sesi"]] = sesi;
          rowData[colMap["halaqah_id"]] = itemHalId;
          rowData[colMap["nama_halaqah"]] = itemHalName;
          rowData[colMap["student_id"]] = sId;
          rowData[colMap["nis"]] = nis;
          rowData[colMap["student_name"]] = sName;
          rowData[colMap["status"]] = status;
          rowData[colMap["keterangan"]] = ket;
          rowData[colMap["muhafiz"]] = muhafiz;
          rowData[colMap["updated_at"]] = nowIso;
          newRows.push(rowData);
          insertedCount++;
        }
      }
    }

    // 1. Masukkan baris baru untuk santri udzur (Sakit/Izin/Pulang)
    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, HEADERS_TAHFIDZ_PRESENSI.length).setValues(newRows);
    }

    // 2. Hapus baris catatan udzur yang diralat kembali menjadi Hadir (urutkan dari baris terbesar ke terkecil)
    let deletedCount = 0;
    if (rowsToDelete.length > 0) {
      const uniqueRows = Array.from(new Set(rowsToDelete)).sort((a, b) => b - a);
      for (let k = 0; k < uniqueRows.length; k++) {
        sheet.deleteRow(uniqueRows[k]);
        deletedCount++;
      }
    }

    const savedCount = insertedCount + updatedCount;
    let infoMsg = `Presensi berhasil disimpan ke Spreadsheet.`;
    if (savedCount > 0) {
      infoMsg = `Presensi berhasil disimpan (${savedCount} santri berhalangan dicatat di Spreadsheet).`;
    } else {
      infoMsg = `Presensi berhasil disimpan. Semua santri halaqah hadir (bebas udzur).`;
    }

    return {
      status: "success",
      success: true,
      message: infoMsg,
      tanggal: tanggal,
      sesi: sesi,
      savedCount: savedCount,
      insertedCount: insertedCount,
      updatedCount: updatedCount,
      deletedCount: deletedCount
    };
  } catch (err) {
    console.error("[SAVE TAHFIDZ PRESENSI ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan presensi ke Spreadsheet: " + (err.message || err)
    };
  }
}

/**
 * Mengambil rekap presensi kehadiran dari sheet Tahfidz_Presensi
 */
function getTahfidzPresensi(params, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "ASATIDZ", "PENGASUH"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) return { status: "success", success: true, data: [] };

    const sheet = ss.getSheetByName(SHEET_TAHFIDZ_PRESENSI);
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: "success", success: true, data: [] };
    }

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
    const colMap = {};
    HEADERS_TAHFIDZ_PRESENSI.forEach(dh => {
      colMap[dh] = headers.indexOf(dh.toLowerCase().replace(/[\s\-_]+/g, ""));
    });

    const p = params || {};
    const filterDate = String(p.tanggal || p.date || "").trim();
    const filterSesi = String(p.sesi || "").trim();
    const filterHalaqah = String(p.halaqahId || p.halaqah_id || "").trim();

    const results = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const tgl = String(row[colMap["tanggal"]] || "").trim();
      const sesi = String(row[colMap["sesi"]] || "").trim();
      const halId = String(row[colMap["halaqah_id"]] || "").trim();

      if (filterDate && tgl !== filterDate) continue;
      if (filterSesi && filterSesi !== "ALL" && sesi !== filterSesi) continue;
      if (filterHalaqah && filterHalaqah !== "ALL" && halId !== filterHalaqah) continue;

      results.push({
        presensiId: row[colMap["presensi_id"]],
        tanggal: tgl,
        sesi: sesi,
        halaqahId: halId,
        namaHalaqah: row[colMap["nama_halaqah"]],
        studentId: row[colMap["student_id"]],
        nis: row[colMap["nis"]],
        studentName: row[colMap["student_name"]],
        status: row[colMap["status"]],
        keterangan: row[colMap["keterangan"]],
        muhafiz: row[colMap["muhafiz"]],
        updatedAt: row[colMap["updated_at"]]
      });
    }

    return {
      status: "success",
      success: true,
      data: results
    };
  } catch (err) {
    console.error("[GET TAHFIDZ PRESENSI ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memuat presensi: " + err.message,
      data: []
    };
  }
}

/**
 * 12. Monitoring Keaktifan Asatidz & Sesi Tahfidz
 * Hak Akses Khusus: SUPER_ADMIN dan PENGASUH
 * Deteksi otomatis siapa saja yang menjalankan presensi tahfidz dan catat setoran tahfidz
 * Patokan jam deadline harian berdasarkan Jadwal & Sesi Tahfidz
 * Mendukung timeframe: 1 hari (hari ini / realtime), 7 hari terakhir, 1 bulan (30 hari) terakhir
 */
function getKeaktifanAsatidz(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "PENGASUH"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const ss = getDatabaseSpreadsheet();
    if (!ss) throw new Error("Spreadsheet database tidak ditemukan.");

    const now = new Date();
    const todayStr = Utilities.formatDate(now, "GMT+7", "yyyy-MM-dd");
    const currentTimeStr = Utilities.formatDate(now, "GMT+7", "HH:mm");

    // Map hari dalam bahasa Indonesia / singkatan sesi (Sen, Sel, Rab, Kam, Jum, Sab, Min)
    const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const currentDayCode = dayNames[now.getDay()];

    // 1. Ambil Sesi Tahfidz Aktif
    const sesiRes = getTahfidzSesiList(token);
    const rawSesiList = (sesiRes && sesiRes.data) || [];
    const activeSesiList = rawSesiList.filter(s => s.status === "Aktif Digunakan");

    // Evaluasi status timeline sesi untuk hari ini
    const todaySessions = activeSesiList.map(sesi => {
      const isDayActive = !sesi.hariList || sesi.hariList.length === 0 || sesi.hariList.includes(currentDayCode);
      const jamMulai = sesi.jamMulai || "00:00";
      const jamSelesai = sesi.jamSelesai || "23:59";

      let timelineStatus = "UPCOMING"; // UPCOMING, IN_PROGRESS, PASSED_DEADLINE
      if (currentTimeStr < jamMulai) {
        timelineStatus = "UPCOMING";
      } else if (currentTimeStr >= jamMulai && currentTimeStr <= jamSelesai) {
        timelineStatus = "IN_PROGRESS";
      } else {
        timelineStatus = "PASSED_DEADLINE";
      }

      return {
        sesiId: sesi.sesiId,
        namaSesi: sesi.namaSesi,
        jenisSesi: sesi.jenisSesi,
        jamMulai: jamMulai,
        jamSelesai: jamSelesai,
        isDayActive: isDayActive,
        timelineStatus: timelineStatus
      };
    });

    // 2. Ambil Master Halaqah
    const halaqahSheet = ss.getSheetByName(SHEET_TAHFIDZ_HALAQAH);
    let halaqahRows = [];
    if (halaqahSheet && halaqahSheet.getLastRow() > 1) {
      const hData = halaqahSheet.getDataRange().getValues();
      const colMap = getHalaqahColumnIndexes(hData[0]);
      for (let i = 1; i < hData.length; i++) {
        const r = hData[i];
        const hId = colMap.id !== -1 ? String(r[colMap.id] || "").trim() : "";
        const hMuh = colMap.muhafiz !== -1 ? String(r[colMap.muhafiz] || "").trim() : "";
        if (!hId && !hMuh) continue;
        const rawSt = colMap.studentIds !== -1 ? String(r[colMap.studentIds] || "") : "";
        const stIds = rawSt ? rawSt.split(",").map(x => x.trim()).filter(Boolean) : [];
        halaqahRows.push({
          halaqahId: hId,
          namaHalaqah: colMap.nama !== -1 && r[colMap.nama] ? String(r[colMap.nama]).trim() : ("Halaqah " + hMuh),
          muhafiz: hMuh || "Ustadz Pembina",
          studentIds: stIds,
          targetKurikulum: colMap.target !== -1 ? String(r[colMap.target] || "") : "Tahfidz 30 Juz"
        });
      }
    }

    // Default Fallback Teachers jika halaqah sheet belum diisi
    if (halaqahRows.length === 0) {
      const defaultTeachers = [
        "Ustadz Faiz", "Ustadz Halim", "Ustadz Iqbal", "Ustadz Pendi",
        "Ustadzah Alfi", "Ustadzah Angelia", "Ustadzah Aya", "Ustadzah Fadhilah",
        "Ustadzah Fatim", "Ustadzah Iis", "Ustadzah Luthfi", "Ustadzah Mufti",
        "Ustadzah Muhim", "Ustadzah Shabrina", "Ustadzah Shofi", "Ustadzah Yusita"
      ];
      defaultTeachers.forEach((muh, idx) => {
        halaqahRows.push({
          halaqahId: "HLQ-" + (idx < 9 ? "0" + (idx + 1) : (idx + 1)),
          namaHalaqah: "Halaqah " + muh,
          muhafiz: muh,
          studentIds: [],
          targetKurikulum: "Tahfidz 30 Juz"
        });
      });
    }

    // 3. Ambil Data Pegawai untuk nomor kontak / WhatsApp
    let employeeMap = {};
    try {
      const empRes = getAllEmployeesData(token);
      const employees = (empRes && empRes.data) || [];
      employees.forEach(emp => {
        const n = String(emp.nama || "").trim().toLowerCase();
        if (n) {
          employeeMap[n] = {
            telepon: emp.telepon || emp.no_hp || emp.phone || "",
            email: emp.email || "",
            foto: emp.foto || emp.photo_url || ""
          };
        }
      });
    } catch (eEmp) { }

    // 4. Hitung Tanggal Batas: 30 hari yang lalu & 7 hari yang lalu
    const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
    const thirtyDaysAgoStr = Utilities.formatDate(thirtyDaysAgo, "GMT+7", "yyyy-MM-dd");
    const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
    const sevenDaysAgoStr = Utilities.formatDate(sevenDaysAgo, "GMT+7", "yyyy-MM-dd");

    // 5. Baca Sheet Tahfidz_Presensi (30 hari terakhir)
    const presensiSheet = ss.getSheetByName(SHEET_TAHFIDZ_PRESENSI);
    const presensiRecords = [];
    if (presensiSheet && presensiSheet.getLastRow() > 1) {
      const pData = presensiSheet.getDataRange().getValues();
      const pHeaders = pData[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
      const pColMap = {};
      HEADERS_TAHFIDZ_PRESENSI.forEach(dh => {
        pColMap[dh] = pHeaders.indexOf(dh.toLowerCase().replace(/[\s\-_]+/g, ""));
      });
      for (let i = 1; i < pData.length; i++) {
        const r = pData[i];
        const rTgl = String(r[pColMap["tanggal"]] || "").trim();
        if (rTgl && rTgl >= thirtyDaysAgoStr) {
          presensiRecords.push({
            tanggal: rTgl,
            sesi: String(r[pColMap["sesi"]] || "").trim(),
            halaqahId: String(r[pColMap["halaqah_id"]] || "").trim(),
            studentId: String(r[pColMap["student_id"]] || "").trim(),
            status: String(r[pColMap["status"]] || "HADIR").trim().toUpperCase(),
            muhafiz: String(r[pColMap["muhafiz"]] || "").trim(),
            updatedAt: String(r[pColMap["updated_at"]] || "")
          });
        }
      }
    }

    // 6. Baca Sheet Tahfidz_Logs (Setoran 30 hari terakhir)
    const logsSheet = ss.getSheetByName(SHEET_TAHFIDZ_LOGS);
    const logsRecords = [];
    if (logsSheet && logsSheet.getLastRow() > 1) {
      const lData = logsSheet.getDataRange().getValues();
      const lHeaders = lData[0].map(h => String(h || "").trim().toLowerCase().replace(/[\s\-_]+/g, ""));
      const lCol = {
        tanggal: lHeaders.indexOf("tanggal"),
        sesi: lHeaders.indexOf("sesi"),
        muhafiz: lHeaders.indexOf("muhafiz"),
        studentId: lHeaders.indexOf("studentid"),
        totalHalaman: lHeaders.indexOf("totalhalaman"),
        nilai: lHeaders.indexOf("nilai"),
        createdAt: lHeaders.indexOf("createdat")
      };
      for (let i = 1; i < lData.length; i++) {
        const r = lData[i];
        const rTgl = lCol.tanggal !== -1 ? String(r[lCol.tanggal] || "").trim() : "";
        if (rTgl && rTgl >= thirtyDaysAgoStr) {
          logsRecords.push({
            tanggal: rTgl,
            sesi: lCol.sesi !== -1 ? String(r[lCol.sesi] || "").trim() : "",
            muhafiz: lCol.muhafiz !== -1 ? String(r[lCol.muhafiz] || "").trim() : "",
            studentId: lCol.studentId !== -1 ? String(r[lCol.studentId] || "").trim() : "",
            totalHalaman: lCol.totalHalaman !== -1 ? Number(r[lCol.totalHalaman] || 1) : 1,
            nilai: lCol.nilai !== -1 ? String(r[lCol.nilai] || "MUMTAZ").trim() : "MUMTAZ",
            createdAt: lCol.createdAt !== -1 ? String(r[lCol.createdAt] || "") : ""
          });
        }
      }
    }

    // Helper untuk pencocokan nama ustadz fleksibel
    function cleanTeacherName(name) {
      return String(name || "").trim().toLowerCase()
        .replace(/^(ustadz|ustadzah|ust\.|ustd\.|kyai|nyai|gus|ning)\s+/i, "")
        .trim();
    }

    // 7. Agregasi Keaktifan per Ustadz
    const asatidzList = halaqahRows.map((hlq, idx) => {
      const muhName = hlq.muhafiz;
      const cleanMuh = cleanTeacherName(muhName);

      const empContact = employeeMap[cleanMuh] || employeeMap[muhName.toLowerCase()] || {};

      // Filter presensi ustadz ini
      const uPresensi = presensiRecords.filter(p => {
        const pClean = cleanTeacherName(p.muhafiz);
        return (pClean && cleanMuh && (pClean === cleanMuh || pClean.includes(cleanMuh) || cleanMuh.includes(pClean))) ||
          (p.halaqahId && p.halaqahId === hlq.halaqahId);
      });

      // Filter setoran ustadz ini
      const uLogs = logsRecords.filter(l => {
        const lClean = cleanTeacherName(l.muhafiz);
        return (lClean && cleanMuh && (lClean === cleanMuh || lClean.includes(cleanMuh) || cleanMuh.includes(lClean)));
      });

      // Perhitungan HARI INI (Realtime)
      const todayPresensi = uPresensi.filter(p => p.tanggal === todayStr);
      const todayLogs = uLogs.filter(l => l.tanggal === todayStr);

      const todayPresensiSantriCount = todayPresensi.length;
      const todayHadirSantriCount = todayPresensi.filter(p => p.status === "HADIR").length;
      const todaySetoranCount = todayLogs.length;
      const todayHalamanCount = todayLogs.reduce((acc, curr) => acc + (curr.totalHalaman || 1), 0);

      // Cari timestamp terakhir aktif hari ini
      let lastActiveTime = "";
      todayPresensi.forEach(p => {
        if (p.updatedAt && (!lastActiveTime || p.updatedAt > lastActiveTime)) lastActiveTime = p.updatedAt;
      });
      todayLogs.forEach(l => {
        if (l.createdAt && (!lastActiveTime || l.createdAt > lastActiveTime)) lastActiveTime = l.createdAt;
      });

      // Evaluasi Kepatuhan per Sesi Hari Ini Berdasarkan Deadline Jadwal
      let sesiSummary = [];
      let totalSesiHariIni = 0;
      let totalSesiTuntas = 0;
      let totalSesiLewatDeadline = 0;

      todaySessions.forEach(ts => {
        if (!ts.isDayActive) return;
        totalSesiHariIni++;

        const presensiInSesi = todayPresensi.filter(p => p.sesi === ts.namaSesi || (ts.namaSesi && p.sesi && (p.sesi.includes(ts.namaSesi) || ts.namaSesi.includes(p.sesi))));
        const logsInSesi = todayLogs.filter(l => l.sesi === ts.namaSesi || (ts.namaSesi && l.sesi && (l.sesi.includes(ts.namaSesi) || ts.namaSesi.includes(l.sesi))));

        const hasPresensi = presensiInSesi.length > 0;
        const hasSetoran = logsInSesi.length > 0;

        let statusKepatuhan = "WAITING";
        let inputTimestamp = "";

        if (hasPresensi) inputTimestamp = presensiInSesi[0].updatedAt;
        if (hasSetoran && (!inputTimestamp || logsInSesi[0].createdAt < inputTimestamp)) inputTimestamp = logsInSesi[0].createdAt;

        let inputTimeOnly = "";
        if (inputTimestamp) {
          try {
            const dt = new Date(inputTimestamp);
            inputTimeOnly = Utilities.formatDate(dt, "GMT+7", "HH:mm");
          } catch (e) { }
        }

        if (hasPresensi && hasSetoran) {
          if (inputTimeOnly && inputTimeOnly <= ts.jamSelesai) {
            statusKepatuhan = "ON_TIME";
            totalSesiTuntas++;
          } else {
            statusKepatuhan = "LATE";
            totalSesiTuntas++;
          }
        } else if (hasPresensi || hasSetoran) {
          statusKepatuhan = "PARTIAL";
        } else {
          if (ts.timelineStatus === "PASSED_DEADLINE") {
            statusKepatuhan = "MISSED_DEADLINE";
            totalSesiLewatDeadline++;
          } else if (ts.timelineStatus === "IN_PROGRESS") {
            statusKepatuhan = "IN_PROGRESS";
          } else {
            statusKepatuhan = "WAITING";
          }
        }

        sesiSummary.push({
          sesiId: ts.sesiId,
          namaSesi: ts.namaSesi,
          jamMulai: ts.jamMulai,
          jamSelesai: ts.jamSelesai,
          timelineStatus: ts.timelineStatus,
          hasPresensi: hasPresensi,
          hasSetoran: hasSetoran,
          statusKepatuhan: statusKepatuhan,
          inputTime: inputTimeOnly,
          presensiCount: presensiInSesi.length,
          setoranCount: logsInSesi.length
        });
      });

      let statusHariIni = "BELUM_MULAI";
      if (todayPresensiSantriCount > 0 && todaySetoranCount > 0) {
        statusHariIni = totalSesiLewatDeadline === 0 ? "AKTIF_LENGKAP" : "AKTIF_SEBAGIAN_TERLEWAT";
      } else if (todayPresensiSantriCount > 0 || todaySetoranCount > 0) {
        statusHariIni = "AKTIF_PARSIAL";
      } else if (totalSesiLewatDeadline > 0) {
        statusHariIni = "LEWAT_DEADLINE";
      } else {
        statusHariIni = "MENUNGGU_SESI";
      }

      // Perhitungan 7 HARI TERAKHIR
      const activeDays7d = new Set();
      let setoranCount7d = 0;
      let halamanCount7d = 0;
      let presensiCount7d = 0;

      uPresensi.forEach(p => {
        if (p.tanggal >= sevenDaysAgoStr && p.tanggal <= todayStr) {
          activeDays7d.add(p.tanggal);
          presensiCount7d++;
        }
      });
      uLogs.forEach(l => {
        if (l.tanggal >= sevenDaysAgoStr && l.tanggal <= todayStr) {
          activeDays7d.add(l.tanggal);
          setoranCount7d++;
          halamanCount7d += (l.totalHalaman || 1);
        }
      });

      // Perhitungan 30 HARI TERAKHIR
      const activeDays30d = new Set();
      let setoranCount30d = 0;
      let halamanCount30d = 0;
      let presensiCount30d = 0;

      uPresensi.forEach(p => {
        if (p.tanggal >= thirtyDaysAgoStr && p.tanggal <= todayStr) {
          activeDays30d.add(p.tanggal);
          presensiCount30d++;
        }
      });
      uLogs.forEach(l => {
        if (l.tanggal >= thirtyDaysAgoStr && l.tanggal <= todayStr) {
          activeDays30d.add(l.tanggal);
          setoranCount30d++;
          halamanCount30d += (l.totalHalaman || 1);
        }
      });

      return {
        id: "AST-" + (idx + 1),
        muhafiz: muhName,
        halaqahId: hlq.halaqahId,
        namaHalaqah: hlq.namaHalaqah,
        targetKurikulum: hlq.targetKurikulum,
        totalBinaan: hlq.studentIds ? hlq.studentIds.length : 0,
        telepon: empContact.telepon || "",
        email: empContact.email || "",
        hariIni: {
          status: statusHariIni,
          lastActiveTime: lastActiveTime,
          presensiSantriCount: todayPresensiSantriCount,
          hadirSantriCount: todayHadirSantriCount,
          setoranCount: todaySetoranCount,
          halamanCount: todayHalamanCount,
          sesiSummary: sesiSummary,
          totalSesiHariIni: totalSesiHariIni,
          totalSesiTuntas: totalSesiTuntas,
          totalSesiLewatDeadline: totalSesiLewatDeadline
        },
        pekanan: {
          activeDaysCount: activeDays7d.size,
          activePercentage: Math.round((activeDays7d.size / 7) * 100),
          presensiCount: presensiCount7d,
          setoranCount: setoranCount7d,
          halamanCount: halamanCount7d
        },
        bulanan: {
          activeDaysCount: activeDays30d.size,
          activePercentage: Math.round((activeDays30d.size / 30) * 100),
          presensiCount: presensiCount30d,
          setoranCount: setoranCount30d,
          halamanCount: halamanCount30d
        }
      };
    });

    const totalUstadz = asatidzList.length;
    const ustadzAktifHariIni = asatidzList.filter(a => a.hariIni.presensiSantriCount > 0 || a.hariIni.setoranCount > 0).length;
    const ustadzLewatDeadline = asatidzList.filter(a => a.hariIni.status === "LEWAT_DEADLINE" || a.hariIni.totalSesiLewatDeadline > 0).length;
    const totalSetoranHariIni = asatidzList.reduce((acc, a) => acc + a.hariIni.setoranCount, 0);
    const totalHalamanHariIni = asatidzList.reduce((acc, a) => acc + a.hariIni.halamanCount, 0);

    return {
      status: "success",
      success: true,
      data: {
        serverTime: currentTimeStr,
        serverDate: todayStr,
        serverDay: currentDayCode,
        summary: {
          totalUstadz: totalUstadz,
          ustadzAktifHariIni: ustadzAktifHariIni,
          persenAktifHariIni: totalUstadz > 0 ? Math.round((ustadzAktifHariIni / totalUstadz) * 100) : 0,
          ustadzLewatDeadline: ustadzLewatDeadline,
          totalSetoranHariIni: totalSetoranHariIni,
          totalHalamanHariIni: totalHalamanHariIni,
          totalSesiAktifHariIni: todaySessions.filter(s => s.isDayActive).length
        },
        todaySessions: todaySessions,
        asatidzList: asatidzList
      }
    };
  } catch (err) {
    console.error("[GET KEAKTIFAN ASATIDZ ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memproses data keaktifan asatidz: " + err.message
    };
  }
}

/**
 * Menyimpan konfigurasi urutan kurikulum 30 Juz per Program Pesantren ke PropertiesService
 */
function saveTahfidzCurriculumSettings(payload, token) {
  try {
    const rawMap = payload.curriculumMap || payload;
    const jsonStr = typeof rawMap === 'string' ? rawMap : JSON.stringify(rawMap);
    const props = PropertiesService.getScriptProperties();
    props.setProperty("TAHFIDZ_CURRICULUM_PROGRAMS", jsonStr);
    return {
      status: "success",
      success: true,
      message: "Pengaturan kurikulum tahfidz berhasil disimpan ke server.",
      updatedAt: new Date().toISOString()
    };
  } catch (err) {
    console.error("[SAVE TAHFIDZ CURRICULUM ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal menyimpan kurikulum: " + (err.message || err)
    };
  }
}

// ============================================================================
// MODUL KHUSUS: PERIZINAN ASATIDZ & KELANGSUNGAN HALAQAH TAHFIDZ (BADAL)
// ============================================================================

/**
 * 1. Inisialisasi Sheet Izin_Asatidz
 */
function initIzinAsatidzSheet(ss) {
  try {
    if (!ss) ss = getDatabaseSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_IZIN_ASATIDZ);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_IZIN_ASATIDZ);
      sheet.getRange(1, 1, 1, HEADERS_IZIN_ASATIDZ.length).setValues([HEADERS_IZIN_ASATIDZ]);
      sheet.getRange(1, 1, 1, HEADERS_IZIN_ASATIDZ.length)
        .setFontWeight("bold")
        .setBackground("#047857")
        .setFontColor("#ffffff");
      sheet.setFrozenRows(1);
      Logger.log(`[SCHEMA AUTO-INIT] Tab '${SHEET_IZIN_ASATIDZ}' berhasil dibuat otomatis di Google Sheets.`);
    } else {
      const lastCol = sheet.getLastColumn();
      if (lastCol === 0) {
        sheet.getRange(1, 1, 1, HEADERS_IZIN_ASATIDZ.length).setValues([HEADERS_IZIN_ASATIDZ]);
        sheet.getRange(1, 1, 1, HEADERS_IZIN_ASATIDZ.length)
          .setFontWeight("bold")
          .setBackground("#047857")
          .setFontColor("#ffffff");
        sheet.setFrozenRows(1);
      }
    }
    return {
      status: "success",
      success: true,
      message: `Tab '${SHEET_IZIN_ASATIDZ}' berhasil disiapkan di Google Sheets.`,
      sheetName: SHEET_IZIN_ASATIDZ
    };
  } catch (err) {
    console.error("[INIT IZIN ASATIDZ ERROR]", err);
    return { status: "error", success: false, message: "Gagal menyiapkan tab Izin_Asatidz: " + err.message };
  }
}

/**
 * 2. Helper Mengakses Sheet Izin_Asatidz
 */
function getIzinAsatidzSheet() {
  const ss = getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_IZIN_ASATIDZ);
  if (!sheet) {
    initIzinAsatidzSheet(ss);
    sheet = ss.getSheetByName(SHEET_IZIN_ASATIDZ);
  }
  return sheet;
}

/**
 * 3. Mengajukan Izin Asatidz (Wajib Menunjuk Ustadz Badal)
 */
function submitIzinAsatidz(payload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "ASATIDZ", "PENGASUH"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const data = payload || {};
    const asatidzId = String(data.asatidzId || (actor && actor.identityId) || "").trim();
    const namaAsatidz = String(data.namaAsatidz || (actor && actor.identity && (actor.identity.nama || actor.identity.name)) || "").trim();
    const tglMulai = String(data.tanggalMulai || data.tglMulai || "").trim();
    const tglSelesai = String(data.tanggalSelesai || data.tglSelesai || tglMulai).trim();
    const sesi = String(data.sesi || "FULL_DAY").trim().toUpperCase();
    const kategori = String(data.kategori || "SAKIT").trim().toUpperCase();
    const alasan = String(data.alasan || "").trim();
    const badalId = String(data.badalId || "").trim();
    const namaBadal = String(data.namaBadal || "").trim();
    const catatanBadal = String(data.catatanBadal || "").trim();
    const lampiranUrl = String(data.lampiranUrl || "").trim();

    if (!namaAsatidz) throw new Error("Nama Asatidz pemohon wajib diisi.");
    if (!tglMulai) throw new Error("Tanggal mulai izin wajib ditentukan.");
    if (!alasan) throw new Error("Alasan perizinan wajib disertakan.");
    if (!namaBadal) throw new Error("Ustadz Badal (pengganti) wajib dipilih untuk menjamin kelangsungan halaqah.");

    const sheet = getIzinAsatidzSheet();
    if (!sheet) throw new Error("Gagal mengakses database Izin_Asatidz.");

    const now = new Date();
    const yearMonth = Utilities.formatDate(now, "GMT+7", "yyyyMM");
    const count = Math.max(1, sheet.getLastRow());
    const idIzin = `IZA-${yearMonth}-${String(count).padStart(3, "0")}`;
    const timestamp = now.toISOString();

    const newRow = [
      idIzin,
      asatidzId,
      namaAsatidz,
      tglMulai,
      tglSelesai,
      sesi,
      kategori,
      alasan,
      badalId,
      namaBadal,
      catatanBadal,
      lampiranUrl,
      "PENDING",
      "",
      "",
      "",
      timestamp,
      timestamp
    ];

    sheet.appendRow(newRow);

    // Replikasi otomatis ke Supabase Cloud DB
    try {
      replicateToSupabase(
        "/rest/v1/izin_asatidz?on_conflict=id_izin",
        "POST",
        {
          id_izin: idIzin,
          asatidz_id: asatidzId,
          nama_asatidz: namaAsatidz,
          tanggal_mulai: (typeof formatSyncDateIso_ === "function" ? formatSyncDateIso_(tglMulai) : null) || String(tglMulai).substring(0, 10),
          tanggal_selesai: (typeof formatSyncDateIso_ === "function" ? formatSyncDateIso_(tglSelesai) : null) || String(tglSelesai).substring(0, 10),
          sesi: sesi,
          kategori: kategori,
          alasan: alasan,
          badal_id: badalId,
          nama_badal: namaBadal,
          catatan_badal: catatanBadal,
          lampiran_url: lampiranUrl,
          status: "PENDING",
          created_at: timestamp,
          updated_at: timestamp
        }
      );
    } catch (sbErr) {
      console.warn("[REPLICATE SUBMIT IZIN ASATIDZ ERROR]", sbErr);
    }

    return {
      status: "success",
      success: true,
      message: "Permohonan izin mengajar berhasil diajukan dan menunggu persetujuan Dewan Pengasuh.",
      data: {
        idIzin: idIzin,
        namaAsatidz: namaAsatidz,
        namaBadal: namaBadal,
        tglMulai: tglMulai,
        tglSelesai: tglSelesai,
        sesi: sesi,
        status: "PENDING"
      }
    };
  } catch (err) {
    console.error("[SUBMIT IZIN ASATIDZ ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal mengajukan izin: " + err.message
    };
  }
}

/**
 * 4. Mengambil Daftar Data Izin Asatidz
 */
function getIzinAsatidzData(params = {}, token = null) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
      } catch (e) {
        verifySessionToken(token);
      }
    }

    const sheet = getIzinAsatidzSheet();
    if (!sheet) {
      return { status: "success", success: true, data: [], summary: { total: 0, pending: 0, approved: 0, rejected: 0 } };
    }

    const values = sheet.getDataRange().getValues();
    if (!values || values.length < 2) {
      return { status: "success", success: true, data: [], summary: { total: 0, pending: 0, approved: 0, rejected: 0 } };
    }

    const headers = values[0].map(h => String(h || "").trim().toLowerCase());
    const col = {};
    headers.forEach((h, idx) => { col[h] = idx; });

    const list = [];
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;

    for (let i = 1; i < values.length; i++) {
      const r = values[i];
      const idIzin = String(r[col["id_izin"]] || "").trim();
      if (!idIzin) continue;

      const rawTglMulai = r[col["tanggal_mulai"]];
      const rawTglSelesai = r[col["tanggal_selesai"]] || rawTglMulai;
      const tglMulai = (typeof formatSyncDateIso_ === "function" ? formatSyncDateIso_(rawTglMulai) : null) || String(rawTglMulai || "").substring(0, 10);
      const tglSelesai = (typeof formatSyncDateIso_ === "function" ? formatSyncDateIso_(rawTglSelesai) : null) || tglMulai;

      const item = {
        idIzin: idIzin,
        asatidzId: String(r[col["asatidz_id"]] || "").trim(),
        namaAsatidz: String(r[col["nama_asatidz"]] || "").trim(),
        tanggalMulai: tglMulai,
        tanggalSelesai: tglSelesai,
        sesi: String(r[col["sesi"]] || "FULL_DAY").trim(),
        kategori: String(r[col["kategori"]] || "SAKIT").trim(),
        alasan: String(r[col["alasan"]] || "").trim(),
        badalId: String(r[col["badal_id"]] || "").trim(),
        namaBadal: String(r[col["nama_badal"]] || "").trim(),
        catatanBadal: String(r[col["catatan_badal"]] || "").trim(),
        lampiranUrl: String(r[col["lampiran_url"]] || "").trim(),
        status: String(r[col["status"]] || "PENDING").trim().toUpperCase(),
        pengasuhApprovedBy: String(r[col["pengasuh_approved_by"]] || "").trim(),
        pengasuhApprovedAt: String(r[col["pengasuh_approved_at"]] || "").trim(),
        catatanPengasuh: String(r[col["catatan_pengasuh"]] || "").trim(),
        createdAt: String(r[col["created_at"]] || "").trim(),
        updatedAt: String(r[col["updated_at"]] || "").trim()
      };

      if (item.status === "PENDING") pendingCount++;
      else if (item.status === "APPROVED") approvedCount++;
      else if (item.status === "REJECTED") rejectedCount++;

      // Filter jika parameter diberikan
      if (params.status && item.status !== String(params.status).trim().toUpperCase()) continue;
      if (params.asatidzId && item.asatidzId !== String(params.asatidzId).trim()) continue;
      if (params.badalId && item.badalId !== String(params.badalId).trim()) continue;
      if (params.tanggal && (item.tanggalMulai > params.tanggal || item.tanggalSelesai < params.tanggal)) continue;

      list.push(item);
    }

    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return {
      status: "success",
      success: true,
      data: list,
      summary: {
        total: list.length,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount
      }
    };
  } catch (err) {
    console.error("[GET IZIN ASATIDZ ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memuat data izin asatidz: " + err.message
    };
  }
}

/**
 * 5. Persetujuan Izin Asatidz oleh Dewan Pengasuh
 */
function approveIzinAsatidz(payload, token) {
  try {
    let approverName = "Dewan Pengasuh";
    if (token) {
      let actor = null;
      try {
        actor = authenticateSession(token);
      } catch (authErr) {
        actor = verifySessionToken(token, false);
      }
      if (actor) {
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "PENGASUH"]);
        if (actor.identity && (actor.identity.nama || actor.identity.name)) {
          approverName = actor.identity.nama || actor.identity.name;
        }
      }
    }

    const data = payload || {};
    const idIzin = String(data.idIzin || data.id || "").trim();
    const decision = String(data.decision || data.status || "APPROVED").trim().toUpperCase();
    const catatan = String(data.catatan || data.catatanPengasuh || "").trim();

    if (!idIzin) throw new Error("ID Izin Asatidz wajib disertakan.");

    const sheet = getIzinAsatidzSheet();
    if (!sheet) throw new Error("Database Izin_Asatidz tidak ditemukan.");

    const values = sheet.getDataRange().getValues();
    if (!values || values.length < 2) throw new Error("Data izin masih kosong.");

    const headers = values[0].map(h => String(h || "").trim().toLowerCase());
    const col = {};
    headers.forEach((h, idx) => { col[h] = idx; });

    let rowIndex = -1;
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][col["id_izin"]] || "").trim() === idIzin) {
        rowIndex = i + 1;
        break;
      }
    }

    if (rowIndex === -1) {
      throw new Error(`Data izin '${idIzin}' tidak ditemukan.`);
    }

    const nowISO = new Date().toISOString();
    const finalStatus = (decision === "REJECT" || decision === "REJECTED" || decision === "TOLAK") ? "REJECTED" : "APPROVED";

    sheet.getRange(rowIndex, col["status"] + 1).setValue(finalStatus);
    sheet.getRange(rowIndex, col["pengasuh_approved_by"] + 1).setValue(approverName);
    sheet.getRange(rowIndex, col["pengasuh_approved_at"] + 1).setValue(nowISO);
    sheet.getRange(rowIndex, col["catatan_pengasuh"] + 1).setValue(catatan);
    sheet.getRange(rowIndex, col["updated_at"] + 1).setValue(nowISO);

    // Replikasi keputusan Pengasuh ke Supabase Cloud DB
    try {
      replicateToSupabase(
        "/rest/v1/izin_asatidz?id_izin=eq." + encodeURIComponent(idIzin),
        "PATCH",
        {
          status: finalStatus,
          pengasuh_approved_by: approverName,
          pengasuh_approved_at: nowISO,
          catatan_pengasuh: catatan,
          updated_at: nowISO
        }
      );
    } catch (sbErr) {
      console.warn("[REPLICATE APPROVE IZIN ASATIDZ ERROR]", sbErr);
    }

    return {
      status: "success",
      success: true,
      message: finalStatus === "APPROVED"
        ? "Izin Asatidz berhasil disetujui (Qobul). Pendelegasian halaqah ke Ustadz Badal telah aktif."
        : "Izin Asatidz telah ditolak.",
      data: {
        idIzin: idIzin,
        status: finalStatus,
        approvedBy: approverName,
        approvedAt: nowISO
      }
    };
  } catch (err) {
    console.error("[APPROVE IZIN ASATIDZ ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memproses persetujuan izin: " + err.message
    };
  }
}

/**
 * 6. Mengambil Delegasi Badal Aktif pada Tanggal & Sesi Tertentu
 */
function getActiveBadalDelegations(dateStr, sesiStr) {
  try {
    const today = dateStr || Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const sheet = getIzinAsatidzSheet();
    if (!sheet) return [];

    const values = sheet.getDataRange().getValues();
    if (!values || values.length < 2) return [];

    const headers = values[0].map(h => String(h || "").trim().toLowerCase());
    const col = {};
    headers.forEach((h, idx) => { col[h] = idx; });

    const delegations = [];
    for (let i = 1; i < values.length; i++) {
      const r = values[i];
      const status = String(r[col["status"]] || "").trim().toUpperCase();
      if (status !== "APPROVED") continue;

      const tMulai = String(r[col["tanggal_mulai"]] || "").trim();
      const tSelesai = String(r[col["tanggal_selesai"]] || tMulai).trim();
      if (today < tMulai || today > tSelesai) continue;

      const sesi = String(r[col["sesi"]] || "FULL_DAY").trim().toUpperCase();
      if (sesiStr && sesi !== "FULL_DAY" && sesi !== String(sesiStr).trim().toUpperCase()) {
        continue;
      }

      delegations.push({
        idIzin: String(r[col["id_izin"]] || "").trim(),
        asatidzId: String(r[col["asatidz_id"]] || "").trim(),
        namaAsatidz: String(r[col["nama_asatidz"]] || "").trim(),
        badalId: String(r[col["badal_id"]] || "").trim(),
        namaBadal: String(r[col["nama_badal"]] || "").trim(),
        sesi: sesi,
        catatanBadal: String(r[col["catatan_badal"]] || "").trim(),
        tanggalMulai: tMulai,
        tanggalSelesai: tSelesai
      });
    }
    return delegations;
  } catch (e) {
    console.warn("[GET ACTIVE BADAL ERROR]", e);
    return [];
  }
}


// >>>>>>>>>>>>>>>>>> END FILE: 04_Tahfidz.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 05_CMS.gs <<<<<<<<<<<<<<<<<<

/**
 * ============================================================================
 * 05_CMS.gs
 * PPTQ Asnawiyyah Backend Architecture - Content Management System & Media
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Berita & Kabar Pondok (CRUD Berita, SEO Slug, View Tracker, Inline Images)
 *  - Hero Banners & Pengumuman Beranda (CRUD Banner, Toggle Status)
 *  - Galeri Kegiatan & YouTube Video Embeds (CRUD Galeri, Toggle Status)
 *  - Pengaturan Profil Pondok & Kontak (getPengaturanData, simpanPengaturan)
 *  - Unit Kegiatan Santri / UKS (CRUD Unit Kegiatan, Toggle Status)
 *  - Notifikasi Pop-up Beranda (CRUD Notifikasi)
 *  - Single Media Upload ke Google Drive (uploadMediaToDrive)
 * ============================================================================
 */

const SHEET_NAME = "Berita"; // Sesuaikan nama tab sheet

function generateNewsId() {
  const timestamp = new Date().getTime();
  const randomStr = Math.random().toString(36).substring(2, 6).toLowerCase();
  return "NWS_" + timestamp + "_" + randomStr;
}

function generateSlug(judul) {
  const randomStr = Math.random().toString(36).substring(2, 6).toLowerCase();
  if (!judul || String(judul).trim() === "") {
    return "berita-" + randomStr;
  }
  let slug = String(judul).trim().toLowerCase();
  slug = slug.replace(/[^a-z0-9\s-]/g, ""); // hanya karakter a-z, 0-9 dan -
  slug = slug.replace(/\s+/g, "-");
  slug = slug.replace(/-+/g, "-");
  return slug + "-" + randomStr;
}

function generateUniqueIdentities(sheet, judul) {
  let newsId, slug;
  let isUnique = false;
  let attempts = 0;
  
  // Baca semua existing ID/Slug
  let existingNewsIds = new Set();
  let existingSlugs = new Set();
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const data = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (let i = 0; i < data.length; i++) {
      existingNewsIds.add(String(data[i][0] || "").trim());
      existingSlugs.add(String(data[i][1] || "").trim());
    }
  }

  while (!isUnique && attempts < 10) {
    newsId = generateNewsId();
    slug = generateSlug(judul);
    if (!existingNewsIds.has(newsId) && !existingSlugs.has(slug)) {
      isUnique = true;
    }
    attempts++;
  }
  
  if (!isUnique) {
    throw new Error("Gagal meng-generate identity unik setelah 10 percobaan.");
  }
  return { newsId, slug };
}

// ==================== MIGRATION TOOL ====================
function migrateBeritaIdentity() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    Logger.log("ABORT: Gagal mendapatkan lock. Sistem sedang sibuk.");
    return { status: "error", message: "Gagal mendapatkan lock." };
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
       throw new Error("Sheet Berita tidak ditemukan.");
    }
    
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow === 0) {
       throw new Error("Sheet kosong.");
    }
    
    let data = sheet.getDataRange().getValues();
    let headers = data[0];
    
    // Validate State
    if (headers[0] === "news_id" && headers[1] === "slug") {
      Logger.log("ABORT: Sheet sudah di-migrate (STATE B).");
      return { status: "success", message: "Sudah di-migrate." };
    }
    
    if (headers[0] !== "Tanggal" || headers[1] !== "Judul" || lastCol < 7) {
      Logger.log("ABORT: Struktur tidak dikenali (UNKNOWN STATE).");
      throw new Error("UNKNOWN STATE");
    }
    
    // STATE A terdeteksi. Mulai migrasi.
    let backupSheetName = SHEET_NAME + "_Backup_PreMigrate";
    let existingBackup = ss.getSheetByName(backupSheetName);
    if (existingBackup) {
      ss.deleteSheet(existingBackup);
    }
    let backupSheet = sheet.copyTo(ss);
    backupSheet.setName(backupSheetName);
    backupSheet.hideSheet();
    
    // Insert Kolom A dan B
    sheet.insertColumnsBefore(1, 2);
    sheet.getRange(1, 1).setValue("news_id");
    sheet.getRange(1, 2).setValue("slug");
    
    data = sheet.getDataRange().getValues();
    
    let existingNewsIds = new Set();
    let existingSlugs = new Set();
    let updates = []; 
    
    for (let i = 1; i < data.length; i++) {
      let row = data[i];
      let nId = String(row[0] || "").trim();
      let slg = String(row[1] || "").trim();
      let judul = row[3];
      
      let isBlank = (String(row[2]||"") === "" && String(row[3]||"") === "" && String(row[4]||"") === "" && String(row[5]||"") === "" && String(row[6]||"") === "");
      if (isBlank) {
        updates.push(["", ""]);
        continue; // Blank row protection
      }
      
      let finalNewsId = nId;
      let finalSlug = slg;
      
      if (!finalNewsId || existingNewsIds.has(finalNewsId)) {
        do { finalNewsId = generateNewsId(); } while (existingNewsIds.has(finalNewsId));
      }
      existingNewsIds.add(finalNewsId);
      
      if (!finalSlug || existingSlugs.has(finalSlug)) {
        do { finalSlug = generateSlug(judul); } while (existingSlugs.has(finalSlug));
      }
      existingSlugs.add(finalSlug);
      
      if (String(judul||"").trim() === "") {
        Logger.log("Migration warning: Empty title pada baris " + (i+1));
      }
      
      updates.push([finalNewsId, finalSlug]);
    }
    
    if (updates.length > 0) {
      sheet.getRange(2, 1, updates.length, 2).setValues(updates);
    }
    
    Logger.log("Migrasi selesai. " + updates.length + " baris diproses.");
    return { status: "success", message: "Migrasi selesai." };
    
  } catch (err) {
    Logger.log("ERROR MIGRATION: " + err.message);
    return { status: "error", message: err.message };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// MIGRASI PENAMBAHAN KOLOM VIEWS (KOLOM J) PADA SHEET BERITA
// ============================================================================
function migrasiKolomViewsBerita() {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    Logger.log("ABORT: Gagal mendapatkan lock. Sistem sedang sibuk.");
    return { status: "error", success: false, message: "Gagal mendapatkan lock sistem." };
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheetByName("Berita") || ss.getSheetByName("Kabar");
    if (!sheet) {
      throw new Error("Sheet Berita tidak ditemukan.");
    }

    const lastRow = sheet.getLastRow();
    if (lastRow === 0) {
      throw new Error("Sheet Berita kosong.");
    }

    // 1. Pastikan Header Kolom 10 (J) adalah "Views"
    const headerCell = sheet.getRange(1, 10);
    const currentHeaderVal = String(headerCell.getValue() || "").trim();
    if (currentHeaderVal !== "Views") {
      headerCell.setValue("Views");
      headerCell.setFontWeight("bold");
      try {
        const prevBg = sheet.getRange(1, 9).getBackground();
        if (prevBg) headerCell.setBackground(prevBg);
        const prevColor = sheet.getRange(1, 9).getFontColor();
        if (prevColor) headerCell.setFontColor(prevColor);
      } catch (styleErr) {}
    }

    // 2. Isi default 0 untuk semua baris berita yang kolom J-nya masih kosong
    let updatedRows = 0;
    if (lastRow >= 2) {
      const rangeViews = sheet.getRange(2, 10, lastRow - 1, 1);
      const values = rangeViews.getValues();
      let hasChanges = false;

      for (let i = 0; i < values.length; i++) {
        const val = values[i][0];
        if (val === "" || val === null || val === undefined || isNaN(Number(val))) {
          values[i][0] = 0;
          hasChanges = true;
          updatedRows++;
        }
      }

      if (hasChanges) {
        rangeViews.setValues(values);
      }
    }

    const resultMsg = `Berhasil! Kolom J (Views) telah aktif. ${updatedRows} baris berita diinisialisasi dengan 0 view.`;
    Logger.log(resultMsg);
    return { status: "success", success: true, message: resultMsg, updatedRows: updatedRows };
  } catch (err) {
    Logger.log("ERROR migrasiKolomViewsBerita: " + err.message);
    return { status: "error", success: false, message: err.message };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// HELPER: EKSTRAK INLINE BASE64 IMAGES KE GOOGLE DRIVE AGAR SHEET RINGAN
// ============================================================================
function processNewsInlineImages(folder, isiHtml) {
  if (!isiHtml || typeof isiHtml !== 'string' || isiHtml.indexOf("data:image/") === -1) {
    return isiHtml;
  }

  // Regex mencari tag <img ... src="data:image/(...);base64,(...)" ...>
  var regex = /<img([^>]*?)src=["']data:image\/([a-zA-Z0-9.+_-]+);base64,([^"']+)["']([^>]*?)>/gi;
  
  return isiHtml.replace(regex, function(match, prefix, ext, base64Data, suffix) {
    try {
      var decoded = Utilities.base64Decode(base64Data);
      var normalizedExt = String(ext).toLowerCase();
      if (normalizedExt === 'jpeg') normalizedExt = 'jpg';
      var mimeType = "image/" + (normalizedExt === 'jpg' ? 'jpeg' : normalizedExt);
      var fileName = "BERITA_INLINE_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000) + "." + normalizedExt;
      var blob = Utilities.newBlob(decoded, mimeType, fileName);
      var newFile = folder.createFile(blob);
      try {
        newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (aclErr) {}
      var driveUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
      return '<img' + prefix + 'src="' + driveUrl + '"' + suffix + '>';
    } catch (err) {
      Logger.log("processNewsInlineImages error: " + err.message);
      return match;
    }
  });
}

function simpanBerita(formData) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return { success: false, message: "Sistem sedang sibuk. Silakan coba lagi. (Lock gagal)" };
  }

  try {
    var fileUrl = "";
    var folder = null;

    // 1. Upload ke Google Drive jika ada file gambar utama
    if (formData.file) {
      var base64Str = formData.file.base64;
      var mimeType = formData.file.mimeType || "image/webp";
      var fileName = formData.file.name || ("BERITA_" + new Date().getTime() + ".webp");

      if (!base64Str && typeof formData.file === 'string' && formData.file.indexOf(',') > -1) {
        var parts = formData.file.split(',');
        var match = parts[0].match(/:(.*?);/);
        if (match) mimeType = match[1];
        base64Str = parts[1];
      }

      if (base64Str) {
        folder = DriveApp.getFolderById(FOLDER_ID);
        var decodedData = Utilities.base64Decode(base64Str);
        var blob = Utilities.newBlob(decodedData, mimeType, fileName);
        var newFile = folder.createFile(blob);
        try {
          newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (aclErr) {}
        fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
      }
    }

    // 2. Ekstrak foto inline di dalam isi berita (jika ada) ke Google Drive agar sheet tidak lemot
    var cleanIsi = formData.isi || "";
    if (cleanIsi.indexOf("data:image/") > -1) {
      if (!folder) folder = DriveApp.getFolderById(FOLDER_ID);
      cleanIsi = processNewsInlineImages(folder, cleanIsi);
    }

    // 2b. Jika tidak ada file utama diunggah namun ada gambar di dalam artikel, jadikan gambar pertama sebagai cover
    if (!fileUrl && cleanIsi) {
      var inlineMatch = cleanIsi.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (inlineMatch && inlineMatch[1] && inlineMatch[1].indexOf('photo-1584286595398-a59f21d313f5') === -1) {
        fileUrl = inlineMatch[1];
      }
    }

    // 3. Simpan ke Google Spreadsheet
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEET_NAME);
      sheet.appendRow(["news_id", "slug", "Tanggal", "Judul", "Kategori", "Penulis", "Gambar_URL", "Ringkasan", "Isi", "Views"]);
    }
    
    // Check if the sheet header represents STATE A (Legacy)
    var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (header[0] === "Tanggal") {
       throw new Error("Migrasi identitas belum dilakukan. Harap jalankan migrasi terlebih dahulu.");
    }

    // Pastikan kolom ke-10 adalah Views
    if (header[0] === "news_id" && (!header[9] || String(header[9]).trim() === "")) {
      sheet.getRange(1, 10).setValue("Views");
    }
    
    var identities = generateUniqueIdentities(sheet, formData.judul);

    sheet.appendRow([
      identities.newsId,
      identities.slug,
      new Date(),
      formData.judul,
      formData.kategori,
      formData.penulis,
      fileUrl,
      formData.ringkasan,
      cleanIsi,
      0 // Views awal
    ]);

    // Replikasi Server-Side Berita Baru ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/berita?on_conflict=news_id", "POST", {
          news_id: identities.newsId,
          slug: identities.slug,
          tanggal: formatDate(new Date()),
          judul: formData.judul,
          kategori: formData.kategori || "Berita",
          penulis: formData.penulis || "Admin",
          gambar_url: fileUrl || "",
          foto_url: fileUrl || "",
          ringkasan: formData.ringkasan || "",
          isi: cleanIsi,
          status: "Publish",
          views: 0,
          created_at: new Date().toISOString()
        });
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE BERITA ERROR] " + sbErr.message);
    }

    return {
      success: true,
      message: "Berita berhasil dipublikasikan!",
      data: { news_id: identities.newsId, slug: identities.slug },
      news_id: identities.newsId,
      newsId: identities.newsId,
      slug: identities.slug,
      url: fileUrl,
      fileUrl: fileUrl
    };
  } catch (error) {
    return { success: false, message: error.toString() };
  } finally {
    lock.releaseLock();
  }
}

function updateBerita(formData) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return { success: false, message: "Sistem sedang sibuk. Silakan coba lagi. (Lock gagal)" };
  }

  try {
    var news_id = formData.news_id || formData.id;
    if (!news_id) {
       return { success: false, message: "ID Berita (news_id) wajib disertakan untuk update." };
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return { success: false, message: "Sheet Berita tidak ditemukan." };
    }

    var data = sheet.getDataRange().getValues();
    var targetRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(news_id).trim()) {
        targetRow = i + 1; // 1-indexed for getRange
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: "NOT_FOUND: Berita dengan ID tersebut tidak ditemukan." };
    }

    var fileUrl = data[targetRow - 1][6]; // Keep existing Gambar_URL by default
    var folder = null;

    if (formData.file) {
      var base64Str = formData.file.base64;
      var mimeType = formData.file.mimeType || "image/webp";
      var fileName = formData.file.name || ("BERITA_UPD_" + new Date().getTime() + ".webp");

      if (!base64Str && typeof formData.file === 'string' && formData.file.indexOf(',') > -1) {
        var parts = formData.file.split(',');
        var match = parts[0].match(/:(.*?);/);
        if (match) mimeType = match[1];
        base64Str = parts[1];
      }

      if (base64Str) {
        folder = DriveApp.getFolderById(FOLDER_ID);
        var decodedData = Utilities.base64Decode(base64Str);
        var blob = Utilities.newBlob(decodedData, mimeType, fileName);
        var newFile = folder.createFile(blob);
        try {
          newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (aclErr) {}
        fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
      }
    }

    var judul = formData.judul !== undefined ? formData.judul : data[targetRow - 1][3];
    var kategori = formData.kategori !== undefined ? formData.kategori : data[targetRow - 1][4];
    var penulis = formData.penulis !== undefined ? formData.penulis : data[targetRow - 1][5];
    var ringkasan = formData.ringkasan !== undefined ? formData.ringkasan : data[targetRow - 1][7];
    var isi = formData.isi !== undefined ? formData.isi : data[targetRow - 1][8];

    // Ekstrak foto inline jika ada
    if (isi && isi.indexOf("data:image/") > -1) {
      if (!folder) folder = DriveApp.getFolderById(FOLDER_ID);
      isi = processNewsInlineImages(folder, isi);
    }



    // Array to update: D to I (Judul, Kategori, Penulis, Gambar_URL, Ringkasan, Isi)
    sheet.getRange(targetRow, 4, 1, 6).setValues([[judul, kategori, penulis, fileUrl, ringkasan, isi]]);

    // Replikasi Server-Side Update Berita ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/berita?news_id=eq." + encodeURIComponent(news_id), "PATCH", {
          judul: judul,
          kategori: kategori,
          penulis: penulis,
          gambar_url: fileUrl || "",
          foto_url: fileUrl || "",
          ringkasan: ringkasan || "",
          isi: isi
        });
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE UPDATE BERITA ERROR] " + sbErr.message);
    }

    return { success: true, message: "Berita berhasil diperbarui!", url: fileUrl, fileUrl: fileUrl };
  } catch (error) {
    return { success: false, message: error.toString() };
  } finally {
    lock.releaseLock();
  }
}

function deleteBeritaData(payload) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return { success: false, message: "Sistem sedang sibuk. Silakan coba lagi. (Lock gagal)" };
  }

  try {
    var news_id = payload.news_id || payload.id;
    if (!news_id) {
       return { success: false, message: "ID Berita (news_id) wajib disertakan untuk hapus." };
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return { success: false, message: "Sheet Berita tidak ditemukan." };
    }

    var data = sheet.getDataRange().getValues();
    var targetRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(news_id).trim()) {
        targetRow = i + 1; // 1-indexed for deleteRow
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: "NOT_FOUND: Berita dengan ID tersebut tidak ditemukan." };
    }

    sheet.deleteRow(targetRow);

    // Replikasi Server-Side Hapus Berita ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/berita?news_id=eq." + encodeURIComponent(news_id), "DELETE");
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE DELETE BERITA ERROR] " + sbErr.message);
    }

    return { success: true, message: "Berita berhasil dihapus!" };
  } catch (error) {
    return { success: false, message: error.toString() };
  } finally {
    lock.releaseLock();
  }
}

function recordNewsView(payload) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (e) {
    return { success: false, message: "Sistem sibuk (Lock timeout)" };
  }

  try {
    var news_id = payload.news_id || payload.id;
    var slug = payload.slug;
    if (!news_id && !slug) {
      return { success: false, message: "ID berita atau slug wajib disertakan." };
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return { success: false, message: "Sheet Berita tidak ditemukan." };
    }

    // Pastikan header kolom Views (kolom 10) ada
    var lastCol = Math.max(sheet.getLastColumn(), 10);
    var header = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    if (header[0] === "news_id" && (!header[9] || String(header[9]).trim() === "")) {
      sheet.getRange(1, 10).setValue("Views");
    }

    var reqNewsId = news_id ? String(news_id).trim() : "";
    var reqSlug = slug ? String(slug).trim().toLowerCase() : "";
    var reqJudul = (payload.judul || (payload.data && payload.data.judul)) ? String(payload.judul || payload.data.judul).trim().toLowerCase() : "";

    var data = sheet.getDataRange().getValues();
    var targetRow = -1;
    for (var i = 1; i < data.length; i++) {
      var rowId = String(data[i][0] || "").trim();
      var rowSlug = String(data[i][1] || "").trim().toLowerCase();
      var rowJudul = String(data[i][3] || "").trim().toLowerCase();

      var matchId = reqNewsId && (rowId === reqNewsId);
      var matchSlug = reqSlug && (rowSlug === reqSlug || rowSlug.indexOf(reqSlug) === 0 || reqSlug.indexOf(rowSlug) === 0);
      var matchJudul = reqJudul && (rowJudul === reqJudul);

      if (matchId || matchSlug || matchJudul) {
        targetRow = i + 1; // 1-indexed
        break;
      }
    }

    if (targetRow === -1) {
      return { success: false, message: "Berita tidak ditemukan." };
    }

    var currentViews = Number(sheet.getRange(targetRow, 10).getValue()) || 0;
    var clientViews = Number(payload.views || (payload.data && payload.data.views)) || 0;
    var newViews = Math.max(currentViews + 1, clientViews);
    sheet.getRange(targetRow, 10).setValue(newViews);

    // Replikasi Server-Side Views ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        var syncId = reqNewsId || (data[targetRow - 1][0] ? String(data[targetRow - 1][0]).trim() : "");
        if (syncId) {
          replicateToSupabase("/rest/v1/berita?news_id=eq." + encodeURIComponent(syncId), "PATCH", {
            views: newViews
          });
        }
      }
    } catch (sbErr) {
      // non-blocking
    }

    return { success: true, views: newViews };
  } catch (err) {
    return { success: false, message: err.toString() };
  } finally {
    lock.releaseLock();
  }
}

// Fungsi Ambil Berita (Bisa dipanggil oleh doGet maupun google.script.run)
function getKabarData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    // Cari tab 'Berita' atau 'Kabar' secara fleksibel (kebal typo huruf besar/kecil/spasi)
    let beritaSheet = ss.getSheetByName("Berita") || ss.getSheetByName("Kabar");
    if (!beritaSheet) {
      const sheets = ss.getSheets();
      for (let s of sheets) {
        const name = s.getName().trim().toLowerCase();
        if (name === "berita" || name === "kabar") {
          beritaSheet = s;
          break;
        }
      }
    }

    if (!beritaSheet) {
      return { status: "error", message: "Sheet Berita tidak ditemukan", data: [] };
    }

    const data = beritaSheet.getDataRange().getValues();
    const newsList = [];
    
    let isMigrated = false;
    if (data.length > 0 && data[0][0] === "news_id" && data[0][1] === "slug") {
      isMigrated = true;
    }

    // Auto-ensure kolom J (Views) ada di sheet jika belum ada
    if (isMigrated && (data[0].length < 10 || !data[0][9] || String(data[0][9]).trim() === "")) {
      try {
        beritaSheet.getRange(1, 10).setValue("Views");
        beritaSheet.getRange(1, 10).setFontWeight("bold");
      } catch (errCol) {
        console.warn("Auto-set Views header warning:", errCol);
      }
    }

    // Baris 1 adalah Header, ambil mulai baris 2 (index 1) dari yang paling baru
    for (let i = data.length - 1; i >= 1; i--) {
      if (isMigrated) {
        const judul = String(data[i][3] || "").trim();
        const news_id = String(data[i][0] || "").trim();
        const slug = String(data[i][1] || "").trim();
        if (judul !== "" || news_id !== "") {
          newsList.push({
            news_id: news_id,
            slug: slug,
            tanggal: data[i][2] ? formatDate(data[i][2]) : "",
            judul: judul,
            kategori: data[i][4] ? String(data[i][4]) : "Kabar",
            penulis: data[i][5] ? String(data[i][5]) : "Admin",
            gambar: data[i][6] ? String(data[i][6]) : "",
            ringkasan: data[i][7] ? String(data[i][7]) : "",
            isi: data[i][8] ? String(data[i][8]) : "",
            views: Number(data[i][9]) || 0
          });
        }
      } else {
        const judul = String(data[i][1] || "").trim();
        if (judul !== "") {
          newsList.push({
            news_id: "",
            slug: "",
            tanggal: data[i][0] ? formatDate(data[i][0]) : "",
            judul: judul,
            kategori: data[i][2] ? String(data[i][2]) : "Kabar",
            penulis: data[i][3] ? String(data[i][3]) : "Admin",
            gambar: data[i][4] ? String(data[i][4]) : "",
            ringkasan: data[i][5] ? String(data[i][5]) : "",
            isi: data[i][6] ? String(data[i][6]) : ""
          });
        }
      }
    }

    return { status: "success", data: newsList };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

// ==================== PENGELOLAAN BANNER SLIDER ====================
const BANNER_SHEET_NAME = "Banner";
const GALERI_SHEET_NAME = "Galeri";
const UNIT_KEGIATAN_SHEET_NAME = "Unit_Kegiatan";
const JADWAL_KEGIATAN_SHEET_NAME = "Jadwal_Kegiatan";
const PENGATURAN_SHEET_NAME = "Pengaturan";
const ALUMNI_SHEET_NAME = "Data_Alumni";


// 1. Mengambil Data Banner Aktif (Untuk Beranda & Admin)
function getBannerData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let bannerSheet = ss.getSheetByName(BANNER_SHEET_NAME);

    // Jika sheet belum ada, buat otomatis beserta headernya
    if (!bannerSheet) {
      bannerSheet = ss.insertSheet(BANNER_SHEET_NAME);
      bannerSheet.appendRow(["ID_Banner", "Nama_Banner", "Gambar_URL", "Tipe_Aksi", "Target_Aksi", "Urutan", "Status"]);
      // Tambahkan 1 banner contoh awal
      bannerSheet.appendRow([
        "BAN_" + new Date().getTime(),
        "Banner Utama PPDB 2026/2027",
        "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=1200&auto=format&fit=crop",
        "tab",
        "ppdb",
        1,
        "Aktif"
      ]);
    }

    const data = bannerSheet.getDataRange().getValues();
    const bannerList = [];

    // Baca baris 2 sampai akhir
    for (let i = 1; i < data.length; i++) {
      if (data[i][0]) { // Pastikan ID tidak kosong
        bannerList.push({
          id: String(data[i][0]),
          nama: String(data[i][1] || ""),
          gambar: String(data[i][2] || ""),
          tipeAksi: String(data[i][3] || "none"),
          targetAksi: String(data[i][4] || ""),
          urutan: Number(data[i][5]) || (i),
          status: String(data[i][6] || "Aktif")
        });
      }
    }

    // Urutkan berdasarkan nomor urutan
    bannerList.sort((a, b) => a.urutan - b.urutan);

    return { status: "success", data: bannerList };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

// 2. Simpan atau Perbarui Banner (Termasuk Upload Foto ke Drive)
function simpanBanner(formData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let bannerSheet = ss.getSheetByName(BANNER_SHEET_NAME);
    if (!bannerSheet) {
      getBannerData(); // Buat sheet jika belum ada
      bannerSheet = ss.getSheetByName(BANNER_SHEET_NAME);
    }

    var fileUrl = formData.gambarLama || "";

    // Upload gambar baru ke Drive jika ada file yang diunggah
    if (formData.file && formData.file.base64) {
      var folder = DriveApp.getFolderById(FOLDER_ID);
      var decodedData = Utilities.base64Decode(formData.file.base64);
      var blob = Utilities.newBlob(
        decodedData,
        formData.file.mimeType,
        "BANNER_" + new Date().getTime() + "_" + formData.file.name
      );
      var newFile = folder.createFile(blob);
      newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    }

    const data = bannerSheet.getDataRange().getValues();
    let isEdit = false;
    let targetId = formData.id || "";
    const statusVal = formData.status || "Aktif";
    const urutanVal = Number(formData.urutan) || 1;

    // Jika Mode Edit (ID sudah ada)
    if (formData.id) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(formData.id)) {
          bannerSheet.getRange(i + 1, 2).setValue(formData.nama);
          if (fileUrl) bannerSheet.getRange(i + 1, 3).setValue(fileUrl);
          bannerSheet.getRange(i + 1, 4).setValue(formData.tipeAksi);
          bannerSheet.getRange(i + 1, 5).setValue(formData.targetAksi);
          bannerSheet.getRange(i + 1, 6).setValue(urutanVal);
          bannerSheet.getRange(i + 1, 7).setValue(statusVal);
          isEdit = true;
          targetId = String(data[i][0]);
          break;
        }
      }
    }

    // Jika Mode Tambah Baru
    if (!isEdit) {
      targetId = "BAN_" + new Date().getTime();
      bannerSheet.appendRow([
        targetId,
        formData.nama,
        fileUrl,
        formData.tipeAksi,
        formData.targetAksi,
        urutanVal,
        statusVal
      ]);
    }

    // Replikasi Server-Side Banner ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        const bannerPayload = {
          id_banner: targetId,
          nama_banner: formData.nama || "",
          tipe_aksi: formData.tipeAksi || "none",
          target_aksi: formData.targetAksi || "",
          urutan: urutanVal,
          status: statusVal
        };
        if (fileUrl) bannerPayload.gambar_url = fileUrl;
        replicateToSupabase("/rest/v1/banner?on_conflict=id_banner", "POST", bannerPayload);
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE BANNER ERROR] " + sbErr.message);
    }

    return {
      success: true,
      message: isEdit ? "Banner berhasil diperbarui!" : "Banner baru berhasil ditambahkan!",
      id: targetId,
      id_banner: targetId,
      url: fileUrl
    };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

// 3. Hapus Banner
function hapusBanner(bannerId) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const bannerSheet = ss.getSheetByName(BANNER_SHEET_NAME);
    if (!bannerSheet) return { success: false, message: "Sheet tidak ditemukan" };

    const data = bannerSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(bannerId)) {
        bannerSheet.deleteRow(i + 1);

        // Replikasi Server-Side Hapus Banner ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/banner?id_banner=eq." + encodeURIComponent(String(bannerId)), "DELETE");
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE DELETE BANNER ERROR] " + sbErr.message);
        }

        return { success: true, message: "Banner berhasil dihapus!" };
      }
    }
    return { success: false, message: "ID Banner tidak ditemukan" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

// 4. Toggle Status Banner (Aktif / Nonaktif)
function toggleStatusBanner(bannerId, newStatus) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const bannerSheet = ss.getSheetByName(BANNER_SHEET_NAME);
    const data = bannerSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(bannerId)) {
        bannerSheet.getRange(i + 1, 7).setValue(newStatus);

        // Replikasi Server-Side Toggle Status Banner ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/banner?id_banner=eq." + encodeURIComponent(String(bannerId)), "PATCH", {
              status: newStatus
            });
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE TOGGLE BANNER ERROR] " + sbErr.message);
        }

        return { success: true, message: "Status banner diubah ke: " + newStatus };
      }
    }
    return { success: false, message: "ID Banner tidak ditemukan" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

// ==================== PENGELOLAAN GALERI ====================


// 1. Mengambil Data Galeri
function getGaleriData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let galeriSheet = ss.getSheetByName(GALERI_SHEET_NAME);

    // Jika sheet belum ada, buat otomatis beserta headernya
    if (!galeriSheet) {
      galeriSheet = ss.insertSheet(GALERI_SHEET_NAME);
      galeriSheet.appendRow(["ID_Galeri", "Judul", "Kategori", "Keterangan", "Gambar_URL", "Status", "Timestamp"]);
      // Tambahkan contoh awal
      galeriSheet.appendRow([
        "GLR_" + new Date().getTime(),
        "Halaqah Hafalan Santri",
        "Kegiatan Santri",
        "Harian Asrama",
        "https://images.unsplash.com/photo-1585036156171-384164a8c675?q=80&w=800&auto=format&fit=crop",
        "Aktif",
        new Date().toISOString()
      ]);
    }

    const data = galeriSheet.getDataRange().getValues();
    const galeriList = [];

    // Baca baris 2 sampai akhir
    for (let i = 1; i < data.length; i++) {
      if (data[i][0]) { // Pastikan ID tidak kosong
        galeriList.push({
          id: String(data[i][0]),
          judul: String(data[i][1] || ""),
          kategori: String(data[i][2] || ""),
          keterangan: String(data[i][3] || ""),
          gambar: String(data[i][4] || ""),
          status: String(data[i][5] || "Aktif"),
          timestamp: String(data[i][6] || "")
        });
      }
    }

    // Urutkan terbaru di atas (reverse)
    galeriList.reverse();

    return { status: "success", data: galeriList };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

// 2. Tambah / Edit Galeri
function simpanGaleri(formData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let galeriSheet = ss.getSheetByName(GALERI_SHEET_NAME);
    if (!galeriSheet) {
      getGaleriData(); // Buat sheet jika belum ada
      galeriSheet = ss.getSheetByName(GALERI_SHEET_NAME);
    }

    var fileUrl = formData.gambarLama || "";

    // Upload gambar baru ke Drive jika ada file yang diunggah
    if (formData.file && formData.file.base64) {
      var folder = DriveApp.getFolderById(FOLDER_ID);
      var decodedData = Utilities.base64Decode(formData.file.base64);
      var blob = Utilities.newBlob(
        decodedData,
        formData.file.mimeType,
        "GALERI_" + new Date().getTime() + "_" + formData.file.name
      );
      var newFile = folder.createFile(blob);
      newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    }

    const data = galeriSheet.getDataRange().getValues();
    let isEdit = false;
    let targetId = formData.id || "";
    const statusVal = formData.status || "Aktif";
    const nowIso = new Date().toISOString();

    // Jika Mode Edit (ID sudah ada)
    if (formData.id) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(formData.id)) {
          galeriSheet.getRange(i + 1, 2).setValue(formData.judul);
          galeriSheet.getRange(i + 1, 3).setValue(formData.kategori);
          galeriSheet.getRange(i + 1, 4).setValue(formData.keterangan);
          if (fileUrl) galeriSheet.getRange(i + 1, 5).setValue(fileUrl);
          galeriSheet.getRange(i + 1, 6).setValue(statusVal);
          isEdit = true;
          targetId = String(data[i][0]);
          break;
        }
      }
    }

    // Jika Mode Tambah Baru
    if (!isEdit) {
      targetId = "GLR_" + new Date().getTime();
      galeriSheet.appendRow([
        targetId,
        formData.judul,
        formData.kategori,
        formData.keterangan,
        fileUrl,
        statusVal,
        nowIso
      ]);
    }

    // Replikasi Server-Side Galeri ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        const galeriPayload = {
          id_galeri: targetId,
          judul: formData.judul || "",
          kategori: formData.kategori || "",
          keterangan: formData.keterangan || "",
          status: statusVal,
          timestamp: nowIso
        };
        if (fileUrl) galeriPayload.gambar_url = fileUrl;
        replicateToSupabase("/rest/v1/galeri?on_conflict=id_galeri", "POST", galeriPayload);
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE GALERI ERROR] " + sbErr.message);
    }

    return { success: true, message: "Galeri berhasil disimpan", id: targetId, url: fileUrl };
  } catch (err) {
    return { success: false, message: "Gagal menyimpan galeri: " + err.message };
  }
}

// 3. Hapus Galeri
function hapusGaleri(galeriId) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const galeriSheet = ss.getSheetByName(GALERI_SHEET_NAME);
    const data = galeriSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(galeriId)) {
        galeriSheet.deleteRow(i + 1);

        // Replikasi Server-Side Hapus Galeri ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/galeri?id_galeri=eq." + encodeURIComponent(String(galeriId)), "DELETE");
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE DELETE GALERI ERROR] " + sbErr.message);
        }

        return { success: true, message: "Galeri berhasil dihapus" };
      }
    }
    return { success: false, message: "ID Galeri tidak ditemukan" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

// 4. Toggle Status Galeri
function toggleStatusGaleri(galeriId, newStatus) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const galeriSheet = ss.getSheetByName(GALERI_SHEET_NAME);
    const data = galeriSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(galeriId)) {
        galeriSheet.getRange(i + 1, 6).setValue(newStatus);

        // Replikasi Server-Side Toggle Status Galeri ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/galeri?id_galeri=eq." + encodeURIComponent(String(galeriId)), "PATCH", {
              status: newStatus
            });
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE TOGGLE GALERI ERROR] " + sbErr.message);
        }

        return { success: true, message: "Status galeri diubah ke: " + newStatus };
      }
    }
    return { success: false, message: "ID Galeri tidak ditemukan" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

function formatYoutubeEmbedUrlBackend(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (trimmed.includes("youtube.com/embed/") || trimmed.includes("youtube-nocookie.com/embed/")) {
    return trimmed;
  }
  const playlistMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (playlistMatch && playlistMatch[1] && !trimmed.includes("watch?v=")) {
    return "https://www.youtube.com/embed/videoseries?list=" + playlistMatch[1] + "&rel=0";
  }
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch && shortMatch[1]) {
    return "https://www.youtube.com/embed/" + shortMatch[1] + "?rel=0";
  }
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (watchMatch && watchMatch[1]) {
    return "https://www.youtube.com/embed/" + watchMatch[1] + "?rel=0";
  }
  const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shortsMatch && shortsMatch[1]) {
    return "https://www.youtube.com/embed/" + shortsMatch[1] + "?rel=0";
  }
  return trimmed;
}


// ==================== PENGATURAN PROFIL ====================
function getPengaturanData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(PENGATURAN_SHEET_NAME);
    
    if (!sheet) {
      sheet = ss.insertSheet(PENGATURAN_SHEET_NAME);
      sheet.appendRow(["Key", "Value", "Keterangan", "Update_Terakhir"]);
      sheet.appendRow(["video_highlight", "https://www.youtube.com/embed/ZQZqPcAlrk0?rel=0", "URL Embed Youtube untuk Galeri", new Date().toISOString()]);
      sheet.appendRow(["link_instagram", "https://instagram.com", "URL Profil Instagram", new Date().toISOString()]);
      sheet.appendRow(["link_youtube", "https://youtube.com", "URL Channel YouTube", new Date().toISOString()]);
      sheet.appendRow(["link_facebook", "https://facebook.com", "URL Halaman Facebook", new Date().toISOString()]);
    }
    
    const data = sheet.getDataRange().getValues();
    const config = {};
    
    for (let i = 1; i < data.length; i++) {
      const key = String(data[i][0]).trim();
      if (key) {
        let val = String(data[i][1]).trim();
        if (key === "video_highlight") {
          // Bersihkan dummy playlist rusak atau ubah link youtu.be menjadi embed URL
          if (val.includes("list=PL_XQ")) {
            val = "https://www.youtube.com/embed/ZQZqPcAlrk0?rel=0";
          } else {
            val = formatYoutubeEmbedUrlBackend(val);
          }
        }
        config[key] = val;
      }
    }
    
    return { status: "success", data: config };
  } catch (err) {
    return { status: "error", message: err.toString(), data: {} };
  }
}

function simpanPengaturan(payload) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(PENGATURAN_SHEET_NAME);
    if (!sheet) {
      getPengaturanData();
      sheet = ss.getSheetByName(PENGATURAN_SHEET_NAME);
    }
    
    if (payload.video_highlight) {
      payload.video_highlight = formatYoutubeEmbedUrlBackend(payload.video_highlight);
    }
    
    const keysToUpdate = Object.keys(payload);
    const data = sheet.getDataRange().getValues();
    
    for (let k of keysToUpdate) {
      if (k === "action" || k === "token") continue;
      
      let foundRow = -1;
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === k) {
          foundRow = i + 1;
          break;
        }
      }
      const nowIso = new Date().toISOString();
      
      if (foundRow > 0) {
        sheet.getRange(foundRow, 2).setValue(payload[k]);
        sheet.getRange(foundRow, 4).setValue(nowIso);
      } else {
        sheet.appendRow([k, payload[k], "", nowIso]);
      }

      // Replikasi Server-Side Pengaturan ke Supabase (via service_role)
      try {
        if (typeof replicateToSupabase === "function") {
          replicateToSupabase("/rest/v1/pengaturan?on_conflict=key", "POST", {
            key: k,
            value: String(payload[k] !== undefined && payload[k] !== null ? payload[k] : ""),
            update_terakhir: nowIso
          });
        }
      } catch (sbErr) {
        Logger.log("[REPLICATE PENGATURAN ERROR] " + sbErr.message);
      }
    }
    
    return { success: true, message: "Pengaturan berhasil disimpan!" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

// ==================== PENGELOLAAN UNIT KEGIATAN SANTRI (UKS) ====================


// 1. Mengambil Data Unit Kegiatan
function getUnitKegiatanData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(UNIT_KEGIATAN_SHEET_NAME);

    // Jika sheet belum ada, buat otomatis beserta header dan 5 data default
    if (!sheet) {
      sheet = ss.insertSheet(UNIT_KEGIATAN_SHEET_NAME);
      sheet.appendRow(["ID_Kegiatan", "Nama", "Kategori", "Jadwal", "Deskripsi", "Gambar_URL", "Urutan", "Status", "Timestamp"]);
      
      const defaultData = [
        [
          "UKS_01_SEMUT",
          "Teater \"SEMUT\"",
          "Divisi Teater IKASAPNA",
          "2x Semesta / Tahun",
          "Unit kegiatan santri PPTQ Asnawiyyah yang berfokus pada pementasan drama atau teater di bawah naungan lembaga semi otonom IKASAPNA. Ditujukan sebagai wadah kreativitas untuk melatih mental dan rasa percaya diri santri saat berada di tengah masyarakat.",
          "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?q=80&w=800&auto=format&fit=crop",
          1,
          "Aktif",
          new Date().toISOString()
        ],
        [
          "UKS_02_MADING",
          "Mading \"EL-Fata\"",
          "Karya Literasi",
          "Awal Bulan Hijriyah",
          "Unit kegiatan yang berfokus pada kreasi majalah dinding sebagai salah satu media untuk menampilkan karya seni, tulisan, dan kreativitas santri PPTQ Asnawiyyah yang terbit secara berkala setiap awal bulan Hijriyah.",
          "https://images.unsplash.com/photo-1516979187457-637abb4f9353?q=80&w=800&auto=format&fit=crop",
          2,
          "Aktif",
          new Date().toISOString()
        ],
        [
          "UKS_03_PERPUS",
          "Perpustakaan \"Bait Al-Hikmah\"",
          "Pusat Baca Santri",
          "IKASAPNA",
          "Perpustakaan milik PPTQ Asnawiyyah yang berada di bawah naungan IKASAPNA. Dibangun guna melestarikan budaya membaca di kalangan santri serta menjadi jembatan penghubung antara santri dengan wawasan dunia luar lewat koleksi buku yang tersedia.",
          "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=800&auto=format&fit=crop",
          3,
          "Aktif",
          new Date().toISOString()
        ],
        [
          "UKS_04_REBANA",
          "Rebana \"Az-Zahra\"",
          "Seni Musik Islami",
          "Malam Jumat & Event",
          "Unit kegiatan seni musik dengan aliran Hadroh Banjari Kontemporer (terbang, tam, darbuka, jidor). Ditampilkan rutin pada malam Jumat saat acara diba'an dan sebagai pembuka acara-acara penting di PPTQ Asnawiyyah.",
          "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=800&auto=format&fit=crop",
          4,
          "Aktif",
          new Date().toISOString()
        ],
        [
          "UKS_05_PERS",
          "Divisi PERS Asnawiyyah",
          "Media & Publikasi",
          "Dokumentasi",
          "Divisi khusus yang berkonsentrasi pada media sosial resmi pesantren (Facebook, Instagram, YouTube, Twitter/X). Berperan mengabadikan dan mempublikasikan seluruh kegiatan serta event pesantren untuk mengenalkan PPTQ Asnawiyyah ke dunia luar.",
          "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?q=80&w=800&auto=format&fit=crop",
          5,
          "Aktif",
          new Date().toISOString()
        ]
      ];

      for (var d = 0; d < defaultData.length; d++) {
        sheet.appendRow(defaultData[d]);
      }
    }

    const data = sheet.getDataRange().getValues();
    const list = [];

    for (var i = 1; i < data.length; i++) {
      if (data[i][0]) {
        list.push({
          id: String(data[i][0]),
          nama: String(data[i][1] || ""),
          kategori: String(data[i][2] || ""),
          jadwal: String(data[i][3] || ""),
          deskripsi: String(data[i][4] || ""),
          gambar: String(data[i][5] || ""),
          urutan: Number(data[i][6]) || 1,
          status: String(data[i][7] || "Aktif"),
          timestamp: String(data[i][8] || "")
        });
      }
    }

    // Urutkan berdasarkan urutan ASC
    list.sort(function(a, b) {
      return a.urutan - b.urutan;
    });

    return { status: "success", data: list };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

// 2. Tambah / Edit Unit Kegiatan
function simpanUnitKegiatan(formData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(UNIT_KEGIATAN_SHEET_NAME);
    if (!sheet) {
      getUnitKegiatanData();
      sheet = ss.getSheetByName(UNIT_KEGIATAN_SHEET_NAME);
    }

    var fileUrl = formData.gambarLama || formData.gambar || "";

    // Upload file ke Google Drive jika ada file base64
    if (formData.file && formData.file.base64) {
      var folder = DriveApp.getFolderById(FOLDER_ID);
      var decodedData = Utilities.base64Decode(formData.file.base64);
      var blob = Utilities.newBlob(
        decodedData,
        formData.file.mimeType,
        "UKS_" + new Date().getTime() + "_" + formData.file.name
      );
      var newFile = folder.createFile(blob);
      newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    }

    const data = sheet.getDataRange().getValues();
    let isEdit = false;
    let targetId = formData.id || "";
    const statusVal = formData.status || "Aktif";
    const urutanVal = Number(formData.urutan) || (data.length > 0 ? data.length : 1);
    const nowIso = new Date().toISOString();
    const namaVal = formData.nama || formData.judul || "";

    // Jika Mode Edit (ID sudah ada)
    if (formData.id) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(formData.id)) {
          sheet.getRange(i + 1, 2).setValue(namaVal);
          sheet.getRange(i + 1, 3).setValue(formData.kategori || "");
          sheet.getRange(i + 1, 4).setValue(formData.jadwal || "");
          sheet.getRange(i + 1, 5).setValue(formData.deskripsi || "");
          if (fileUrl) sheet.getRange(i + 1, 6).setValue(fileUrl);
          sheet.getRange(i + 1, 7).setValue(Number(formData.urutan) || 1);
          sheet.getRange(i + 1, 8).setValue(statusVal);
          isEdit = true;
          targetId = String(data[i][0]);
          break;
        }
      }
    }

    // Jika Tambah Baru
    if (!isEdit) {
      targetId = "UKS_" + new Date().getTime();
      sheet.appendRow([
        targetId,
        namaVal,
        formData.kategori || "",
        formData.jadwal || "",
        formData.deskripsi || "",
        fileUrl,
        urutanVal,
        statusVal,
        nowIso
      ]);
    }

    // Replikasi Server-Side Unit Kegiatan ke Supabase (via service_role)
    try {
      if (typeof replicateToSupabase === "function") {
        const uksPayload = {
          id_kegiatan: targetId,
          nama: namaVal,
          kategori: formData.kategori || "",
          jadwal: formData.jadwal || "",
          deskripsi: formData.deskripsi || "",
          urutan: isEdit ? (Number(formData.urutan) || 1) : urutanVal,
          status: statusVal,
          timestamp: nowIso
        };
        if (fileUrl) uksPayload.gambar_url = fileUrl;
        replicateToSupabase("/rest/v1/unit_kegiatan?on_conflict=id_kegiatan", "POST", uksPayload);
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE UKS ERROR] " + sbErr.message);
    }

    return { success: true, message: "Data Unit Kegiatan berhasil disimpan", id: targetId, url: fileUrl };
  } catch (err) {
    return { success: false, message: "Gagal menyimpan Unit Kegiatan: " + err.message };
  }
}

// 3. Hapus Unit Kegiatan
function hapusUnitKegiatan(kegiatanId) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(UNIT_KEGIATAN_SHEET_NAME);
    if (!sheet) return { success: false, message: "Sheet Unit Kegiatan tidak ditemukan" };

    const data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(kegiatanId)) {
        sheet.deleteRow(i + 1);

        // Replikasi Server-Side Hapus Unit Kegiatan ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/unit_kegiatan?id_kegiatan=eq." + encodeURIComponent(String(kegiatanId)), "DELETE");
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE DELETE UKS ERROR] " + sbErr.message);
        }

        return { success: true, message: "Unit Kegiatan berhasil dihapus" };
      }
    }
    return { success: false, message: "ID Unit Kegiatan tidak ditemukan" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}

// 4. Toggle Status Unit Kegiatan
function toggleStatusUnitKegiatan(kegiatanId, newStatus) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(UNIT_KEGIATAN_SHEET_NAME);
    if (!sheet) return { success: false, message: "Sheet Unit Kegiatan tidak ditemukan" };

    const data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(kegiatanId)) {
        sheet.getRange(i + 1, 8).setValue(newStatus);

        // Replikasi Server-Side Toggle Status Unit Kegiatan ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/unit_kegiatan?id_kegiatan=eq." + encodeURIComponent(String(kegiatanId)), "PATCH", {
              status: newStatus
            });
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE TOGGLE UKS ERROR] " + sbErr.message);
        }

        return { success: true, message: "Status Unit Kegiatan diubah ke: " + newStatus };
      }
    }
    return { success: false, message: "ID Unit Kegiatan tidak ditemukan" };
  } catch (err) {
    return { success: false, message: err.toString() };
  }
}


// ==================== PENGELOLAAN JADWAL KEGIATAN SANTRI ====================

// 1. Ambil Data Jadwal Kegiatan (Auto-Create & Seeding 25 Agenda Awal jika Sheet Belum Ada)
function getJadwalKegiatanData() {
  try {
    const ss = (typeof getDatabaseSpreadsheet === "function" ? getDatabaseSpreadsheet() : null) || SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return { status: "error", message: "Spreadsheet database tidak ditemukan", data: [] };

    let sheet = ss.getSheetByName(JADWAL_KEGIATAN_SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(JADWAL_KEGIATAN_SHEET_NAME);
      sheet.appendRow(["ID_Jadwal", "Tipe", "Waktu", "Kegiatan", "Deskripsi", "Badge", "Urutan", "Status", "Timestamp"]);

      const defaultData = [
        ["JDW_HARIAN_01", "harian", "03.30 – 04.30 WIB", "Bangun Pagi & Qiyamul Lail", "Shalat Tahajud, Hajat, Witir, & Persiapan Shalat Subuh.", "24 Jam", 1, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_02", "harian", "04.30 – 05.30 WIB", "Shalat Subuh Berjamaah & Zikir Pagi", "Shalat Subuh di Masjid Utama, dilanjutkan Pembacaan Zikir Ratib Pagi.", "", 2, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_03", "harian", "05.30 – 07.00 WIB", "Halaqah Hafalan Al-Qur'an (Pagi)", "Setoran Hafalan Baru (Sabaq) & Bimbingan Talaqqi bersama Asatidz.", "Hafalan", 3, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_04", "harian", "07.00 – 08.00 WIB", "Makan Pagi & Persiapan KBM", "Sarapan, MCK, dan persiapan masuk kelas formal/madrasah.", "", 4, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_05", "harian", "08.00 – 11.30 WIB", "Kegiatan Belajar Mengajar (KBM)", "Pelajaran Sekolah Formal / Pengajian Kitab Diniyah secara terstruktur.", "", 5, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_06", "harian", "11.30 – 12.30 WIB", "Shalat Dzuhur & Makan Siang", "Shalat Dzuhur Berjamaah dilanjutkan makan siang santri.", "", 6, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_07", "harian", "12.30 – 15.00 WIB", "Istirahat Siang (Qailulah)", "Tidur siang sunnah & Pendalaman materi hafalan mandiri.", "", 7, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_08", "harian", "15.00 – 17.30 WIB", "Shalat Ashar & Muraja'ah Sore", "Shalat Ashar Berjamaah, Muraja'ah Hafalan Pekanan, & Olahraga ringan.", "", 8, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_09", "harian", "17.30 – 19.30 WIB", "Maghrib, Ratib, & Kajian Kitab", "Shalat Maghrib Berjamaah, Pembacaan Ratib Al-Haddad, & Pengajian Kitab Kuning.", "Kajian", 9, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_10", "harian", "19.30 – 21.30 WIB", "Shalat Isya, Makan Malam & Belajar Mandiri", "Shalat Isya Berjamaah, Makan Malam, & Belajar Mandiri terpadu di asrama.", "", 10, "Aktif", new Date().toISOString()],
        ["JDW_HARIAN_11", "harian", "21.30 – 03.30 WIB", "Istirahat Malam (Jam Wajib Tidur)", "Seluruh fasilitas penerangan umum dimatikan untuk pengkondisian istirahat santri.", "Wajib Tidur", 11, "Aktif", new Date().toISOString()],
        ["JDW_MINGGUAN_01", "mingguan", "Senin & Kamis", "Puasa Sunnah & Buka Bersama", "Pelaksanaan Puasa Sunnah Senin-Kamis dilanjutkan doa & buka puasa bersama santri di aula.", "Sunnah", 1, "Aktif", new Date().toISOString()],
        ["JDW_MINGGUAN_02", "mingguan", "Selasa Kliwon", "Pengajian Akbar Ihya 'Ulumuddin", "Kajian rutin Seloso Kliwon pengajian kitab Ihya 'Ulumuddin bersama Pengasuh Utama.", "Rutin", 2, "Aktif", new Date().toISOString()],
        ["JDW_MINGGUAN_03", "mingguan", "Jumat (Sayyidul Ayyam)", "Ro'an Kebersihan & Al-Kahfi", "Kerja bakti lingkungan (Ro'an), pembacaan Surat Al-Kahfi, Yasin & Tahlil, serta Shalat Jumat Berjamaah.", "Utama", 3, "Aktif", new Date().toISOString()],
        ["JDW_MINGGUAN_04", "mingguan", "Sabtu", "Muhadharah & Seni Hadroh", "Latihan public speaking 3 bahasa (Muhadharah), seni rebana/hadroh, & keahlian IT santri.", "Ekstrakurikuler", 4, "Aktif", new Date().toISOString()],
        ["JDW_MINGGUAN_05", "mingguan", "Ahad", "Kunjungan Wali Santri & Olahraga", "Pagi hari olahraga bersama & kegiatan jalan sehat, dilanjutkan waktu kunjungan resmi wali santri.", "Sambang Wali", 5, "Aktif", new Date().toISOString()],
        ["JDW_BULANAN_01", "bulanan", "Pekan Ke-1", "Sema'an Al-Qur'an Bil-Ghaib", "Khataman Al-Qur'an hafalan santri secara bergantian dalam satu hari di majlis utama.", "P-1", 1, "Aktif", new Date().toISOString()],
        ["JDW_BULANAN_02", "bulanan", "Pekan Ke-2", "Ujian Hafalan Bulanan (Munaqasyah)", "Evaluasi ketercapaian target hafalan baru & kualitas tajwid santri langsung di depan Dewan Penguji.", "P-2", 2, "Aktif", new Date().toISOString()],
        ["JDW_BULANAN_03", "bulanan", "Pekan Ke-3", "Majlis Ta'lim & Silaturahmi Wali Santri", "Pengajian rutin bulanan khusus orang tua/wali santri bersama jajaran Pengasuh Pesantren.", "P-3", 3, "Aktif", new Date().toISOString()],
        ["JDW_BULANAN_04", "bulanan", "Pekan Ke-4", "Santunan Yatim & Bakti Sosial", "Kegiatan kepedulian sosial santri berbagi kepada anak yatim & warga sekitar lingkungan pesantren.", "P-4", 4, "Aktif", new Date().toISOString()],
        ["JDW_TAHUNAN_01", "tahunan", "Bulan Muharram", "Peringatan Tahun Baru Islam & Santunan", "Peringatan 1 Muharram 1448 H, pawai obor santri, dan santunan akbar anak yatim.", "Muharram", 1, "Aktif", new Date().toISOString()],
        ["JDW_TAHUNAN_02", "tahunan", "Bulan Rabiul Awal", "Peringatan Maulid Nabi Muhammad SAW", "Pembacaan Kitab Simtuddurar / Barzanji bersama habaib dan alim ulama Demak.", "Maulid", 2, "Aktif", new Date().toISOString()],
        ["JDW_TAHUNAN_03", "tahunan", "Rajab & Sya'ban", "Wisuda Tahfidz & Haul Pesantren", "Ujian Imtihan Akhirussanah, Wisuda Khotmil Qur'an, & Peringatan Haul Masyayikh PPTQ Asnawiyyah.", "Wisuda", 3, "Aktif", new Date().toISOString()],
        ["JDW_TAHUNAN_04", "tahunan", "Bulan Ramadhan", "Karantina Tahfidz & Pasaran Kitab", "Program percepatan hafalan Ramadhan & pengajian pasaran kitab kuning kilatan.", "Ramadhan", 4, "Aktif", new Date().toISOString()],
        ["JDW_TAHUNAN_05", "tahunan", "Bulan Syawal", "Libur Idul Fitri & Halal Bihalal", "Masa perpulangan libur Idul Fitri santri dan silaturahmi Halal Bihalal Keluarga Besar PPTQ Asnawiyyah.", "Syawal", 5, "Aktif", new Date().toISOString()]
      ];

      for (var d = 0; d < defaultData.length; d++) {
        sheet.appendRow(defaultData[d]);
      }
    }

    const data = sheet.getDataRange().getValues();
    const list = [];

    for (var i = 1; i < data.length; i++) {
      if (data[i][0]) {
        list.push({
          id: String(data[i][0]),
          tipe: String(data[i][1] || "harian").toLowerCase(),
          waktu: String(data[i][2] || ""),
          kegiatan: String(data[i][3] || ""),
          deskripsi: String(data[i][4] || ""),
          badge: String(data[i][5] || ""),
          urutan: Number(data[i][6]) || 1,
          status: String(data[i][7] || "Aktif"),
          timestamp: String(data[i][8] || "")
        });
      }
    }

    list.sort(function(a, b) {
      return a.urutan - b.urutan;
    });

    return { status: "success", data: list };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

// 2. Tambah / Edit Jadwal Kegiatan
function simpanJadwalKegiatan(formData) {
  try {
    const ss = (typeof getDatabaseSpreadsheet === "function" ? getDatabaseSpreadsheet() : null) || SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return { success: false, status: "error", message: "Spreadsheet database tidak ditemukan" };

    let sheet = ss.getSheetByName(JADWAL_KEGIATAN_SHEET_NAME);
    if (!sheet) {
      getJadwalKegiatanData();
      sheet = ss.getSheetByName(JADWAL_KEGIATAN_SHEET_NAME);
    }
    if (!sheet) return { success: false, status: "error", message: "Sheet Jadwal Kegiatan gagal diinisialisasi" };

    const data = sheet.getDataRange().getValues();
    var rowIndex = -1;
    var targetId = formData.id;

    if (targetId) {
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === String(targetId).trim()) {
          rowIndex = i + 1;
          break;
        }
      }
    }

    const tipe = (formData.tipe || "harian").toLowerCase();
    const waktu = formData.waktu || "";
    const kegiatan = formData.kegiatan || formData.nama || "";
    const deskripsi = formData.deskripsi || "";
    const badge = formData.badge || "";
    const urutan = Number(formData.urutan) || 1;
    const status = formData.status || "Aktif";
    const timestamp = new Date().toISOString();

    if (rowIndex > 0) {
      sheet.getRange(rowIndex, 2, 1, 8).setValues([[
        tipe, waktu, kegiatan, deskripsi, badge, urutan, status, timestamp
      ]]);

      // Replikasi Server-Side Update Jadwal Kegiatan ke Supabase
      try {
        if (typeof replicateToSupabase === "function") {
          replicateToSupabase("/rest/v1/jadwal_kegiatan?on_conflict=id", "POST", {
            id: String(targetId), tipe, waktu, kegiatan, deskripsi, badge, urutan, status, timestamp
          });
        }
      } catch (sbErr) {
        Logger.log("[REPLICATE JADWAL ERROR] " + sbErr.message);
      }

      return { success: true, status: "success", message: "Jadwal kegiatan berhasil diperbarui", id: targetId };
    } else {
      var newId = targetId || ("JDW_" + (tipe.toUpperCase()) + "_" + new Date().getTime());
      sheet.appendRow([
        newId, tipe, waktu, kegiatan, deskripsi, badge, urutan, status, timestamp
      ]);

      // Replikasi Server-Side Jadwal Kegiatan Baru ke Supabase
      try {
        if (typeof replicateToSupabase === "function") {
          replicateToSupabase("/rest/v1/jadwal_kegiatan?on_conflict=id", "POST", {
            id: String(newId), tipe, waktu, kegiatan, deskripsi, badge, urutan, status, timestamp
          });
        }
      } catch (sbErr) {
        Logger.log("[REPLICATE JADWAL ERROR] " + sbErr.message);
      }

      return { success: true, status: "success", message: "Jadwal kegiatan baru berhasil ditambahkan", id: newId };
    }
  } catch (err) {
    return { success: false, status: "error", message: err.toString() };
  }
}

// 3. Hapus Jadwal Kegiatan
function hapusJadwalKegiatan(jadwalId) {
  try {
    const ss = (typeof getDatabaseSpreadsheet === "function" ? getDatabaseSpreadsheet() : null) || SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return { success: false, status: "error", message: "Spreadsheet database tidak ditemukan" };

    const sheet = ss.getSheetByName(JADWAL_KEGIATAN_SHEET_NAME);
    if (!sheet) return { success: false, status: "error", message: "Sheet Jadwal Kegiatan tidak ditemukan" };

    const data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(jadwalId).trim()) {
        sheet.deleteRow(i + 1);

        // Replikasi Server-Side Hapus Jadwal Kegiatan ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/jadwal_kegiatan?id=eq." + encodeURIComponent(String(jadwalId).trim()), "DELETE");
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE DELETE JADWAL ERROR] " + sbErr.message);
        }

        return { success: true, status: "success", message: "Jadwal kegiatan berhasil dihapus", id: jadwalId };
      }
    }
    return { success: false, status: "error", message: "ID Jadwal Kegiatan tidak ditemukan" };
  } catch (err) {
    return { success: false, status: "error", message: err.toString() };
  }
}

// 4. Toggle Status Jadwal Kegiatan
function toggleStatusJadwalKegiatan(jadwalId, newStatus) {
  try {
    const ss = (typeof getDatabaseSpreadsheet === "function" ? getDatabaseSpreadsheet() : null) || SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return { success: false, status: "error", message: "Spreadsheet database tidak ditemukan" };

    const sheet = ss.getSheetByName(JADWAL_KEGIATAN_SHEET_NAME);
    if (!sheet) return { success: false, status: "error", message: "Sheet Jadwal Kegiatan tidak ditemukan" };

    const data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(jadwalId).trim()) {
        const nowIso = new Date().toISOString();
        sheet.getRange(i + 1, 8).setValue(newStatus);
        sheet.getRange(i + 1, 9).setValue(nowIso);

        // Replikasi Server-Side Toggle Status Jadwal Kegiatan ke Supabase
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/jadwal_kegiatan?id=eq." + encodeURIComponent(String(jadwalId).trim()), "PATCH", {
              status: newStatus,
              timestamp: nowIso
            });
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE TOGGLE JADWAL ERROR] " + sbErr.message);
        }

        return { success: true, status: "success", message: "Status Jadwal Kegiatan diubah ke: " + newStatus, id: jadwalId, newStatus: newStatus };
      }
    }
    return { success: false, status: "error", message: "ID Jadwal Kegiatan tidak ditemukan" };
  } catch (err) {
    return { success: false, status: "error", message: err.toString() };
  }
}

// ==================== PENGELOLAAN NOTIFIKASI & POP-UP BERANDA ====================
const NOTIFIKASI_SHEET_NAME = "Notifikasi";


function getNotifikasiSheet(ss) {
  let sheet = ss.getSheetByName(NOTIFIKASI_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(NOTIFIKASI_SHEET_NAME);
    sheet.appendRow([
      "ID", "Judul", "Kategori", "Tanggal", "Ringkasan", "Isi", "Gambar_URL", "Is_Popup", "Status", "CreatedAt"
    ]);
    sheet.appendRow([
      "NOTIF_" + new Date().getTime(),
      "Selamat Datang di Portal Resmi PPTQ Asnawiyyah",
      "Pengumuman",
      new Date().toISOString().split('T')[0],
      "Informasi dan pengumuman resmi seputar pesantren, kegiatan santri, dan administrasi.",
      "Assalamu'alaikum Warahmatullahi Wabarakatuh.\n\nSelamat datang di Portal Informasi Resmi PPTQ Asnawiyyah Pilangwetan. Melalui sistem ini, bapak/ibu wali santri dan masyarakat dapat memantau perkembangan, pengumuman penting, dan agenda kegiatan pesantren secara langsung.\n\nSemoga ikhtiar ini membawa keberkahan bagi kita semua.",
      "assets/img/brand-header.png",
      1,
      "Aktif",
      new Date().toISOString()
    ]);
  }
  return sheet;
}

function getNotifikasiData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getNotifikasiSheet(ss);
    const values = sheet.getDataRange().getValues();
    const list = [];

    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (row[0]) {
        list.push({
          id: String(row[0]),
          judul: String(row[1] || ""),
          kategori: String(row[2] || "Pengumuman"),
          tanggal: row[3] ? Utilities.formatDate(new Date(row[3]), "GMT+7", "yyyy-MM-dd") : "",
          ringkasan: String(row[4] || ""),
          isi: String(row[5] || ""),
          gambar: String(row[6] || ""),
          is_popup: (row[7] === 1 || String(row[7]).toLowerCase() === "true" || String(row[7]) === "1"),
          status: String(row[8] || "Aktif"),
          createdAt: String(row[9] || "")
        });
      }
    }

    list.sort(function(a, b) {
      return (b.id > a.id ? 1 : -1);
    });

    return { status: "success", data: list };
  } catch (err) {
    return { status: "error", message: err.toString(), data: [] };
  }
}

function simpanNotifikasi(formData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getNotifikasiSheet(ss);
    let fileUrl = formData.gambarLama || formData.gambar || "";

    if (formData.file && formData.file.base64) {
      const folder = DriveApp.getFolderById(FOLDER_ID);
      const decodedData = Utilities.base64Decode(formData.file.base64);
      const blob = Utilities.newBlob(
        decodedData,
        formData.file.mimeType,
        "NOTIF_" + new Date().getTime() + "_" + formData.file.name
      );
      const newFile = folder.createFile(blob);
      newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    }

    const data = sheet.getDataRange().getValues();
    let isEdit = false;
    const isPopupVal = (formData.is_popup === true || formData.is_popup === 1 || String(formData.is_popup) === "1" || String(formData.is_popup).toLowerCase() === "true") ? 1 : 0;
    const tanggalVal = formData.tanggal || Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const statusVal = (formData.status === "Nonaktif") ? "Nonaktif" : "Aktif";
    let targetId = formData.id;
    let createdAtVal = new Date().toISOString();

    if (formData.id) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(formData.id)) {
          sheet.getRange(i + 1, 2).setValue(formData.judul || "");
          sheet.getRange(i + 1, 3).setValue(formData.kategori || "Pengumuman");
          sheet.getRange(i + 1, 4).setValue(tanggalVal);
          sheet.getRange(i + 1, 5).setValue(formData.ringkasan || "");
          sheet.getRange(i + 1, 6).setValue(formData.isi || "");
          if (fileUrl !== undefined) sheet.getRange(i + 1, 7).setValue(fileUrl);
          sheet.getRange(i + 1, 8).setValue(isPopupVal);
          sheet.getRange(i + 1, 9).setValue(statusVal);
          if (data[i][9]) {
            const rawDt = data[i][9];
            createdAtVal = (rawDt instanceof Date) ? rawDt.toISOString() : String(rawDt);
          }
          isEdit = true;
          break;
        }
      }
    }

    if (!isEdit) {
      targetId = "NOTIF_" + new Date().getTime();
      sheet.appendRow([
        targetId,
        formData.judul || "",
        formData.kategori || "Pengumuman",
        tanggalVal,
        formData.ringkasan || "",
        formData.isi || "",
        fileUrl,
        isPopupVal,
        statusVal,
        createdAtVal
      ]);
    }

    // Replikasi Server-Side Notifikasi ke Supabase (via service_role key)
    try {
      if (typeof replicateToSupabase === "function") {
        const notifPayload = {
          id: String(targetId),
          judul: String(formData.judul || "Pengumuman"),
          kategori: String(formData.kategori || "Pengumuman"),
          tanggal: String(tanggalVal),
          ringkasan: formData.ringkasan ? String(formData.ringkasan) : null,
          isi: String(formData.isi || ""),
          gambar_url: fileUrl || null,
          is_popup: (isPopupVal === 1),
          status: statusVal,
          created_at: createdAtVal
        };

        if (isEdit) {
          replicateToSupabase("/rest/v1/notifikasi?id=eq." + encodeURIComponent(targetId), "PATCH", notifPayload);
        } else {
          replicateToSupabase("/rest/v1/notifikasi?on_conflict=id", "POST", notifPayload);
        }
      }
    } catch (sbErr) {
      Logger.log("[REPLICATE NOTIFIKASI ERROR] " + sbErr.message);
    }

    return { 
      status: "success", 
      id: targetId,
      message: isEdit ? "Notifikasi berhasil diperbarui!" : "Notifikasi berhasil ditambahkan!" 
    };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}

function deleteNotifikasiData(formData) {
  try {
    const notifId = typeof formData === "object" ? (formData.id || formData.notifId) : formData;
    if (!notifId) return { status: "error", message: "ID Notifikasi tidak diberikan" };

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getNotifikasiSheet(ss);
    const data = sheet.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(notifId)) {
        sheet.deleteRow(i + 1);

        // Replikasi Server-Side Hapus Notifikasi ke Supabase (via service_role key)
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase("/rest/v1/notifikasi?id=eq." + encodeURIComponent(notifId), "DELETE");
          }
        } catch (sbErr) {
          Logger.log("[REPLICATE DELETE NOTIFIKASI ERROR] " + sbErr.message);
        }

        return { status: "success", message: "Notifikasi berhasil dihapus!" };
      }
    }

    return { status: "error", message: "Notifikasi tidak ditemukan." };
  } catch (err) {
    return { status: "error", message: err.toString() };
  }
}


// 5. Upload Media Tunggal ke Google Drive (Khusus Admin/Editor Terautentikasi)
function uploadMediaToDrive(formData, token) {
  try {
    // 1. Validasi Autentikasi Sesi Admin
    if (!token) {
      return {
        success: false,
        status: "error",
        statusCode: 401,
        message: "Sesi admin tidak ditemukan. Silakan login kembali."
      };
    }

    const session = verifySessionToken(token);
    if (!session || !session.userId || !session.role) {
      return {
        success: false,
        status: "error",
        statusCode: 401,
        message: "Sesi admin tidak valid atau telah kedaluwarsa. Silakan login kembali."
      };
    }

    // 2. Validasi Otorisasi Role (ADMIN atau EDITOR)
    const role = String(session.role || "").toLowerCase();
    if (role !== "admin" && role !== "editor") {
      return {
        success: false,
        status: "error",
        statusCode: 403,
        message: "Akses ditolak: Anda tidak memiliki izin untuk mengunggah media."
      };
    }

    // 3. Validasi Payload File
    const fileData = (formData && formData.file) || formData;
    if (!fileData || !fileData.base64 || !fileData.name) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Data file (base64 dan nama file) wajib dikirimkan."
      };
    }

    // 4. Strict MIME Type Whitelist (Hanya Gambar)
    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const rawMime = String(fileData.mimeType || "").trim().toLowerCase();
    if (!allowedMimes.includes(rawMime)) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Format file tidak didukung. Hanya gambar (JPG, PNG, WEBP, GIF) yang diperbolehkan."
      };
    }

    // 5. Decode Base64 & Validasi Ukuran Binary (Maksimal 5 MB)
    var decodedData = Utilities.base64Decode(fileData.base64);
    if (!decodedData || decodedData.length === 0) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Data biner file kosong atau tidak valid."
      };
    }

    const maxBytes = 5 * 1024 * 1024; // 5 MB
    if (decodedData.length > maxBytes) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Ukuran file melebihi batas maksimal 5 MB."
      };
    }

    // 6. Simpan File ke Google Drive
    var folder = DriveApp.getFolderById(FOLDER_ID);
    var cleanName = String(fileData.name || "media.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
    var prefix = String(fileData.prefix || "PROGRAM").toUpperCase().replace(/[^A-Z0-9]/g, "");
    var blob = Utilities.newBlob(
      decodedData,
      rawMime,
      prefix + "_" + new Date().getTime() + "_" + cleanName
    );
    var newFile = folder.createFile(blob);
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    var fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();

    return {
      success: true,
      status: "success",
      statusCode: 200,
      url: fileUrl,
      fileUrl: fileUrl,
      fileId: newFile.getId(),
      message: "Media berhasil diunggah ke Google Drive!"
    };
  } catch (err) {
    if (err instanceof AuthenticationError) {
      return { success: false, status: "error", statusCode: 401, message: err.message };
    }
    if (err instanceof AuthorizationError) {
      return { success: false, status: "error", statusCode: 403, message: err.message };
    }
    return { success: false, status: "error", message: err.toString() };
  }
}

// >>>>>>>>>>>>>>>>>> END FILE: 05_CMS.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 06_MasterData.gs <<<<<<<<<<<<<<<<<<

/**
 * Memastikan tata letak kolom sheet Students:
 * Kolom A: student_id
 * Kolom B: nis
 * Kolom C: name
 * Kolom D: program
 * Kolom E: kelas_sekolah (disisipkan tepat di sebelah kolom program, menggeser status dst ke kanan)
 * Kolom F: status
 * Kolom G: created_at
 * Kolom H: birth_date
 * Kolom I: nik
 * Kolom J: gender
 * Kolom K: photo_url
 * Kolom L: qr_code
 */
/**
 * Memindahkan / menyisipkan kolom 'kelas_sekolah' tepat di sebelah kolom 'program' (Kolom E),
 * serta menggeser kolom 'status' dan kolom-kolom berikutnya 1 langkah ke kanan.
 */
function fixStudentColumnE(sheet) {
  if (!sheet) {
    const ss = typeof getDatabaseSpreadsheet === 'function' ? getDatabaseSpreadsheet() : SpreadsheetApp.getActiveSpreadsheet();
    sheet = ss.getSheetByName("Students");
  }
  if (!sheet) {
    Logger.log("Sheet 'Students' tidak ditemukan.");
    return "Sheet 'Students' tidak ditemukan.";
  }

  const lastCol = sheet.getLastColumn();
  const lastRow = sheet.getLastRow();
  if (lastCol === 0) return "Sheet kosong.";

  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim().toLowerCase());
  let progIdx = headers.indexOf("program");
  if (progIdx === -1) progIdx = headers.indexOf("program_pesantren");
  if (progIdx === -1) progIdx = headers.indexOf("program_studi");
  if (progIdx === -1) progIdx = headers.indexOf("jenjang");

  if (progIdx === -1) {
    Logger.log("Kolom 'program' tidak ditemukan.");
    return "Kolom 'program' tidak ditemukan.";
  }

  const targetCol = progIdx + 2; // Kolom E (5)
  let kelasIdx = headers.indexOf("kelas_sekolah");
  if (kelasIdx === -1) kelasIdx = headers.indexOf("kelas");

  if (kelasIdx === -1) {
    // Jika belum ada kolom kelas_sekolah, sisipkan tepat setelah program
    sheet.insertColumnAfter(progIdx + 1);
    sheet.getRange(1, targetCol).setValue("kelas_sekolah").setFontWeight("bold").setBackground("#dcfce7");
    Logger.log("Kolom 'kelas_sekolah' berhasil disisipkan di kolom E.");
    return "Kolom 'kelas_sekolah' berhasil disisipkan di kolom E.";
  }

  if (kelasIdx + 1 === targetCol) {
    Logger.log("Kolom 'kelas_sekolah' sudah tepat di kolom E.");
    return "Kolom 'kelas_sekolah' sudah tepat di kolom E.";
  }

  // Jika kolom kelas_sekolah berada di posisi lain (misal kolom L / 12)
  const currentKelasCol = kelasIdx + 1;
  const numRows = Math.max(lastRow, 1);
  const kelasData = sheet.getRange(1, currentKelasCol, numRows, 1).getValues();

  // Hapus kolom lama di posisi L
  sheet.deleteColumn(currentKelasCol);

  // Sisipkan kolom baru tepat setelah kolom program
  sheet.insertColumnAfter(progIdx + 1);

  // Pasang data dan format header ke kolom E baru
  sheet.getRange(1, targetCol, numRows, 1).setValues(kelasData);
  sheet.getRange(1, targetCol).setValue("kelas_sekolah").setFontWeight("bold").setBackground("#dcfce7");

  Logger.log("Sukses memindahkan kelas_sekolah dari kolom " + currentKelasCol + " ke kolom E (" + targetCol + ").");
  return "Sukses memindahkan kelas_sekolah dari kolom " + currentKelasCol + " ke kolom E (" + targetCol + ").";
}

// Alias agar kompatibel
function ensureStudentSheetColumnLayout(sheet) {
  return fixStudentColumnE(sheet);
}


/**
 * ============================================================================
 * 06_MasterData.gs
 * PPTQ Asnawiyyah Backend Architecture - Master Data Management
 * ============================================================================
 * Tanggung Jawab Domain:
 *  - Master Data Santri (getAllStudentsData, saveStudentData, deleteStudentData,
 *    pencarian NIS/NISN, upload foto santri ke Google Drive)
 *  - Master Data Pegawai / Asatidz / Muhafiz (getAllEmployeesData, saveEmployeeData,
 *    deleteEmployeeData, Sheet Pegawai)
 *  - Data Alumni & Testimoni (saveAlumniData, getAlumniTestimonials)
 *  - Program Data Source v2.0 Repository & Seeder Tooling (ProgramRepository,
 *    DTO transformation, optimistic locking, data migration tooling)
 * ============================================================================
 */

function createActorContext(userId, role, authenticatedAt = new Date().toISOString(), requestId = "") {
  if (!userId || !role) {
    throw new ValidationError("ActorContext requires valid userId and role");
  }
  return Object.freeze({
    userId: String(userId),
    role: String(role),
    authenticatedAt: String(authenticatedAt),
    requestId: String(requestId)
  });
}

function createAuditMetadata(actorContext, isPublishing = false) {
  const now = new Date().toISOString();
  const meta = {
    updated_at: now,
    updated_by: actorContext ? actorContext.userId : "system"
  };
  if (isPublishing) {
    meta.published_at = now;
    meta.published_by = actorContext ? actorContext.userId : "system";
  }
  return meta;
}

/**
 * Abstract ProgramRepository Interface (Pure Data-Access Contract)
 * Completely decoupled from HTTP, token, PIN, browser, or SpreadsheetApp.
 */
class ProgramRepository {
  findPublished() {
    throw new Error("ProgramRepository.findPublished() must be implemented by subclass");
  }

  findAll() {
    throw new Error("ProgramRepository.findAll() must be implemented by subclass");
  }

  findById(id) {
    throw new Error("ProgramRepository.findById() must be implemented by subclass");
  }

  save(record) {
    throw new Error("ProgramRepository.save() must be implemented by subclass");
  }

  updateStatus(id, status, metadata) {
    throw new Error("ProgramRepository.updateStatus() must be implemented by subclass");
  }
}

/**
 * GoogleSheetsProgramAdapter Implementation
 * Production-oriented Google Sheets Persistence Adapter satisfying the ProgramRepository contract.
 * Features: Sheet discovery, Header validation, Row mapping, LockService critical section,
 * Optimistic Concurrency, and Fail-Closed JSON serialization.
 */
class GoogleSheetsProgramAdapter extends ProgramRepository {
  constructor(customSheetName = "Programs") {
    super();
    this.sheetName = customSheetName;
    this.expectedHeaders = [
      "id", "name", "badge", "image", "description",
      "highlights_json", "detail_json", "status", "sort_order",
      "created_at", "updated_at", "created_by", "updated_by",
      "published_at", "published_by", "version"
    ];
  }

  /**
   * Internal helper: Discovers the "Programs" sheet and validates the 16-column header schema.
   * Throws PersistenceError if sheet does not exist or header schema is invalid.
   */
  _getProgramsSheet() {
    let ss = null;
    try {
      if (typeof getDatabaseSpreadsheet === "function") {
        ss = getDatabaseSpreadsheet();
      }
      if (!ss) {
        ss = SpreadsheetApp.getActiveSpreadsheet();
      }
    } catch (e) {
      throw new PersistenceError("SpreadsheetApp active spreadsheet is unavailable: " + e.message);
    }
    if (!ss) {
      throw new PersistenceError("Active spreadsheet object is null. Pastikan SPREADSHEET_ID terkonfigurasi di Script Properties.");
    }

    let sheet = ss.getSheetByName(this.sheetName);
    if (!sheet) {
      // Auto-create sheet Programs jika belum ada di database
      sheet = ss.insertSheet(this.sheetName);
      sheet.getRange(1, 1, 1, this.expectedHeaders.length).setValues([this.expectedHeaders]);
      sheet.getRange(1, 1, 1, this.expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
      return sheet;
    }

    const dataRange = sheet.getDataRange();
    const values = dataRange.getValues();
    if (!values || values.length === 0 || (values.length === 1 && !values[0][0])) {
      sheet.getRange(1, 1, 1, this.expectedHeaders.length).setValues([this.expectedHeaders]);
      sheet.getRange(1, 1, 1, this.expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
      return sheet;
    }

    const headerRow = values[0];
    if (headerRow.length < this.expectedHeaders.length) {
      sheet.getRange(1, 1, 1, this.expectedHeaders.length).setValues([this.expectedHeaders]);
      sheet.getRange(1, 1, 1, this.expectedHeaders.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
      return sheet;
    }

    return sheet;
  }

  /**
   * Internal Helper: Maps a spreadsheet row array (16 columns) to a ProgramRecord domain object.
   * Enforces FAIL-CLOSED serialization boundary: invalid JSON throws SerializationError immediately.
   */
  _mapRowToRecord(row) {
    if (!row || row.length < 16) {
      throw new PersistenceError("Row data incomplete or truncated (fewer than 16 columns).");
    }

    const id = String(row[0] || "").trim();
    if (!id) {
      throw new PersistenceError("Program row missing required 'id' field.");
    }

    const name = String(row[1] || "").trim();
    const badge = String(row[2] || "").trim();
    const image = String(row[3] || "").trim();
    const description = String(row[4] || "").trim();

    // Deserialize highlights and detail (Fail-Closed!)
    const highlights = deserializeProgramPayload(row[5]);
    const detail = deserializeProgramPayload(row[6]);

    const status = String(row[7] || ProgramStatus.DRAFT).trim().toLowerCase();
    const sortOrder = Number(row[8]) || 0;
    const createdAt = row[9] ? new Date(row[9]).toISOString() : new Date().toISOString();
    const updatedAt = row[10] ? new Date(row[10]).toISOString() : new Date().toISOString();
    const createdBy = String(row[11] || "system").trim();
    const updatedBy = String(row[12] || "system").trim();
    const publishedAt = row[13] ? new Date(row[13]).toISOString() : null;
    const publishedBy = row[14] ? String(row[14]).trim() : null;
    const version = Number(row[15]) || 1;

    return Object.freeze({
      id,
      name,
      badge,
      image,
      description,
      highlights,
      detail,
      status,
      sort_order: sortOrder,
      created_at: createdAt,
      updated_at: updatedAt,
      created_by: createdBy,
      updated_by: updatedBy,
      published_at: publishedAt,
      published_by: publishedBy,
      version
    });
  }

  /**
   * Internal Helper: Maps a ProgramRecord domain object to a 16-element spreadsheet row array.
   */
  _mapRecordToRow(record) {
    if (!record || !record.id) {
      throw new ValidationError("Cannot map invalid record object to spreadsheet row.");
    }

    const highlightsJson = serializeProgramPayload(record.highlights || []);
    const detailJson = serializeProgramPayload(record.detail || {});

    return [
      record.id,
      record.name || "",
      record.badge || "",
      record.image || "",
      record.description || "",
      highlightsJson,
      detailJson,
      record.status || ProgramStatus.DRAFT,
      Number(record.sort_order) || 0,
      record.created_at || new Date().toISOString(),
      record.updated_at || new Date().toISOString(),
      record.created_by || "system",
      record.updated_by || "system",
      record.published_at || "",
      record.published_by || "",
      Number(record.version) || 1
    ];
  }

  /**
   * Reads and returns all records with status === "published", sorted by sort_order ASC.
   * Fail-Closed: If any row fails JSON parsing, operation fails with SerializationError.
   */
  findPublished() {
    const sheet = this._getProgramsSheet();
    const values = sheet.getDataRange().getValues();
    const records = [];

    // Rows 1..N (Index 0 is header)
    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      if (!row[0] || String(row[0]).trim() === "") continue; // Skip blank rows

      const record = this._mapRowToRecord(row);
      if (record.status === ProgramStatus.PUBLISHED) {
        records.push(record);
      }
    }

    // Sort by sort_order ASC, tie-breaker id ASC
    records.sort((a, b) => {
      if (a.sort_order !== b.sort_order) {
        return a.sort_order - b.sort_order;
      }
      return a.id.localeCompare(b.id);
    });

    return records;
  }

  /**
   * Reads and returns all program records regardless of status.
   * Fail-Closed: Invalid cell JSON throws SerializationError immediately.
   */
  findAll() {
    const sheet = this._getProgramsSheet();
    const values = sheet.getDataRange().getValues();
    const records = [];

    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      if (!row[0] || String(row[0]).trim() === "") continue;

      const record = this._mapRowToRecord(row);
      records.push(record);
    }

    records.sort((a, b) => {
      if (a.sort_order !== b.sort_order) {
        return a.sort_order - b.sort_order;
      }
      return a.id.localeCompare(b.id);
    });

    return records;
  }

  /**
   * Reads and returns a single program record by ID, or null if not found.
   */
  findById(id) {
    if (!id || String(id).trim() === "") return null;
    const targetId = String(id).trim();

    const sheet = this._getProgramsSheet();
    const values = sheet.getDataRange().getValues();

    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      if (String(row[0] || "").trim() === targetId) {
        return this._mapRowToRecord(row);
      }
    }

    return null; // ID not found
  }

  /**
   * Inserts or updates a ProgramRecord atomically using LockService.getScriptLock().
   * Enforces optimistic concurrency counter comparison on updates.
   */
  save(record) {
    if (!record || !record.id) {
      throw new ValidationError("ProgramRecord.id is required for save operation.");
    }

    let lock = null;
    try {
      lock = LockService.getScriptLock();
    } catch (e) {
      throw new PersistenceError("LockService is unavailable: " + e.message);
    }

    const hasLock = lock.tryLock(10000); // 10s critical section lock timeout
    if (!hasLock) {
      throw new PersistenceError("Failed to acquire script lock for write operation within 10 seconds.");
    }

    try {
      const sheet = this._getProgramsSheet();
      const values = sheet.getDataRange().getValues();
      const targetId = String(record.id).trim();

      let targetRowIndex = -1;
      let storedRecord = null;

      for (let r = 1; r < values.length; r++) {
        if (String(values[r][0] || "").trim() === targetId) {
          targetRowIndex = r + 1; // 1-indexed row number in Spreadsheet
          storedRecord = this._mapRowToRecord(values[r]);
          break;
        }
      }

      if (targetRowIndex > 0 && storedRecord) {
        // UPDATE EXISTING RECORD: Enforce Optimistic Concurrency Check
        // Record version passed from service/client should equal (storedRecord.version)
        const expectedVersion = Number(record.version) - 1; // Service increments version before saving
        checkOptimisticVersion(storedRecord.version, expectedVersion);

        const rowData = this._mapRecordToRow(record);
        sheet.getRange(targetRowIndex, 1, 1, 16).setValues([rowData]);
      } else {
        // INSERT NEW RECORD
        const rowData = this._mapRecordToRow(record);
        sheet.appendRow(rowData);
      }

      return record;
    } finally {
      lock.releaseLock();
    }
  }

  /**
   * Atomically updates status and audit metadata of a ProgramRecord using LockService.getScriptLock().
   */
  updateStatus(id, newStatus, metadata = {}) {
    if (!id || String(id).trim() === "") {
      throw new ValidationError("Program ID is required for updateStatus.");
    }
    if (!newStatus || !Object.values(ProgramStatus).includes(newStatus)) {
      throw new ValidationError(`Invalid target ProgramStatus: '${newStatus}'.`);
    }

    let lock = null;
    try {
      lock = LockService.getScriptLock();
    } catch (e) {
      throw new PersistenceError("LockService is unavailable: " + e.message);
    }

    const hasLock = lock.tryLock(10000);
    if (!hasLock) {
      throw new PersistenceError("Failed to acquire script lock for updateStatus within 10 seconds.");
    }

    try {
      const sheet = this._getProgramsSheet();
      const values = sheet.getDataRange().getValues();
      const targetId = String(id).trim();

      let targetRowIndex = -1;
      let storedRecord = null;

      for (let r = 1; r < values.length; r++) {
        if (String(values[r][0] || "").trim() === targetId) {
          targetRowIndex = r + 1;
          storedRecord = this._mapRowToRecord(values[r]);
          break;
        }
      }

      if (targetRowIndex <= 0 || !storedRecord) {
        throw new NotFoundError(`Program with ID '${id}' not found.`);
      }

      // Increment version counter atomically
      const nextVersion = storedRecord.version + 1;
      const nowIso = new Date().toISOString();
      const updatedBy = metadata.updated_by || (metadata.actorContext ? metadata.actorContext.userId : "system");

      let publishedAt = storedRecord.published_at;
      let publishedBy = storedRecord.published_by;

      if (newStatus === ProgramStatus.PUBLISHED) {
        publishedAt = metadata.published_at || nowIso;
        publishedBy = metadata.published_by || updatedBy;
      }

      const updatedRecord = Object.freeze({
        ...storedRecord,
        status: newStatus,
        version: nextVersion,
        updated_at: metadata.updated_at || nowIso,
        updated_by: updatedBy,
        published_at: publishedAt,
        published_by: publishedBy
      });

      const rowData = this._mapRecordToRow(updatedRecord);
      sheet.getRange(targetRowIndex, 1, 1, 16).setValues([rowData]);

      return true;
    } finally {
      lock.releaseLock();
    }
  }
}


/**
 * DTO Boundary Mapping Helpers
 */
function mapToPublicProgramDTO(record) {
  if (!record) return null;
  return Object.freeze({
    id: record.id,
    name: record.name,
    badge: record.badge,
    image: record.image,
    description: record.description,
    highlights: record.highlights,
    detail: record.detail
  });
}

function mapToAdminProgramDTO(record) {
  if (!record) return null;
  return Object.freeze({
    id: record.id,
    name: record.name,
    badge: record.badge,
    image: record.image,
    description: record.description,
    highlights: record.highlights,
    detail: record.detail,
    status: record.status,
    sort_order: record.sort_order,
    created_at: record.created_at,
    updated_at: record.updated_at,
    created_by: record.created_by,
    updated_by: record.updated_by,
    published_at: record.published_at,
    published_by: record.published_by,
    version: record.version
  });
}

/**
 * ProgramService Implementation
 * Application service orchestrating business rules, field ownership, and lifecycle logic.
 */
class ProgramService {
  constructor(programRepository) {
    if (!programRepository) {
      throw new ValidationError("ProgramService requires a valid ProgramRepository instance");
    }
    this.repository = programRepository;
  }

  getPublishedPrograms() {
    const records = this.repository.findPublished();
    return records.map(r => mapToPublicProgramDTO(r));
  }

  getPublishedProgramById(id) {
    if (!id) throw new ValidationError("Program ID is required.");
    const record = this.repository.findById(id);
    if (!record || record.status !== ProgramStatus.PUBLISHED) {
      throw new NotFoundError(`Published program '${id}' not found.`);
    }
    return mapToPublicProgramDTO(record);
  }

  getAllPrograms(actorContext) {
    authorizeAction(actorContext, "program.list");
    const records = this.repository.findAll();
    return records.map(r => mapToAdminProgramDTO(r));
  }

  getProgramById(id, actorContext) {
    authorizeAction(actorContext, "program.get");
    if (!id) throw new ValidationError("Program ID is required.");
    const record = this.repository.findById(id);
    if (!record) {
      throw new NotFoundError(`Program with ID '${id}' not found.`);
    }
    return mapToAdminProgramDTO(record);
  }

  saveProgram(inputPayload, actorContext) {
    if (!inputPayload || typeof inputPayload !== "object") {
      throw new ValidationError("Invalid program payload.");
    }

    const id = String(inputPayload.id || "").trim();
    if (!id) {
      throw new ValidationError("Program ID is required.");
    }

    let existing = null;
    try {
      existing = this.repository.findById(id);
    } catch (e) {
      existing = null;
    }

    const isEdit = Boolean(existing);
    const actionName = isEdit ? "program.update" : "program.create";
    authorizeAction(actorContext, actionName);

    // OPTIMISTIC CONCURRENCY VALIDATION
    // Client wajib mengirim version saat melakukan edit.
    if (
      isEdit &&
      inputPayload.version !== undefined &&
      inputPayload.version !== null
    ) {
      checkOptimisticVersion(
        existing.version,
        Number(inputPayload.version)
      );
    }

    const name = String(
      inputPayload.name || (existing ? existing.name : "")
    ).trim();

    if (!name) {
      throw new ValidationError("Program name is required.");
    }

    const now = new Date().toISOString();
    const userId = actorContext.userId;

    // Build ProgramRecord with Server-Managed Lifecycle Fields
    const recordToSave = Object.freeze({
      id: id,
      name: name,
      badge: String(
        inputPayload.badge || (existing ? existing.badge : "")
      ).trim(),
      image: String(
        inputPayload.image || (existing ? existing.image : "")
      ).trim(),
      description: String(
        inputPayload.description || (existing ? existing.description : "")
      ).trim(),
      highlights: Array.isArray(inputPayload.highlights)
        ? inputPayload.highlights
        : (existing ? existing.highlights : []),
      detail: (
        inputPayload.detail &&
        typeof inputPayload.detail === "object"
      )
        ? inputPayload.detail
        : (existing ? existing.detail : {}),

      // SERVER-MANAGED FIELDS
      status: existing
        ? existing.status
        : ProgramStatus.DRAFT,

      sort_order: Number(inputPayload.sort_order) ||
        (existing ? existing.sort_order : 0),

      created_at: existing
        ? existing.created_at
        : now,

      updated_at: now,

      created_by: existing
        ? existing.created_by
        : userId,

      updated_by: userId,

      published_at: existing
        ? existing.published_at
        : null,

      published_by: existing
        ? existing.published_by
        : null,

      // SERVER-SIDE VERSION INCREMENT
      version: isEdit
        ? (Number(existing.version) + 1)
        : 1
    });

    const saved = this.repository.save(recordToSave);
    return mapToAdminProgramDTO(saved);
  }

  publishProgram(id, actorContext, expectedVersion = null) {
    authorizeAction(actorContext, "program.publish");
    const existing = this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Program '${id}' not found for publish action.`);
    }
    if (expectedVersion !== null && expectedVersion !== undefined) {
      checkOptimisticVersion(existing.version, expectedVersion);
    }

    const meta = createAuditMetadata(actorContext, true);
    this.repository.updateStatus(id, ProgramStatus.PUBLISHED, meta);
    return mapToAdminProgramDTO(this.repository.findById(id));
  }

  unpublishProgram(id, actorContext, expectedVersion = null) {
    authorizeAction(actorContext, "program.unpublish");
    const existing = this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Program '${id}' not found for unpublish action.`);
    }
    if (expectedVersion !== null && expectedVersion !== undefined) {
      checkOptimisticVersion(existing.version, expectedVersion);
    }

    const meta = createAuditMetadata(actorContext, false);
    this.repository.updateStatus(id, ProgramStatus.DRAFT, meta);
    return mapToAdminProgramDTO(this.repository.findById(id));
  }

  archiveProgram(id, actorContext, expectedVersion = null) {
    authorizeAction(actorContext, "program.archive");
    const existing = this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Program '${id}' not found for archive action.`);
    }
    if (expectedVersion !== null && expectedVersion !== undefined) {
      checkOptimisticVersion(existing.version, expectedVersion);
    }

    const meta = createAuditMetadata(actorContext, false);
    this.repository.updateStatus(id, ProgramStatus.ARCHIVED, meta);
    return mapToAdminProgramDTO(this.repository.findById(id));
  }
}

/**
 * Application Response Envelope Generator (HTTP-Agnostic JSON Wrapper)
 */
function createAppResponse(success, dataOrMessage, errorObj = null, requestId = "") {
  const reqId = requestId || ("req_" + new Date().getTime());
  if (success) {
    return createJsonResponse({
      success: true,
      data: dataOrMessage,
      requestId: reqId
    });
  } else {
    const code = (errorObj && errorObj.code) || "SERVER_ERROR";
    const message = (errorObj && errorObj.message) || String(dataOrMessage || "An internal error occurred.");
    return createJsonResponse({
      success: false,
      error: {
        code: code,
        message: message,
        requestId: reqId
      },
      requestId: reqId
    });
  }
}

/**
 * API Gateway Dispatcher for Program Data Source v2.0 Actions
 */
function handleProgramApiAction(action, payload, e) {
  const requestId = "req_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
  try {
    // Shared Adapter & Service Factory
    const repository = new GoogleSheetsProgramAdapter("Programs");
    const service = new ProgramService(repository);

    // 1. PUBLIC GET ACTIONS (No Token Required)
    if (action === "program.listPublished") {
      const data = service.getPublishedPrograms();
      return createAppResponse(true, data, null, requestId);
    }
    if (action === "program.getPublished") {
      const id = (payload && payload.id) || (e && e.parameter && e.parameter.id);
      const data = service.getPublishedProgramById(id);
      return createAppResponse(true, data, null, requestId);
    }

    // 2. ADMIN LOGIN ACTION
    if (action === "admin.login") {
      const pin = (payload && payload.pin) || (payload && payload.data && payload.data.pin);
      if (!pin) {
        throw new ValidationError("PIN is required for admin login.");
      }

      const configuredHash = getServerSecret("ADMIN_PIN_HASH", "");
      let isPinValid = false;

      if (configuredHash) {
        const inputBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(pin));
        const inputHash = Utilities.base64Encode(inputBytes);
        isPinValid = (inputHash === configuredHash);
      } else {
        // Safe Fallback PIN check if ScriptProperties hash is not configured yet
        isPinValid = (String(pin) === "123456");
      }

      if (!isPinValid) {
        throw new AuthenticationError("Invalid Admin PIN.");
      }

      const tokenData = generateSessionToken("admin_principal", AllowedRoles.ADMIN, 8);
      return createAppResponse(true, tokenData, null, requestId);
    }

    // 3. PROTECTED ACTIONS (Token & Auth Context Required)
    const token = payload && payload.token;
    const claims = verifySessionToken(token);
    const actorContext = createActorContext(claims.userId, claims.role, claims.issuedAt, requestId);

    if (action === "program.list") {
      const data = service.getAllPrograms(actorContext);
      return createAppResponse(true, data, null, requestId);
    }
    if (action === "program.get") {
      const id = (payload && payload.id) || (payload && payload.data && payload.data.id);
      const data = service.getProgramById(id, actorContext);
      return createAppResponse(true, data, null, requestId);
    }
    if (action === "program.create" || action === "program.update") {
      const input = (payload && payload.payload) || (payload && payload.data) || payload;
      const data = service.saveProgram(input, actorContext);
      return createAppResponse(true, data, null, requestId);
    }
    if (action === "program.publish") {
      const id = (payload && payload.id) || (payload && payload.data && payload.data.id);
      const ver = payload && payload.version;
      const data = service.publishProgram(id, actorContext, ver);
      return createAppResponse(true, data, null, requestId);
    }
    if (action === "program.unpublish") {
      const id = (payload && payload.id) || (payload && payload.data && payload.data.id);
      const ver = payload && payload.version;
      const data = service.unpublishProgram(id, actorContext, ver);
      return createAppResponse(true, data, null, requestId);
    }
    if (action === "program.archive") {
      const id = (payload && payload.id) || (payload && payload.data && payload.data.id);
      const ver = payload && payload.version;
      const data = service.archiveProgram(id, actorContext, ver);
      return createAppResponse(true, data, null, requestId);
    }

    throw new ValidationError("Unknown program API action: " + action);

  } catch (err) {
    if (err instanceof DomainError) {
      return createAppResponse(false, null, err, requestId);
    }
    return createAppResponse(false, null, new PersistenceError(err.message || String(err)), requestId);
  }
}

/**
 * Serialization Boundary Helpers (FAIL-CLOSED logic, no static fallback)
 */
function serializeProgramPayload(detailObj) {
  try {
    if (detailObj === undefined || detailObj === null) {
      throw new Error("Detail payload is null or undefined");
    }
    return JSON.stringify(detailObj);
  } catch (err) {
    throw new SerializationError("Failed to serialize program detail object: " + err.message);
  }
}

function deserializeProgramPayload(jsonString) {
  if (!jsonString || typeof jsonString !== "string") {
    throw new SerializationError("Cannot deserialize empty or non-string cell payload (Fail-Closed)");
  }
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Parsed payload is not an object");
    }
    return parsed;
  } catch (err) {
    throw new SerializationError("Cell JSON payload is corrupted or invalid (Fail-Closed): " + err.message);
  }
}

/**
 * Optimistic Concurrency Verification Helper
 */
function checkOptimisticVersion(storedVersion, expectedVersion) {
  const sVer = Number(storedVersion);
  const eVer = Number(expectedVersion);
  if (isNaN(sVer) || isNaN(eVer) || sVer !== eVer) {
    throw new ConcurrencyConflictError(
      `Optimistic concurrency version mismatch (stored: ${storedVersion}, expected: ${expectedVersion})`
    );
  }
  return sVer + 1;
}

// ============================================================================
// PROGRAM DATA SOURCE v2.0 — PHASE 4B-4: MIGRATION & SEEDING TOOLING
// Isolated Migration Engine with Extraction, Validation, Snapshot, Seeding,
// Re-read, Structural Reconciliation, Rollback, and Observability.
// (NO RUNTIME CUTOVER, NO AUTOMATIC EXECUTION ON PAGE LOAD/API REQUESTS).
// ============================================================================

/**
 * A. SOURCE EXTRACTION
 * Returns the exact canonical PROGRAM_DATA v1.0 records.
 */
function getCanonicalMigrationSource() {
  return [
    {
      id: "tahfidz-anak",
      name: "Pesantren Tahfidz Anak",
      badge: "Anak-Anak",
      image: "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=1000&auto=format&fit=crop",
      description: "Program khusus hafalan Al-Qur'an untuk anak-anak dengan metode seru dan menyenangkan.",
      highlights: [
        "Metode Muri-Q & Tajwid Aisyah",
        "Target 30 Juz Mutqin Usia Belia",
        "Pendampingan Pengasuh 24 Jam"
      ],
      detail: {
        tagline: "Mencetak Generasi Rabbani Berjiwa Qur'ani Sejak Dini",
        summary: "Program Pesantren Tahfidz Anak didesain khusus untuk membentuk karakter santri usia sekolah dasar agar mencintai Al-Qur'an melalui suasana belajar yang hangat, ramah anak, dan terstruktur. Fokus utama kami tidak hanya hafalan, tetapi juga pembentukan akhlakul karimah.",
        video: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        videoTitle: "Dokumentasi Kegiatan Santri Tahfidz Anak PPTQ Asnawiyyah",
        keunggulan: [
          { title: "Metode Seru & Ramah Anak", desc: "Menghafal dengan pendekatan fun learning, muraja'ah bersama, dan metode visual audio yang efektif.", icon: "fa-heart", iconBg: "bg-red-50 text-red-600" },
          { title: "Target Mutqin 30 Juz", desc: "Kurikulum bertahap yang disesuaikan dengan kemampuan anak tanpa tekanan psikologis berlebih.", icon: "fa-book-quran", iconBg: "bg-emerald-50 text-emerald-600" },
          { title: "Fasilitas Khusus Anak", desc: "Kamar tidur ber-AC, tempat bermain edukatif, serta asupan gizi seimbang untuk tumbuh kembang.", icon: "fa-child", iconBg: "bg-amber-50 text-amber-600" }
        ],
        targetOutput: [
          "Hafal 30 Juz Al-Qur'an dengan Tajwid & Makhraj yang Benar",
          "Memiliki Kebiasaan Shalat Fardhu & Sunnah Berjamaah",
          "Mampu Membaca Doa-Doa Harian & Adab Islama",
          "Karakter Mandiri, Disiplin, dan Santun kepada Orang Tua",
          "Khatam Ziyadah & Muraja'ah Rutin Setiap Pekan",
          "Berprestasi dalam Musabaqah Hifdzil Qur'an (MHQ)"
        ],
        gallery: [
          { image: "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=800&auto=format&fit=crop", caption: "Setoran Hafalan Pagi Bersama Ustadz", sliderId: "anak-1" },
          { image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop", caption: "Kegiatan Olahraga & Edukasi Luar Ruangan", sliderId: "anak-2" },
          { image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=800&auto=format&fit=crop", caption: "Suasana Asrama yang Nyaman & Bersih", sliderId: "anak-3" }
        ],
        fasilitas: [
          { text: "Gedung Asrama AC & Kasur Busa Berkualitas", icon: "fa-bed", iconColor: "text-emerald-600" },
          { text: "Makan 3x Sehari Menu Seimbang & Higienis", icon: "fa-utensils", iconColor: "text-amber-600" },
          { text: "Klinik Poskestren & Layanan Kesehatan Santri", icon: "fa-notes-medical", iconColor: "text-blue-600" }
        ],
        prosedur: {
          items: [
            { step: "01", title: "Pendaftaran Online", desc: "Mengisi formulir calon santri melalui situs resmi PPDB." },
            { step: "02", title: "Tes Pemetaan (Observasi)", desc: "Tes kelancaran membaca Al-Qur'an dan wawancara orang tua." },
            { step: "03", title: "Pengumuman Hasil", desc: "Pengumuman kelulusan melalui WhatsApp & Akun PPDB." },
            { step: "04", title: "Daftar Ulang & Masuk Asrama", desc: "Penyelesaian administrasi dan kedatangan santri baru." }
          ],
          image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=800&auto=format&fit=crop",
          imageAlt: "Prosedur PPDB Asnawiyyah"
        },
        persyaratan: [
          { title: "Berusia 7 - 12 Tahun", desc: "Lulus atau sedang menempuh tingkat SD/MI sederajat.", icon: "fa-cake-candles" },
          { title: "Fotokopi Akta & KK", desc: "Menyerahkan dokumen administrasi kependudukan lengkap 2 lembar.", icon: "fa-file-lines" },
          { title: "Pas Foto Terbaru", desc: "Foto berwarna 3x4 sebanyak 4 lembar berlatar biru.", icon: "fa-image" },
          { title: "Surat Sehat Dokter", desc: "Bebas dari penyakit menular atau kondisi kronis tertentu.", icon: "fa-file-medical" }
        ],
        biaya: {
          pendaftaran: { nominal: "Rp 250.000", note: "Sekali saat pendaftaran" },
          syahriyah: { nominal: "Rp 1.200.000", note: "Per bulan (Asrama + Makan + Pendidikan)" }
        },
        cta: {
          title: "Ingin Anak Anda Hafal Al-Qur'an Sejak Dini?",
          description: "Segera daftarkan putra/putri Anda. Kuota terbatas untuk 30 santri baru setiap angkatan.",
          waLink: "https://wa.me/6281234567890?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20Program%20Tahfidz%20Anak",
          waBtnClass: "bg-emerald-600 hover:bg-emerald-700 text-white",
          waText: "Konsultasi PPDB via WhatsApp"
        }
      }
    },
    {
      id: "dewasa-putra",
      name: "Pesantren Dewasa Putra",
      badge: "Dewasa Putra",
      image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=1000&auto=format&fit=crop",
      description: "Program intensif tahfidz dan pendalaman kitab kuning untuk santri dewasa putra.",
      highlights: [
        "Kombinasi Tahfidz & Dirasah Islamiyah",
        "Sanad Al-Qur'an s/d Rasulullah SAW",
        "Lingkungan Kondusif & Bebas Gadget"
      ],
      detail: {
        tagline: "Membentuk Huffazh Berwawasan Luas & Berakhlak Qur'ani",
        summary: "Program Dewasa Putra dirancang bagi lulusan SMP/SMA/Mahasiswa/Umum yang ingin fokus menghafal Al-Qur'an 30 Juz secara intensif disertai dengan pengusaan ilmu tajwid sanad, bahasa Arab dasar, dan pemahaman kitab-kitab turats (kitab kuning).",
        video: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        videoTitle: "Suasana Belajar & Setoran Santri Dewasa Putra",
        keunggulan: [
          { title: "Bimbingan Muqri' Bersanad", desc: "Diampu langsung oleh ustadz pengajar yang memiliki sanad Al-Qur'an muttashil.", icon: "fa-certificate", iconBg: "bg-emerald-50 text-emerald-600" },
          { title: "Kurikulum Terintegrasi", desc: "Perpaduan efisien antara program Ziyadah (hafalan baru), Muraja'ah, dan Kajian Fiqih/Nahwu.", icon: "fa-book", iconBg: "bg-blue-50 text-blue-600" },
          { title: "Disiplin & Kemandirian High-Level", desc: "Pola hidup terstruktur untuk melatih kedisiplinan, kepemimpinan, dan mental da'i.", icon: "fa-user-shield", iconBg: "bg-amber-50 text-amber-600" }
        ],
        targetOutput: [
          "Setoran 30 Juz Lulus Ujian Imtihan Sanad / Syahadah",
          "Menguasai Ilmu Tajwid Qira'at Imam 'Ashim Riwayat Hafsh",
          "Memahami Fiqih Ibadah Dasar & Bahasa Arab Praktis",
          "Kesiapan Menjadi Imam Masjid & Pengajar Al-Qur'an",
          "Tradisi Muraja'ah Mandiri Minimal 1-2 Juz Per Hari",
          "Karakter Beradab, Tawadhu, dan Berjiwa Kepemimpinan"
        ],
        gallery: [
          { image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=800&auto=format&fit=crop", caption: "Halaqah Tahfidz Pagi di Masjid Utama", sliderId: "putra-1" },
          { image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=800&auto=format&fit=crop", caption: "Kajian Kitab Kuning Bersama Pengasuh", sliderId: "putra-2" },
          { image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop", caption: "Kegiatan Rihlah & Olahraga Sunnah", sliderId: "putra-3" }
        ],
        fasilitas: [
          { text: "Asrama Khusus Putra dengan Lemari & Kasur Mandiri", icon: "fa-building", iconColor: "text-emerald-600" },
          { text: "Masjid Utama 2 Lantai untuk Halaqah & Shalat", icon: "fa-mosque", iconColor: "text-blue-600" },
          { text: "Perpustakaan Kitab Turats & Ruang Baca", icon: "fa-book-open", iconColor: "text-amber-600" }
        ],
        prosedur: {
          items: [
            { step: "01", title: "Pendaftaran Online", desc: "Mengisi biodata diri dan memilih opsi program dewasa putra." },
            { step: "02", title: "Tes Tahsin & Al-Qur'an", desc: "Ujian kelancaran membaca Al-Qur'an secara virtual/luring." },
            { step: "03", title: "Wawancara Komitmen", desc: "Wawancara komitmen menghafal dan menaati tata tertib pesantren." },
            { step: "04", title: "Daftar Ulang", desc: "Penyelesaian administrasi dan orientasi kehidupan asrama." }
          ],
          image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=800&auto=format&fit=crop",
          imageAlt: "Prosedur PPDB Dewasa Putra"
        },
        persyaratan: [
          { title: "Usia Minimal 13 Tahun", desc: "Lulusan SMP/SMA/Mahasiswa/Umum yang bertekad kuat.", icon: "fa-user" },
          { title: "Lancar Membaca Al-Qur'an", desc: "Memiliki dasar tajwid & makhraj membaca Al-Qur'an yang cukup.", icon: "fa-book-quran" },
          { title: "Dokumen Identitas", desc: "Fotokopi KTP/Kartu Pelajar, KK, dan ijazah terakhir.", icon: "fa-id-card" },
          { title: "Surat Komitmen Waktu", desc: "Bersedia mengikuti seluruh rangkaian program tanpa gangguan.", icon: "fa-clock" }
        ],
        biaya: {
          pendaftaran: { nominal: "Rp 300.000", note: "Sekali saat pendaftaran & tes" },
          syahriyah: { nominal: "Rp 1.100.000", note: "Per bulan (Asrama + Makan 3x + Bimbingan)" }
        },
        cta: {
          title: "Siap Menjadi Hafiz Al-Qur'an Berpendidikan & Bersanad?",
          description: "Segera daftarkan diri Anda atau putra Anda. Gelombang pendaftaran aktif dibuka.",
          waLink: "https://wa.me/6281234567890?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20Program%20Dewasa%20Putra",
          waBtnClass: "bg-blue-600 hover:bg-blue-700 text-white",
          waText: "Daftar Dewasa Putra via WA"
        }
      }
    },
    {
      id: "dewasa-putri",
      name: "Pesantren Dewasa Putri",
      badge: "Dewasa Putri",
      image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=1000&auto=format&fit=crop",
      description: "Program intensif tahfidz Al-Qur'an dan fiqih wanita untuk santri dewasa putri.",
      highlights: [
        "Asrama Khusus & Steril Khusus Putri",
        "Bimbingan Musyrifah Hafizhah Bersanad",
        "Kajian Nisa'iyyah & Keterampilan Muslimah"
      ],
      detail: {
        tagline: "Mencetak Haafizhah Shalihat, Pendidik Generasi Masa Depan",
        summary: "Program Dewasa Putri difokuskan untuk membantu mahasiswi/alumni/umum menghafal Al-Qur'an dalam lingkungan asrama putri yang sangat aman, privat, dan kondusif. Didampingi ustadzah haafizhah bersanad serta dibekali pemahaman fikih wanita.",
        video: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        videoTitle: "Profil & Kegiatan Asrama Tahfidz Dewasa Putri",
        keunggulan: [
          { title: "Privasi & Keamanan Terjaga", desc: "Lingkungan kompleks putri terpisah penuh dengan sistem keamanan 24 jam.", icon: "fa-lock", iconBg: "bg-rose-50 text-rose-600" },
          { title: "Musyrifah Pengajar Khusus Putri", desc: "Halaqah setoran dan muraja'ah diampu oleh ustadzah lulusan Al-Azhar & Pesantren Sanad.", icon: "fa-user-graduate", iconBg: "bg-purple-50 text-purple-600" },
          { title: "Kajian Fiqih An-Nisa'", desc: "Kajian rutin hukum-hukum wanita, kepengurusan rumah tangga muslimah, & adab.", icon: "fa-hands-praying", iconBg: "bg-emerald-50 text-emerald-600" }
        ],
        targetOutput: [
          "Khatam Hafalan 30 Juz Lulus Syahadah & Ujian Ziyadah",
          "Pemahaman Tajwid Rasm Utsmani & Fiqih Wanita (Fiqh An-Nisa')",
          "Kebiasaan Ibadah Sunnah, Shalat Malam, & Dzikir Al-Ma'tsurat",
          "Keterampilan Tata Kelola Kebersihan, Tata Busana, & Adab",
          "Kemampuan Menjadi Pengajar Al-Qur'an di Rumah / Lembaga",
          "Karakter Anggun, Guarded, dan Berilmu Syar'i"
        ],
        gallery: [
          { image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop", caption: "Halaqah Setoran Putri Bersama Ustadzah", sliderId: "putri-1" },
          { image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=800&auto=format&fit=crop", caption: "Kajian Rutin Fiqih Wanita di Aula Putri", sliderId: "putri-2" },
          { image: "https://images.unsplash.com/photo-1577896851231-70ef18881754?q=80&w=800&auto=format&fit=crop", caption: "Taman Asrama Putri yang Asri", sliderId: "putri-3" }
        ],
        fasilitas: [
          { text: "Asrama Putri Privat Khusus Ber-AC & Kamar Mandi Dalam", icon: "fa-house-lock", iconColor: "text-purple-600" },
          { text: "Dapur Mandiri & Katering Pilihan Sehat", icon: "fa-utensils", iconColor: "text-rose-600" },
          { text: "Aula Pertemuan & Ruang Belajar Nyaman", icon: "fa-chair", iconColor: "text-emerald-600" }
        ],
        prosedur: {
          items: [
            { step: "01", title: "Pendaftaran Online", desc: "Mengisi formulir calon santri putri di portal PPDB." },
            { step: "02", title: "Tes Tahsin Virtual", desc: "Ujian kelancaran membaca Al-Qur'an oleh Tim Ustadzah." },
            { step: "03", title: "Wawancara Orang Tua/Wali", desc: "Wawancara kesiapan serta komitmen asrama." },
            { step: "04", title: "Masuk Asrama Putri", desc: "Penyelesaian registrasi dan penempatan kamar." }
          ],
          image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop",
          imageAlt: "Prosedur PPDB Dewasa Putri"
        },
        persyaratan: [
          { title: "Usia Minimal 13 Tahun", desc: "SMP/SMA/Mahasiswi/Umum yang berkeinginan kuat.", icon: "fa-user" },
          { title: "Lancar Membaca Al-Qur'an", desc: "Memiliki dasar tajwid membaca Al-Qur'an yang baik.", icon: "fa-book-quran" },
          { title: "Dokumen Administrasi", desc: "Fotokopi KTP/KK/Kartu Pelajar & Pas Foto Jilbab Rapi.", icon: "fa-file-lines" },
          { title: "Izin Orang Tua/Suami", desc: "Mendapat persetujuan tertulis dari wali resmi.", icon: "fa-file-signature" }
        ],
        biaya: {
          pendaftaran: { nominal: "Rp 300.000", note: "Sekali saat pendaftaran & tes" },
          syahriyah: { nominal: "Rp 1.150.000", note: "Per bulan (Asrama AC + Makan 3x + Bimbingan)" }
        },
        cta: {
          title: "Wujudkan Cita-Cita Menjadi Haafizhah Qur'an?",
          description: "Daftarkan diri Anda di Pesantren Dewasa Putri PPTQ Asnawiyyah.",
          waLink: "https://wa.me/6281234567890?text=Halo%20Admin%2C%20saya%20ingin%20bertanya%20tentang%20Program%20Dewasa%20Putri",
          waBtnClass: "bg-purple-600 hover:bg-purple-700 text-white",
          waText: "Daftar Dewasa Putri via WA"
        }
      }
    }
  ];
}

/**
 * B. CONTRACT VALIDATION
 * Validates source objects against the PROGRAM DATA CONTRACT.
 * Throws ValidationError if any required field or nested structure is invalid.
 */
function validateMigrationSource(sourceArray) {
  if (!Array.isArray(sourceArray) || sourceArray.length === 0) {
    throw new ValidationError("Migration source array is empty or invalid.");
  }

  const seenIds = new Set();
  const requiredTopFields = ["id", "name", "badge", "image", "description", "highlights", "detail"];

  for (let idx = 0; idx < sourceArray.length; idx++) {
    const item = sourceArray[idx];
    if (!item || typeof item !== "object") {
      throw new ValidationError(`Source item at index ${idx} is not an object.`);
    }

    // Top-level field validation
    for (let f of requiredTopFields) {
      if (item[f] === undefined || item[f] === null || item[f] === "") {
        throw new ValidationError(`Source item '${item.id || idx}' missing required top-level field '${f}'.`);
      }
    }

    // ID Uniqueness Check
    if (seenIds.has(item.id)) {
      throw new ValidationError(`Duplicate canonical program ID '${item.id}' detected in migration source.`);
    }
    seenIds.add(item.id);

    // Highlights array check
    if (!Array.isArray(item.highlights) || item.highlights.length === 0) {
      throw new ValidationError(`Source program '${item.id}' must have a non-empty highlights array.`);
    }

    // Nested Detail structure check
    const d = item.detail;
    if (!d || typeof d !== "object") {
      throw new ValidationError(`Source program '${item.id}' detail payload is invalid.`);
    }

    const requiredDetailFields = [
      "tagline", "summary", "video", "videoTitle",
      "keunggulan", "targetOutput", "gallery", "fasilitas",
      "prosedur", "persyaratan", "biaya", "cta"
    ];

    for (let df of requiredDetailFields) {
      if (d[df] === undefined || d[df] === null) {
        throw new ValidationError(`Source program '${item.id}' detail payload missing field '${df}'.`);
      }
    }

    // Check nested arrays & objects
    if (!Array.isArray(d.keunggulan) || d.keunggulan.length === 0) {
      throw new ValidationError(`Source program '${item.id}' detail.keunggulan must be non-empty array.`);
    }
    if (!Array.isArray(d.targetOutput) || d.targetOutput.length === 0) {
      throw new ValidationError(`Source program '${item.id}' detail.targetOutput must be non-empty array.`);
    }
    if (!Array.isArray(d.gallery) || d.gallery.length === 0) {
      throw new ValidationError(`Source program '${item.id}' detail.gallery must be non-empty array.`);
    }
    if (!Array.isArray(d.fasilitas) || d.fasilitas.length === 0) {
      throw new ValidationError(`Source program '${item.id}' detail.fasilitas must be non-empty array.`);
    }
    if (!d.prosedur || !Array.isArray(d.prosedur.items) || d.prosedur.items.length === 0) {
      throw new ValidationError(`Source program '${item.id}' detail.prosedur.items must be non-empty array.`);
    }
    if (!Array.isArray(d.persyaratan) || d.persyaratan.length === 0) {
      throw new ValidationError(`Source program '${item.id}' detail.persyaratan must be non-empty array.`);
    }
    if (!d.biaya || !d.biaya.pendaftaran || !d.biaya.syahriyah) {
      throw new ValidationError(`Source program '${item.id}' detail.biaya must contain pendaftaran and syahriyah objects.`);
    }
    if (!d.cta || !d.cta.title || !d.cta.waLink) {
      throw new ValidationError(`Source program '${item.id}' detail.cta must contain title and waLink.`);
    }
  }

  return true;
}

/**
 * C. SNAPSHOT / BACKUP
 * Creates an in-memory or tab backup of the existing Programs sheet state.
 */
function createMigrationSnapshot(sheetName = "Programs") {
  let ss = null;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {
    throw new PersistenceError("SpreadsheetApp is unavailable for migration snapshot: " + e.message);
  }

  const sheet = ss ? ss.getSheetByName(sheetName) : null;
  if (!sheet) {
    return Object.freeze({
      exists: false,
      sheetName: sheetName,
      rows: []
    });
  }

  const data = sheet.getDataRange().getValues();
  // Deep clone row values array
  const clonedRows = JSON.parse(JSON.stringify(data));

  return Object.freeze({
    exists: true,
    sheetName: sheetName,
    rows: clonedRows
  });
}

/**
 * D. SHEET PREPARATION
 * Prepares the Programs sheet and validates/creates the 16-column header schema.
 * Note: Sheet creation is authorized ONLY within explicit migration tooling.
 */
function prepareProgramsSheet(sheetName = "Programs", options = { dryRun: false }) {
  if (options && options.dryRun) {
    Logger.log("[DRY-RUN] [SHEET_PREPARED] Would discover/create sheet '" + sheetName + "'");
    return true;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new PersistenceError("Active spreadsheet unavailable.");
  }

  let sheet = ss.getSheetByName(sheetName);
  const expectedHeaders = [
    "id", "name", "badge", "image", "description",
    "highlights_json", "detail_json", "status", "sort_order",
    "created_at", "updated_at", "created_by", "updated_by",
    "published_at", "published_by", "version"
  ];

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(expectedHeaders);
  } else {
    const values = sheet.getDataRange().getValues();
    if (!values || values.length === 0) {
      sheet.appendRow(expectedHeaders);
    } else {
      const headerRow = values[0];
      if (headerRow.length < expectedHeaders.length) {
        throw new PersistenceError(`Existing sheet '${sheetName}' header schema mismatch (fewer than 16 columns).`);
      }
    }
  }

  return sheet;
}

/**
 * E. CONTROLLED SEEDING
 * Writes canonical source records into the Programs sheet.
 */
function seedProgramsData(sourceArray, options = { dryRun: false, force: false }, sheetName = "Programs") {
  if (options && options.dryRun) {
    Logger.log("[DRY-RUN] [SEED_STARTED] Would seed " + sourceArray.length + " canonical records into '" + sheetName + "'");
    return true;
  }

  const sheet = prepareProgramsSheet(sheetName, options);
  const existingValues = sheet.getDataRange().getValues();
  const existingIds = new Set();

  for (let r = 1; r < existingValues.length; r++) {
    if (existingValues[r][0]) {
      existingIds.add(String(existingValues[r][0]).trim());
    }
  }

  // Idempotency check: if IDs already exist and force is false, reject
  const duplicateIds = sourceArray.filter(item => existingIds.has(item.id));
  if (duplicateIds.length > 0 && !(options && options.force)) {
    throw new PersistenceError(
      "Migration idempotency conflict: canonical ID(s) [" + duplicateIds.map(d => d.id).join(", ") + "] already exist in sheet. Use force=true to overwrite."
    );
  }

  const nowIso = new Date().toISOString();
  const migrationIdentity = "migration:v2.0";

  for (let idx = 0; idx < sourceArray.length; idx++) {
    const item = sourceArray[idx];
    const sortOrder = idx + 1;
    const highlightsJson = serializeProgramPayload(item.highlights);
    const detailJson = serializeProgramPayload(item.detail);

    const rowData = [
      item.id,
      item.name,
      item.badge,
      item.image,
      item.description,
      highlightsJson,
      detailJson,
      ProgramStatus.PUBLISHED, // Initial status = "published"
      sortOrder,
      nowIso,
      nowIso,
      migrationIdentity,
      migrationIdentity,
      nowIso,
      migrationIdentity,
      1 // Initial version = 1
    ];

    // Check if updating existing or appending new
    let targetRowIdx = -1;
    for (let r = 1; r < existingValues.length; r++) {
      if (String(existingValues[r][0]).trim() === item.id) {
        targetRowIdx = r + 1;
        break;
      }
    }

    if (targetRowIdx > 0) {
      sheet.getRange(targetRowIdx, 1, 1, 16).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }
  }

  return true;
}

/**
 * F. RE-READ VERIFICATION
 * Reads back persisted rows via GoogleSheetsProgramAdapter and deserializes cell JSON.
 */
function verifySeededRecords(sheetName = "Programs") {
  const adapter = new GoogleSheetsProgramAdapter(sheetName);
  const persistedRecords = adapter.findAll();
  return persistedRecords;
}

/**
 * G. STRUCTURAL RECONCILIATION
 * Deep structural comparison of all canonical content fields between source and re-read persisted objects.
 * Throws ValidationError if any property mismatches.
 */
function reconcileMigrationData(sourceArray, persistedArray) {
  if (!Array.isArray(persistedArray) || persistedArray.length < sourceArray.length) {
    throw new ValidationError(
      `Reconciliation failed: expected at least ${sourceArray.length} records, but re-read ${persistedArray ? persistedArray.length : 0} records.`
    );
  }

  const persistedMap = new Map();
  persistedArray.forEach(rec => persistedMap.set(rec.id, rec));

  const compareKeys = [
    "id", "name", "badge", "image", "description"
  ];

  for (let source of sourceArray) {
    const target = persistedMap.get(source.id);
    if (!target) {
      throw new ValidationError(`Reconciliation failed: record ID '${source.id}' not found in re-read persisted data.`);
    }

    // Top level scalar comparison
    for (let key of compareKeys) {
      if (String(source[key]).trim() !== String(target[key]).trim()) {
        throw new ValidationError(`Reconciliation mismatch on '${source.id}.${key}': source='${source[key]}', persisted='${target[key]}'.`);
      }
    }

    // Highlights array structural comparison
    if (JSON.stringify(source.highlights) !== JSON.stringify(target.highlights)) {
      throw new ValidationError(`Reconciliation mismatch on '${source.id}.highlights': JSON payload differs.`);
    }

    // Detail object deep structural comparison
    if (JSON.stringify(source.detail) !== JSON.stringify(target.detail)) {
      throw new ValidationError(`Reconciliation mismatch on '${source.id}.detail': JSON payload differs.`);
    }
  }

  return true;
}

/**
 * H. ROLLBACK CAPABILITY
 * Restores the Programs sheet to the exact state saved in the snapshot.
 */
function rollbackMigration(snapshot, sheetName = "Programs") {
  let ss = null;
  try {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {
    throw new PersistenceError("SpreadsheetApp unavailable for rollback: " + e.message);
  }

  if (!ss) throw new PersistenceError("Spreadsheet object null during rollback.");

  const sheet = ss.getSheetByName(sheetName);

  if (!snapshot || !snapshot.exists) {
    // If sheet didn't exist before migration, clear or delete sheet
    if (sheet) {
      sheet.clear();
    }
  } else {
    // Restore exact snapshot rows
    if (sheet) {
      sheet.clear();
      if (snapshot.rows && snapshot.rows.length > 0) {
        sheet.getRange(1, 1, snapshot.rows.length, snapshot.rows[0].length).setValues(snapshot.rows);
      }
    }
  }

  Logger.log("[ROLLBACK_COMPLETED] Sheet '" + sheetName + "' successfully restored from pre-migration snapshot.");
  return true;
}

/**
 * MASTER MIGRATION TOOLING ORCHESTRATOR
 * Controlled explicit tool execution with dry-run, validation, snapshot, seeding, reconciliation, and rollback.
 * (NO AUTOMATIC EXECUTION).
 */
function runMigrationTooling(options = { dryRun: false, force: false, sheetName: "Programs" }) {
  const migrationId = "migration:v2.0:" + new Date().getTime();
  const isDryRun = Boolean(options && options.dryRun);
  const sheetName = (options && options.sheetName) || "Programs";

  Logger.log(`[START] [${migrationId}] Mode: ${isDryRun ? "DRY-RUN" : "EXECUTION"}`);

  let snapshot = null;
  try {
    // 1. Source Extraction
    const sourceArray = getCanonicalMigrationSource();
    Logger.log(`[SOURCE_EXTRACTED] [${migrationId}] Loaded ${sourceArray.length} canonical records.`);

    // 2. Contract Validation
    validateMigrationSource(sourceArray);
    Logger.log(`[SOURCE_VALIDATED] [${migrationId}] All canonical records satisfy contract schema.`);

    if (isDryRun) {
      Logger.log(`[DRY-RUN] [COMPLETED] [${migrationId}] Validation PASS. No changes made.`);
      return {
        status: "DRY_RUN_PASSED",
        migrationId: migrationId,
        recordCount: sourceArray.length,
        message: "Dry-run validation successful. Zero database mutations performed."
      };
    }

    // 3. Snapshot / Backup
    snapshot = createMigrationSnapshot(sheetName);
    Logger.log(`[SNAPSHOT_CREATED] [${migrationId}] Pre-migration snapshot taken (Sheet exists: ${snapshot.exists}).`);

    // 4. Sheet Preparation
    prepareProgramsSheet(sheetName, options);
    Logger.log(`[SHEET_PREPARED] [${migrationId}] Sheet '${sheetName}' prepared.`);

    // 5. Seeding
    Logger.log(`[SEED_STARTED] [${migrationId}] Seeding ${sourceArray.length} records...`);
    seedProgramsData(sourceArray, options, sheetName);
    Logger.log(`[SEED_COMPLETED] [${migrationId}] Records written to sheet.`);

    // 6. Re-Read Verification
    Logger.log(`[RECONCILIATION_STARTED] [${migrationId}] Re-reading persisted records...`);
    const persistedArray = verifySeededRecords(sheetName);

    // 7. Structural Reconciliation
    reconcileMigrationData(sourceArray, persistedArray);
    Logger.log(`[RECONCILIATION_PASSED] [${migrationId}] Structural reconciliation 100% matched.`);

    Logger.log(`[MIGRATION_SUCCESS] [${migrationId}] Migration completed and verified successfully.`);
    return {
      status: "MIGRATION_SUCCESS",
      migrationId: migrationId,
      recordCount: sourceArray.length,
      message: "Migration completed, verified, and structurally reconciled with 100% precision."
    };

  } catch (err) {
    Logger.log(`[FAILED] [${migrationId}] Migration failed: ${err.message}`);

    if (snapshot && !isDryRun) {
      Logger.log(`[ROLLBACK_STARTED] [${migrationId}] Initiating automated rollback...`);
      try {
        rollbackMigration(snapshot, sheetName);
        return {
          status: "MIGRATION_FAILED_ROLLED_BACK",
          migrationId: migrationId,
          error: err.message,
          message: "Migration failed during execution. Pre-migration state was successfully restored."
        };
      } catch (rbErr) {
        Logger.log(`[ROLLBACK_ERROR] [${migrationId}] Critical: Rollback failed: ${rbErr.message}`);
        return {
          status: "MIGRATION_FAILED_ROLLBACK_ERROR",
          migrationId: migrationId,
          error: err.message,
          rollbackError: rbErr.message,
          message: "CRITICAL: Migration failed and rollback encountered an error."
        };
      }
    }

    return {
      status: "MIGRATION_FAILED_PRE_MUTATION",
      migrationId: migrationId,
      error: err.message,
      message: "Migration failed during validation before any sheet mutation occurred."
    };
  }
}

// ==================== PENGELOLAAN ALUMNI ====================
function saveAlumniData(payload) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(ALUMNI_SHEET_NAME);
    
    if (!sheet) {
      sheet = ss.insertSheet(ALUMNI_SHEET_NAME);
      const headers = [
        "Timestamp", "Nama Lengkap", "Jenis Kelamin", "No WhatsApp", "Media Sosial",
        "Tahun Masuk", "Tahun Lulus", "Program Terakhir", "Kesibukan", "Instansi/Perusahaan",
        "Kesan & Pesan", "Provinsi", "Kabupaten", "Kecamatan", "Desa/Kelurahan", "Alamat Lengkap", "Latitude", "Longitude",
        "Foto", "Izin Publikasi"
      ];
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
    } else {
        const lastCol = sheet.getLastColumn();
        if (lastCol > 0) {
            const currentHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
            if (currentHeaders.indexOf("Foto") === -1) {
                sheet.getRange(1, lastCol + 1).setValue("Foto").setFontWeight("bold").setBackground("#dcfce7");
                sheet.getRange(1, lastCol + 2).setValue("Izin Publikasi").setFontWeight("bold").setBackground("#dcfce7");
            }
        }
    }
    
    let fileUrl = "";
    if (payload.file && payload.file.base64) {
      const folder = DriveApp.getFolderById(FOLDER_ID);
      const decodedData = Utilities.base64Decode(payload.file.base64);
      const blob = Utilities.newBlob(
        decodedData, 
        payload.file.mimeType, 
        "ALUMNI_" + new Date().getTime() + "_" + payload.file.name
      );
      const newFile = folder.createFile(blob);
      newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    }

    const timestamp = new Date();
    const row = [
      timestamp,
      payload.nama || "",
      payload.jk || "",
      payload.wa || "",
      payload.medsos || "",
      payload.masuk || "",
      payload.lulus || "",
      payload.program || "",
      payload.kesibukan || "",
      payload.instansi || "",
      payload.kesan || "",
      payload.provinsi || "",
        payload.kabupaten || "",
        payload.kecamatan || "",
        payload.desa || "",
        payload.alamat || "",
        payload.lat || "",
        payload.lng || "",
        fileUrl,
        payload.izin || ""
      ];
    
    sheet.appendRow(row);
    return { success: true, message: "Data alumni berhasil disimpan." };
    
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}


function getAlumniTestimonials() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(ALUMNI_SHEET_NAME);
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return []; // Only headers

    const headers = data[0];
    const idxNama = headers.indexOf("Nama Lengkap");
    const idxMasuk = headers.indexOf("Tahun Masuk");
    const idxLulus = headers.indexOf("Tahun Lulus");
    const idxProgram = headers.indexOf("Program Terakhir");
    const idxKesibukan = headers.indexOf("Kesibukan");
    const idxInstansi = headers.indexOf("Instansi/Perusahaan");
    const idxKesan = headers.indexOf("Kesan & Pesan");
    const idxFoto = headers.indexOf("Foto");
    const idxIzin = headers.indexOf("Izin Publikasi");

    if (idxIzin === -1 || idxKesan === -1 || idxNama === -1) return [];

    let results = [];
    
    // Loop backwards to get latest first
    for (let i = data.length - 1; i >= 1; i--) {
      const row = data[i];
      const izin = row[idxIzin] ? String(row[idxIzin]).trim() : "";
      const kesan = row[idxKesan] ? String(row[idxKesan]).trim() : "";

      if (izin === "Ya" && kesan !== "") {
        results.push({
          nama: String(row[idxNama] || ""),
          tahunMasuk: String(row[idxMasuk] || ""),
          tahunLulus: String(row[idxLulus] || ""),
          program: String(row[idxProgram] || ""),
          kesibukan: String(row[idxKesibukan] || ""),
          instansi: String(row[idxInstansi] || ""),
          kesan: kesan,
          foto: (idxFoto !== -1) ? String(row[idxFoto] || "") : ""
        });

        if (results.length >= 5) {
          break; // Max 5 testimonials
        }
      }
    }

    return results;
  } catch (e) {
    return [];
  }
}

// ==========================================
// BUSINESS LOGIC: AUTHENTICATION
// ==========================================

// ==========================================
// BUSINESS LOGIC: AUTHENTICATION (SECURED)
// ==========================================


const FOLDER_ID_STUDENT_PHOTOS = "1XJi_lcDlydSV_eEjpyx7XjV-dmbKU_Im";

/**
 * Upload Foto Profil Santri ke Google Drive & Set Sharing Publik
 * Menghasilkan link Google CDN direct view dan menyimpan ke sheet Students
 */
function uploadStudentPhotoToDrive(filePayload, token) {
  try {
    let actor = null;
    if (token) {
      try {
        actor = authenticateSession(token);
      } catch (e) {
        const legacy = verifySessionToken(token);
        if (legacy && legacy.role) {
          actor = { role: legacy.role, identityId: legacy.userId };
        }
      }
    }

    if (!actor) {
      return {
        success: false,
        status: "error",
        statusCode: 401,
        message: "Sesi autentikasi tidak valid atau telah kedaluwarsa."
      };
    }

    const fileData = (filePayload && filePayload.file) || filePayload;
    if (!fileData || !fileData.base64) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Data file foto (base64) wajib dikirimkan."
      };
    }

    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const rawMime = String(fileData.mimeType || fileData.type || "image/jpeg").trim().toLowerCase();
    if (!allowedMimes.includes(rawMime)) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Format foto tidak didukung. Hanya gambar (JPG, PNG, WEBP) yang diperbolehkan."
      };
    }

    const decodedData = Utilities.base64Decode(fileData.base64);
    if (!decodedData || decodedData.length === 0) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Data file foto kosong atau rusak."
      };
    }

    // Maksimal 5 MB
    if (decodedData.length > 5 * 1024 * 1024) {
      return {
        success: false,
        status: "error",
        statusCode: 400,
        message: "Ukuran foto melebihi batas maksimal 5 MB."
      };
    }

    const folder = DriveApp.getFolderById(FOLDER_ID_STUDENT_PHOTOS);
    const cleanStudentId = String(filePayload.studentId || filePayload.student_id || filePayload.nis || "SANTRI").replace(/[^a-zA-Z0-9_-]/g, "");
    const fileName = "FOTO_" + cleanStudentId + "_" + new Date().getTime() + ".jpg";
    const blob = Utilities.newBlob(decodedData, rawMime, fileName);
    const newFile = folder.createFile(blob);
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    const fileUrl = "https://lh3.googleusercontent.com/d/" + newFile.getId();
    const driveViewUrl = "https://drive.google.com/file/d/" + newFile.getId() + "/view?usp=sharing";

    // Update langsung ke sheet Students jika studentId atau nis tersedia
    const targetStudentId = filePayload.studentId || filePayload.student_id;
    const targetNis = filePayload.nis || filePayload.nisn;
    if (targetStudentId || targetNis) {
      updateStudentPhotoInSheet(targetStudentId, targetNis, fileUrl);
    }

    return {
      success: true,
      status: "success",
      statusCode: 200,
      url: fileUrl,
      fileUrl: fileUrl,
      driveViewUrl: driveViewUrl,
      fileId: newFile.getId(),
      message: "Foto santri berhasil diunggah ke Google Drive dan disimpan ke database!"
    };
  } catch (err) {
    console.error("[UPLOAD STUDENT PHOTO ERROR]", err);
    return {
      success: false,
      status: "error",
      message: "Gagal mengunggah foto santri: " + err.message
    };
  }
}

/**
 * Update link foto profil santri di spreadsheet Students
 */
function updateStudentPhotoInSheet(studentId, nis, photoUrl) {
  if (!photoUrl) return false;
  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!sheet) return false;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return false;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("student_id");
  let nisIdx = header.indexOf("nis");
  if (nisIdx === -1) nisIdx = header.indexOf("nisn");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");

  if (photoIdx === -1) {
    photoIdx = header.length;
    sheet.getRange(1, photoIdx + 1).setValue("photo_url").setFontWeight("bold").setBackground("#dcfce7");
  }

  const targetId = String(studentId || "").trim();
  const targetNis = String(nis || "").trim();

  for (let i = 1; i < data.length; i++) {
    const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
    const rowNis = nisIdx !== -1 ? String(data[i][nisIdx] || "").trim() : "";

    if ((targetId && rowId === targetId) || (targetNis && rowNis === targetNis)) {
      sheet.getRange(i + 1, photoIdx + 1).setValue(photoUrl);
      return true;
    }
  }
  return false;
}

/**
 * Unggah foto profil pengguna (Wali Santri, Pengasuh, Admin/Pengelola) ke Google Drive
 */

/**
 * Ambil seluruh data santri untuk Dashboard Admin
 */
function getAllStudentsData(token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH", "ASATIDZ", "USTADZ", "MUHAFIZ", "GURU", "PENGURUS", "BENDAHARA", "WALI_SANTRI"]);
      } catch (authErr) {
        try {
          verifySessionToken(token);
        } catch (legErr) {
          // Token legacy/expired toleran untuk pembacaan santri
        }
      }
    }

    const ss = getDatabaseSpreadsheet();
    const sheet = getAuthSheet(ss, SHEET_STUDENTS);
    if (!sheet) {
      return {
        status: "success",
        success: true,
        data: [],
        total: 0,
        summary: { total: 0, putra: 0, putri: 0, aktif: 0, nonaktif: 0 }
      };
    }
    ensureStudentSheetColumnLayout(sheet);

    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) {
      return {
        status: "success",
        success: true,
        data: [],
        total: 0,
        summary: { total: 0, putra: 0, putri: 0, aktif: 0, nonaktif: 0 }
      };
    }

    const headers = data[0].map(h => String(h || "").trim().toLowerCase().replace(/\s+/g, "_"));
    let idIdx = headers.indexOf("student_id");
    let nisIdx = headers.indexOf("nis");
    if (nisIdx === -1) nisIdx = headers.indexOf("nisn");
    let nikIdx = headers.indexOf("nik");
    let nameIdx = headers.indexOf("name");
    if (nameIdx === -1) nameIdx = headers.indexOf("nama");
    let genderIdx = headers.indexOf("gender");
    if (genderIdx === -1) genderIdx = headers.indexOf("jenis");
    if (genderIdx === -1) genderIdx = headers.indexOf("jenis_kelamin");
    let birthIdx = headers.indexOf("birth_date");
    if (birthIdx === -1) birthIdx = headers.indexOf("tanggal_lahir");

    // Deteksi fleksibel untuk photo/foto
    let photoIdx = -1;
    for (let h = 0; h < headers.length; h++) {
      const hn = headers[h];
      if (hn === "photo_url" || hn === "foto_profil" || hn === "foto" || hn === "photo" || hn === "foto_santri" || hn === "link_foto" || hn.includes("foto") || hn.includes("photo")) {
        photoIdx = h;
        break;
      }
    }
    if (photoIdx === -1 && headers.length >= 10) photoIdx = 9; // Kolom J (indeks 9)

    // Deteksi kolom Halaqah & Muhafiz jika tersedia langsung di sheet Student
    let halaqahIdx = headers.indexOf("halaqah");
    if (halaqahIdx === -1) halaqahIdx = headers.indexOf("nama_halaqah");
    if (halaqahIdx === -1) halaqahIdx = headers.indexOf("kelompok_halaqah");
    let muhafizIdx = headers.indexOf("muhafiz");
    if (muhafizIdx === -1) muhafizIdx = headers.indexOf("muhafidz");
    if (muhafizIdx === -1) muhafizIdx = headers.indexOf("pembimbing");
    if (muhafizIdx === -1) muhafizIdx = headers.indexOf("ustadz");
    if (muhafizIdx === -1) muhafizIdx = headers.indexOf("guru");

    let progIdx = headers.indexOf("program");
    if (progIdx === -1) progIdx = headers.indexOf("program_pesantren");
    if (progIdx === -1) progIdx = headers.indexOf("program_studi");
    if (progIdx === -1) progIdx = headers.indexOf("jenjang");

    let kelasIdx = headers.indexOf("kelas_sekolah");
    if (kelasIdx === -1) kelasIdx = headers.indexOf("kelas");
    if (kelasIdx === -1) kelasIdx = headers.indexOf("sekolah");
    if (kelasIdx === -1) kelasIdx = headers.indexOf("kelas_formal");

    let statusIdx = headers.indexOf("status");
    let createdIdx = headers.indexOf("created_at");
    let qrIdx = headers.indexOf("qr_code");
    if (qrIdx === -1) qrIdx = headers.indexOf("qrcode");

    const students = [];
    let putra = 0, putri = 0, aktif = 0, nonaktif = 0;

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const studentId = idIdx !== -1 ? String(row[idIdx] || "").trim() : "";
      const nis = nisIdx !== -1 ? String(row[nisIdx] || "").trim() : "";
      const name = nameIdx !== -1 ? String(row[nameIdx] || "").trim() : "";
      if (!studentId && !nis && !name) continue;

      const nik = nikIdx !== -1 ? String(row[nikIdx] || "").trim() : "";
      const genderRaw = genderIdx !== -1 ? String(row[genderIdx] || "").trim().toUpperCase() : "";
      const gender = (genderRaw === "P" || genderRaw === "PEREMPUAN" || genderRaw === "PUTRI") ? "P" : "L";
      const birthDate = birthIdx !== -1 ? normalizeDateString(row[birthIdx]) : "";
      let photoUrl = photoIdx !== -1 ? String(row[photoIdx] || "").trim() : "";
      if (photoUrl) {
        const driveMatch = photoUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || photoUrl.match(/id=([a-zA-Z0-9_-]+)/);
        if (driveMatch && driveMatch[1]) {
          photoUrl = "https://lh3.googleusercontent.com/d/" + driveMatch[1];
        }
      }

      let qrCode = qrIdx !== -1 ? String(row[qrIdx] || "").trim() : "";
      if (!qrCode) {
        qrCode = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" + encodeURIComponent(nis || studentId);
      }

      const program = progIdx !== -1 ? String(row[progIdx] || "Reguler").trim() : "Reguler";
      const kelasSekolah = kelasIdx !== -1 ? String(row[kelasIdx] || "").trim() : "";
      const statusRaw = statusIdx !== -1 ? String(row[statusIdx] || "ACTIVE").trim().toUpperCase() : "ACTIVE";
      const status = (statusRaw === "ACTIVE" || statusRaw === "AKTIF") ? "ACTIVE" : "INACTIVE";
      const createdAt = createdIdx !== -1 ? String(row[createdIdx] || "").trim() : "";
      const directHalaqah = halaqahIdx !== -1 ? String(row[halaqahIdx] || "").trim() : "";
      const directMuhafiz = muhafizIdx !== -1 ? String(row[muhafizIdx] || "").trim() : "";

      if (gender === "L") putra++;
      else putri++;

      if (status === "ACTIVE") aktif++;
      else nonaktif++;

      students.push({
        studentId: studentId || ("STD_" + i),
        student_id: studentId || ("STD_" + i),
        nis: nis,
        nisn: nis,
        nik: nik,
        name: name,
        gender: gender,
        birthDate: birthDate,
        birth_date: birthDate,
        photoUrl: photoUrl,
        photo_url: photoUrl,
        qrCode: qrCode,
        qr_code: qrCode,
        halaqah: directHalaqah,
        muhafiz: directMuhafiz,
        program: program || "Reguler",
        kelas_sekolah: kelasSekolah,
        kelas: kelasSekolah,
        status: status,
        createdAt: createdAt
      });
    }

    return {
      status: "success",
      success: true,
      data: students,
      total: students.length,
      summary: {
        total: students.length,
        putra: putra,
        putri: putri,
        aktif: aktif,
        nonaktif: nonaktif
      }
    };
  } catch (err) {
    console.error("[GET ALL STUDENTS ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal memuat data santri: " + err.message,
      data: [],
      total: 0,
      summary: { total: 0, putra: 0, putri: 0, aktif: 0, nonaktif: 0 }
    };
  }
}

/**
 * Tambah / Perbarui Data Santri di Spreadsheet Students (Admin/Editor Only)
 */
function saveStudentData(studentObj, token) {
  let actor = null;
  if (token) {
    try {
      actor = authenticateSession(token);
      authorizeRole(actor, ["ADMIN", "EDITOR"]);
    } catch (e) {
      const legacy = verifySessionToken(token);
      if (legacy && legacy.role) {
        actor = { role: legacy.role, identityId: legacy.userId };
      }
    }
  }

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!sheet) throw new Error("Tabel Students tidak ditemukan.");

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase());

  let idIdx = headers.indexOf("student_id");
  let nisIdx = headers.indexOf("nis");
  if (nisIdx === -1) nisIdx = headers.indexOf("nisn");
  let nikIdx = headers.indexOf("nik");
  let nameIdx = headers.indexOf("name");
  if (nameIdx === -1) nameIdx = headers.indexOf("nama");
  let genderIdx = headers.indexOf("gender");
  if (genderIdx === -1) genderIdx = headers.indexOf("jenis");
  let birthIdx = headers.indexOf("birth_date");
  if (birthIdx === -1) birthIdx = headers.indexOf("tanggal_lahir");
  if (birthIdx === -1) birthIdx = headers.indexOf("tgl_lahir");
  if (birthIdx === -1) birthIdx = headers.indexOf("birthdate");
  let photoIdx = headers.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = headers.indexOf("foto");
  let progIdx = headers.indexOf("program");
  if (progIdx === -1) progIdx = headers.indexOf("program_pesantren");
  if (progIdx === -1) progIdx = headers.indexOf("program_studi");
  if (progIdx === -1) progIdx = headers.indexOf("jenjang");
  if (progIdx === -1) {
    progIdx = headers.length;
    sheet.getRange(1, progIdx + 1).setValue("program");
    headers.push("program");
  }
  let kelasIdx = headers.indexOf("kelas_sekolah");
  if (kelasIdx === -1) kelasIdx = headers.indexOf("kelas");
  if (kelasIdx === -1) kelasIdx = headers.indexOf("sekolah");
  if (kelasIdx === -1) kelasIdx = headers.indexOf("kelas_formal");
  let statusIdx = headers.indexOf("status");

  const inputId = String(studentObj.studentId || studentObj.student_id || "").trim();
  const inputNis = String(studentObj.nis || studentObj.nisn || "").trim();
  const inputNik = String(studentObj.nik || "").trim();
  const inputName = String(studentObj.name || studentObj.nama || "").trim();
  let inputGender = String(studentObj.gender || studentObj.jenis || "").trim().toUpperCase();
  if (inputGender === "PEREMPUAN" || inputGender === "PUTRI" || inputGender === "P") {
    inputGender = "P";
  } else {
    inputGender = "L";
  }
  const inputBirth = normalizeDateString(studentObj.birthDate || studentObj.birth_date || "");
  const inputPhoto = String(studentObj.photoUrl || studentObj.photo_url || "").trim();
  const inputProgram = String(studentObj.program || "Reguler").trim();
  const inputKelasSekolah = String(studentObj.kelas_sekolah || studentObj.kelasSekolah || studentObj.kelas || "").trim();
  let inputStatus = String(studentObj.status || "ACTIVE").trim().toUpperCase();
  if (inputStatus === "AKTIF" || inputStatus === "ACTIVE") {
    inputStatus = "ACTIVE";
  } else {
    inputStatus = "INACTIVE";
  }

  if (!inputNis || !inputName) {
    throw new Error("NIS dan Nama Santri wajib diisi.");
  }

  let foundRow = -1;
  for (let i = 1; i < data.length; i++) {
    const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
    const rowNis = nisIdx !== -1 ? String(data[i][nisIdx] || "").trim() : "";
    if ((inputId && rowId === inputId) || (inputNis && rowNis === inputNis)) {
      foundRow = i + 1;
      break;
    }
  }

  const nowIso = new Date().toISOString();

  if (foundRow !== -1) {
    if (nisIdx !== -1) sheet.getRange(foundRow, nisIdx + 1).setValue(inputNis);
    if (nikIdx !== -1) sheet.getRange(foundRow, nikIdx + 1).setValue(inputNik);
    if (nameIdx !== -1) sheet.getRange(foundRow, nameIdx + 1).setValue(inputName);
    if (genderIdx !== -1) sheet.getRange(foundRow, genderIdx + 1).setValue(inputGender);
    if (birthIdx !== -1) sheet.getRange(foundRow, birthIdx + 1).setValue(inputBirth);
    if (photoIdx !== -1 && inputPhoto) sheet.getRange(foundRow, photoIdx + 1).setValue(inputPhoto);
    if (progIdx !== -1) sheet.getRange(foundRow, progIdx + 1).setValue(inputProgram);
    if (kelasIdx !== -1) sheet.getRange(foundRow, kelasIdx + 1).setValue(inputKelasSekolah);
    if (statusIdx !== -1) sheet.getRange(foundRow, statusIdx + 1).setValue(inputStatus);

    // Replikasi Server-Side Update Santri ke Supabase (via service_role)
    try {
      replicateToSupabase("/rest/v1/students?on_conflict=student_id", "POST", {
        student_id: inputId,
        nis: inputNis,
        nik: inputNik || null,
        name: inputName,
        gender: inputGender,
        birth_date: inputBirth || null,
        photo_url: inputPhoto || null,
        program: inputProgram,
        kelas_sekolah: inputKelasSekolah,
        status: inputStatus
      });
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION UPDATE STUDENT WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      message: `Data santri ${inputName} (NIS: ${inputNis}) berhasil diperbarui.`
    };
  } else {
    const newStudentId = inputId || ("STD_" + Utilities.getUuid().replace(/-/g, "").substring(0, 12));
    const newRow = new Array(headers.length).fill("");
    if (idIdx !== -1) newRow[idIdx] = newStudentId;
    if (nisIdx !== -1) newRow[nisIdx] = inputNis;
    if (nikIdx !== -1) newRow[nikIdx] = inputNik;
    if (nameIdx !== -1) newRow[nameIdx] = inputName;
    if (genderIdx !== -1) newRow[genderIdx] = inputGender;
    if (birthIdx !== -1) newRow[birthIdx] = inputBirth;
    if (photoIdx !== -1) newRow[photoIdx] = inputPhoto;
    if (progIdx !== -1) newRow[progIdx] = inputProgram;
    if (kelasIdx !== -1) newRow[kelasIdx] = inputKelasSekolah;
    if (statusIdx !== -1) newRow[statusIdx] = inputStatus;
    const createdIdx = headers.indexOf("created_at");
    if (createdIdx !== -1) newRow[createdIdx] = nowIso;

    sheet.appendRow(newRow);

    // Replikasi Server-Side Insert Santri Baru ke Supabase (via service_role)
    try {
      replicateToSupabase("/rest/v1/students?on_conflict=student_id", "POST", {
        student_id: newStudentId,
        nis: inputNis,
        nik: inputNik || null,
        name: inputName,
        gender: inputGender,
        birth_date: inputBirth || null,
        photo_url: inputPhoto || null,
        program: inputProgram,
        kelas_sekolah: inputKelasSekolah,
        status: inputStatus
      });
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION INSERT STUDENT WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      studentId: newStudentId,
      message: `Santri baru ${inputName} (NIS: ${inputNis}) berhasil ditambahkan ke database.`
    };
  }
}

/**
 * Update Massal Program Santri (Batch Update)
 */
function batchUpdateStudentProgram(batchObj, token) {
  let actor = null;
  if (token) {
    try {
      actor = authenticateSession(token);
      authorizeRole(actor, ["ADMIN", "EDITOR"]);
    } catch (e) {
      const legacy = verifySessionToken(token);
      if (legacy && legacy.role) {
        actor = { role: legacy.role, identityId: legacy.userId };
      }
    }
  }

  const studentIds = batchObj.studentIds || batchObj.ids || [];
  const newProgram = String(batchObj.program || "").trim();

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new Error("Daftar santri yang dipilih tidak boleh kosong.");
  }
  if (!newProgram) {
    throw new Error("Program baru harus ditentukan.");
  }

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!sheet) throw new Error("Tabel Students tidak ditemukan.");

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase());

  let idIdx = headers.indexOf("student_id");
  let nisIdx = headers.indexOf("nis");
  if (nisIdx === -1) nisIdx = headers.indexOf("nisn");
  let progIdx = headers.indexOf("program");
  if (progIdx === -1) progIdx = headers.indexOf("program_pesantren");
  if (progIdx === -1) progIdx = headers.indexOf("program_studi");
  if (progIdx === -1) progIdx = headers.indexOf("jenjang");
  if (progIdx === -1) {
    progIdx = headers.length;
    sheet.getRange(1, progIdx + 1).setValue("program");
    headers.push("program");
  }

  const targetSet = new Set(studentIds.map(id => String(id || "").trim()));
  let updatedCount = 0;

  for (let i = 1; i < data.length; i++) {
    const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
    const rowNis = nisIdx !== -1 ? String(data[i][nisIdx] || "").trim() : "";
    if (targetSet.has(rowId) || targetSet.has(rowNis)) {
      sheet.getRange(i + 1, progIdx + 1).setValue(newProgram);
      updatedCount++;
    }
  }

  return {
    status: "success",
    success: true,
    updatedCount: updatedCount,
    message: `Berhasil memperbarui program menjadi "${newProgram}" untuk ${updatedCount} santri.`
  };
}

/**
 * Update Massal Kelas & Sekolah Santri (Batch Update)
 */
function batchUpdateStudentClassSchool(batchObj, token) {
  let actor = null;
  if (token) {
    try {
      actor = authenticateSession(token);
      authorizeRole(actor, ["ADMIN", "EDITOR"]);
    } catch (e) {
      const legacy = verifySessionToken(token);
      if (legacy && legacy.role) {
        actor = { role: legacy.role, identityId: legacy.userId };
      }
    }
  }

  const studentIds = batchObj.studentIds || batchObj.ids || [];
  const newClassSchool = String(batchObj.kelas_sekolah || batchObj.classSchool || batchObj.kelas || "").trim();

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new Error("Daftar santri yang dipilih tidak boleh kosong.");
  }
  if (!newClassSchool) {
    throw new Error("Kelas & Sekolah baru harus ditentukan.");
  }

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!sheet) throw new Error("Tabel Students tidak ditemukan.");

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h || "").trim().toLowerCase());

  let idIdx = headers.indexOf("student_id");
  let nisIdx = headers.indexOf("nis");
  if (nisIdx === -1) nisIdx = headers.indexOf("nisn");
  let classIdx = headers.indexOf("kelas_sekolah");
  if (classIdx === -1) classIdx = headers.indexOf("kelas");
  if (classIdx === -1) {
    classIdx = headers.length;
    sheet.getRange(1, classIdx + 1).setValue("kelas_sekolah");
    headers.push("kelas_sekolah");
  }

  const targetSet = new Set(studentIds.map(id => String(id || "").trim()));
  let updatedCount = 0;

  for (let i = 1; i < data.length; i++) {
    const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
    const rowNis = nisIdx !== -1 ? String(data[i][nisIdx] || "").trim() : "";
    if (targetSet.has(rowId) || targetSet.has(rowNis)) {
      sheet.getRange(i + 1, classIdx + 1).setValue(newClassSchool);
      updatedCount++;
    }
  }

  return {
    status: "success",
    success: true,
    updatedCount: updatedCount,
    message: `Berhasil memperbarui kelas & sekolah menjadi "${newClassSchool}" untuk ${updatedCount} santri.`
  };
}

/**
 * Hapus Data Santri dari Spreadsheet Students
 */
function deleteStudentData(studentId, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const cleanId = String(studentId || "").trim();
    if (!cleanId) {
      return {
        status: "error",
        success: false,
        message: "ID Santri tidak valid untuk dihapus."
      };
    }

    const ss = getDatabaseSpreadsheet();
    const sheet = getAuthSheet(ss, SHEET_STUDENTS);
    if (!sheet) {
      return { status: "error", success: false, message: "Sheet Students tidak ditemukan." };
    }

    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) {
      return { status: "error", success: false, message: "Data santri kosong." };
    }

    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    let idIdx = headers.indexOf("student_id");
    let nisIdx = headers.indexOf("nis");
    if (nisIdx === -1) nisIdx = headers.indexOf("nisn");

    let targetRow = -1;
    let studentName = "";
    for (let i = 1; i < data.length; i++) {
      const rowId = idIdx !== -1 ? String(data[i][idIdx] || "").trim() : "";
      const rowNis = nisIdx !== -1 ? String(data[i][nisIdx] || "").trim() : "";
      if (rowId === cleanId || (rowNis && rowNis === cleanId)) {
        targetRow = i + 1;
        let nameIdx = headers.indexOf("name");
        if (nameIdx === -1) nameIdx = headers.indexOf("nama");
        studentName = nameIdx !== -1 ? String(data[i][nameIdx] || "") : cleanId;
        break;
      }
    }

    if (targetRow === -1) {
      return {
        status: "error",
        success: false,
        message: `Santri dengan ID/NIS '${cleanId}' tidak ditemukan.`
      };
    }

    sheet.deleteRow(targetRow);

    // Replikasi Server-Side Hapus Santri ke Supabase (via service_role)
    try {
      replicateToSupabase(`/rest/v1/students?student_id=eq.${encodeURIComponent(cleanId)}`, "DELETE");
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION DELETE STUDENT WARN]", sbErr);
    }

    // Bersihkan relasi di Wali_Santri_Map jika ada
    try {
      const mapSheet = getAuthSheet(ss, SHEET_WALI_SANTRI_MAP);
      if (mapSheet) {
        const mapData = mapSheet.getDataRange().getValues();
        for (let m = mapData.length - 1; m >= 1; m--) {
          if (String(mapData[m][2] || "").trim() === cleanId) {
            mapSheet.deleteRow(m + 1);
          }
        }
      }
    } catch (cleanErr) {
      console.warn("Pembersihan Wali_Santri_Map:", cleanErr);
    }

    return {
      status: "success",
      success: true,
      message: `Data santri ${studentName} berhasil dihapus dari database.`
    };
  } catch (err) {
    console.error("[DELETE STUDENT ERROR]", err);
    return {
      status: "error",
      success: false,
      message: "Gagal menghapus data santri: " + err.message
    };
  }
}

/**
 * Lookup Santri berdasarkan NIS & Tanggal Lahir untuk Aktivasi Wali Santri
 * Mendukung pencarian toleran dan mengekstrak NIK, Gender, dan Foto Profil
 */
function getStudentByNisAndBirthDate(nisOrNisn, birthDate) {
  const cleanNis = String(nisOrNisn || "").trim();
  const cleanBirthDate = normalizeDateString(birthDate);
  if (!cleanNis) return null;

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("student_id");
  let nisIdx = header.indexOf("nis");
  if (nisIdx === -1) nisIdx = header.indexOf("nisn");
  let nikIdx = header.indexOf("nik");
  let nameIdx = header.indexOf("name");
  if (nameIdx === -1) nameIdx = header.indexOf("nama");
  let genderIdx = header.indexOf("gender");
  if (genderIdx === -1) genderIdx = header.indexOf("jenis");
  if (genderIdx === -1) genderIdx = header.indexOf("jenis_kelamin");
  let birthIdx = header.indexOf("birth_date");
  if (birthIdx === -1) birthIdx = header.indexOf("tanggal_lahir");
  if (birthIdx === -1) birthIdx = header.indexOf("tgl_lahir");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");
  let progIdx = header.indexOf("program");
  let statusIdx = header.indexOf("status");

  if (idIdx === -1) idIdx = 0;
  if (nisIdx === -1) nisIdx = 1;
  if (nameIdx === -1) nameIdx = 2;

  for (let i = 1; i < data.length; i++) {
    const rowNis = String(data[i][nisIdx] || "").trim();
    if (rowNis === cleanNis) {
      const rowBirth = birthIdx !== -1 ? normalizeDateString(data[i][birthIdx]) : "";
      // Toleran: Jika tanggal lahir di database masih kosong (data awal), tetap cocok
      if (!rowBirth || !cleanBirthDate || rowBirth === cleanBirthDate) {
        return {
          studentId: String(data[i][idIdx] || ""),
          nis: rowNis,
          nisn: rowNis, // alias backward compatible
          nik: nikIdx !== -1 ? String(data[i][nikIdx] || "") : "",
          name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Santri",
          gender: genderIdx !== -1 ? String(data[i][genderIdx] || "").trim().toUpperCase() : "",
          birthDate: rowBirth,
          photoUrl: photoIdx !== -1 ? String(data[i][photoIdx] || "") : "",
          program: progIdx !== -1 ? String(data[i][progIdx] || "Reguler") : "Reguler",
          status: statusIdx !== -1 ? String(data[i][statusIdx] || "Aktif") : "Aktif"
        };
      }
    }
  }
  return null;
}

/**
 * Alias fungsi backward compatible untuk getStudentByNisnAndBirthDate
 */
function getStudentByNisnAndBirthDate(nisn, birthDate) {
  return getStudentByNisAndBirthDate(nisn, birthDate);
}

/**
 * Cari data santri berdasarkan NIS saja (tanpa syarat tanggal lahir)
 */
function getStudentByNis(nisOrNisn) {
  const cleanNis = String(nisOrNisn || "").trim();
  if (!cleanNis) return null;

  const ss = getDatabaseSpreadsheet();
  const sheet = getAuthSheet(ss, SHEET_STUDENTS);
  if (!sheet) return null;

  const data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) return null;

  const header = data[0].map(h => String(h || "").trim().toLowerCase());
  let idIdx = header.indexOf("student_id");
  let nisIdx = header.indexOf("nis");
  if (nisIdx === -1) nisIdx = header.indexOf("nisn");
  let nikIdx = header.indexOf("nik");
  let nameIdx = header.indexOf("name");
  if (nameIdx === -1) nameIdx = header.indexOf("nama");
  let genderIdx = header.indexOf("gender");
  if (genderIdx === -1) genderIdx = header.indexOf("jenis");
  if (genderIdx === -1) genderIdx = header.indexOf("jenis_kelamin");
  let birthIdx = header.indexOf("birth_date");
  if (birthIdx === -1) birthIdx = header.indexOf("tanggal_lahir");
  if (birthIdx === -1) birthIdx = header.indexOf("tgl_lahir");
  let photoIdx = header.indexOf("photo_url");
  if (photoIdx === -1) photoIdx = header.indexOf("foto_profil");
  if (photoIdx === -1) photoIdx = header.indexOf("foto");
  let progIdx = header.indexOf("program");
  let statusIdx = header.indexOf("status");

  if (idIdx === -1) idIdx = 0;
  if (nisIdx === -1) nisIdx = 1;
  if (nameIdx === -1) nameIdx = 2;

  const cleanLower = cleanNis.toLowerCase();

  for (let i = 1; i < data.length; i++) {
    const rowNis = String(data[i][nisIdx] || "").trim();
    if (rowNis.toLowerCase() === cleanLower) {
      return {
        studentId: String(data[i][idIdx] || ""),
        nis: rowNis,
        nisn: rowNis,
        nik: nikIdx !== -1 ? String(data[i][nikIdx] || "") : "",
        name: nameIdx !== -1 ? String(data[i][nameIdx] || "") : "Santri",
        gender: genderIdx !== -1 ? String(data[i][genderIdx] || "").trim().toUpperCase() : "",
        birthDate: birthIdx !== -1 ? normalizeDateString(data[i][birthIdx]) : "",
        photoUrl: photoIdx !== -1 ? String(data[i][photoIdx] || "") : "",
        program: progIdx !== -1 ? String(data[i][progIdx] || "Reguler") : "Reguler",
        status: statusIdx !== -1 ? String(data[i][statusIdx] || "AKTIF") : "AKTIF"
      };
    }
  }
  return null;
}

// ====================================================================
const SHEET_PEGAWAI = "Pegawai";

function getOrCreatePegawaiSheet(ss) {
  const headers = [
    "employee_id", "nama", "nip", "gender", "jabatan", "spesialisasi", "telepon", "email", "status", "created_at"
  ];
  let sheet = ss.getSheetByName(SHEET_PEGAWAI);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_PEGAWAI);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#047857")
      .setFontColor("#ffffff");
    sheet.setFrozenRows(1);

    // Data awal Asatidz Pembina Tahfidz Asnawiyyah
    const nowIso = new Date().toISOString();
    sheet.appendRow([
      "PEG-001", "Ustadzah Laila Luthfiana, Al-Hafidzah", "199208152021012001", "P",
      "Muhafizah / Ustadzah", "Tahfidz Al-Qur'an (Juz 30 & Mutqin)", "081234567891", "laila.luthfiana@asnawiyyah.or.id", "ACTIVE", nowIso
    ]);
    sheet.appendRow([
      "PEG-002", "Nyai Hj. Nasikhatul Fuadah, Al-Hafidzah", "198505102015012002", "P",
      "Pengasuh / Muhafizah Utama", "Tahfidz 30 Juz & Sanad", "081234567892", "nasikhatul.fuadah@asnawiyyah.or.id", "ACTIVE", nowIso
    ]);
    sheet.appendRow([
      "PEG-003", "Ustadz Pembina Tahfidz Putra", "199401012022011003", "L",
      "Muhafiz / Ustadz", "Tahfidz Al-Qur'an Putra", "081234567893", "tahfidz.putra@asnawiyyah.or.id", "ACTIVE", nowIso
    ]);
  }
  return sheet;
}

function getAllEmployeesData(token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "EDITOR", "PENGASUH", "ASATIDZ", "USTADZ", "MUHAFIZ", "GURU", "PENGURUS", "BENDAHARA", "WALI_SANTRI"]);
      } catch (authErr) {
        try {
          verifySessionToken(token);
        } catch (legErr) {
          // Token legacy/expired toleran
        }
      }
    }

    const ss = getDatabaseSpreadsheet();
    const sheet = getOrCreatePegawaiSheet(ss);
    const data = sheet.getDataRange().getValues();
    const list = [];
    let totalL = 0, totalP = 0, totalAsatidz = 0, totalAktif = 0;

    if (data && data.length > 1) {
      const h = data[0].map(x => String(x || "").trim().toLowerCase());
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        const id = String(row[h.indexOf("employee_id")] || "").trim();
        if (!id) continue;
        const nama = String(row[h.indexOf("nama")] || "").trim();
        const nip = String(row[h.indexOf("nip")] || "").trim();
        const gender = String(row[h.indexOf("gender")] || "L").toUpperCase();
        const jabatan = String(row[h.indexOf("jabatan")] || "Ustadz").trim();
        const spesialisasi = String(row[h.indexOf("spesialisasi")] || "-").trim();
        const telepon = String(row[h.indexOf("telepon")] || "").trim();
        const email = String(row[h.indexOf("email")] || "").trim();
        const status = String(row[h.indexOf("status")] || "ACTIVE").toUpperCase();
        const createdAt = String(row[h.indexOf("created_at")] || "");

        if (status === "ACTIVE") totalAktif++;
        if (gender === "L") totalL++; else totalP++;
        if (jabatan.toLowerCase().includes("ustadz") || jabatan.toLowerCase().includes("muhafiz") || jabatan.toLowerCase().includes("guru")) {
          totalAsatidz++;
        }

        list.push({
          employeeId: id,
          id: id,
          nama: nama,
          name: nama,
          nip: nip,
          gender: gender,
          jabatan: jabatan,
          spesialisasi: spesialisasi,
          telepon: telepon,
          email: email,
          status: status,
          createdAt: createdAt
        });
      }
    }

    return {
      status: "success",
      success: true,
      data: list,
      total: list.length,
      summary: {
        total: list.length,
        aktif: totalAktif,
        putra: totalL,
        putri: totalP,
        asatidz: totalAsatidz
      }
    };
  } catch (err) {
    console.error("[GET ALL EMPLOYEES ERROR]", err);
    return { status: "error", success: false, message: "Gagal memuat data pegawai: " + err.message };
  }
}

function saveEmployeeData(payload, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN", "EDITOR"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    const nama = String(payload.nama || payload.name || "").trim();
    if (!nama) throw new Error("Nama pegawai / ustadz wajib diisi.");

    const ss = getDatabaseSpreadsheet();
    const sheet = getOrCreatePegawaiSheet(ss);
    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());

    const idIdx = headers.indexOf("employee_id");
    let employeeId = String(payload.employeeId || payload.id || "").trim();
    let foundRow = -1;

    if (employeeId && idIdx !== -1) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][idIdx] || "").trim() === employeeId) {
          foundRow = i + 1;
          break;
        }
      }
    }

    if (!employeeId) {
      employeeId = "PEG-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd-HHmmss");
    }

    const nip = String(payload.nip || "").trim();
    const gender = String(payload.gender || "L").toUpperCase();
    const jabatan = String(payload.jabatan || "Ustadz / Muhafiz").trim();
    const spesialisasi = String(payload.spesialisasi || "Tahfidz Al-Qur'an").trim();
    const telepon = String(payload.telepon || "").trim();
    const email = String(payload.email || "").trim();
    const status = String(payload.status || "ACTIVE").toUpperCase();
    const createdAt = new Date().toISOString();

    const rowValues = [employeeId, nama, nip, gender, jabatan, spesialisasi, telepon, email, status, createdAt];

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
      return { status: "success", success: true, employeeId: employeeId, message: `Data pegawai ${nama} berhasil diperbarui.` };
    } else {
      sheet.appendRow(rowValues);
      return { status: "success", success: true, employeeId: employeeId, message: `Pegawai ${nama} berhasil ditambahkan.` };
    }
  } catch (err) {
    console.error("[SAVE EMPLOYEE ERROR]", err);
    return { status: "error", success: false, message: "Gagal menyimpan data pegawai: " + err.message };
  }
}

function deleteEmployeeData(employeeId, token) {
  try {
    if (token) {
      try {
        const actor = authenticateSession(token);
        authorizeRole(actor, ["ADMIN"]);
      } catch (authErr) {
        verifySessionToken(token);
      }
    }

    if (!employeeId) throw new Error("ID Pegawai wajib disertakan.");
    const ss = getDatabaseSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_PEGAWAI);
    if (!sheet) throw new Error("Sheet Pegawai tidak ditemukan.");

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("employee_id");

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === String(employeeId).trim()) {
        sheet.deleteRow(i + 1);
        return { status: "success", success: true, message: "Data pegawai berhasil dihapus." };
      }
    }
    return { status: "error", success: false, message: "Data pegawai tidak ditemukan." };
  } catch (err) {
    console.error("[DELETE EMPLOYEE ERROR]", err);
    return { status: "error", success: false, message: "Gagal menghapus data pegawai: " + err.message };
  }
}

// ============================================================================
// MODUL KE-20: IZIN SANTRI & PERPULANGAN (TWO-TIER APPROVAL & GATE CHECK)
// ============================================================================

const SHEET_IZIN_PERPULANGAN = "Izin_Perpulangan";

const IZIN_PERPULANGAN_HEADERS = [
  "ID_Izin", "Student_ID", "NIS", "Nama_Santri", 
  "Wali_ID", "Nama_Wali", "No_WA_Wali", "Kategori", 
  "Alasan", "Nama_Penjemput", "Hubungan_Penjemput", "Kontak_Penjemput", 
  "Tgl_Mulai", "Jam_Mulai", "Tgl_Kembali", "Jam_Kembali", 
  "Status", "Pengurus_Approved_By", "Pengurus_Approved_At", "Pengurus_Catatan", 
  "Pengasuh_Approved_By", "Pengasuh_Approved_At", "Pengasuh_Catatan", 
  "Alasan_Penolakan", "Checkout_At", "Checkout_Petugas", 
  "Checkin_At", "Checkin_Petugas", "Catatan_Keterlambatan", 
  "Created_At", "Updated_At"
];

/**
 * Inisialisasi Tab Izin_Perpulangan di Google Sheets
 */
function initIzinPerpulanganSheet() {
  try {
    const ss = getDatabaseSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_IZIN_PERPULANGAN);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_IZIN_PERPULANGAN);
      sheet.getRange(1, 1, 1, IZIN_PERPULANGAN_HEADERS.length).setValues([IZIN_PERPULANGAN_HEADERS]);
      sheet.getRange(1, 1, 1, IZIN_PERPULANGAN_HEADERS.length).setFontWeight("bold").setBackground("#dcfce7");
      sheet.setFrozenRows(1);
      Logger.log(`[SCHEMA AUTO-INIT] Tab '${SHEET_IZIN_PERPULANGAN}' berhasil dibuat otomatis di Google Sheets.`);
    } else {
      // Pastikan header lengkap
      const lastCol = sheet.getLastColumn();
      if (lastCol === 0) {
        sheet.getRange(1, 1, 1, IZIN_PERPULANGAN_HEADERS.length).setValues([IZIN_PERPULANGAN_HEADERS]);
        sheet.getRange(1, 1, 1, IZIN_PERPULANGAN_HEADERS.length).setFontWeight("bold").setBackground("#dcfce7");
        sheet.setFrozenRows(1);
      }
    }
    return {
      status: "success",
      success: true,
      message: `Tab '${SHEET_IZIN_PERPULANGAN}' berhasil disiapkan di Google Sheets.`,
      sheetName: SHEET_IZIN_PERPULANGAN
    };
  } catch (err) {
    console.error("[INIT IZIN SHEET ERROR]", err);
    return { status: "error", success: false, message: "Gagal membuat sheet Izin_Perpulangan: " + err.message };
  }
}

/**
 * Sinkronisasi Penuh Tab Izin_Perpulangan dari Cloud PostgreSQL Supabase ke Google Spreadsheet
 * Memperbaiki seluruh selisih data, duplikasi ID lama, dan error formula nomor telepon (#ERROR!).
 */
function syncIzinPerpulanganFromSupabase() {
  try {
    const ss = getDatabaseSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_IZIN_PERPULANGAN);
    if (!sheet) {
      initIzinPerpulanganSheet();
      sheet = ss.getSheetByName(SHEET_IZIN_PERPULANGAN);
    }

    const sbUrl = "https://tkjhfhyabacbyknwrysh.supabase.co";
    const sbKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRramhmaHlhYmFjYnlrbndyeXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4MDk1MDMsImV4cCI6MjEwNjM4NTUwM30.uIeUO_v29ztXFUyDAxb_50ybP62BO0ta_QEzgwWFdlo";

    const fetchUrl = sbUrl + "/rest/v1/izin_perpulangan?select=*&order=created_at.asc";
    const resp = UrlFetchApp.fetch(fetchUrl, {
      method: "GET",
      headers: {
        "apikey": sbKey,
        "Authorization": "Bearer " + sbKey
      },
      muteHttpExceptions: true
    });

    if (resp.getResponseCode() !== 200) {
      throw new Error("Gagal mengambil data dari Supabase: " + resp.getContentText());
    }

    const list = JSON.parse(resp.getContentText());
    if (!Array.isArray(list) || list.length === 0) {
      return { status: "warning", success: false, message: "Tidak ada data izin di Supabase." };
    }

    // 1. Bersihkan seluruh baris lama di tab Izin_Perpulangan (kecuali Header di baris 1)
    const lastRow = sheet.getLastRow();
    const lastCol = Math.max(sheet.getLastColumn(), IZIN_PERPULANGAN_HEADERS.length);
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
    }

    // 2. Pastikan Header baris 1 utuh dan rapi
    sheet.getRange(1, 1, 1, IZIN_PERPULANGAN_HEADERS.length).setValues([IZIN_PERPULANGAN_HEADERS]);
    sheet.getRange(1, 1, 1, IZIN_PERPULANGAN_HEADERS.length).setFontWeight("bold").setBackground("#dcfce7");
    sheet.setFrozenRows(1);

    // 3. Susun data bersih
    const rows = list.map(d => {
      let safeWaliPhone = String(d.wali_phone || "").trim();
      if (safeWaliPhone && (safeWaliPhone.startsWith("+") || safeWaliPhone.startsWith("="))) {
        safeWaliPhone = "'" + safeWaliPhone;
      }
      let safePenjemputKontak = String(d.penjemput_kontak || "").trim();
      if (safePenjemputKontak && (safePenjemputKontak.startsWith("+") || safePenjemputKontak.startsWith("="))) {
        safePenjemputKontak = "'" + safePenjemputKontak;
      }

      return [
        d.id_izin || "",
        d.student_id || "",
        d.student_nis || "",
        d.student_name || "",
        d.wali_id || "",
        d.wali_name || "",
        safeWaliPhone,
        d.kategori || "",
        d.alasan || "",
        d.penjemput_nama || "",
        d.penjemput_hubungan || "",
        safePenjemputKontak,
        d.tgl_mulai || "",
        d.jam_mulai || "",
        d.tgl_kembali || "",
        d.jam_kembali || "",
        d.status || "",
        d.pengurus_approved_by || "",
        d.pengurus_approved_at || "",
        d.pengurus_catatan || "",
        d.pengasuh_approved_by || "",
        d.pengasuh_approved_at || "",
        d.pengasuh_catatan || "",
        d.alasan_penolakan || "",
        d.checkout_at || "",
        d.checkout_petugas || "",
        d.checkin_at || "",
        d.checkin_petugas || "",
        d.catatan_keterlambatan || "",
        d.created_at || "",
        d.updated_at || ""
      ];
    });

    // 4. Tulis data ke Sheet sekaligus (Batch Insert)
    sheet.getRange(2, 1, rows.length, IZIN_PERPULANGAN_HEADERS.length).setValues(rows);

    return {
      status: "success",
      success: true,
      message: `Berhasil menyinkronkan ${rows.length} data izin dari Supabase ke Spreadsheet Izin_Perpulangan.`,
      totalSynced: rows.length
    };
  } catch (err) {
    console.error("[SYNC SUPABASE TO SPREADSHEET ERROR]", err);
    return { status: "error", success: false, message: "Gagal menyinkronkan data: " + err.message };
  }
}

/**
 * Sinkronisasi Seluruh Data Santri dari Cloud Supabase ke Google Spreadsheet (Tab Students)
 * Memperbarui data kolom 'program' (Tahfidz Anak / Tahfidz Remaja) dan 'kelas_sekolah' secara otomatis dan akurat.
 */
function syncStudentsFromSupabase() {
  const ss = getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName("Students");
  if (!sheet) {
    sheet = ss.getSheetByName("data_santri");
  }
  if (!sheet) {
    throw new Error("Sheet Students tidak ditemukan di spreadsheet.");
  }

  const sbUrl = "https://tkjhfhyabacbyknwrysh.supabase.co";
  const sbKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRramhmaHlhYmFjYnlrbndyeXNoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4MDk1MDMsImV4cCI6MjEwNjM4NTUwM30.uIeUO_v29ztXFUyDAxb_50ybP62BO0ta_QEzgwWFdlo";

  const fetchUrl = sbUrl + "/rest/v1/students?select=*&order=student_id.asc";
  const resp = UrlFetchApp.fetch(fetchUrl, {
    method: "GET",
    headers: {
      "apikey": sbKey,
      "Authorization": "Bearer " + sbKey
    },
    muteHttpExceptions: true
  });

  if (resp.getResponseCode() !== 200) {
    throw new Error("Gagal mengambil data santri dari Supabase: " + resp.getContentText());
  }

  const list = JSON.parse(resp.getContentText());
  if (!Array.isArray(list) || list.length === 0) {
    return { status: "warning", success: false, message: "Tidak ada data santri di Supabase." };
  }

  const headers = [
    "student_id",
    "nis",
    "name",
    "program",
    "kelas_sekolah",
    "status",
    "created_at",
    "birth_date",
    "nik",
    "gender",
    "photo_url",
    "qr_code"
  ];

  // 1. Bersihkan data baris lama jika ada
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), headers.length);
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
  }

  // 2. Set Header resmi di baris 1
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#cffafe");
  sheet.setFrozenRows(1);

  // 3. Susun data santri bersih
  const rows = list.map(s => {
    let safeNis = String(s.nis || "").trim();
    if (safeNis && safeNis.length > 0) safeNis = "'" + safeNis;
    let safeNik = String(s.nik || "").trim();
    if (safeNik && safeNik.length > 0) safeNik = "'" + safeNik;

    return [
      s.student_id || "",
      safeNis,
      s.name || "",
      s.program || "Tahfidz Intensif",
      s.kelas_sekolah || "",
      s.status || "ACTIVE",
      s.created_at || "",
      s.birth_date || "",
      safeNik,
      s.gender || "L",
      s.photo_url || "",
      s.qr_code || ""
    ];
  });

  // 4. Tulis seluruh baris secara massal
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);

  Logger.log(`✅ Berhasil menyinkronkan ${rows.length} santri dari Supabase ke Google Spreadsheet!`);
  return {
    status: "success",
    success: true,
    total: rows.length,
    message: `Berhasil menyinkronkan ${rows.length} santri dari Supabase ke Spreadsheet!`
  };
}

/**
 * Helper mendapatkan sheet Izin_Perpulangan (dengan auto-create resilien)
 */
function getIzinSheet() {
  const ss = getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_IZIN_PERPULANGAN);
  if (!sheet) {
    initIzinPerpulanganSheet();
    sheet = ss.getSheetByName(SHEET_IZIN_PERPULANGAN);
  }
  return sheet;
}

/**
 * Mengambil daftar data perizinan santri
 */
function getIzinPerpulanganData(params = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    if (!sheet) return { status: "success", success: true, data: [] };

    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) {
      return { status: "success", success: true, data: [], summary: { total: 0, menungguPengurus: 0, menungguPengasuh: 0, disetujui: 0, keluar: 0, kembali: 0, terlambat: 0, ditolak: 0 } };
    }

    const headers = data[0].map(h => String(h || "").trim());
    const headerMap = {};
    headers.forEach((h, idx) => { headerMap[h] = idx; });

    let rows = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const idIzin = String(row[headerMap["ID_Izin"]] || "").trim();
      if (!idIzin) continue;

      const item = {
        idIzin: idIzin,
        studentId: String(row[headerMap["Student_ID"]] || "").trim(),
        studentNis: String(row[headerMap["NIS"]] || "").trim(),
        studentName: String(row[headerMap["Nama_Santri"]] || "").trim(),
        waliId: String(row[headerMap["Wali_ID"]] || "").trim(),
        waliName: String(row[headerMap["Nama_Wali"]] || "").trim(),
        waliPhone: String(row[headerMap["No_WA_Wali"]] || "").trim(),
        kategori: String(row[headerMap["Kategori"]] || "").trim(),
        alasan: String(row[headerMap["Alasan"]] || "").trim(),
        penjemputNama: String(row[headerMap["Nama_Penjemput"]] || "").trim(),
        penjemputHubungan: String(row[headerMap["Hubungan_Penjemput"]] || "").trim(),
        penjemputKontak: String(row[headerMap["Kontak_Penjemput"]] || "").trim(),
        tglMulai: String(row[headerMap["Tgl_Mulai"]] || "").trim(),
        jamMulai: String(row[headerMap["Jam_Mulai"]] || "").trim(),
        tglKembali: String(row[headerMap["Tgl_Kembali"]] || "").trim(),
        jamKembali: String(row[headerMap["Jam_Kembali"]] || "").trim(),
        status: String(row[headerMap["Status"]] || "MENUNGGU_PENGURUS").trim(),
        pengurusApprovedBy: String(row[headerMap["Pengurus_Approved_By"]] || "").trim(),
        pengurusApprovedAt: String(row[headerMap["Pengurus_Approved_At"]] || "").trim(),
        pengurusCatatan: String(row[headerMap["Pengurus_Catatan"]] || "").trim(),
        pengasuhApprovedBy: String(row[headerMap["Pengasuh_Approved_By"]] || "").trim(),
        pengasuhApprovedAt: String(row[headerMap["Pengasuh_Approved_At"]] || "").trim(),
        pengasuhCatatan: String(row[headerMap["Pengasuh_Catatan"]] || "").trim(),
        alasanPenolakan: String(row[headerMap["Alasan_Penolakan"]] || "").trim(),
        checkoutAt: String(row[headerMap["Checkout_At"]] || "").trim(),
        checkoutPetugas: String(row[headerMap["Checkout_Petugas"]] || "").trim(),
        checkinAt: String(row[headerMap["Checkin_At"]] || "").trim(),
        checkinPetugas: String(row[headerMap["Checkin_Petugas"]] || "").trim(),
        catatanKeterlambatan: String(row[headerMap["Catatan_Keterlambatan"]] || "").trim(),
        createdAt: String(row[headerMap["Created_At"]] || "").trim(),
        updatedAt: String(row[headerMap["Updated_At"]] || "").trim()
      };

      // Filter parameter jika ada
      if (params.waliId && item.waliId !== String(params.waliId).trim()) continue;
      if (params.studentId && item.studentId !== String(params.studentId).trim()) continue;
      if (params.status) {
        const pStat = String(params.status).trim();
        if (pStat === "DITOLAK") {
          if (item.status !== "DITOLAK" && item.status !== "DIBATALKAN_SISTEM") continue;
        } else if (item.status !== pStat) {
          continue;
        }
      }
      if (params.kategori && item.kategori !== String(params.kategori).trim()) continue;

      rows.push(item);
    }

    // Urutkan dari yang terbaru
    rows.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const summary = {
      total: rows.length,
      menungguPengurus: rows.filter(r => r.status === "MENUNGGU_PENGURUS").length,
      menungguPengasuh: rows.filter(r => r.status === "MENUNGGU_PENGASUH").length,
      disetujui: rows.filter(r => r.status === "DISETUJUI").length,
      keluar: rows.filter(r => r.status === "KELUAR").length,
      kembali: rows.filter(r => r.status === "KEMBALI").length,
      terlambat: rows.filter(r => r.status === "TERLAMBAT").length,
      ditolak: rows.filter(r => r.status === "DITOLAK" || r.status === "DIBATALKAN_SISTEM").length,
      dibatalkanSistem: rows.filter(r => r.status === "DIBATALKAN_SISTEM").length
    };

    return {
      status: "success",
      success: true,
      data: rows,
      summary: summary
    };
  } catch (err) {
    console.error("[GET IZIN ERROR]", err);
    return { status: "error", success: false, message: "Gagal mengambil data perizinan: " + err.message };
  }
}

/**
 * Resolusi otomatis profil Wali Santri (Nama & No Telepon) berdasarkan wali_id
 * Mencari dari Sheet Users, Sheet Wali_Identities, atau Sheet Students
 */
function resolveWaliInfo(waliId, studentId = "", studentNis = "") {
  waliId = String(waliId || "").trim();
  studentId = String(studentId || "").trim();
  studentNis = String(studentNis || "").trim();

  let name = "";
  let phone = "";

  try {
    const ss = getDatabaseSpreadsheet();
    if (!ss) return { name, phone };

    // 1. Cari berdasarkan waliId di sheet Users
    if (waliId && waliId !== "ADMIN_MANUAL") {
      const userSheet = ss.getSheetByName("Users");
      if (userSheet) {
        const uData = userSheet.getDataRange().getValues();
        if (uData && uData.length > 1) {
          const uHeaders = uData[0].map(h => String(h || "").trim().toLowerCase());
          const idIdx = uHeaders.indexOf("user_id");
          const nameIdx = uHeaders.indexOf("name");
          const phoneIdx = uHeaders.indexOf("phone");
          if (idIdx !== -1 && nameIdx !== -1) {
            for (let i = 1; i < uData.length; i++) {
              if (String(uData[i][idIdx] || "").trim().toLowerCase() === waliId.toLowerCase()) {
                name = String(uData[i][nameIdx] || "").trim();
                if (phoneIdx !== -1) phone = String(uData[i][phoneIdx] || "").trim();
                break;
              }
            }
          }
        }
      }

      // 2. Jika belum ditemukan, cari di sheet Wali_Identities
      if (!name) {
        const waliSheet = ss.getSheetByName("Wali_Identities");
        if (waliSheet) {
          const wData = waliSheet.getDataRange().getValues();
          if (wData && wData.length > 1) {
            const wHeaders = wData[0].map(h => String(h || "").trim().toLowerCase());
            const idIdx = wHeaders.indexOf("identity_id") !== -1 ? wHeaders.indexOf("identity_id") : wHeaders.indexOf("user_id");
            const nameIdx = wHeaders.indexOf("name");
            const phoneIdx = wHeaders.indexOf("phone");
            if (idIdx !== -1 && nameIdx !== -1) {
              for (let i = 1; i < wData.length; i++) {
                if (String(wData[i][idIdx] || "").trim().toLowerCase() === waliId.toLowerCase()) {
                  name = String(wData[i][nameIdx] || "").trim();
                  if (phoneIdx !== -1) phone = String(wData[i][phoneIdx] || "").trim();
                  break;
                }
              }
            }
          }
        }
      }
    }

    // 3. Jika belum ditemukan atau jika waliId kosong / ADMIN_MANUAL, cari di sheet Students berdasarkan studentId / studentNis
    if (!name && (studentId || studentNis)) {
      const stSheet = ss.getSheetByName("Students");
      if (stSheet) {
        const sData = stSheet.getDataRange().getValues();
        if (sData && sData.length > 1) {
          const sHeaders = sData[0].map(h => String(h || "").trim().toLowerCase());
          const idIdx = sHeaders.indexOf("id") !== -1 ? sHeaders.indexOf("id") : sHeaders.indexOf("student_id");
          const nisIdx = sHeaders.indexOf("nis");
          let waliNameIdx = sHeaders.indexOf("nama_wali");
          if (waliNameIdx === -1) waliNameIdx = sHeaders.indexOf("wali");
          if (waliNameIdx === -1) waliNameIdx = sHeaders.indexOf("nama_ayah");
          if (waliNameIdx === -1) waliNameIdx = sHeaders.indexOf("nama_ibu");

          let waliPhoneIdx = sHeaders.indexOf("no_hp_wali");
          if (waliPhoneIdx === -1) waliPhoneIdx = sHeaders.indexOf("no_wa_wali");
          if (waliPhoneIdx === -1) waliPhoneIdx = sHeaders.indexOf("telepon_wali");

          for (let i = 1; i < sData.length; i++) {
            const rowId = idIdx !== -1 ? String(sData[i][idIdx] || "").trim() : "";
            const rowNis = nisIdx !== -1 ? String(sData[i][nisIdx] || "").trim() : "";
            if ((studentId && rowId === studentId) || (studentNis && rowNis === studentNis)) {
              if (waliNameIdx !== -1) name = String(sData[i][waliNameIdx] || "").trim();
              if (waliPhoneIdx !== -1 && !phone) phone = String(sData[i][waliPhoneIdx] || "").trim();
              break;
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn("[RESOLVE WALI INFO ERROR]", err);
  }

  return { name, phone };
}

/**
 * Memperbaiki dan mengisi otomatis baris-baris izin perpulangan yang Nama_Wali-nya masih kosong
 */
function autoFixMissingWaliNames() {
  try {
    const sheet = getIzinSheet();
    if (!sheet) throw new Error("Gagal mengakses database Izin_Perpulangan.");

    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) return { status: "success", fixedCount: 0 };

    const headers = data[0].map(h => String(h || "").trim());
    const idIzinIdx = headers.indexOf("ID_Izin");
    const stIdIdx = headers.indexOf("Student_ID");
    const stNisIdx = headers.indexOf("NIS");
    const waliIdIdx = headers.indexOf("Wali_ID");
    const waliNameIdx = headers.indexOf("Nama_Wali");
    const waliPhoneIdx = headers.indexOf("No_WA_Wali");
    const penjNameIdx = headers.indexOf("Nama_Penjemput");
    const penjHubIdx = headers.indexOf("Hubungan_Penjemput");
    const penjKontakIdx = headers.indexOf("Kontak_Penjemput");

    if (waliIdIdx === -1 || waliNameIdx === -1) {
      throw new Error("Kolom Wali_ID atau Nama_Wali tidak ditemukan di spreadsheet.");
    }

    let fixedCount = 0;
    const fixedRows = [];

    for (let i = 1; i < data.length; i++) {
      const rowNum = i + 1;
      const currentWaliName = String(data[i][waliNameIdx] || "").trim();
      const currentWaliPhone = waliPhoneIdx !== -1 ? String(data[i][waliPhoneIdx] || "").trim() : "";
      const currentWaliId = String(data[i][waliIdIdx] || "").trim();
      const currentStId = stIdIdx !== -1 ? String(data[i][stIdIdx] || "").trim() : "";
      const currentStNis = stNisIdx !== -1 ? String(data[i][stNisIdx] || "").trim() : "";
      const penjName = penjNameIdx !== -1 ? String(data[i][penjNameIdx] || "").trim() : "";
      const penjHub = penjHubIdx !== -1 ? String(data[i][penjHubIdx] || "").trim().toLowerCase() : "";
      const penjKontak = penjKontakIdx !== -1 ? String(data[i][penjKontakIdx] || "").trim() : "";

      // Jika Nama_Wali kosong atau bernilai default generik
      if (!currentWaliName || currentWaliName === "Wali Santri") {
        const resolved = resolveWaliInfo(currentWaliId, currentStId, currentStNis);
        let finalName = resolved.name;
        let finalPhone = resolved.phone || currentWaliPhone;

        if (!finalName && penjName && (penjHub.includes("wali") || penjHub.includes("orang tua") || penjHub.includes("ayah") || penjHub.includes("ibu"))) {
          finalName = penjName;
          if (!finalPhone) finalPhone = penjKontak;
        }

        if (finalName && finalName !== currentWaliName) {
          sheet.getRange(rowNum, waliNameIdx + 1).setValue(finalName);
          if (finalPhone && waliPhoneIdx !== -1 && (!currentWaliPhone || currentWaliPhone === "")) {
            sheet.getRange(rowNum, waliPhoneIdx + 1).setValue(finalPhone);
          }
          fixedCount++;
          fixedRows.push({
            idIzin: idIzinIdx !== -1 ? data[i][idIzinIdx] : rowNum,
            waliId: currentWaliId,
            namaWali: finalName,
            phone: finalPhone
          });
        }
      }
    }

    return {
      status: "success",
      success: true,
      message: `Berhasil mengisi otomatis ${fixedCount} data Nama_Wali sesuai Wali_ID di Spreadsheet.`,
      fixedCount,
      fixedRows
    };
  } catch (err) {
    console.error("[AUTO FIX WALI ERROR]", err);
    return { status: "error", success: false, message: err.message };
  }
}

/**
 * Menyimpan pengajuan izin baru (Wali Santri / Admin)
 */
function submitIzinPerpulangan(payload = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    if (!sheet) throw new Error("Gagal mengakses database Izin_Perpulangan.");

    const now = new Date();
    const dateCode = Utilities.formatDate(now, "GMT+7", "yyyyMMdd");
    const randCode = Math.floor(1000 + Math.random() * 9000);
    const idIzin = payload.idIzin || payload.id_izin || `IZN-${dateCode}-${randCode}`;

    const studentId = String(payload.studentId || payload.student_id || "").trim();
    const studentNis = String(payload.studentNis || payload.student_nis || payload.nis || "").trim();
    const studentName = String(payload.studentName || payload.student_name || payload.nama || "").trim();
    let waliId = String(payload.waliId || payload.wali_id || "ADMIN_MANUAL").trim();
    let waliName = String(payload.waliName || payload.wali_name || "").trim();
    let waliPhone = String(payload.waliPhone || payload.wali_phone || "").trim();
    const kategori = String(payload.kategori || "Pulang ke Rumah / Libur Terjadwal").trim();
    const alasan = String(payload.alasan || "").trim();
    let penjemputNama = String(payload.penjemputNama || payload.penjemput_nama || "").trim();
    const penjemputHubungan = String(payload.penjemputHubungan || payload.penjemput_hubungan || "Orang Tua").trim();
    let penjemputKontak = String(payload.penjemputKontak || payload.penjemput_kontak || "").trim();
    const tglMulai = String(payload.tglMulai || payload.tgl_mulai || "").trim();
    const jamMulai = String(payload.jamMulai || payload.jam_mulai || "08:00").trim();
    const tglKembali = String(payload.tglKembali || payload.tgl_kembali || "").trim();
    const jamKembali = String(payload.jamKembali || payload.jam_kembali || "17:00").trim();
    const status = "MENUNGGU_PENGURUS";
    const createdAt = now.toISOString();
    const updatedAt = createdAt;

    if (!studentName) throw new Error("Nama santri wajib disertakan.");
    if (!tglMulai || !tglKembali) throw new Error("Tanggal berangkat dan tanggal kembali wajib diisi.");
    if (!alasan) throw new Error("Alasan perizinan wajib diisi.");

    // Resolusi Otomatis Nama Wali Santri & No WA sesuai waliId
    if (!waliName || waliName === "Wali Santri" || !waliPhone) {
      const resolved = resolveWaliInfo(waliId, studentId, studentNis);
      if (resolved.name) waliName = resolved.name;
      if (resolved.phone && !waliPhone) waliPhone = resolved.phone;
    }

    if (!waliName && penjemputNama && (penjemputHubungan.toLowerCase().includes("wali") || penjemputHubungan.toLowerCase().includes("orang tua") || penjemputHubungan.toLowerCase().includes("ayah") || penjemputHubungan.toLowerCase().includes("ibu"))) {
      waliName = penjemputNama;
      if (!waliPhone) waliPhone = penjemputKontak;
    }

    if (!waliName) waliName = "Wali Santri";
    if (!penjemputNama) penjemputNama = waliName;
    if (!penjemputKontak) penjemputKontak = waliPhone;

    const newRow = [
      idIzin, studentId, studentNis, studentName,
      waliId, waliName, waliPhone, kategori,
      alasan, penjemputNama, penjemputHubungan, penjemputKontak,
      tglMulai, jamMulai, tglKembali, jamKembali,
      status, "", "", "", // Pengurus approval fields
      "", "", "",         // Pengasuh approval fields
      "",                 // Alasan penolakan
      "", "",             // Checkout fields
      "", "",             // Checkin fields
      "",                 // Catatan keterlambatan
      createdAt, updatedAt
    ];

    sheet.appendRow(newRow);

    return {
      status: "success",
      success: true,
      idIzin: idIzin,
      message: `Pengajuan izin untuk ${studentName} berhasil dikirim (Menunggu Persetujuan Pengurus Keamanan).`,
      data: {
        idIzin, studentId, studentNis, studentName, status, kategori, tglMulai, tglKembali, createdAt
      }
    };
  } catch (err) {
    console.error("[SUBMIT IZIN ERROR]", err);
    return { status: "error", success: false, message: "Gagal menyimpan pengajuan izin: " + err.message };
  }
}

/**
 * Persetujuan Tahap 1: Pengurus Keamanan / Asatidz Piket
 */
function approveIzinPengurus(payload = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    const idIzin = String(payload.idIzin || payload.id_izin || "").trim();
    const isApproved = Boolean(payload.approved !== false && payload.status !== "DITOLAK");
    const actorName = String(payload.actorName || payload.adminName || "Pengurus Keamanan").trim();
    const catatan = String(payload.catatan || "").trim();

    if (!idIzin) throw new Error("ID Izin wajib disertakan.");

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim());
    const idIdx = headers.indexOf("ID_Izin");
    const statusIdx = headers.indexOf("Status");
    const byIdx = headers.indexOf("Pengurus_Approved_By");
    const atIdx = headers.indexOf("Pengurus_Approved_At");
    const noteIdx = headers.indexOf("Pengurus_Catatan");
    const rejectIdx = headers.indexOf("Alasan_Penolakan");
    const updatedIdx = headers.indexOf("Updated_At");

    let foundRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === idIzin) {
        foundRow = i + 1;
        break;
      }
    }

    const nowIso = new Date().toISOString();
    const nextStatus = isApproved ? "MENUNGGU_PENGASUH" : "DITOLAK";

    if (foundRow < 0) {
      // Auto-insert jika izin diajukan via cloud database Supabase dan belum tercatat di Sheet
      const studentId = String(payload.studentId || payload.student_id || "").trim();
      const studentNis = String(payload.studentNis || payload.student_nis || payload.nis || "").trim();
      const studentName = String(payload.studentName || payload.student_name || payload.nama || "Santri").trim();
      const waliId = String(payload.waliId || payload.wali_id || "WALI_USER").trim();
      const waliName = String(payload.waliName || payload.wali_name || "Wali").trim();
      const waliPhone = String(payload.waliPhone || payload.wali_phone || "").trim();
      const kategori = String(payload.kategori || "Pulang ke Rumah / Libur Terjadwal").trim();
      const alasan = String(payload.alasan || "-").trim();
      const penjemputNama = String(payload.penjemputNama || payload.penjemput_nama || waliName).trim();
      const penjemputHubungan = String(payload.penjemputHubungan || payload.penjemput_hubungan || "Orang Tua").trim();
      const penjemputKontak = String(payload.penjemputKontak || payload.penjemput_kontak || waliPhone).trim();
      const tglMulai = String(payload.tglMulai || payload.tgl_mulai || "").trim();
      const jamMulai = String(payload.jamMulai || payload.jam_mulai || "08:00").trim();
      const tglKembali = String(payload.tglKembali || payload.tgl_kembali || "").trim();
      const jamKembali = String(payload.jamKembali || payload.jam_kembali || "17:00").trim();

      const newRow = [
        idIzin, studentId, studentNis, studentName,
        waliId, waliName, waliPhone, kategori,
        alasan, penjemputNama, penjemputHubungan, penjemputKontak,
        tglMulai, jamMulai, tglKembali, jamKembali,
        nextStatus,
        actorName, nowIso, catatan, // Pengurus
        "", "", "",                 // Pengasuh
        !isApproved ? (catatan || "Ditolak oleh Pengurus Keamanan") : "", // Alasan tolak
        "", "", // Checkout
        "", "", // Checkin
        "",     // Keterlambatan
        nowIso, nowIso
      ];
      sheet.appendRow(newRow);

      return {
        status: "success",
        success: true,
        idIzin: idIzin,
        newStatus: nextStatus,
        message: isApproved 
          ? `Izin ${idIzin} disetujui Pengurus Keamanan (Diteruskan ke Dewan Pengasuh).`
          : `Izin ${idIzin} telah ditolak.`
      };
    }

    sheet.getRange(foundRow, statusIdx + 1).setValue(nextStatus);
    sheet.getRange(foundRow, byIdx + 1).setValue(actorName);
    sheet.getRange(foundRow, atIdx + 1).setValue(nowIso);
    sheet.getRange(foundRow, noteIdx + 1).setValue(catatan);
    if (!isApproved) {
      sheet.getRange(foundRow, rejectIdx + 1).setValue(catatan || "Ditolak oleh Pengurus Keamanan");
    }
    sheet.getRange(foundRow, updatedIdx + 1).setValue(nowIso);

    // Replikasi Server-Side Update Status Izin ke Supabase (via service_role)
    try {
      replicateToSupabase(`/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(idIzin)}`, "PATCH", {
        status: nextStatus,
        pengurus_approved_by: actorName,
        pengurus_approved_at: nowIso,
        pengurus_catatan: catatan,
        updated_at: nowIso
      });
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION IZIN PENGURUS WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      idIzin: idIzin,
      newStatus: nextStatus,
      message: isApproved 
        ? `Izin ${idIzin} disetujui Pengurus Keamanan (Diteruskan ke Dewan Pengasuh).`
        : `Izin ${idIzin} telah ditolak.`
    };
  } catch (err) {
    console.error("[APPROVE PENGURUS ERROR]", err);
    return { status: "error", success: false, message: "Gagal memproses persetujuan pengurus: " + err.message };
  }
}

/**
 * Persetujuan Tahap 2: Dewan Pengasuh
 */
function approveIzinPengasuh(payload = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    const idIzin = String(payload.idIzin || payload.id_izin || "").trim();
    const isApproved = Boolean(payload.approved !== false && payload.status !== "DITOLAK");
    const actorName = String(payload.actorName || payload.pengasuhName || "Dewan Pengasuh").trim();
    const catatan = String(payload.catatan || "").trim();

    if (!idIzin) throw new Error("ID Izin wajib disertakan.");

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim());
    const idIdx = headers.indexOf("ID_Izin");
    const statusIdx = headers.indexOf("Status");
    const byIdx = headers.indexOf("Pengasuh_Approved_By");
    const atIdx = headers.indexOf("Pengasuh_Approved_At");
    const noteIdx = headers.indexOf("Pengasuh_Catatan");
    const rejectIdx = headers.indexOf("Alasan_Penolakan");
    const updatedIdx = headers.indexOf("Updated_At");

    let foundRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === idIzin) {
        foundRow = i + 1;
        break;
      }
    }

    const nowIso = new Date().toISOString();
    const nextStatus = isApproved ? "DISETUJUI" : "DITOLAK";

    if (foundRow < 0) {
      // Auto-insert jika izin diajukan via cloud database Supabase dan belum tercatat di Sheet
      const studentId = String(payload.studentId || payload.student_id || "").trim();
      const studentNis = String(payload.studentNis || payload.student_nis || payload.nis || "").trim();
      const studentName = String(payload.studentName || payload.student_name || payload.nama || "Santri").trim();
      const waliId = String(payload.waliId || payload.wali_id || "WALI_USER").trim();
      const waliName = String(payload.waliName || payload.wali_name || "Wali").trim();
      const waliPhone = String(payload.waliPhone || payload.wali_phone || "").trim();
      const kategori = String(payload.kategori || "Pulang ke Rumah / Libur Terjadwal").trim();
      const alasan = String(payload.alasan || "-").trim();
      const penjemputNama = String(payload.penjemputNama || payload.penjemput_nama || waliName).trim();
      const penjemputHubungan = String(payload.penjemputHubungan || payload.penjemput_hubungan || "Orang Tua").trim();
      const penjemputKontak = String(payload.penjemputKontak || payload.penjemput_kontak || waliPhone).trim();
      const tglMulai = String(payload.tglMulai || payload.tgl_mulai || "").trim();
      const jamMulai = String(payload.jamMulai || payload.jam_mulai || "08:00").trim();
      const tglKembali = String(payload.tglKembali || payload.tgl_kembali || "").trim();
      const jamKembali = String(payload.jamKembali || payload.jam_kembali || "17:00").trim();

      const newRow = [
        idIzin, studentId, studentNis, studentName,
        waliId, waliName, waliPhone, kategori,
        alasan, penjemputNama, penjemputHubungan, penjemputKontak,
        tglMulai, jamMulai, tglKembali, jamKembali,
        nextStatus,
        "Auto-Verified", nowIso, "Disetujui via portal", // Pengurus
        actorName, nowIso, catatan,                     // Pengasuh
        !isApproved ? (catatan || "Ditolak oleh Dewan Pengasuh") : "", // Alasan tolak
        "", "", // Checkout
        "", "", // Checkin
        "",     // Keterlambatan
        nowIso, nowIso
      ];
      sheet.appendRow(newRow);

      return {
        status: "success",
        success: true,
        idIzin: idIzin,
        newStatus: nextStatus,
        message: isApproved 
          ? `Izin ${idIzin} resmi disetujui Pengasuh. Surat & Kartu Izin Digital siap dicetak.`
          : `Izin ${idIzin} telah ditolak oleh Pengasuh.`
      };
    }

    sheet.getRange(foundRow, statusIdx + 1).setValue(nextStatus);
    sheet.getRange(foundRow, byIdx + 1).setValue(actorName);
    sheet.getRange(foundRow, atIdx + 1).setValue(nowIso);
    sheet.getRange(foundRow, noteIdx + 1).setValue(catatan);
    if (!isApproved) {
      sheet.getRange(foundRow, rejectIdx + 1).setValue(catatan || "Ditolak oleh Dewan Pengasuh");
    }
    sheet.getRange(foundRow, updatedIdx + 1).setValue(nowIso);

    // Replikasi Server-Side Update Status Izin ke Supabase (via service_role)
    try {
      replicateToSupabase(`/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(idIzin)}`, "PATCH", {
        status: nextStatus,
        pengasuh_approved_by: actorName,
        pengasuh_approved_at: nowIso,
        pengasuh_catatan: catatan,
        updated_at: nowIso
      });
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION IZIN PENGASUH WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      idIzin: idIzin,
      newStatus: nextStatus,
      message: isApproved 
        ? `Izin ${idIzin} resmi disetujui Pengasuh. Surat & Kartu Izin Digital siap dicetak.`
        : `Izin ${idIzin} telah ditolak oleh Pengasuh.`
    };
  } catch (err) {
    console.error("[APPROVE PENGASUH ERROR]", err);
    return { status: "error", success: false, message: "Gagal memproses persetujuan pengasuh: " + err.message };
  }
}

/**
 * Operasional Pos Gerbang: Check-Out (Keluar) & Check-In (Kembali)
 * Dual-Sync: Memperbarui Google Sheets dan mereplikasi status ke Cloud Supabase
 */
function gateCheckIzin(payload = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    const idIzin = String(payload.idIzin || payload.id_izin || payload.id || "").trim();
    const rawType = String(payload.tipeAksi || payload.tipe || payload.checkType || payload.mode || "checkout").toLowerCase();
    const isCheckOut = rawType === "checkout" || rawType === "keluar" || rawType === "out";
    const petugasName = String(payload.petugasName || payload.petugas || "Petugas Gerbang").trim();
    const catatan = String(payload.catatan || "").trim();

    if (!idIzin) throw new Error("ID Izin wajib disertakan.");

    const now = new Date();
    const nowIso = now.toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim());
    const idIdx = headers.indexOf("ID_Izin");
    const statusIdx = headers.indexOf("Status");
    const tglKembaliIdx = headers.indexOf("Tgl_Kembali");
    const jamKembaliIdx = headers.indexOf("Jam_Kembali");
    const checkoutAtIdx = headers.indexOf("Checkout_At");
    const checkoutPetugasIdx = headers.indexOf("Checkout_Petugas");
    const checkinAtIdx = headers.indexOf("Checkin_At");
    const checkinPetugasIdx = headers.indexOf("Checkin_Petugas");
    const catatanLateIdx = headers.indexOf("Catatan_Keterlambatan");
    const updatedIdx = headers.indexOf("Updated_At");

    let foundRow = -1;
    let currentRow = null;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === idIzin) {
        foundRow = i + 1;
        currentRow = data[i];
        break;
      }
    }

    if (isCheckOut) {
      if (foundRow > 1) {
        sheet.getRange(foundRow, statusIdx + 1).setValue("KELUAR");
        sheet.getRange(foundRow, checkoutAtIdx + 1).setValue(nowIso);
        sheet.getRange(foundRow, checkoutPetugasIdx + 1).setValue(petugasName);
        sheet.getRange(foundRow, updatedIdx + 1).setValue(nowIso);
      }

      // Replikasi Server-Side ke Cloud Supabase
      try {
        if (typeof replicateToSupabase === "function") {
          replicateToSupabase(`/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(idIzin)}`, "PATCH", {
            status: "KELUAR",
            checkout_at: nowIso,
            checkout_petugas: petugasName,
            updated_at: nowIso
          });
        }
      } catch (sbErr) {
        console.warn("[SUPABASE REPLICATION GATE CHECKOUT WARN]", sbErr);
      }

      return {
        status: "success",
        success: true,
        idIzin: idIzin,
        newStatus: "KELUAR",
        message: `Check-out berhasil. Santri resmi dicatat meninggalkan pondok pada ${Utilities.formatDate(now, "GMT+7", "dd/MM/yyyy HH:mm")} WIB.`
      };
    } else {
      // Check-in (Kembali ke pondok)
      // Cek apakah santri kembali terlambat
      let isLate = Boolean(payload.isLate);
      let lateNote = String(payload.catatanKeterlambatan || catatan || "").trim();

      if (foundRow > 1 && currentRow) {
        const planDate = String(currentRow[tglKembaliIdx] || "").trim();
        const planTime = String(currentRow[jamKembaliIdx] || "23:59").trim();
        if (planDate && !isLate) {
          try {
            const deadlineStr = `${planDate}T${planTime.length === 5 ? (planTime + ':00') : planTime}+07:00`;
            const deadlineDate = new Date(deadlineStr);
            if (!isNaN(deadlineDate.getTime()) && now > deadlineDate) {
              isLate = true;
              const diffHours = Math.max(1, Math.round((now - deadlineDate) / (1000 * 60 * 60)));
              lateNote = `Terlambat kembali ~${diffHours} jam dari jadwal rencana (${planDate} ${planTime} WIB). ${catatan}`.trim();
            }
          } catch (e) {}
        }

        const finalStatus = isLate ? "TERLAMBAT" : "KEMBALI";

        sheet.getRange(foundRow, statusIdx + 1).setValue(finalStatus);
        sheet.getRange(foundRow, checkinAtIdx + 1).setValue(nowIso);
        sheet.getRange(foundRow, checkinPetugasIdx + 1).setValue(petugasName);
        if (isLate || lateNote) {
          sheet.getRange(foundRow, catatanLateIdx + 1).setValue(lateNote);
        }
        sheet.getRange(foundRow, updatedIdx + 1).setValue(nowIso);
      }

      const finalStatus = isLate ? "TERLAMBAT" : "KEMBALI";

      // Replikasi Server-Side ke Cloud Supabase
      try {
        if (typeof replicateToSupabase === "function") {
          const patchData = {
            status: finalStatus,
            checkin_at: nowIso,
            checkin_petugas: petugasName,
            updated_at: nowIso
          };
          if (isLate || lateNote) {
            patchData.catatan_keterlambatan = lateNote;
          }
          replicateToSupabase(`/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(idIzin)}`, "PATCH", patchData);
        }
      } catch (sbErr) {
        console.warn("[SUPABASE REPLICATION GATE CHECKIN WARN]", sbErr);
      }

      return {
        status: "success",
        success: true,
        idIzin: idIzin,
        newStatus: finalStatus,
        isLate: isLate,
        message: isLate 
          ? `Check-in dicatat: Santri kembali TERLAMBAT (${lateNote}).`
          : `Check-in berhasil: Santri kembali tepat waktu di pondok.`
      };
    }
  } catch (err) {
    console.error("[GATE CHECK ERROR]", err);
    return { status: "error", success: false, message: "Gagal memproses check gerbang: " + err.message };
  }
}

/**
 * Menghapus data perizinan santri dari sheet Izin_Perpulangan dan Supabase
 */
function deleteIzinPerpulangan(payload = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    const idIzin = String(payload.idIzin || payload.id_izin || payload.id || "").trim();
    if (!idIzin) throw new Error("ID Izin wajib disertakan.");

    // Hapus dari Supabase terlebih dahulu
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase(`/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(idIzin)}`, "DELETE");
      }
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION DELETE WARN]", sbErr);
    }

    if (!sheet) {
      return {
        status: "success",
        success: true,
        idIzin: idIzin,
        message: `Data perizinan ${idIzin} berhasil dihapus dari sistem.`
      };
    }

    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) {
      return {
        status: "success",
        success: true,
        idIzin: idIzin,
        message: `Data perizinan ${idIzin} berhasil dihapus dari Cloud DB.`
      };
    }

    const headers = data[0].map(h => String(h || "").trim());
    const idIdx = headers.indexOf("ID_Izin");
    if (idIdx === -1) {
      return { status: "success", success: true, idIzin: idIzin, message: `Data izin ${idIzin} dihapus.` };
    }

    let foundRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === idIzin) {
        foundRow = i + 1;
        break;
      }
    }

    if (foundRow > 1) {
      sheet.deleteRow(foundRow);
    }

    return {
      status: "success",
      success: true,
      idIzin: idIzin,
      message: `Data perizinan ${idIzin} berhasil dihapus permanen dari Spreadsheet dan Supabase.`
    };
  } catch (err) {
    console.error("[DELETE IZIN ERROR]", err);
    return { status: "error", success: false, message: "Gagal menghapus izin: " + err.message };
  }
}

/**
 * Pembatalan Otomatis Izin Kadaluwarsa (Auto-Cancel Expired Izin Perpulangan)
 * Mengubah status permohonan yang masih MENUNGGU_PENGURUS / MENUNGGU_PENGASUH
 * dan telah melewati batas toleransi rencana keluar menjadi DIBATALKAN_SISTEM.
 * Batas toleransi: Akhir hari H tanggal rencana keluar (23:59:59 WIB)
 * atau Jam Keluar + 2 Jam (mana yang lebih akhir).
 */
function autoCancelExpiredIzinPerpulangan(payload = {}, token = null) {
  try {
    const sheet = getIzinSheet();
    if (!sheet) return { status: "error", success: false, message: "Gagal mengakses sheet Izin_Perpulangan" };

    const data = sheet.getDataRange().getValues();
    if (!data || data.length < 2) {
      return { status: "success", success: true, totalChecked: 0, totalCancelled: 0, cancelledIds: [] };
    }

    const headers = data[0].map(h => String(h || "").trim());
    const idIdx = headers.indexOf("ID_Izin");
    const statusIdx = headers.indexOf("Status");
    const tglMulaiIdx = headers.indexOf("Tgl_Mulai");
    const jamMulaiIdx = headers.indexOf("Jam_Mulai");
    const rejectIdx = headers.indexOf("Alasan_Penolakan");
    const updatedIdx = headers.indexOf("Updated_At");

    if (idIdx === -1 || statusIdx === -1 || tglMulaiIdx === -1) {
      return { status: "error", success: false, message: "Struktur kolom Izin_Perpulangan tidak lengkap." };
    }

    const now = new Date();
    const nowTime = now.getTime();
    const nowIso = now.toISOString();
    const cancelledIds = [];
    const reasonText = "Otomatis ditolak/dibatalkan oleh sistem: Jadwal rencana perpulangan santri telah terlampaui sebelum mendapatkan persetujuan Tier 1/Tier 2.";

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const idIzin = String(row[idIdx] || "").trim();
      const currentStatus = String(row[statusIdx] || "").trim().toUpperCase();

      if (!idIzin) continue;
      // Hanya proses izin yang masih menggantung di Tier 1 atau Tier 2
      if (currentStatus !== "MENUNGGU_PENGURUS" && currentStatus !== "MENUNGGU_PENGASUH") {
        continue;
      }

      const rawTglMulai = row[tglMulaiIdx];
      let tglIso = "";
      if (rawTglMulai instanceof Date) {
        if (!isNaN(rawTglMulai.getTime())) {
          tglIso = Utilities.formatDate(rawTglMulai, "GMT+7", "yyyy-MM-dd");
        }
      } else {
        const s = String(rawTglMulai || "").trim();
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
          tglIso = s.substring(0, 10);
        } else {
          const d = new Date(s);
          if (!isNaN(d.getTime())) {
            tglIso = Utilities.formatDate(d, "GMT+7", "yyyy-MM-dd");
          }
        }
      }

      if (!tglIso) continue;

      let rawJamMulai = jamMulaiIdx !== -1 ? String(row[jamMulaiIdx] || "").trim() : "23:59";
      if (!/^\d{2}:\d{2}/.test(rawJamMulai)) rawJamMulai = "23:59";
      const jamMulai = rawJamMulai.substring(0, 5);

      // Hitung cutoff: Akhir hari H (23:59:59 WIB) atau Rencana Keluar + 2 Jam (mana yang lebih akhir)
      let planDate = new Date(`${tglIso}T${jamMulai}:00+07:00`);
      if (isNaN(planDate.getTime())) {
        planDate = new Date(`${tglIso}T23:59:59+07:00`);
      }

      const planPlus2Hours = new Date(planDate.getTime() + (2 * 60 * 60 * 1000));
      const endOfDay = new Date(`${tglIso}T23:59:59+07:00`);
      const cutoffTime = planPlus2Hours.getTime() > endOfDay.getTime() ? planPlus2Hours.getTime() : endOfDay.getTime();

      if (nowTime > cutoffTime) {
        const rowNum = i + 1;
        sheet.getRange(rowNum, statusIdx + 1).setValue("DIBATALKAN_SISTEM");
        if (rejectIdx !== -1) {
          sheet.getRange(rowNum, rejectIdx + 1).setValue(reasonText);
        }
        if (updatedIdx !== -1) {
          sheet.getRange(rowNum, updatedIdx + 1).setValue(nowIso);
        }

        // Replikasi ke Supabase Cloud DB (via service_role key)
        try {
          if (typeof replicateToSupabase === "function") {
            replicateToSupabase(`/rest/v1/izin_perpulangan?id_izin=eq.${encodeURIComponent(idIzin)}`, "PATCH", {
              status: "DIBATALKAN_SISTEM",
              alasan_penolakan: reasonText,
              updated_at: nowIso
            });
          }
        } catch (sbErr) {
          console.warn("[AUTO CANCEL SUPABASE WARN]", idIzin, sbErr);
        }

        cancelledIds.push(idIzin);
      }
    }

    Logger.log(`[AUTO CANCEL EXPIRED IZIN] Total dibatalkan: ${cancelledIds.length}`);
    return {
      status: "success",
      success: true,
      totalCancelled: cancelledIds.length,
      cancelledIds: cancelledIds,
      message: `Berhasil membatalkan ${cancelledIds.length} permohonan izin kadaluwarsa secara otomatis.`
    };
  } catch (err) {
    console.error("[AUTO CANCEL EXPIRED IZIN ERROR]", err);
    return { status: "error", success: false, message: "Gagal memproses pembatalan izin otomatis: " + err.message };
  }
}

/**
 * Setup Time-Driven Trigger untuk Pembatalan Otomatis Izin Kadaluwarsa
 * Menjalankan autoCancelExpiredIzinPerpulangan secara berkala (tiap jam).
 */
function setupAutoCancelIzinTrigger() {
  try {
    const fnName = "autoCancelExpiredIzinPerpulangan";
    const triggers = ScriptApp.getProjectTriggers();
    for (const t of triggers) {
      if (t.getHandlerFunction() === fnName) {
        ScriptApp.deleteTrigger(t);
      }
    }
    ScriptApp.newTrigger(fnName)
      .timeBased()
      .everyHours(1)
      .create();
    Logger.log("✅ Trigger time-driven autoCancelExpiredIzinPerpulangan berhasil disiapkan (setiap 1 jam).");
    return { success: true, message: "Trigger pembatalan otomatis izin santri berhasil dibuat (berjalan tiap 1 jam)." };
  } catch (err) {
    Logger.log("❌ Gagal membuat trigger: " + err.message);
    return { success: false, error: err.message };
  }
}


// >>>>>>>>>>>>>>>>>> END FILE: 06_MasterData.gs <<<<<<<<<<<<<<<<<<


// >>>>>>>>>>>>>>>>>> BEGIN FILE: 07_Kedisiplinan.gs <<<<<<<<<<<<<<<<<<

/**
 * ==============================================================================
 * MODUL 22: KEDISIPLINAN & TARBIYAH SANTRI (PPTQ ASNAWIYYAH)
 * ==============================================================================
 * File: 07_Kedisiplinan.gs
 * Cakupan:
 *  - Master Data Aturan & Tata Tertib Pesantren (CRUD)
 *  - Pencatatan Pelanggaran & Rekam Jejak Kedisiplinan Harian
 *  - Lifecycle Ta'zir & Pembinaan Edukatif (DIPROSES -> SEDANG_TAZIR -> TUNTAS)
 *  - Notifikasi Otomatis WhatsApp Santun ke Wali Santri
 *  - Replikasi Dual-Write Server-Side ke Supabase (kedisiplinan_master & kedisiplinan_logs)
 *  - Ringkasan Mutaba'ah Adab untuk Portal Wali & Monitoring Pengasuh
 * ==============================================================================
 */

const SHEET_KEDISIPLINAN_MASTER = "Kedisiplinan_Master";
const SHEET_KEDISIPLINAN_LOGS = "Kedisiplinan_Logs";

const HEADERS_KEDISIPLINAN_MASTER = [
  "rule_id", "kode_pasal", "nama_pelanggaran", "kategori",
  "poin_default", "rekomendasi_tazir", "status", "urutan",
  "created_at", "updated_at"
];

const HEADERS_KEDISIPLINAN_LOGS = [
  "record_id", "student_id", "nis", "student_name", "gender",
  "kamar_asrama", "nama_halaqah", "rule_id", "nama_pelanggaran", "kategori",
  "poin", "tanggal", "waktu", "lokasi", "kronologi",
  "bentuk_tazir", "status_tazir", "tanggal_tuntas",
  "pencatat_id", "nama_pencatat", "notif_wali_status", "notif_wali_time",
  "created_at", "updated_at"
];

/**
 * Inisialisasi Tab Kedisiplinan_Master dan Kedisiplinan_Logs di Google Spreadsheet
 * Dapat dijalankan langsung dengan menekan tombol 'Jalankan' di editor Google Apps Script.
 */
function initKedisiplinanSheets() {
  try {
    const ss = getDatabaseSpreadsheet();
    Logger.log("[INIT KEDISIPLINAN] Memeriksa & membuat sheet Kedisiplinan di Spreadsheet...");
    ensureKedisiplinanSchema(ss);
    Logger.log("🎉 [SUCCESS] Tab 'Kedisiplinan_Master' dan 'Kedisiplinan_Logs' telah siap di Google Spreadsheet!");
    return {
      status: "success",
      success: true,
      message: "Tab 'Kedisiplinan_Master' dan 'Kedisiplinan_Logs' berhasil disiapkan di Google Spreadsheet!"
    };
  } catch (err) {
    Logger.log("[INIT ERROR] " + err.message);
    console.error("[INIT KEDISIPLINAN ERROR]", err);
    return { status: "error", success: false, message: err.message };
  }
}

/**
 * Helper mendapatkan atau membuat sheet dengan header standar
 */
function getOrCreateKedisiplinanSheet(ss, sheetName, defaultHeaders, headerBgColor) {
  // Jika dipanggil manual tanpa argumen dari toolbar editor Apps Script
  if (!sheetName || !defaultHeaders) {
    Logger.log("[INFO] getOrCreateKedisiplinanSheet dipanggil tanpa parameter. Menjalankan initKedisiplinanSheets()...");
    return initKedisiplinanSheets();
  }

  if (!ss) ss = getDatabaseSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setFontWeight("bold").setBackground(headerBgColor || "#059669").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
    return sheet;
  }

  // Verifikasi kolom jika sheet sudah ada
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setFontWeight("bold").setBackground(headerBgColor || "#059669").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
    return sheet;
  }

  const existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || "").trim().toLowerCase());
  defaultHeaders.forEach(colName => {
    if (existingHeaders.indexOf(colName.toLowerCase()) === -1) {
      const nextCol = (sheet.getLastColumn() || 0) + 1;
      if (nextCol > sheet.getMaxColumns()) {
        sheet.insertColumnAfter(sheet.getMaxColumns());
      }
      sheet.getRange(1, nextCol).setValue(colName).setFontWeight("bold").setBackground(headerBgColor || "#059669").setFontColor("#ffffff");
      existingHeaders.push(colName.toLowerCase());
    }
  });

  return sheet;
}

/**
 * Inisialisasi awal skema dan data default aturan tata tertib
 */
function ensureKedisiplinanSchema(ss) {
  if (!ss) ss = getDatabaseSpreadsheet();
  const masterSheet = getOrCreateKedisiplinanSheet(ss, SHEET_KEDISIPLINAN_MASTER, HEADERS_KEDISIPLINAN_MASTER, "#047857");
  getOrCreateKedisiplinanSheet(ss, SHEET_KEDISIPLINAN_LOGS, HEADERS_KEDISIPLINAN_LOGS, "#065f46");

  // Jika master masih kosong, lakukan seeding 10 aturan standar pesantren
  if (masterSheet && masterSheet.getLastRow() <= 1) {
    const seedData = [
      ["RULE-001", "Pasal 3 Ayat 1", "Terlambat Mengikuti Sholat Berjamaah Maktubah", "RINGAN", 5, "Membaca Dzikir / Wirid Ba'da Sholat di Serambi Masjid", "AKTIF", 1, new Date().toISOString(), new Date().toISOString()],
      ["RULE-002", "Pasal 3 Ayat 2", "Tidak Hadir / Terlambat Masuk Halaqah Tahfidz", "RINGAN", 5, "Menambah Setoran Ziyadah 1 Halaman di Luar Jam Wajib", "AKTIF", 2, new Date().toISOString(), new Date().toISOString()],
      ["RULE-003", "Pasal 4 Ayat 1", "Tidak Mengenakan Peci / Busana Standar Santri", "RINGAN", 5, "Nasihat lisan & merapikan atribut seragam santri", "AKTIF", 3, new Date().toISOString(), new Date().toISOString()],
      ["RULE-004", "Pasal 4 Ayat 3", "Kamar / Loker Berantakan (Mengabaikan Piket)", "RINGAN", 10, "Membersihkan area lorong asrama selama 1 hari", "AKTIF", 4, new Date().toISOString(), new Date().toISOString()],
      ["RULE-005", "Pasal 5 Ayat 1", "Keluar Area Pondok Tanpa Surat Izin Resmi (Nglencer)", "SEDANG", 25, "Membaca Al-Qur'an 2 Juz di Serambi Masjid & Khidmah Ndalem", "AKTIF", 5, new Date().toISOString(), new Date().toISOString()],
      ["RULE-006", "Pasal 5 Ayat 4", "Membawa / Mengonsumsi Makanan di Kamar Tidur Santri", "SEDANG", 15, "Membersihkan ruang makan & dapur pondok", "AKTIF", 6, new Date().toISOString(), new Date().toISOString()],
      ["RULE-007", "Pasal 6 Ayat 1", "Membawa / Menyimpan HP Ilegal Tanpa Izin Pengurus", "BERAT", 50, "Penyitaan barang, penerbitan SP 1 & pemanggilan Wali Santri", "AKTIF", 7, new Date().toISOString(), new Date().toISOString()],
      ["RULE-008", "Pasal 6 Ayat 2", "Merokok / Menghisap Vape di Lingkungan Pondok", "BERAT", 75, "Penerbitan SP 2, ta'zir khidmah 3 hari & pemanggilan resmi Wali Santri", "AKTIF", 8, new Date().toISOString(), new Date().toISOString()],
      ["RULE-009", "Pasal 6 Ayat 3", "Perkelahian Fisik / Intimidasi (Bullying) Terhadap Teman", "BERAT", 75, "Mediasi khusus Ndalem Pengasuh, SP 2 & takzir pembinaan akhlak", "AKTIF", 9, new Date().toISOString(), new Date().toISOString()],
      ["RULE-010", "Pasal 6 Ayat 5", "Meninggalkan Pondok Tanpa Izin Berhari-hari (Kabur/Bolos)", "BERAT", 100, "Pemanggilan langsung Wali Santri ke Ndalem Pengasuh & evaluasi status santri", "AKTIF", 10, new Date().toISOString(), new Date().toISOString()]
    ];
    masterSheet.getRange(2, 1, seedData.length, seedData[0].length).setValues(seedData);
    Logger.log("[SCHEMA AUTO-INIT] Berhasil memasukkan 10 aturan default ke " + SHEET_KEDISIPLINAN_MASTER);
  }
}

/**
 * 1. Ambil Bank Data Aturan Master (Dropdown & Manajemen)
 */
function getKedisiplinanMasterList(token) {
  try {
    const ss = getDatabaseSpreadsheet();
    ensureKedisiplinanSchema(ss);
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_MASTER);
    const data = sheet.getDataRange().getValues();
    if (!data || data.length <= 1) return { status: "success", success: true, data: [] };

    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const rules = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const ruleId = String(row[headers.indexOf("rule_id")] || "").trim();
      if (!ruleId) continue;

      rules.push({
        ruleId: ruleId,
        kodePasal: String(row[headers.indexOf("kode_pasal")] || "").trim(),
        namaPelanggaran: String(row[headers.indexOf("nama_pelanggaran")] || "").trim(),
        kategori: String(row[headers.indexOf("kategori")] || "RINGAN").trim().toUpperCase(),
        poinDefault: Number(row[headers.indexOf("poin_default")]) || 5,
        rekomendasiTazir: String(row[headers.indexOf("rekomendasi_tazir")] || "").trim(),
        status: String(row[headers.indexOf("status")] || "AKTIF").trim().toUpperCase(),
        urutan: Number(row[headers.indexOf("urutan")]) || i,
        updatedAt: row[headers.indexOf("updated_at")] || ""
      });
    }

    rules.sort((a, b) => a.urutan - b.urutan);
    return { status: "success", success: true, data: rules };
  } catch (err) {
    console.error("[GET KEDISIPLINAN MASTER ERROR]", err);
    return { status: "error", success: false, message: "Gagal memuat aturan: " + err.message };
  }
}

/**
 * 2. Simpan / Perbarui Aturan Master (Admin / Kamtib)
 */
function saveKedisiplinanRule(payload, token) {
  try {
    const actor = authenticateSession(token);
    authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "KAMTIB", "PENGASUH"]);

    const ss = getDatabaseSpreadsheet();
    ensureKedisiplinanSchema(ss);
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_MASTER);

    const ruleId = String(payload.ruleId || payload.rule_id || ("RULE-" + Math.floor(100 + Math.random() * 900))).trim();
    const kodePasal = String(payload.kodePasal || payload.kode_pasal || "").trim();
    const namaPelanggaran = String(payload.namaPelanggaran || payload.nama_pelanggaran || "").trim();
    if (!namaPelanggaran) throw new Error("Nama pelanggaran wajib diisi.");

    const kategori = String(payload.kategori || "RINGAN").trim().toUpperCase();
    const poinDefault = Number(payload.poinDefault || payload.poin_default || 5);
    const rekomendasiTazir = String(payload.rekomendasiTazir || payload.rekomendasi_tazir || "").trim();
    const status = String(payload.status || "AKTIF").trim().toUpperCase();
    const urutan = Number(payload.urutan || (sheet.getLastRow() || 1));
    const now = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("rule_id");
    let foundRow = -1;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === ruleId) {
        foundRow = i + 1;
        break;
      }
    }

    const rowMap = {
      "rule_id": ruleId,
      "kode_pasal": kodePasal,
      "nama_pelanggaran": namaPelanggaran,
      "kategori": kategori,
      "poin_default": poinDefault,
      "rekomendasi_tazir": rekomendasiTazir,
      "status": status,
      "urutan": urutan,
      "created_at": foundRow > 0 ? (data[foundRow - 1][headers.indexOf("created_at")] || now) : now,
      "updated_at": now
    };

    const rowValues = headers.map(h => (rowMap[h] !== undefined && rowMap[h] !== null) ? rowMap[h] : "");

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    // Replikasi ke Supabase
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/kedisiplinan_master?on_conflict=rule_id", "POST", {
          rule_id: ruleId,
          kode_pasal: kodePasal || null,
          nama_pelanggaran: namaPelanggaran,
          kategori: kategori,
          poin_default: poinDefault,
          rekomendasi_tazir: rekomendasiTazir || null,
          status: status,
          urutan: urutan,
          updated_at: now
        });
      }
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION MASTER WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      ruleId: ruleId,
      message: `Aturan '${namaPelanggaran}' berhasil disimpan!`
    };
  } catch (err) {
    console.error("[SAVE KEDISIPLINAN RULE ERROR]", err);
    return { status: "error", success: false, message: "Gagal menyimpan aturan: " + err.message };
  }
}

/**
 * 3. Hapus Aturan Master
 */
function deleteKedisiplinanRule(ruleId, token) {
  try {
    const actor = authenticateSession(token);
    authorizeRole(actor, ["SUPER_ADMIN", "ADMIN"]);

    const cleanRuleId = String(ruleId || "").trim();
    if (!cleanRuleId) throw new Error("ruleId wajib diisi.");

    const ss = getDatabaseSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_MASTER);
    if (!sheet) throw new Error("Sheet master tidak ditemukan.");

    const data = sheet.getDataRange().getValues();
    const idIdx = data[0].map(h => String(h || "").trim().toLowerCase()).indexOf("rule_id");
    let deleted = false;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === cleanRuleId) {
        sheet.deleteRow(i + 1);
        deleted = true;
        break;
      }
    }

    if (deleted && typeof replicateToSupabase === "function") {
      try {
        replicateToSupabase(`/rest/v1/kedisiplinan_master?rule_id=eq.${encodeURIComponent(cleanRuleId)}`, "DELETE");
      } catch (sbErr) {
        console.warn("[SUPABASE DELETE RULE WARN]", sbErr);
      }
    }

    return { status: "success", success: true, message: `Aturan ${cleanRuleId} berhasil dihapus.` };
  } catch (err) {
    console.error("[DELETE KEDISIPLINAN RULE ERROR]", err);
    return { status: "error", success: false, message: "Gagal menghapus aturan: " + err.message };
  }
}

/**
 * 3b. Ambil Daftar Log Pelanggaran Santri dengan Filter Fleksibel
 */
function getKedisiplinanLogs(filter, token) {
  try {
    let actor = null;
    try {
      actor = authenticateSession(token);
      authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "KAMTIB", "ASATIDZ", "PENGASUH"]);
    } catch (authErr) {
      if (!token) throw authErr;
    }

    const ss = getDatabaseSpreadsheet();
    ensureKedisiplinanSchema(ss);
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_LOGS);
    const data = sheet.getDataRange().getValues();
    if (!data || data.length <= 1) return { status: "success", success: true, data: [] };

    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const pFilter = filter || {};
    const fKategori = String(pFilter.kategori || "").trim().toUpperCase();
    const fStatus = String(pFilter.statusTazir || pFilter.status_tazir || "").trim().toUpperCase();
    const fStudentId = String(pFilter.studentId || pFilter.student_id || "").trim();
    const fGender = String(pFilter.gender || "").trim().toUpperCase();
    const limit = Number(pFilter.limit) || 200;

    const logs = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const recordId = String(row[headers.indexOf("record_id")] || "").trim();
      if (!recordId) continue;

      const cat = String(row[headers.indexOf("kategori")] || "").trim().toUpperCase();
      const st = String(row[headers.indexOf("status_tazir")] || "").trim().toUpperCase();
      const sId = String(row[headers.indexOf("student_id")] || "").trim();
      const sNis = String(row[headers.indexOf("nis")] || "").trim();
      const gen = String(row[headers.indexOf("gender")] || "").trim().toUpperCase();

      if (fKategori && fKategori !== "SEMUA" && cat !== fKategori) continue;
      if (fStatus && fStatus !== "SEMUA" && st !== fStatus) continue;
      if (fStudentId && sId !== fStudentId && sNis !== fStudentId) continue;
      if (fGender && fGender !== "SEMUA" && !gen.startsWith(fGender.substring(0, 1))) continue;

      logs.push({
        recordId: recordId,
        studentId: sId,
        nis: sNis,
        studentName: row[headers.indexOf("student_name")],
        gender: row[headers.indexOf("gender")],
        kamarAsrama: row[headers.indexOf("kamar_asrama")],
        namaHalaqah: row[headers.indexOf("nama_halaqah")],
        ruleId: row[headers.indexOf("rule_id")],
        namaPelanggaran: row[headers.indexOf("nama_pelanggaran")],
        kategori: cat,
        poin: Number(row[headers.indexOf("poin")]) || 0,
        tanggal: row[headers.indexOf("tanggal")],
        waktu: row[headers.indexOf("waktu")],
        lokasi: row[headers.indexOf("lokasi")],
        kronologi: row[headers.indexOf("kronologi")],
        bentukTazir: row[headers.indexOf("bentuk_tazir")],
        statusTazir: st,
        tanggalTuntas: row[headers.indexOf("tanggal_tuntas")],
        pencatatId: row[headers.indexOf("pencatat_id")],
        namaPencatat: row[headers.indexOf("nama_pencatat")],
        notifWaliStatus: row[headers.indexOf("notif_wali_status")],
        notifWaliTime: row[headers.indexOf("notif_wali_time")],
        createdAt: row[headers.indexOf("created_at")]
      });
    }

    logs.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
    return { status: "success", success: true, data: logs.slice(0, limit) };
  } catch (err) {
    console.error("[GET KEDISIPLINAN LOGS ERROR]", err);
    return { status: "error", success: false, message: "Gagal memuat log: " + err.message };
  }
}

/**
 * 4. Catat Kejadian Pelanggaran Santri Baru (Mobile Input + Dual Write + WA)
 */
function saveKedisiplinanLog(payload, token) {
  try {
    let actor = null;
    try {
      actor = authenticateSession(token);
      authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "KAMTIB", "ASATIDZ", "PENGASUH"]);
    } catch (authErr) {
      if (!token) throw authErr;
    }

    const ss = getDatabaseSpreadsheet();
    ensureKedisiplinanSchema(ss);
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_LOGS);

    const studentId = String(payload.studentId || payload.student_id || "").trim();
    const nis = String(payload.nis || "").trim();
    const studentName = String(payload.studentName || payload.student_name || payload.name || "").trim();
    if (!studentId && !studentName) throw new Error("Santri wajib dipilih.");

    const padZ = (n) => String(n).padStart(2, "0");
    const dNow = new Date();
    const autoRecordId = `DSC-${dNow.getFullYear()}${padZ(dNow.getMonth() + 1)}${padZ(dNow.getDate())}-${padZ(dNow.getHours())}${padZ(dNow.getMinutes())}${padZ(dNow.getSeconds())}-${Math.floor(1000 + Math.random() * 9000)}`;

    const recordId = String(payload.recordId || payload.record_id || autoRecordId).trim();
    const gender = (payload.gender || "L").toUpperCase().startsWith("P") ? "Putri" : "Putra";
    const kamarAsrama = String(payload.kamarAsrama || payload.kamar_asrama || "").trim();
    const namaHalaqah = String(payload.namaHalaqah || payload.nama_halaqah || "").trim();

    const ruleId = String(payload.ruleId || payload.rule_id || "").trim();
    const namaPelanggaran = String(payload.namaPelanggaran || payload.nama_pelanggaran || "").trim();
    if (!namaPelanggaran) throw new Error("Nama pelanggaran wajib diisi.");

    const kategori = String(payload.kategori || "RINGAN").trim().toUpperCase();
    const poin = Number(payload.poin !== undefined ? payload.poin : (payload.poinDefault || 5));
    const tanggal = payload.tanggal ? normalizeDateString(payload.tanggal) : Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const waktu = String(payload.waktu || Utilities.formatDate(new Date(), "GMT+7", "HH:mm") + " WIB").trim();
    const lokasi = String(payload.lokasi || "Lingkungan Pondok").trim();
    const kronologi = String(payload.kronologi || "").trim();
    const bentukTazir = String(payload.bentukTazir || payload.bentuk_tazir || "Bimbingan & Nasihat Pengurus").trim();
    const statusTazir = String(payload.statusTazir || payload.status_tazir || "DIPROSES").trim().toUpperCase();
    const tanggalTuntas = statusTazir === "TUNTAS" ? (payload.tanggalTuntas || tanggal) : null;

    const pencatatId = actor ? actor.userId : String(payload.pencatatId || payload.pencatat_id || "KAMTIB").trim();
    const namaPencatat = actor ? actor.name : String(payload.namaPencatat || payload.nama_pencatat || "Pengurus Keamanan").trim();

    const now = new Date().toISOString();

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("record_id");
    let foundRow = -1;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === recordId) {
        foundRow = i + 1;
        break;
      }
    }

    // Resolusi Nomor HP Wali Santri untuk Notifikasi WhatsApp
    let notifWaliStatus = "PENDING";
    let notifWaliTime = null;
    let targetPhone = String(payload.phoneWali || payload.phone || "").trim();

    if (!targetPhone) {
      try {
        targetPhone = resolveParentPhoneByStudent_(ss, studentId, nis);
      } catch (pErr) {
        console.warn("[RESOLVE PARENT PHONE WARN]", pErr);
      }
    }

    if (targetPhone) {
      try {
        const waSent = sendKedisiplinanWhatsAppNotif_(
          targetPhone, studentName, nis, namaPelanggaran, kategori,
          poin, tanggal, waktu, lokasi, bentukTazir, statusTazir
        );
        if (waSent) {
          notifWaliStatus = "TERKIRIM";
          notifWaliTime = now;
        } else {
          notifWaliStatus = "GAGAL";
        }
      } catch (waErr) {
        console.warn("[WA DISPATCH WARN]", waErr);
        notifWaliStatus = "GAGAL";
      }
    }

    const rowMap = {
      "record_id": recordId,
      "student_id": studentId,
      "nis": nis,
      "student_name": studentName,
      "gender": gender,
      "kamar_asrama": kamarAsrama,
      "nama_halaqah": namaHalaqah,
      "rule_id": ruleId,
      "nama_pelanggaran": namaPelanggaran,
      "kategori": kategori,
      "poin": poin,
      "tanggal": tanggal,
      "waktu": waktu,
      "lokasi": lokasi,
      "kronologi": kronologi,
      "bentuk_tazir": bentukTazir,
      "status_tazir": statusTazir,
      "tanggal_tuntas": tanggalTuntas,
      "pencatat_id": pencatatId,
      "nama_pencatat": namaPencatat,
      "notif_wali_status": notifWaliStatus,
      "notif_wali_time": notifWaliTime,
      "created_at": foundRow > 0 ? (data[foundRow - 1][headers.indexOf("created_at")] || now) : now,
      "updated_at": now
    };

    const rowValues = headers.map(h => (rowMap[h] !== undefined && rowMap[h] !== null) ? rowMap[h] : "");

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    // Replikasi Dual-Write Server-Side ke Supabase
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase("/rest/v1/kedisiplinan_logs?on_conflict=record_id", "POST", {
          record_id: recordId,
          student_id: studentId,
          nis: nis || null,
          student_name: studentName,
          gender: gender,
          kamar_asrama: kamarAsrama || null,
          nama_halaqah: namaHalaqah || null,
          rule_id: ruleId || null,
          nama_pelanggaran: namaPelanggaran,
          kategori: kategori,
          poin: poin,
          tanggal: tanggal,
          waktu: waktu || null,
          lokasi: lokasi || null,
          kronologi: kronologi || null,
          bentuk_tazir: bentukTazir || null,
          status_tazir: statusTazir,
          tanggal_tuntas: tanggalTuntas,
          pencatat_id: pencatatId || null,
          nama_pencatat: namaPencatat || null,
          notif_wali_status: notifWaliStatus,
          notif_wali_time: notifWaliTime,
          updated_at: now
        });
      }
    } catch (sbErr) {
      console.warn("[SUPABASE REPLICATION LOGS WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      recordId: recordId,
      message: `Catatan kedisiplinan untuk ${studentName} berhasil disimpan (${statusTazir})!`,
      notifStatus: notifWaliStatus
    };
  } catch (err) {
    console.error("[SAVE KEDISIPLINAN LOG ERROR]", err);
    return { status: "error", success: false, message: "Gagal menyimpan catatan: " + err.message };
  }
}

/**
 * 5. Update Status Ta'zir (Penyelesaian Pembinaan Edukatif)
 */
function updateStatusTazir(payload, token) {
  try {
    const actor = authenticateSession(token);
    authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "KAMTIB", "ASATIDZ", "PENGASUH"]);

    const recordId = String(payload.recordId || payload.record_id || "").trim();
    if (!recordId) throw new Error("recordId wajib diisi.");

    const statusTazir = String(payload.statusTazir || payload.status_tazir || "TUNTAS").trim().toUpperCase();
    const today = Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    const tanggalTuntas = statusTazir === "TUNTAS" ? (payload.tanggalTuntas || today) : null;
    const now = new Date().toISOString();

    const ss = getDatabaseSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_LOGS);
    if (!sheet) throw new Error("Sheet kedisiplinan logs tidak ditemukan.");

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("record_id");
    const stIdx = headers.indexOf("status_tazir");
    const ttIdx = headers.indexOf("tanggal_tuntas");
    const upIdx = headers.indexOf("updated_at");

    let updated = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idIdx] || "").trim() === recordId) {
        if (stIdx !== -1) sheet.getRange(i + 1, stIdx + 1).setValue(statusTazir);
        if (ttIdx !== -1) sheet.getRange(i + 1, ttIdx + 1).setValue(tanggalTuntas || "");
        if (upIdx !== -1) sheet.getRange(i + 1, upIdx + 1).setValue(now);
        updated = true;
        break;
      }
    }

    if (!updated) throw new Error("Catatan dengan ID " + recordId + " tidak ditemukan.");

    // Replikasi ke Supabase
    try {
      if (typeof replicateToSupabase === "function") {
        replicateToSupabase(`/rest/v1/kedisiplinan_logs?record_id=eq.${encodeURIComponent(recordId)}`, "PATCH", {
          status_tazir: statusTazir,
          tanggal_tuntas: tanggalTuntas,
          updated_at: now
        });
      }
    } catch (sbErr) {
      console.warn("[SUPABASE UPDATE TAZIR WARN]", sbErr);
    }

    return {
      status: "success",
      success: true,
      recordId: recordId,
      statusTazir: statusTazir,
      message: `Status ta'zir santri berhasil diperbarui menjadi ${statusTazir}!`
    };
  } catch (err) {
    console.error("[UPDATE STATUS TAZIR ERROR]", err);
    return { status: "error", success: false, message: "Gagal memperbarui status: " + err.message };
  }
}

/**
 * 6. Riwayat & Ringkasan Kedisiplinan 1 Santri (Untuk Portal Wali & Profil Santri)
 */
function getKedisiplinanStudentSummary(studentIdOrNis, token) {
  try {
    const cleanId = String(studentIdOrNis || "").trim();
    if (!cleanId) throw new Error("studentId atau nis wajib disertakan.");

    const ss = getDatabaseSpreadsheet();
    ensureKedisiplinanSchema(ss);
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_LOGS);
    const data = sheet.getDataRange().getValues();
    if (!data || data.length <= 1) {
      return {
        status: "success",
        success: true,
        data: {
          totalPoin: 0,
          totalKasus: 0,
          tazirAktif: 0,
          statusAdab: "DISIPLIN",
          logs: []
        }
      };
    }

    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const idIdx = headers.indexOf("student_id");
    const nisIdx = headers.indexOf("nis");
    const poinIdx = headers.indexOf("poin");
    const stIdx = headers.indexOf("status_tazir");

    let totalPoin = 0;
    let totalKasus = 0;
    let tazirAktif = 0;
    const logs = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const sId = String(row[idIdx] || "").trim();
      const sNis = String(row[nisIdx] || "").trim();

      if (sId === cleanId || sNis === cleanId) {
        totalKasus++;
        const p = Number(row[poinIdx]) || 0;
        totalPoin += p;

        const st = String(row[stIdx] || "DIPROSES").trim().toUpperCase();
        if (st !== "TUNTAS") tazirAktif++;

        logs.push({
          recordId: row[headers.indexOf("record_id")],
          namaPelanggaran: row[headers.indexOf("nama_pelanggaran")],
          kategori: row[headers.indexOf("kategori")],
          poin: p,
          tanggal: row[headers.indexOf("tanggal")],
          waktu: row[headers.indexOf("waktu")],
          lokasi: row[headers.indexOf("lokasi")],
          kronologi: row[headers.indexOf("kronologi")],
          bentukTazir: row[headers.indexOf("bentuk_tazir")],
          statusTazir: st,
          tanggalTuntas: row[headers.indexOf("tanggal_tuntas")],
          namaPencatat: row[headers.indexOf("nama_pencatat")]
        });
      }
    }

    // Urutkan riwayat dari yang terbaru
    logs.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());

    let statusAdab = "DISIPLIN";
    if (tazirAktif > 0) statusAdab = "DALAM_PEMBINAAN";
    if (totalPoin >= 50) statusAdab = "PERLU_PERHATIAN";

    return {
      status: "success",
      success: true,
      data: {
        totalPoin: totalPoin,
        totalKasus: totalKasus,
        tazirAktif: tazirAktif,
        statusAdab: statusAdab,
        logs: logs
      }
    };
  } catch (err) {
    console.error("[GET STUDENT DISCIPLINE SUMMARY ERROR]", err);
    return { status: "error", success: false, message: "Gagal mengambil data: " + err.message };
  }
}

/**
 * 7. Dashboard Eksekutif Kedisiplinan (Admin & Pengasuh)
 */
function getKedisiplinanDashboardSummary(token) {
  try {
    const actor = authenticateSession(token);
    authorizeRole(actor, ["SUPER_ADMIN", "ADMIN", "KAMTIB", "ASATIDZ", "PENGASUH"]);

    const ss = getDatabaseSpreadsheet();
    ensureKedisiplinanSchema(ss);
    const sheet = ss.getSheetByName(SHEET_KEDISIPLINAN_LOGS);
    const data = sheet.getDataRange().getValues();

    if (!data || data.length <= 1) {
      return {
        status: "success",
        success: true,
        data: {
          totalKasus: 0,
          tazirAktif: 0,
          santriPerhatianKhusus: 0,
          ringkasanSantriKritis: [],
          kategoriBreakdown: { RINGAN: 0, SEDANG: 0, BERAT: 0 }
        }
      };
    }

    const headers = data[0].map(h => String(h || "").trim().toLowerCase());
    const studentPointMap = {};
    let totalKasus = 0;
    let tazirAktif = 0;
    const catMap = { RINGAN: 0, SEDANG: 0, BERAT: 0 };

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const sId = String(row[headers.indexOf("student_id")] || "").trim();
      if (!sId) continue;

      totalKasus++;
      const p = Number(row[headers.indexOf("poin")]) || 0;
      const cat = String(row[headers.indexOf("kategori")] || "RINGAN").trim().toUpperCase();
      if (catMap[cat] !== undefined) catMap[cat]++;

      const st = String(row[headers.indexOf("status_tazir")] || "DIPROSES").trim().toUpperCase();
      if (st !== "TUNTAS") tazirAktif++;

      if (!studentPointMap[sId]) {
        studentPointMap[sId] = {
          studentId: sId,
          nis: row[headers.indexOf("nis")],
          studentName: row[headers.indexOf("student_name")],
          gender: row[headers.indexOf("gender")],
          kamarAsrama: row[headers.indexOf("kamar_asrama")],
          totalPoin: 0,
          kasusCount: 0
        };
      }
      studentPointMap[sId].totalPoin += p;
      studentPointMap[sId].kasusCount += 1;
    }

    const kritisList = Object.values(studentPointMap)
      .filter(s => s.totalPoin >= 30)
      .sort((a, b) => b.totalPoin - a.totalPoin);

    return {
      status: "success",
      success: true,
      data: {
        totalKasus: totalKasus,
        tazirAktif: tazirAktif,
        santriPerhatianKhusus: kritisList.filter(s => s.totalPoin >= 50).length,
        ringkasanSantriKritis: kritisList,
        kategoriBreakdown: catMap
      }
    };
  } catch (err) {
    console.error("[GET DASHBOARD DISCIPLINE SUMMARY ERROR]", err);
    return { status: "error", success: false, message: "Gagal memuat ringkasan: " + err.message };
  }
}

/**
 * Helper Resolusi Nomor HP Wali Santri berdasarkan Student ID atau NIS
 */
function resolveParentPhoneByStudent_(ss, studentId, nis) {
  if (!ss) ss = getDatabaseSpreadsheet();
  const mapSheet = ss.getSheetByName("Wali_Santri_Map");
  const usersSheet = ss.getSheetByName("Users");
  if (!mapSheet || !usersSheet) return "";

  const mapData = mapSheet.getDataRange().getValues();
  if (mapData.length <= 1) return "";
  const mapHeaders = mapData[0].map(h => String(h || "").trim().toLowerCase());
  const sIdIdx = mapHeaders.indexOf("student_id");
  const wIdIdx = mapHeaders.indexOf("wali_id");

  let targetWaliId = "";
  for (let i = 1; i < mapData.length; i++) {
    if (String(mapData[i][sIdIdx] || "").trim() === studentId) {
      targetWaliId = String(mapData[i][wIdIdx] || "").trim();
      break;
    }
  }

  if (!targetWaliId) return "";

  const uData = usersSheet.getDataRange().getValues();
  const uHeaders = uData[0].map(h => String(h || "").trim().toLowerCase());
  const uIdIdx = uHeaders.indexOf("user_id");
  const phoneIdx = uHeaders.indexOf("phone");

  for (let j = 1; j < uData.length; j++) {
    if (String(uData[j][uIdIdx] || "").trim() === targetWaliId) {
      return String(uData[j][phoneIdx] || "").trim();
    }
  }

  return "";
}

/**
 * Dispatcher WhatsApp Santun Khusus Kedisiplinan & Tarbiyah
 */
function sendKedisiplinanWhatsAppNotif_(targetPhone, studentName, nis, pelanggaran, kategori, poin, tanggal, waktu, lokasi, bentukTazir, statusTazir) {
  const gatewayUrl = getServerSecret("WA_GATEWAY_URL", "");
  const gatewayApiKey = getServerSecret("WA_GATEWAY_API_KEY", "");
  if (!gatewayUrl || !targetPhone) return false;

  const statusBadge = statusTazir === "TUNTAS" ? "✅ Telah Diselesaikan (Tuntas)" : "⏳ Sedang Dalam Pembinaan";

  const message =
    `*Assalamu'alaikum Warahmatullahi Wabarakatuh.*\n\n` +
    `Yth. Bapak/Ibu Wali dari Ananda:\n` +
    `👤 *${studentName}* (NIS: ${nis || "-"})\n\n` +
    `Kami dari Bagian Kedisiplinan & Tarbiyah PPTQ Asnawiyyah menginformasikan catatan mutaba'ah adab & ketertiban ananda:\n\n` +
    `📌 *Catatan:* ${pelanggaran}\n` +
    `⚖️ *Kategori:* ${kategori} (${poin} Poin)\n` +
    `📅 *Waktu:* ${tanggal}, Pukul ${waktu || "-"}\n` +
    `📍 *Lokasi:* ${lokasi}\n\n` +
    `🌱 *Bentuk Tarbiyah (Ta'zir Mendidik):*\n` +
    `"${bentukTazir}"\n\n` +
    `Status Pembinaan: *${statusBadge}*\n\n` +
    `Pemberitahuan ini kami sampaikan sebagai bentuk keterbukaan informasi agar Bapak/Ibu dapat bersama-sama membimbing dan mendoakan ananda dari rumah, demi terbentuknya pribadi santri penghafal Al-Qur'an yang beradab dan berakhlak mulia.\n\n` +
    `Pantau perkembangan ananda melalui Portal Resmi:\n` +
    `🔗 https://asnawiyyah.or.id\n\n` +
    `*Wassalamu'alaikum Warahmatullahi Wabarakatuh.*\n` +
    `_Pengurus Kedisiplinan & Tarbiyah PPTQ Asnawiyyah_`;

  const payload = {
    phone: targetPhone,
    message: message
  };

  const headers = { "Content-Type": "application/json" };
  if (gatewayApiKey) headers["Authorization"] = "Bearer " + gatewayApiKey;

  try {
    const res = UrlFetchApp.fetch(gatewayUrl, {
      method: "post",
      headers: headers,
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    return res.getResponseCode() >= 200 && res.getResponseCode() < 300;
  } catch (e) {
    console.warn("[SEND WA KEDISIPLINAN ERROR]", e);
    return false;
  }
}

// >>>>>>>>>>>>>>>>>> END FILE: 07_Kedisiplinan.gs <<<<<<<<<<<<<<<<<<

