export type AdminRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "EDITOR"
  | "ASATIDZ"
  | "BENDAHARA"
  | "PENGURUS"
  | string;

export interface AdminUser {
  user_id: string;
  email: string;
  role: AdminRole;
  name: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  role?: string;
}

export interface ApiEnvelope<T = unknown> {
  status: "success" | "error";
  message?: string;
  data?: T;
}

export interface DashboardStats {
  totalSantri: number;
  santriAktif: number;
  totalPpdb: number;
  ppdbPending: number;
  totalBerita: number;
  beritaPublished: number;
  totalPegawai: number;
  bannerAktif: number;
}

export interface RecentPpdbItem {
  id: string;
  nama_lengkap?: string;
  nama?: string;
  jenjang?: string;
  status?: string;
  created_at?: string;
}

export interface RecentBeritaItem {
  news_id: string;
  judul: string;
  kategori?: string;
  status?: string;
  tanggal?: string;
  views?: number;
}
