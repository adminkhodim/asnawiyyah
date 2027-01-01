import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  Clock,
  GraduationCap,
  HeartPulse,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Newspaper,
  UserCheck,
  Users,
} from "lucide-react";

const LAYANAN_CARDS = [
  {
    title: "Pendaftaran Santri Baru (PPDB)",
    desc: "Formulir pendaftaran online dan cek status kelulusan calon santri baru.",
    href: "/ppdb",
    Icon: GraduationCap,
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Galeri Foto & Video",
    desc: "Dokumentasi kegiatan harian, acara besar pesantren, dan video highlight.",
    href: "/layanan/galeri",
    Icon: ImageIcon,
    color: "bg-sky-50 text-sky-600",
  },
  {
    title: "Jadwal Kegiatan Santri",
    desc: "Informasi rutinitas harian, agenda mingguan, bulanan, dan tahunan santri.",
    href: "/kehidupan-santri/jadwal-kegiatan",
    Icon: CalendarCheck,
    color: "bg-rose-50 text-rose-600",
  },
  {
    title: "Unit Kegiatan Santri (UKS)",
    desc: "Wadah kreativitas, teater, literasi mading, dan pengembangan bakat santri.",
    href: "/kehidupan-santri/unit-kegiatan",
    Icon: Users,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Ikatan Alumni (HASANAH)",
    desc: "Direktori jaringan alumni dan formulir pembaruan data alumni pesantren.",
    href: "/kehidupan-santri/ikatan-alumni",
    Icon: UserCheck,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "Portal Berita (AsnawiyyahNews)",
    desc: "Berita resmi, artikel keislaman, dawuh pengasuh, dan warta pesantren.",
    href: "/berita",
    Icon: Newspaper,
    color: "bg-emerald-50 text-emerald-800",
  },
  {
    title: "Pos Kesehatan Pesantren (Poskestren)",
    desc: "Informasi layanan kesehatan santri, imunisasi berkala, dan siaga darurat.",
    href: "/kehidupan-santri/poskestren",
    Icon: HeartPulse,
    color: "bg-rose-50 text-rose-600",
  },
  {
    title: "Notifikasi & Pengumuman",
    desc: "Papan pengumuman resmi dan pemberitahuan kegiatan terbaru pesantren.",
    href: "/notifikasi",
    Icon: Bell,
    color: "bg-amber-50 text-amber-700",
  },
];

export default function LayananPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-2xs transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <p className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
            LAYANAN INFORMASI
          </p>
          <h1 className="text-xl font-extrabold text-slate-900">
            Pusat Layanan PPTQ Asnawiyyah
          </h1>
        </div>
      </div>

      {/* Banner Hijau */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0a3c25] via-[#0d5434] to-[#116b43] p-6 text-white shadow-md sm:p-8">
        <h2 className="text-lg font-extrabold sm:text-2xl">
          Layanan Informasi &amp; Administrasi Terpadu
        </h2>
        <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
          Akses cepat seluruh layanan digital PPTQ Asnawiyyah Pilangwetan untuk
          calon santri, wali santri, alumni, dan masyarakat umum.
        </p>
      </div>

      {/* Grid Layanan */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {LAYANAN_CARDS.map(({ title, desc, href, Icon, color }) => (
          <Link
            key={title}
            href={href}
            className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
          >
            <span
              className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${color}`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-sm font-extrabold text-slate-900 group-hover:text-emerald-700">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {desc}
            </p>
          </Link>
        ))}
      </div>

      {/* Sekretariat & Helpdesk */}
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <h3 className="text-base font-extrabold text-slate-900">
            Sekretariat &amp; Helpdesk Resmi
          </h3>
          <p className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Desa Pilangwetan, Kecamatan Kebonagung, Kabupaten Demak, Jawa
              Tengah
            </span>
          </p>
          <p className="flex items-center gap-2 text-xs text-slate-600">
            <Clock className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>Jam Layanan: Sabtu – Kamis, 08.00 – 16.00 WIB</span>
          </p>
        </div>

        <a
          href="https://wa.me/6282322998290"
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Hubungi Admin via WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
