export type UserRole =
  | 'admin'
  | 'ustadz'
  | 'wali'
  | 'santri'
  | 'alumni';

export interface Santri {
  id: string;
  nis: string;
  nama: string;
  kelas?: string;
  sekolah?: string;
  status?: 'aktif' | 'lulus' | 'cuti' | 'nonaktif';
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
