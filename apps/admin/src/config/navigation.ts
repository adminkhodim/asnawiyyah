import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  ClipboardCheck,
  FileCheck2,
  Gauge,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Newspaper,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  ready?: boolean;
  phase?: string;
  description?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    label: "Ringkasan & Overview",
    icon: Gauge,
    items: [
      {
        id: "hub",
        label: "Dashboard Utama",
        href: "/",
        icon: Gauge,
        ready: true,
        description: "Ringkasan statistik real-time & akses cepat modul",
      },
    ],
  },
  {
    id: "kesantrian",
    label: "Kesantrian & Ketertiban",
    icon: Users,
    items: [
      {
        id: "santri",
        label: "Data Santri",
        href: "/santri",
        icon: Users,
        ready: true,
        description: "Manajemen biodata santri, kamar, dan status aktif",
      },
      {
        id: "wali-santri",
        label: "Data Wali Santri",
        href: "/wali-santri",
        icon: UsersRound,
        ready: true,
        description: "Akun wali santri dan relasi keluarga",
      },
      {
        id: "perpulangan",
        label: "Izin & Perpulangan",
        href: "/perpulangan",
        icon: FileCheck2,
        ready: true,
        description: "Izin keluar dan perpulangan santri",
      },
      {
        id: "kedisiplinan",
        label: "Kedisiplinan & Tarbiyah",
        href: "/kedisiplinan",
        icon: Shield,
        ready: true,
        description: "Catatan pelanggaran dan pembinaan",
      },
      {
        id: "unit-kegiatan",
        label: "Unit Kegiatan (UKS)",
        href: "/unit-kegiatan",
        icon: Layers,
        ready: true,
        description: "Ekstrakurikuler dan organisasi santri",
      },
    ],
  },
  {
    id: "akademik",
    label: "Akademik & Tahfidz",
    icon: BookOpen,
    items: [
      {
        id: "tahfidz",
        label: "Tahfidz Qur'an",
        href: "/tahfidz",
        icon: BookOpen,
        ready: true,
        description: "Monitoring hafalan Al-Qur'an harian santri",
      },
      {
        id: "tahfidz-evaluasi",
        label: "Evaluasi Tahfidz",
        href: "/tahfidz-evaluasi",
        icon: Award,
        ready: true,
        description: "Ujian tasmi', kenaikan juz, dan rapor tahfidz",
      },
      {
        id: "jadwal-kegiatan",
        label: "Jadwal Kegiatan",
        href: "/jadwal-kegiatan",
        icon: CalendarClock,
        ready: true,
        description: "Jadwal harian dan kalender akademik",
      },
      {
        id: "program",
        label: "Manajemen Program",
        href: "/program",
        icon: GraduationCap,
        ready: true,
        description: "Daftar program unggulan pesantren",
      },
    ],
  },
  {
    id: "kepegawaian",
    label: "Kepegawaian & SDM",
    icon: Briefcase,
    items: [
      {
        id: "pegawai",
        label: "Data Pegawai",
        href: "/pegawai",
        icon: Briefcase,
        ready: true,
        description: "Direktori asatidz, musyrif, dan staf",
      },
      {
        id: "keaktifan-asatidz",
        label: "Keaktifan Asatidz",
        href: "/keaktifan-asatidz",
        icon: ClipboardCheck,
        ready: true,
        description: "Rekap kehadiran dan aktivitas mengajar",
      },
      {
        id: "izin-asatidz",
        label: "Izin Asatidz",
        href: "/izin-asatidz",
        icon: UserCheck,
        ready: true,
        description: "Pengajuan izin dan penunjukan badal",
      },
    ],
  },
  {
    id: "layanan",
    label: "Pendaftaran & Alumni",
    icon: UserPlus,
    items: [
      {
        id: "ppdb",
        label: "Data Pendaftar PPDB",
        href: "/ppdb",
        icon: UserPlus,
        ready: true,
        description: "Verifikasi berkas dan status seleksi santri baru",
      },
      {
        id: "alumni",
        label: "Rekap Alumni",
        href: "/alumni",
        icon: GraduationCap,
        ready: true,
        description: "Database alumni HASANAH",
      },
    ],
  },
  {
    id: "publikasi",
    label: "Portal & Publikasi",
    icon: Newspaper,
    items: [
      {
        id: "berita",
        label: "Manajemen Berita",
        href: "/berita",
        icon: Newspaper,
        ready: true,
        description: "Kelola berita, artikel, dan pengumuman",
      },
      {
        id: "banner",
        label: "Banner Slider",
        href: "/banner",
        icon: ImageIcon,
        ready: true,
        description: "Kelola spanduk utama portal publik",
      },
      {
        id: "galeri",
        label: "Manajemen Galeri",
        href: "/galeri",
        icon: Layers,
        ready: true,
        description: "Dokumentasi kegiatan pesantren",
      },
      {
        id: "profil-lembaga",
        label: "Profil & Kepengurusan",
        href: "/profil-lembaga",
        icon: Building2,
        ready: true,
        description: "Sejarah, visi misi, dan struktur pengurus",
      },
      {
        id: "tautan-sosmed",
        label: "Tautan & Sosmed",
        href: "/tautan-sosmed",
        icon: Share2,
        ready: true,
        description: "Video highlight YouTube dan tautan media sosial",
      },
    ],
  },
  {
    id: "sistem",
    label: "Sistem & Hak Akses",
    icon: Settings,
    items: [
      {
        id: "users",
        label: "Manajemen Pengguna",
        href: "/users",
        icon: Users,
        ready: true,
        description: "Kelola akun admin dan operator",
      },
      {
        id: "roles",
        label: "Manajemen Peran",
        href: "/roles",
        icon: SlidersHorizontal,
        ready: true,
        description: "Konfigurasi izin per peran",
      },
      {
        id: "notifikasi",
        label: "Notifikasi Broadcast",
        href: "/notifikasi",
        icon: Bell,
        ready: true,
        description: "Broadcast notifikasi ke portal/aplikasi",
      },
    ],
  },
];

export function findNavItemById(id: string): NavItem | undefined {
  for (const group of ADMIN_NAV_GROUPS) {
    const found = group.items.find((item) => item.id === id);
    if (found) return found;
  }
  return undefined;
}
