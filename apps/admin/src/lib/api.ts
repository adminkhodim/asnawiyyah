import type {
  AdminUser,
  ApiEnvelope,
  AuthTokens,
  LoginPayload,
} from "@/types/admin";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
const GAS_URL =
  process.env.NEXT_PUBLIC_GAS_URL ||
  "https://script.google.com/macros/s/AKfycbxIz6j4rpOTzR5JrLURjC17TZ8QNKtTIcEtOQRRsSrmKT8phmj0eq6Dfo6q_7tVlLEXZA/exec";

export const STORAGE_KEYS = {
  ACCESS_TOKEN: "asnawiyyah_admin_token",
  REFRESH_TOKEN: "asnawiyyah_admin_refresh_token",
  USER: "asnawiyyah_admin_data",
  ROLE: "asnawiyyah_admin_role",
  AUTH_PROVIDER: "asnawiyyah_admin_auth_provider",
} as const;

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
}

export function getStoredAuthProvider(): "gas" | "jwt" | null {
  if (typeof window === "undefined") return null;
  const v = localStorage.getItem(STORAGE_KEYS.AUTH_PROVIDER);
  return v === "gas" || v === "jwt" ? v : null;
}

export function getStoredUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(
  tokens: AuthTokens,
  user: AdminUser,
  provider: "gas" | "jwt" = "gas"
): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
  if (tokens.refreshToken) {
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
  } else {
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  }
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  localStorage.setItem(STORAGE_KEYS.ROLE, user.role);
  localStorage.setItem(STORAGE_KEYS.AUTH_PROVIDER, provider);
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.ROLE);
  localStorage.removeItem(STORAGE_KEYS.AUTH_PROVIDER);
}

function buildUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE}${path}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const token = getStoredAccessToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(buildUrl(path), {
    ...options,
    headers,
  });

  const json = (await res.json().catch(() => ({
    status: "error",
    message: `HTTP ${res.status}`,
  }))) as ApiEnvelope<T>;

  if (!res.ok) {
    throw new Error(json.message || `Permintaan gagal (${res.status})`);
  }

  return json;
}

interface GasAuthResponse {
  success?: boolean;
  status?: string;
  message?: string;
  cooldownSeconds?: number;
  token?: string;
  role?: string;
  identity?: Partial<AdminUser> & { id?: string; user_id?: string };
  admin?: Partial<AdminUser> & { id?: string; user_id?: string };
  pengasuh?: Partial<AdminUser> & { id?: string; user_id?: string };
  data?: {
    token?: string;
    role?: string;
    admin?: Partial<AdminUser> & { id?: string; user_id?: string };
  };
}

async function gasAuthPost(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<GasAuthResponse> {
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, ...payload }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Layanan server sedang mengalami kendala.`);
  }

  const text = await res.text();
  try {
    return JSON.parse(text) as GasAuthResponse;
  } catch {
    throw new Error("Respons dari server tidak berformat valid.");
  }
}

function normalizeGasUser(
  res: GasAuthResponse,
  fallbackEmail = ""
): { token: string; user: AdminUser } {
  const token = res.token || res.data?.token || "";
  const rawUser = res.admin || res.pengasuh || res.identity || res.data?.admin;
  const role = String(
    res.role || rawUser?.role || res.data?.role || "ADMIN"
  ).toUpperCase();

  const user: AdminUser = {
    user_id: String(rawUser?.user_id || rawUser?.id || rawUser?.email || fallbackEmail),
    email: rawUser?.email || fallbackEmail,
    role,
    name: rawUser?.name || "Administrator",
  };

  return { token, user };
}

export async function requestAdminOtp(email: string): Promise<{
  cooldownSeconds: number;
  message: string;
}> {
  const res = await gasAuthPost("auth.admin.requestOtp", {
    email: email.trim(),
  });
  if (!res.success) {
    throw new Error(res.message || "Gagal mengirimkan kode OTP ke email pengelola.");
  }
  return {
    cooldownSeconds: res.cooldownSeconds || 60,
    message: res.message || "Kode OTP berhasil dikirim ke email.",
  };
}

export async function verifyAdminOtp(
  email: string,
  otp: string
): Promise<{ token: string; user: AdminUser }> {
  const res = await gasAuthPost("auth.admin.verifyOtp", {
    email: email.trim(),
    otp: otp.trim(),
  });
  if (!res.success) {
    throw new Error(res.message || "Verifikasi OTP gagal.");
  }
  const normalized = normalizeGasUser(res, email.trim());
  if (!normalized.token) {
    throw new Error("Token sesi tidak ditemukan dari server.");
  }
  return normalized;
}

export async function loginWithGoogleSso(
  credential: string
): Promise<{ token: string; user: AdminUser }> {
  const res = await gasAuthPost("auth.sso.google", {
    credential,
    targetRole: "ADMIN",
  });
  if (!res.success) {
    throw new Error(
      res.message ||
        "Akun Google ini tidak terdaftar sebagai Administrator, Asatidz, atau Pengurus."
    );
  }
  const normalized = normalizeGasUser(res);
  if (!normalized.token) {
    throw new Error("Token sesi Google SSO tidak ditemukan dari server.");
  }
  return normalized;
}

export async function loginAdmin(payload: LoginPayload): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: AdminUser;
}> {
  const res = await apiRequest<{
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
    user: AdminUser;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!res.data) {
    throw new Error(res.message || "Respon login tidak valid");
  }
  return res.data;
}

export async function verifySession(): Promise<AdminUser> {
  const provider = getStoredAuthProvider();
  const token = getStoredAccessToken();
  const storedUser = getStoredUser();

  if (provider === "gas" && token) {
    const res = await gasAuthPost("auth.session", { token });
    if (!res.success && res.status !== "success") {
      throw new Error(res.message || "Sesi tidak valid");
    }
    const normalized = normalizeGasUser(res, storedUser?.email || "");
    return normalized.user;
  }

  const res = await apiRequest<AdminUser>("/api/auth/verify", {
    method: "GET",
  });
  if (!res.data) {
    throw new Error("Sesi tidak valid");
  }
  return res.data;
}

export async function refreshSessionToken(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: AdminUser;
}> {
  const res = await apiRequest<{
    accessToken: string;
    refreshToken: string;
    expiresIn: string;
    user: AdminUser;
  }>("/api/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.data) {
    throw new Error("Gagal memperbarui sesi");
  }
  return res.data;
}

export interface EmployeeItem {
  employee_id: string;
  nama: string;
  nip: string;
  gender: string;
  jabatan: string;
  spesialisasi: string;
  telepon: string;
  email: string;
  status: string;
}

export async function fetchEmployeesFromGas(): Promise<EmployeeItem[]> {
  const token = getStoredAccessToken() || "";
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action: "getEmployees", token }),
  });
  if (!res.ok) return [];
  const text = await res.text();
  try {
    const json = JSON.parse(text) as {
      data?: Record<string, unknown>[];
    };
    const rows = Array.isArray(json.data)
      ? json.data
      : Array.isArray(json)
      ? (json as unknown as Record<string, unknown>[])
      : [];
    return rows.map((p, idx) => ({
      employee_id: String(p.employeeId || p.employee_id || p.id || `PEG-${idx}`),
      nama: String(p.nama || p.name || "Pegawai"),
      nip: String(p.nip || ""),
      gender: String(p.gender || "L").toUpperCase(),
      jabatan: String(p.jabatan || "Pengajar"),
      spesialisasi: String(p.spesialisasi || ""),
      telepon: String(p.telepon || p.phone || ""),
      email: String(p.email || ""),
      status: String(p.status || "ACTIVE").toUpperCase(),
    }));
  } catch {
    return [];
  }
}

export async function saveEmployeeToGas(
  payload: EmployeeItem
): Promise<{ success: boolean; message?: string }> {
  const token = getStoredAccessToken() || "";
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      action: "saveEmployee",
      token,
      employeeId: payload.employee_id,
      employee_id: payload.employee_id,
      nama: payload.nama,
      nip: payload.nip,
      gender: payload.gender,
      jabatan: payload.jabatan,
      spesialisasi: payload.spesialisasi,
      telepon: payload.telepon,
      email: payload.email,
      status: payload.status,
    }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Gagal menyimpan data pegawai ke server.`);
  }
  const text = await res.text();
  try {
    const json = JSON.parse(text) as { success?: boolean; status?: string; message?: string };
    const ok = json.success !== false && json.status !== "error";
    if (!ok) {
      throw new Error(json.message || "Gagal menyimpan data pegawai ke GAS.");
    }
    return { success: true, message: json.message };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Gagal menyimpan")) throw err;
    return { success: true };
  }
}

export async function deleteEmployeeFromGas(
  employeeId: string
): Promise<{ success: boolean; message?: string }> {
  const token = getStoredAccessToken() || "";
  const res = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      action: "deleteEmployee",
      token,
      employeeId,
      employee_id: employeeId,
    }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Gagal menghapus data pegawai di server.`);
  }
  const text = await res.text();
  try {
    const json = JSON.parse(text) as { success?: boolean; status?: string; message?: string };
    const ok = json.success !== false && json.status !== "error";
    if (!ok) {
      throw new Error(json.message || "Gagal menghapus data pegawai di GAS.");
    }
    return { success: true, message: json.message };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Gagal menghapus")) throw err;
    return { success: true };
  }
}

export interface GasSesiItem {
  sesi_id: string;
  nama_sesi: string;
  jenis_sesi: string;
  waktu: string;
  hari: string;
  status: string;
}

export async function fetchTahfidzSesiFromGas(): Promise<GasSesiItem[]> {
  const token = getStoredAccessToken() || "";
  try {
    const res = await fetch(GAS_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "getTahfidzDashboard", token }),
    });
    if (!res.ok) return [];
    const text = await res.text();
    const json = JSON.parse(text) as {
      sesiList?: Record<string, unknown>[];
      data?: { sesiList?: Record<string, unknown>[] };
    };
    const raw = Array.isArray(json.sesiList)
      ? json.sesiList
      : Array.isArray(json.data?.sesiList)
      ? json.data.sesiList
      : [];
    return raw.map((s, idx) => {
      const jm = String(s.jamMulai || s.jam_mulai || "05:00").substring(0, 5);
      const js = String(s.jamSelesai || s.jam_selesai || "06:15").substring(
        0,
        5
      );
      const hariArr = Array.isArray(s.hariList)
        ? s.hariList
        : Array.isArray(s.hari)
        ? s.hari
        : [];
      return {
        sesi_id: String(s.sesiId || s.sesi_id || `SESI-${idx + 1}`),
        nama_sesi: String(s.namaSesi || s.nama_sesi || "Sesi Tahfidz"),
        jenis_sesi: String(s.jenisSesi || s.jenis_sesi || "Ziyadah"),
        waktu: `${jm} - ${js} WIB`,
        hari:
          hariArr.length > 0
            ? hariArr.join(", ")
            : String(s.hari_list || s.hari || ""),
        status: String(s.status || "Aktif"),
      };
    });
  } catch {
    return [];
  }
}

export async function logoutAdmin(logoutAll = false): Promise<void> {
  const provider = getStoredAuthProvider();
  const token = getStoredAccessToken();
  const refreshToken = getStoredRefreshToken();

  try {
    if (provider === "gas" && token) {
      await gasAuthPost("auth.logout", { token });
    } else {
      await apiRequest("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken, logoutAll }),
      });
    }
  } catch {
    // Tetap bersihkan sesi lokal meskipun server tidak terjangkau
  } finally {
    clearSession();
  }
}
