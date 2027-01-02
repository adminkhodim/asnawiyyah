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

export interface PaginatedResponse<T = unknown> extends ApiResponse<T[]> {
  total?: number;
  page?: number;
  limit?: number;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDateId(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}
